import type { components } from "@planx/types";
import { apiJson } from "@/lib/api";

type Grant = components["schemas"]["VoiceTokenResponse"];
export type GeminiVoice = Grant["voice"];
export const voices: Record<GeminiVoice, string> = {
  Aoede: "Breezy", Kore: "Firm", Leda: "Youthful", Zephyr: "Bright",
  Sulafat: "Warm", Autonoe: "Bright and expressive",
};

type LiveResources = {
  context: AudioContext;
  output: Set<AudioBufferSourceNode>;
  nextTime: number;
};
type Packet = {
  setupComplete?: object;
  goAway?: object;
  toolCall?: { functionCalls: { id: string; name: string }[] };
  serverContent?: {
    modelTurn?: { parts: { inlineData?: { data: string; mimeType: string } }[] };
    outputTranscription?: { text?: string };
    turnComplete?: boolean;
  };
};
type Turn = {
  question: string;
  lookup?: () => Promise<string>;
  onAudio?: () => void;
  onText?: (text: string) => void;
};

function playAudio(resources: LiveResources, base64: string, mime: string, onEnd: () => void) {
  const context = resources.context;
  if (!context || !mime.startsWith("audio/pcm")) return;
  const rate = Number(mime.match(/rate=(\d+)/)?.[1] ?? 24000);
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  const count = Math.floor(bytes.byteLength / 2);
  if (!count || rate < 8000 || rate > 48000) return;
  const buffer = context.createBuffer(1, count, rate);
  const view = new DataView(bytes.buffer);
  const channel = buffer.getChannelData(0);
  for (let index = 0; index < count; index++) channel[index] = view.getInt16(index * 2, true) / 32768;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  resources.output.add(source);
  source.onended = () => {
    resources.output.delete(source);
    if (!resources.output.size) onEnd();
  };
  const start = Math.max(context.currentTime + 0.015, resources.nextTime);
  source.start(start);
  resources.nextTime = start + buffer.duration;
}

// One socket per assistant while awake. Each turn starts only after a wake match.
export class GeminiSession {
  private socket?: WebSocket;
  private audio?: LiveResources;
  private controller = new AbortController();
  private idleTimer?: number;
  private expiryTimer?: number;
  private turnTimer?: number;
  private ready = false;
  private reject?: (reason: Error) => void;
  private receive?: (packet: Packet) => Promise<void>;

  constructor(private csrf: string, private preview?: GeminiVoice) {}

  close(message = "Voice session ended.") {
    this.controller.abort();
    this.controller = new AbortController();
    clearTimeout(this.idleTimer);
    clearTimeout(this.expiryTimer);
    clearTimeout(this.turnTimer);
    this.ready = false;
    const socket = this.socket;
    this.socket = undefined;
    socket?.close();
    this.audio?.output.forEach(source => source.stop());
    void this.audio?.context.close().catch(() => {});
    this.audio = undefined;
    this.receive = undefined;
    this.reject?.(new Error(message));
    this.reject = undefined;
  }

  async speak(turn: Turn): Promise<void> {
    clearTimeout(this.idleTimer);
    const signal = this.controller.signal;
    if (!this.audio) this.audio = { context: new AudioContext(), output: new Set(), nextTime: 0 };
    const audio = this.audio;
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error("Enable audio playback to hear Gemini.")), 3000);
      void audio.context.resume().then(resolve, reject).finally(() => clearTimeout(timeout));
    });
    signal.throwIfAborted();
    if (!this.socket) {
      const path = this.preview ? "/voice/token?preview=" + encodeURIComponent(this.preview) : "/voice/token";
      const grant = await apiJson<Grant>(path, { method: "POST", signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) }, this.csrf);
      signal.throwIfAborted();
      const url = new URL("wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained");
      url.searchParams.set("access_token", grant.token);
      const socket = new WebSocket(url);
      this.socket = socket;
      socket.onopen = () => socket.send(JSON.stringify({ setup: { model: grant.model } }));
      socket.onclose = socket.onerror = () => {
        if (this.socket === socket) this.close("Gemini Live disconnected.");
      };
      this.expiryTimer = window.setTimeout(() => this.close(), Math.max(0, Date.parse(grant.expires_at) - Date.now()));
      socket.binaryType = "arraybuffer";
      socket.onmessage = (event: MessageEvent<string | ArrayBuffer>) => {
        if (this.socket !== socket) return;
        try {
          const packet = JSON.parse(typeof event.data === "string" ? event.data : new TextDecoder().decode(event.data)) as Packet;
          if (packet.goAway) { this.close(); return; }
          void this.receive?.(packet).catch(() => { if (this.socket === socket) this.close("Gemini Live could not finish this reply."); });
        } catch { this.close("Gemini sent an unreadable reply."); }
      };
    }
    const socket = this.socket;
    await new Promise<void>((resolve, reject) => {
      this.reject = reject;
      let finished = false;
      let heardAudio = false;
      let toolPending = false;
      let result: Promise<string> | undefined;
      let caption = "";
      const touch = () => {
        clearTimeout(this.turnTimer);
        this.turnTimer = window.setTimeout(() => this.close("Gemini Live timed out."), 15000);
      };
      const complete = () => {
        if (!finished || audio.output.size || this.socket !== socket || !this.receive) return;
        if (!heardAudio) { this.close("Gemini returned no audio."); return; }
        clearTimeout(this.turnTimer);
        this.receive = undefined;
        this.reject = undefined;
        this.idleTimer = window.setTimeout(() => this.close(), 30000);
        resolve();
      };
      const send = () => socket.send(JSON.stringify({ realtimeInput: { text: turn.question } }));
      this.receive = async packet => {
        touch();
        if (packet.setupComplete) { this.ready = true; send(); }
        if (packet.toolCall) {
          heardAudio = false;
          finished = false;
          toolPending = true;
          const functionResponses = [];
          for (const { id, name } of packet.toolCall.functionCalls) {
            const answer = name === "roadmap_request" && turn.lookup
              ? await (result ??= turn.lookup()) : "Tool unavailable.";
            functionResponses.push({ id, name, response: { answer } });
          }
          if (this.socket === socket) socket.send(JSON.stringify({ toolResponse: { functionResponses } }));
          toolPending = false;
        }
        const content = packet.serverContent;
        if (content?.outputTranscription?.text) {
          caption += content.outputTranscription.text;
          turn.onText?.(caption);
        }
        for (const part of content?.modelTurn?.parts ?? []) {
          if (part.inlineData) {
            heardAudio = true;
            turn.onAudio?.();
            playAudio(audio, part.inlineData.data, part.inlineData.mimeType, complete);
          }
        }
        // Gemini can finish the tool-call turn before streaming the spoken tool result.
        // Keep the watchdog active until audio arrives or the session times out.
        if (content?.turnComplete && !toolPending && (heardAudio || !result)) {
          finished = true;
          clearTimeout(this.turnTimer);
          complete();
        }
      };
      touch();
      if (this.ready) send();
    });
  }
}
