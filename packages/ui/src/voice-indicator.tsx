import { cn } from "./cn";

export type VoiceIndicatorState = "idle" | "listening" | "thinking" | "speaking";

const VOICE_STATE_META: Record<
  VoiceIndicatorState,
  { label: string; borderClass: string; dotColor: string }
> = {
  idle: {
    label: "READY",
    borderClass: "border-[var(--border-subtle)]",
    dotColor: "var(--fg-muted)",
  },
  listening: {
    label: "LISTENING",
    borderClass: "border-[var(--accent-blue)]",
    dotColor: "var(--accent-blue)",
  },
  thinking: {
    label: "THINKING",
    borderClass: "border-[var(--accent-purple)]",
    dotColor: "var(--accent-purple)",
  },
  speaking: {
    label: "SPEAKING",
    borderClass: "border-[var(--accent-magenta)]",
    dotColor: "var(--accent-magenta)",
  },
};

export interface VoiceIndicatorProps {
  state: VoiceIndicatorState;
  compact?: boolean;
  className?: string;
}

export function VoiceIndicator({
  state,
  compact = false,
  className,
}: VoiceIndicatorProps) {
  const meta = VOICE_STATE_META[state];

  return (
    <span
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-2 rounded-[6px] border bg-[var(--bg-elevated)] font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--fg-primary)] transition-colors duration-[320ms] ease-[cubic-bezier(0.36,0.33,0,1)] motion-reduce:transition-none",
        compact ? "px-2 py-1" : "px-3 py-1.5",
        meta.borderClass,
        className,
      )}
    >
      {state === "speaking" ? (
        <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
          <span
            className="w-[2.5px] rounded-full bg-[var(--accent-magenta)] animate-[planx-bar_0.9s_ease-in-out_infinite] motion-reduce:animate-none"
            style={{ height: "55%", animationDelay: "0ms" }}
          />
          <span
            className="w-[2.5px] rounded-full bg-[var(--accent-blue)] animate-[planx-bar_0.9s_ease-in-out_infinite] motion-reduce:animate-none"
            style={{ height: "100%", animationDelay: "160ms" }}
          />
          <span
            className="w-[2.5px] rounded-full bg-[var(--accent-magenta)] animate-[planx-bar_0.9s_ease-in-out_infinite] motion-reduce:animate-none"
            style={{ height: "70%", animationDelay: "320ms" }}
          />
          <span
            className="w-[2.5px] rounded-full bg-[var(--accent-blue)] animate-[planx-bar_0.9s_ease-in-out_infinite] motion-reduce:animate-none"
            style={{ height: "45%", animationDelay: "480ms" }}
          />
        </span>
      ) : state === "thinking" ? (
        <span
          aria-hidden="true"
          className="inline-flex h-3 w-3 items-center justify-center rounded-full border-2 border-[var(--accent-purple)] border-t-transparent animate-spin motion-reduce:animate-none motion-reduce:border-t-[var(--accent-purple)]"
        />
      ) : state === "listening" ? (
        <span className="relative inline-flex h-3 w-3 items-center justify-center" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--accent-blue)] opacity-60 animate-ping motion-reduce:animate-none motion-reduce:opacity-30" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent-blue)]" />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="inline-block h-2 w-2 rounded-full"
          style={{ backgroundColor: meta.dotColor }}
        />
      )}
      <span>{meta.label}</span>
    </span>
  );
}
