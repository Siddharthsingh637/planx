"use client";

import type { VoiceState } from "@planx/types";
import { Button, Input, VoiceIndicator } from "@planx/ui";
import {
  Mic,
  MicOff,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  Wrench,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  useAppSnapshot,
  useClearMessages,
  useSendAssistantMessage,
  useUpdateVoiceSettings,
} from "@/hooks/use-planx-data";
import { useSpeech } from "@/hooks/use-speech";
import { formatTimeInZone } from "@/lib/date";
import { useUIStore } from "@/stores/ui-store";

const QUICK_PROMPTS = [
  "What is my plan for today?",
  "Mark binary search done",
  "Move monotonic stack to tomorrow",
  "Explain sliding window",
];

export function AssistantConsole({ compact = false }: { compact?: boolean }) {
  const { data } = useAppSnapshot();
  const sendMessage = useSendAssistantMessage();
  const clearMessages = useClearMessages();
  const updateVoiceSettings = useUpdateVoiceSettings();
  const setVoiceState = useUIStore((state) => state.setVoiceState);

  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  const ttsEnabled = data?.voiceSettings.ttsEnabled ?? true;
  const speechRate = data?.voiceSettings.speechRate ?? 1;
  const selectedVoiceName = data?.voiceSettings.selectedVoiceName ?? null;
  const timezone = data?.user.timezone ?? "Asia/Kolkata";

  const handleSendRef = useRef<(text: string) => Promise<void>>(async () => {});

  const speech = useSpeech({
    rate: speechRate,
    voiceName: selectedVoiceName,
    onFinalTranscript: (transcript) => {
      void handleSendRef.current(transcript);
    },
  });

  const handleSend = useCallback(
    async (raw: string) => {
      const clean = raw.trim();
      if (!clean || sendMessage.isPending) return;
      setDraft("");
      speech.clearError();
      const { replyMessage } = await sendMessage.mutateAsync(clean);
      speech.speak(replyMessage.content, ttsEnabled);
    },
    [sendMessage, speech, ttsEnabled],
  );

  handleSendRef.current = handleSend;

  const derivedState: VoiceState = speech.isListening
    ? "listening"
    : sendMessage.isPending
      ? "thinking"
      : speech.isSpeaking
        ? "speaking"
        : "idle";

  useEffect(() => {
    setVoiceState(derivedState);
  }, [derivedState, setVoiceState]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages.length, sendMessage.isPending]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSend(draft);
  };

  const toggleMic = () => {
    if (speech.isListening) {
      speech.stopListening();
    } else {
      speech.startListening();
    }
  };

  const toggleTts = () => {
    if (ttsEnabled && speech.isSpeaking) {
      speech.stopSpeaking();
    }
    updateVoiceSettings.mutate({ ttsEnabled: !ttsEnabled });
  };

  const messages = data?.messages ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Status & Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 md:px-5">
        <div className="flex items-center gap-2.5">
          <VoiceIndicator state={derivedState} compact={compact} />
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)] sm:inline">
            Tap mic to speak · Not always listening
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTts}
            aria-label={ttsEnabled ? "Mute spoken replies" : "Enable spoken replies"}
            title={ttsEnabled ? "Spoken replies on" : "Spoken replies muted"}
            className="h-8 px-2.5"
          >
            {ttsEnabled ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[var(--fg-muted)]" aria-hidden="true" />
            )}
            {!compact ? <span>{ttsEnabled ? "TTS On" : "TTS Off"}</span> : null}
          </Button>

          {speech.isSpeaking || speech.isListening ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                speech.stopListening();
                speech.stopSpeaking();
              }}
              aria-label="Stop listening or speaking"
              className="h-8 px-2.5 border-[var(--accent-orange)] text-[var(--accent-orange)]"
            >
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
              Stop
            </Button>
          ) : null}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => clearMessages.mutate()}
            aria-label="Clear conversation"
            className="h-8 w-8 px-0"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Transcript */}
      <div
        className="flex-1 space-y-4 overflow-y-auto px-4 py-5 md:px-5"
        aria-live="polite"
        aria-label="Assistant transcript"
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-[13.5px] px-4 py-3 text-sm leading-[1.6] ${
                  isUser
                    ? "rounded-br-[4px] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                    : "rounded-bl-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-primary)]"
                }`}
              >
                {msg.content}
              </div>

              {msg.toolEvents && msg.toolEvents.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {msg.toolEvents.map((ev, idx) => (
                    <span
                      key={`${ev.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--accent-purple)]/35 bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[10px] text-[var(--fg-secondary)]"
                    >
                      <Wrench
                        className="h-3 w-3 shrink-0 text-[var(--accent-purple)]"
                        aria-hidden="true"
                      />
                      <span>{ev.name}: {ev.summary}</span>
                    </span>
                  ))}
                </div>
              ) : null}

              <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                {formatTimeInZone(msg.createdAt, timezone)}
              </span>
            </div>
          );
        })}

        {speech.isListening ? (
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-[13.5px] border border-dashed border-[var(--accent-blue)] bg-[var(--bg-elevated)] px-4 py-3 font-mono text-xs text-[var(--fg-secondary)]">
              {speech.interimTranscript || "Listening… speak now or tap Stop."}
            </div>
          </div>
        ) : null}

        {sendMessage.isPending ? (
          <div className="flex justify-start">
            <div className="rounded-[13.5px] border border-[var(--accent-purple)]/40 bg-[var(--bg-elevated)] px-4 py-3 font-mono text-xs text-[var(--fg-secondary)]">
              Checking your mock plan…
            </div>
          </div>
        ) : null}

        <div ref={endRef} />
      </div>

      {/* Notices / Fallbacks */}
      {speech.errorMessage ? (
        <div
          role="alert"
          className="mx-4 mb-2 rounded-[6px] border border-[var(--accent-orange)]/40 bg-[var(--accent-orange)]/10 px-3 py-2 font-mono text-[11px] text-[var(--fg-primary)] md:mx-5"
        >
          {speech.errorMessage}
        </div>
      ) : !speech.sttSupported ? (
        <div className="mx-4 mb-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)] md:mx-5">
          Browser speech recognition unavailable — text input is active.
        </div>
      ) : null}

      {/* Quick Prompts */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2.5 md:px-5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => void handleSend(prompt)}
            disabled={sendMessage.isPending}
            className="shrink-0 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 border-t border-[var(--border-subtle)] p-3 md:p-4"
      >
        <Button
          type="button"
          variant={speech.isListening ? "accent" : "secondary"}
          size="md"
          onClick={toggleMic}
          aria-label={speech.isListening ? "Stop voice input" : "Start voice input"}
          aria-pressed={speech.isListening}
          className="h-11 w-11 shrink-0 px-0"
        >
          {speech.isListening ? (
            <MicOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Mic className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>

        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask: What is my plan for today?"
          aria-label="Message PlanX assistant"
          className="flex-1"
        />

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={!draft.trim() || sendMessage.isPending}
          aria-label="Send message"
          className="h-11 shrink-0 px-4"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Send</span>
        </Button>
      </form>
    </div>
  );
}
