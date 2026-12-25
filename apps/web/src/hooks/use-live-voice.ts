"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { components } from "@planx/types";
import { useCallback, useEffect, useRef, useState } from "react";
import { SESSION_KEY, type Session } from "@/hooks/use-session";
import { apiJson } from "@/lib/api";
import { apiWrite } from "@/lib/data-client";

type Wire = components["schemas"];
type LiveMessage = {
  setupComplete?: object;
  serverContent?: {
    interrupted?: boolean;
    modelTurn?: { parts?: { inlineData?: { data: string; mimeType: string } }[] };
  };
  toolCall?: { functionCalls?: { id: string; name: string; args?: Record<string, unknown> }[] };
  goAway?: object;
};

type LiveResources = {
  stream?: MediaStream;
  context?: AudioContext;
  capture?: AudioWorkletNode;
  socket?: WebSocket;
  timer?: number;
  output: Set<AudioBufferSourceNode>;
  nextTime: number;
};

function encodeAudio(samples: Float32Array, rate: number): string {
  const step = rate / 16000;
  const count = Math.floor(samples.length / step);
  const pcm = new DataView(new ArrayBuffer(count * 2));
  for (let index = 0; index < count; index++) {
    const sample = Math.max(-1, Math.min(1, samples[Math.floor(index * step)] ?? 0));
    pcm.setInt16(index * 2, Math.round(sample * 32767), true);
  }
  return btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)));
}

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

export function useLiveVoice() {
  const client = useQueryClient();
  const live = useRef<LiveResources | null>(null);
  const [state, setState] = useState<"idle" | "thinking" | "listening" | "speaking">("idle");
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    const current = live.current;
    live.current = null;
    if (current) {
      if (current.timer) window.clearTimeout(current.timer);
      current.socket?.close();
      current.capture?.disconnect();
      current.output.forEach((source) => source.stop());
      current.stream?.getTracks().forEach((track) => track.stop());
      void current.context?.close().catch(() => {});
    }
    setState("idle");
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback(async () => {
    if (live.current) return;
    const session = client.getQueryData<Session>(SESSION_KEY);
    if (!session) return;
    const current: LiveResources = { output: new Set(), nextTime: 0 };
    live.current = current;
    setState("thinking");
    setError(null);
    try {
      const context = new AudioContext();
      current.context = context;
      await context.resume();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
      if (live.current !== current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      current.stream = stream;
      const grant = await apiJson<Wire["VoiceTokenResponse"]>("/voice/token", { method: "POST" }, session.csrf_token);
      await context.audioWorklet.addModule("/planx-capture.js");
      if (live.current !== current) return;
      const url = new URL("wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained");
      url.searchParams.set("access_token", grant.token);
      const socket = new WebSocket(url);
      current.socket = socket;
      const capture = new AudioWorkletNode(context, "planx-capture");
      current.capture = capture;
      let ready = false;
      socket.onopen = () => socket.send(JSON.stringify({ setup: {
        model: grant.model, generationConfig: { responseModalities: ["AUDIO"] },
        systemInstruction: { parts: [{ text: grant.system_instruction }] },
        tools: [{ functionDeclarations: grant.tool_declarations }],
      } }));
      capture.port.onmessage = (event: MessageEvent<Float32Array>) => {
        if (ready && socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 128_000) {
          socket.send(JSON.stringify({ realtimeInput: { audio: {
            data: encodeAudio(event.data, context.sampleRate), mimeType: "audio/pcm;rate=16000",
          } } }));
        }
      };
      socket.onmessage = async (event: MessageEvent<Blob | string>) => {
        try {
          if (live.current !== current) return;
          const packet = JSON.parse(typeof event.data === "string" ? event.data : await event.data.text()) as LiveMessage;
          if (packet.setupComplete) {
            ready = true;
            const muted = context.createGain();
            muted.gain.value = 0;
            context.createMediaStreamSource(stream).connect(capture).connect(muted).connect(context.destination);
            setState("listening");
          }
          if (packet.goAway) {
            stop();
            return;
          }
          if (packet.serverContent?.interrupted) {
            current.output.forEach((source) => source.stop());
            current.nextTime = context.currentTime;
          }
          for (const part of packet.serverContent?.modelTurn?.parts ?? []) {
            if (part.inlineData) {
              setState("speaking");
              playAudio(current, part.inlineData.data, part.inlineData.mimeType, () => {
                if (live.current === current) setState("listening");
              });
            }
          }
          if (packet.toolCall?.functionCalls) {
            const functionResponses = [];
            for (const tool of packet.toolCall.functionCalls.slice(0, 4)) {
              try {
                const value = await apiWrite<Wire["ToolResult"]>(
                  `/assistant/tools/${encodeURIComponent(tool.name)}`, "POST", session.csrf_token, tool.args ?? {},
                );
                functionResponses.push({ id: tool.id, name: tool.name, response: { result: value.data, needs_confirmation: Boolean(value.confirmation) } });
              } catch {
                functionResponses.push({ id: tool.id, name: tool.name, response: { error: "Tool unavailable." } });
              }
            }
            void client.invalidateQueries({ queryKey: ["planx", "chat"] });
            if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ toolResponse: { functionResponses } }));
          }
        } catch {
          setError("Live voice stopped. You can continue in text.");
          stop();
        }
      };
      socket.onerror = () => {
        if (live.current !== current) return;
        setError("Live voice is unavailable. You can continue in text.");
        stop();
      };
      socket.onclose = () => { if (live.current === current) stop(); };
      current.timer = window.setTimeout(stop, Math.max(0, Math.min(grant.max_session_seconds * 1000, Date.parse(grant.expires_at) - Date.now())));
    } catch (failure) {
      if (live.current !== current) return;
      setError(failure instanceof Error ? failure.message : "Could not start live voice.");
      stop();
    }
  }, [client, stop]);

  return { state, error, start, stop, isActive: state !== "idle" };
}
