"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { getTodayDateString } from "@/lib/date";
import type { components } from "@planx/types";
import { useResolveConfirmation } from "@/hooks/use-planx-data";
import type { Session } from "@/hooks/use-session";
import { GeminiSession } from "@/lib/gemini-voice";
import { ApiError, apiJson } from "@/lib/api";

interface SpeechRecognitionResultItem {
  readonly transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly [index: number]: SpeechRecognitionResultItem | undefined;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

type Status = "Off" | "Starting" | "Waiting" | "Awaiting confirmation" | "Listening" | "Thinking" | "Speaking";

type Decision = "confirmed" | "dismissed";

function spokenDecision(text: string): Decision | null {
  const words = text.toLowerCase().replace(/[,.!?]/g, " ").trim().replace(/\s+/g, " ");
  if (/^(?:yes(?: please)?(?: save(?: it)?)?|save it)(?: please)?$/.test(words)) return "confirmed";
  if (/^(?:no(?: thanks)?(?: cancel(?: it)?)?|cancel(?: it)?)(?: please)?$/.test(words)) return "dismissed";
  return null;
}

export function useWakeVoice(session: Session) {
  const { wake_name: name, tts_enabled: audible, selected_voice_name: voice } = session.voice_settings;
  const key = "planx.voice." + session.user.id;
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<Status>("Off");
  const [{ answer, confirmationId }, setReply] = useState<{
    answer: string;
    confirmationId?: string | null;
  }>({ answer: "" });
  const [error, setError] = useState("");
  const pending = useRef<string | null>(null);
  const deciding = useRef(false);
  const audioDecision = useRef<{
    begin: () => void;
    finish: (message: string) => Promise<void>;
  } | null>(null);
  const { mutateAsync: submit, isPending: saving } = useResolveConfirmation();
  const decide = useCallback(async (id: string, decision: Decision) => {
    if (pending.current !== id || deciding.current) return;
    deciding.current = true;
    const audio = audioDecision.current;
    audio?.begin();
    setError("");
    let message = "";
    try {
      await submit({ messageId: id, decision });
      if (pending.current !== id) return;
      pending.current = null;
      message = decision === "confirmed" ? "Your roadmap change was saved." : "Change cancelled.";
      setReply({ answer: message });
    } catch (reason) {
      if (pending.current !== id) return;
      message = reason instanceof Error ? reason.message : "I couldn't verify the change. Please try again.";
      if (reason instanceof ApiError && [403, 404, 409].includes(reason.status)) {
        pending.current = null;
        setReply({ answer: message });
      }
      setError(message);
    } finally {
      if (audio && audio === audioDecision.current) await audio.finish(message);
      deciding.current = false;
    }
  }, [submit]);
  const client = useQueryClient();
  const { user, active_plan_id: planId, csrf_token: csrf } = session;
  const briefing = useMemo(() => queryOptions({
    // Workspace edits already invalidate all queries under this prefix.
    queryKey: ["planx", "today", "voice", user.id, planId, user.timezone, name],
    queryFn: ({ signal }) => apiJson<components["schemas"]["VoiceBriefing"]>(
      "/api/v1/voice/briefing",
      { method: "POST", signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) },
      csrf,
    ),
    staleTime: 60_000,
    retry: false,
  }), [user.id, user.timezone, planId, name, csrf]);
  useQuery({ ...briefing, enabled: enabled && Boolean(name) });

