"use client";

import type { VoiceConfirmationAction, VoiceState } from "@planx/types";
import { Input } from "@planx/ui";
import {
  ArrowRight,
  Check,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { AssistantOrb } from "@/components/assistant/assistant-orb";
import { MagneticButton } from "@/components/ui/magnetic-button";
import {
  useAppSnapshot,
  useAssistantMessages,
  useClearMessages,
  useResolveConfirmation,
  useSendAssistantMessage,
  useUpdateVoiceSettings,
} from "@/hooks/use-planx-data";
import { useLiveVoice } from "@/hooks/use-live-voice";
import { useGoogleSignIn } from "@/hooks/use-session";
import { useSpeech } from "@/hooks/use-speech";
import { formatTimeInZone } from "@/lib/date";
import { useUIStore } from "@/stores/ui-store";

const QUICK_PROMPTS = [
  "What is my plan for today?",
  "Show my progress",
  "Mark binary search done",
  "Move monotonic stack to tomorrow",
  "Make it harder",
  "Create a 60 day DSA plan",
];

function StreamingText({
  text,
  animate,
}: {
  text: string;
  animate: boolean;
}) {
  const [visibleWords, setVisibleWords] = useState(animate ? 0 : Number.MAX_SAFE_INTEGER);

  useEffect(() => {
    if (!animate) {
      setVisibleWords(Number.MAX_SAFE_INTEGER);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setVisibleWords(Number.MAX_SAFE_INTEGER);
      return;
    }

    const total = text.split(/\s+/).length;
    setVisibleWords(1);
    const id = window.setInterval(() => {
      setVisibleWords((prev) => {
        if (prev >= total) {
          window.clearInterval(id);
          return total;
        }
        return prev + 1;
      });
    }, 20);
    return () => window.clearInterval(id);
  }, [text, animate]);

  if (visibleWords >= 9999) return <>{text}</>;
  return <>{text.split(/\s+/).slice(0, visibleWords).join(" ")}</>;
}

function ConfirmationCard({
  action,
  messageId,
  onConfirm,
  onDismiss,
  pending,
}: {
  action: VoiceConfirmationAction;
  messageId: string;
  onConfirm: (messageId: string, action: VoiceConfirmationAction) => void;
  onDismiss: (messageId: string) => void;
  pending: boolean;
}) {
  const isPending = action.status === "pending";

  return (
    <div
      role="region"
      aria-label={`Confirmation required: ${action.title}`}
      className="mt-2.5 w-full max-w-[92%] rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-[5px] bg-[var(--accent-yellow)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-black">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          {isPending
            ? "CONFIRMATION REQUIRED"
            : action.status === "confirmed"
              ? "SAVED"
              : "DISMISSED"}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
          {action.kind.replace(/_/g, " ")}
        </span>
      </div>

      <p className="mt-2.5 text-sm font-semibold">{action.title}</p>
      <p className="mt-0.5 text-xs text-[var(--fg-secondary)]">{action.summary}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[10px]">
        <span className="text-[var(--fg-muted)]">{action.beforeLabel}</span>
        <ArrowRight className="h-3 w-3 shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />
        <span className="font-medium text-[var(--accent-blue)]">{action.afterLabel}</span>
      </div>

      {isPending ? (
        <div className="mt-3.5 flex flex-wrap gap-2">
          <MagneticButton
            disabled={pending}
            onClick={() => onConfirm(messageId, action)}
            className="h-9 bg-[var(--fg-primary)] px-3.5 text-[10px] text-[var(--bg-primary)]"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {action.kind === "create_plan_draft" ? "Open Studio Draft" : "Confirm & Save"}
          </MagneticButton>
          <MagneticButton
            disabled={pending}
            onClick={() => onDismiss(messageId)}
            className="h-9 border border-[var(--border-subtle)] bg-transparent px-3 text-[10px] text-[var(--fg-secondary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Dismiss
          </MagneticButton>
        </div>
      ) : null}
    </div>
  );
}

export function AssistantConsole({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { data } = useAppSnapshot();
  const history = useAssistantMessages();
  const live = useLiveVoice();
  const providers = useGoogleSignIn();
  const liveAvailable = providers.data?.live === true;
  const sendMessage = useSendAssistantMessage();
  const resolveConfirmation = useResolveConfirmation();
  const clearMessages = useClearMessages();
  const updateVoiceSettings = useUpdateVoiceSettings();

  const setVoiceState = useUIStore((state) => state.setVoiceState);
  const voiceAutoListen = useUIStore((state) => state.voiceAutoListen);
  const clearVoiceAutoListen = useUIStore((state) => state.clearVoiceAutoListen);
  const setAssistantOpen = useUIStore((state) => state.setAssistantOpen);
  const setStudioPrefill = useUIStore((state) => state.setStudioPrefill);

  const [draft, setDraft] = useState("");
  const [latestStreamId, setLatestStreamId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const ttsEnabled = data?.voiceSettings.ttsEnabled ?? true;
  const speechRate = data?.voiceSettings.speechRate ?? 1;
  const selectedVoiceName = data?.voiceSettings.selectedVoiceName ?? null;
  const timezone = data?.user.timezone ?? "Asia/Kolkata";

  const speech = useSpeech({ rate: speechRate, voiceName: selectedVoiceName, onFinalTranscript: () => {} });

  useEffect(() => {
    if (!voiceAutoListen || !providers.data) return;
    clearVoiceAutoListen();
    if (liveAvailable) void live.start();
  }, [voiceAutoListen, clearVoiceAutoListen, liveAvailable, live.start, providers.data]);

  const handleSend = useCallback(
    async (raw: string) => {
      const clean = raw.trim();
      if (!clean || sendMessage.isPending) return;
      setDraft("");
      speech.clearError();
      try {
        const { replyMessage } = await sendMessage.mutateAsync(clean);
        setLatestStreamId(replyMessage.id);
        speech.speak(replyMessage.spokenSummary ?? replyMessage.content, ttsEnabled);
      } catch {
        setDraft((current) => current || clean);
      }
    },
    [sendMessage, speech, ttsEnabled],
  );

  const derivedState: VoiceState = live.isActive ? live.state : sendMessage.isPending
    ? "thinking" : speech.isSpeaking ? "speaking" : "idle";

  useEffect(() => {
    setVoiceState(derivedState);
  }, [derivedState, setVoiceState]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history.data?.length, sendMessage.isPending]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSend(draft);
  };

  const toggleMic = () => {
    if (live.isActive) live.stop();
    else if (liveAvailable) void live.start();
  };

  const toggleTts = () => {
    if (ttsEnabled && speech.isSpeaking) {
      speech.stopSpeaking();
    }
    updateVoiceSettings.mutate({ ttsEnabled: !ttsEnabled });
  };

  const handleConfirmAction = async (
    messageId: string,
    action: VoiceConfirmationAction,
  ) => {
    try {
      await resolveConfirmation.mutateAsync({ messageId, decision: "confirmed" });
    } catch {
      return;
    }
    if (action.kind === "create_plan_draft") {
      setStudioPrefill(action.draft);
      setAssistantOpen(false);
      router.push("/studio");
    }
  };

  const handleDismissAction = (messageId: string) => {
    resolveConfirmation.mutate({ messageId, decision: "dismissed" });
  };

  const messages = history.data ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      {sendMessage.error || resolveConfirmation.error || clearMessages.error || history.error ? (
        <p role="alert" className="p-3 text-sm text-[var(--accent-orange)]">
          {(sendMessage.error ?? resolveConfirmation.error ?? clearMessages.error ?? history.error)?.message}
        </p>
      ) : null}
      {/* Dark architectural Orb Header */}
      <div
        className={`flex items-center justify-between gap-4 border-b border-white/10 bg-[#0A0A0A] text-white ${
          compact ? "px-4 py-4" : "px-6 py-6 md:py-7"
        }`}
      >
        <div className="flex items-center gap-5">
          <AssistantOrb state={derivedState} size={compact ? "sm" : "md"} />
          <div className="hidden sm:block">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50">
              [ EXPLICIT MIC · HITL SAFETY ]
            </p>
            <p className="mt-1 text-sm font-medium text-white">
              Never always listening. Every edit asks first.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTts}
            aria-label={ttsEnabled ? "Mute spoken replies" : "Enable spoken replies"}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-white/20 px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white/85 hover:bg-white/10"
          >
            {ttsEnabled ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-white/50" aria-hidden="true" />
            )}
            {!compact ? <span>{ttsEnabled ? "TTS ON" : "MUTED"}</span> : null}
          </button>

          {speech.isSpeaking || live.isActive ? (
            <button
              type="button"
              onClick={() => {
                live.stop();
                speech.stopSpeaking();
              }}
              aria-label="Stop listening or speaking"
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#FF4200] bg-[#FF4200]/15 px-3 font-mono text-[10px] uppercase tracking-[0.08em] text-[#FF4200]"
            >
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
              Stop
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => clearMessages.mutate()}
            aria-label="Clear conversation"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-white/15 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Transcript */}
      <div
        className="flex-1 space-y-4 overflow-y-auto px-4 py-5 md:px-6"
        aria-live="polite"
        aria-label="Voice agent transcript"
      >
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[90%] rounded-[13.5px] px-4 py-3 text-sm leading-[1.6] md:text-[15px] ${
                  isUser
                    ? "rounded-br-[4px] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                    : "rounded-bl-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-primary)]"
                }`}
              >
                {!isUser ? (
                  <StreamingText
                    text={msg.content}
                    animate={msg.id === latestStreamId}
                  />
                ) : (
                  msg.content
                )}

                {!isUser && msg.richDetails && msg.richDetails.length > 0 ? (
                  <ul className="mt-2.5 space-y-1 border-t border-[var(--border-subtle)] pt-2 font-mono text-[11px] text-[var(--fg-secondary)]">
                    {msg.richDetails.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                ) : null}
              </div>

              {msg.toolEvents && msg.toolEvents.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {msg.toolEvents.map((ev, idx) => (
                    <span
                      key={`${ev.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#BC35FF]/40 bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[10px] text-[var(--fg-secondary)]"
                    >
                      <Wrench className="h-3 w-3 shrink-0 text-[#BC35FF]" aria-hidden="true" />
                      <span>
                        {ev.name}: {ev.summary}
                      </span>
                    </span>
                  ))}
                </div>
              ) : null}

              {msg.confirmation ? (
                <ConfirmationCard
                  action={msg.confirmation}
                  messageId={msg.id}
                  onConfirm={(id, act) => void handleConfirmAction(id, act)}
                  onDismiss={handleDismissAction}
                  pending={resolveConfirmation.isPending}
                />
              ) : null}

              <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                {formatTimeInZone(msg.createdAt, timezone)}
              </span>
            </div>
          );
        })}

        {live.isActive ? (
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-[13.5px] border border-dashed border-[#1878FF] bg-[var(--bg-elevated)] px-4 py-3 font-mono text-xs text-[var(--fg-secondary)]">
              {live.state === "thinking" ? "Connecting to live voice…" : "Live voice is active. Tap Stop to end the session."}
            </div>
          </div>
        ) : null}

        {sendMessage.isPending ? (
          <div className="flex justify-start">
            <div className="rounded-[13.5px] border border-[#BC35FF]/40 bg-[var(--bg-elevated)] px-4 py-3 font-mono text-xs text-[var(--fg-secondary)]">
              [ THINKING · SCOPING TOOL CALL ]
            </div>
          </div>
        ) : null}

        <div ref={endRef} />
      </div>

      {/* Notices */}
      {live.error ? (
        <div
          role="alert"
          className="mx-4 mb-2 rounded-[6px] border border-[#FF4200]/50 bg-[#FF4200]/10 px-3 py-2 font-mono text-[11px] text-[var(--fg-primary)] md:mx-6"
        >
          {live.error}
        </div>
      ) : !liveAvailable ? (
        <div className="mx-4 mb-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)] md:mx-6">
          Live voice is unavailable. You can continue in text.
        </div>
      ) : null}

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2 px-4 pb-2.5 md:px-6">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => void handleSend(prompt)}
            disabled={sendMessage.isPending}
            className="shrink-0 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg-primary)] disabled:opacity-50"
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
        <MagneticButton
          type="button"
          onClick={toggleMic}
          disabled={!liveAvailable}
          aria-label={live.isActive ? "Stop voice input" : "Start voice input"}
          aria-pressed={live.isActive}
          className={`h-11 w-11 shrink-0 px-0 ${
            live.isActive
              ? "bg-[#1878FF] text-white"
              : "border border-[var(--border-strong)] bg-transparent text-[var(--fg-primary)]"
          }`}
        >
          {live.isActive ? (
            <MicOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Mic className="h-4 w-4" aria-hidden="true" />
          )}
        </MagneticButton>

        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Say or type: What is my plan for today?"
          aria-label="Message PlanX voice agent"
          className="flex-1"
        />

        <MagneticButton
          type="submit"
          disabled={!draft.trim() || sendMessage.isPending}
          aria-label="Send message"
          className="h-11 shrink-0 bg-[var(--fg-primary)] px-4 text-[var(--bg-primary)]"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Send</span>
        </MagneticButton>
      </form>
    </div>
  );
}