  useEffect(() => {
    if (!name) return;
    try {
      if (localStorage.getItem(key) === "on") setEnabled(true);
    } catch { /* The current tab can still listen. */ }
    const onStorage = (event: StorageEvent) => {
      if (event.key === key && event.newValue !== "on") setEnabled(false);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, name]);

  function toggle(on: boolean) {
    setError("");
    setReply({ answer: "" });
    pending.current = null;
    setEnabled(on);
    try {
      if (!on) localStorage.removeItem(key);
    } catch { /* Storage is optional. */ }
  }

  useEffect(() => {
    if (!enabled || !name) {
      setStatus("Off");
      return;
    }
    const win = window as WindowWithSpeech;
    const Constructor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    function fail(message: string) {
      setEnabled(false);
      setError(message);
      try { localStorage.removeItem(key); } catch { /* Storage is optional. */ }
    }
    if (!Constructor) {
      fail("Speech recognition is unavailable here. Try Chrome or use Chat.");
      return;
    }

    const recognition = new Constructor();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    const wake = new RegExp("^(?:hey[ ,.!?:–—-]+)?" + name + "(?=$|[ ,.!?:–—-])[ ,.!?:–—-]*", "i");
    const controller = new AbortController();
    const live = new GeminiSession(csrf);
    let retryLiveAfter = 0;
    let waitingForQuestion = false;
    let busy = false;
    let running = false;
    let wakeTimer = 0;
    let previewTimer = 0;
    let confirmationUntil = 0;
    let generation = 0;
    let restart = 0;

    let earlyStops = 0;
    let started = 0;

    function listen() {
      if (controller.signal.aborted || busy || running) return;
      try {
        running = true;
        started = Date.now();
        recognition.start();
      } catch {
        fail("Could not start listening. Check microphone access and try again.");
      }
    }

    function resume() {
      if (controller.signal.aborted) return;
      confirmationUntil = pending.current ? Date.now() + 20000 : 0;
      busy = false;
      if (pending.current) {
        setStatus("Awaiting confirmation");
        clearTimeout(wakeTimer);
        wakeTimer = window.setTimeout(() => setStatus("Waiting"), 20000);
      } else setStatus("Waiting");
      restart = window.setTimeout(listen, 100);
    }

    audioDecision.current = {
      begin() {
        generation++;
        if (busy) live.close();
        busy = true;
        waitingForQuestion = false;
        confirmationUntil = 0;
        clearTimeout(wakeTimer);
        recognition.abort();
        setStatus("Thinking");
      },
      async finish(message) {
        try {
          if (audible && message && Date.now() >= retryLiveAfter) await live.speak({
            question: "Read this PlanX confirmation result aloud: " + message,
            lookup: async () => message,
            onAudio: () => setStatus("Speaking"),
          });
        } catch {
          if (!controller.signal.aborted) setError("Gemini audio is unavailable. See the result in the panel.");
          live.close();
        } finally { resume(); }
      },
    };

    async function resolveAnswer(question: string, fresh = false) {
      const normalized = " " + question.toLowerCase().replace(/[^a-z0-9]+/g, " ") + " ";
      const cached = client.getQueryData(briefing.queryKey);
      const matches = ({ phrases }: { phrases: string[] }) =>
        phrases.some((phrase) => normalized.includes(" " + phrase + " "));
      // Unfamiliar wording can go straight to the classifier even if a refresh is pending.
      const hasDate = /\b\d{4}-\d{2}-\d{2}\b/.test(question) ||
        /\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/i.test(question);
      // A command mentioning today must reach the server even with a cached briefing.
      const action = /^(?:and )?(?:(?:can|could|would) you )?(?:please )?(?:mark|check|tick|complete|finish|move|reschedule|postpone|rename|change) /.test(normalized.trimStart());
      const prepared = !fresh && !action && !hasDate && (!cached || cached.answers.some(matches))
        ? await client.fetchQuery(briefing)
        : undefined;
      controller.signal.throwIfAborted();
      const match = prepared?.day === getTodayDateString(user.timezone)
        ? prepared.answers.find(matches)
        : undefined;
      const reply = match ?? await apiJson<components["schemas"]["VoiceAnswer"]>(
        "/api/v1/voice/question",
        {
          method: "POST",
          body: JSON.stringify({ question }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
        },
        csrf,
      );
      return reply;
    }

    async function ask(question: string) {
      const turn = ++generation;
      pending.current = null;
      busy = true;
      waitingForQuestion = false;
      window.clearTimeout(wakeTimer);
      recognition.abort();
      setStatus("Thinking");
      setReply({ answer: "" });
      let text: string;
      let proposal: string | null = null;
      let lookup: ReturnType<typeof resolveAnswer> | undefined;
      const read = (fresh = false) => lookup ??= resolveAnswer(question, fresh);
      let preview = false;
      if (audible && Date.now() >= retryLiveAfter) {
        setError("");
        try {
          await live.speak({
            question,
            onAudio: () => { if (!controller.signal.aborted) setStatus("Speaking"); },
            onText: (answer) => {
              if (!controller.signal.aborted && !preview) setReply({ answer });
            },
            lookup: async () => {
              const reply = await read(true);
              controller.signal.throwIfAborted();
              if ("confirmation_id" in reply && reply.confirmation_id) {
                if (turn !== generation) return reply.answer;
                preview = true;
                pending.current = reply.confirmation_id;
                setReply({ answer: reply.answer, confirmationId: reply.confirmation_id });
              }
              return reply.answer;
            },
          });
          if (turn === generation) resume();
          return;
        } catch (reason) {
          if (controller.signal.aborted || generation !== turn) return;
          live.close();
          retryLiveAfter = reason instanceof ApiError && reason.status === 429 ? Date.now() + 60000 : 0;
          setError((reason instanceof Error ? reason.message : "Gemini Live is unavailable.") + " Showing the answer in the panel.");
        }
      }
      try {
        const reply = await read();
        text = reply.answer;
        proposal = "confirmation_id" in reply ? reply.confirmation_id ?? null : null;
      } catch (reason) {
        if (controller.signal.aborted) return;
        if (reason instanceof ApiError && [401, 403, 409].includes(reason.status)) {
          fail(reason.message);
          return;
        }
        text = reason instanceof ApiError && reason.status === 429
          ? reason.message
          : "I couldn't check your plan. Please ask again.";
      }
      if (controller.signal.aborted) return;
      pending.current = proposal;
      setReply({ answer: text, confirmationId: proposal });
      resume();
    }

    recognition.onstart = () => {
      try { localStorage.setItem(key, "on"); } catch { /* Storage is optional. */ }
      setStatus(waitingForQuestion ? "Listening" : Date.now() < confirmationUntil ? "Awaiting confirmation" : "Waiting");
    };
    recognition.onresult = (event) => {
      if (busy || controller.signal.aborted) return;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result) continue;
        const text = result[0]?.transcript.trim().replace(/\s+/g, " ") ?? "";
        const id = pending.current;
        if (id && result.isFinal && (Date.now() < confirmationUntil || wake.test(text) || waitingForQuestion)) {
          const decision = spokenDecision(text.replace(wake, ""));
          if (decision) { void decide(id, decision); break; }
        }
        if (!text || (!waitingForQuestion && !wake.test(text))) continue;
        window.clearTimeout(previewTimer);
        if (!result.isFinal) {
          // Warm stale data on the wake prefix. Only a final transcript can ask a question.
          setStatus("Listening");
          if (!waitingForQuestion) {
            void client.prefetchQuery(briefing);
            previewTimer = window.setTimeout(() => setStatus("Waiting"), 3000);
          }
          continue;
        }
        const question = text.replace(wake, "").trim();
        if (question) {
          if (id && deciding.current) break;
          void ask(question);
          break;
        }
        void client.prefetchQuery(briefing);
        waitingForQuestion = true;
        setStatus("Listening");
        window.clearTimeout(wakeTimer);
        wakeTimer = window.setTimeout(() => {
          waitingForQuestion = false;
          setStatus("Waiting");
        }, 9000);
      }
    };
    recognition.onend = () => {
      running = false;
      if (busy || controller.signal.aborted) return;
      earlyStops = Date.now() - started < 1000 ? earlyStops + 1 : 0;
      if (earlyStops >= 3) {
        fail("Listening stopped. Check microphone access and try again.");
        return;
      }
      restart = window.setTimeout(listen, 400);
    };
    recognition.onerror = ({ error }) => {
      if (busy || error === "no-speech" || error === "aborted") return;
      fail(error === "not-allowed" || error === "service-not-allowed"
        ? "Allow microphone access in your browser settings, then turn listening on."
        : "Speech recognition stopped. Check your microphone and connection.");
    };
    setStatus("Starting");
    listen();
    return () => {
      controller.abort();
      live.close();
      window.clearTimeout(wakeTimer);
      window.clearTimeout(restart);
      window.clearTimeout(previewTimer);
      audioDecision.current = null;
      recognition.onstart = recognition.onend = recognition.onresult = recognition.onerror = null;
      recognition.abort();
    };
  }, [decide, enabled, name, audible, voice, key, csrf, client, briefing, user.timezone]);

  return { enabled, status, error, answer, confirmationId, decide, saving, toggle };
}
