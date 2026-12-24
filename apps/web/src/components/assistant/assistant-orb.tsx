"use client";

import type { VoiceState } from "@planx/types";
import { cn } from "@/lib/utils";

const STATE_LABEL: Record<VoiceState, string> = {
  idle: "READY · TAP MIC",
  listening: "LISTENING",
  thinking: "THINKING",
  speaking: "SPEAKING",
};

const STATE_ACCENT: Record<VoiceState, string> = {
  idle: "var(--fg-muted)",
  listening: "#1878FF",
  thinking: "#BC35FF",
  speaking: "#FF00FF",
};

export function AssistantOrb({
  state,
  size = "md",
  className,
}: {
  state: VoiceState;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dim =
    size === "sm"
      ? "h-16 w-16"
      : size === "lg"
        ? "h-36 w-36"
        : "h-24 w-24";

  const accent = STATE_ACCENT[state];

  return (
    <div className={cn("inline-flex flex-col items-center gap-3", className)}>
      <div
        role="status"
        aria-live="polite"
        aria-label={`Assistant state: ${STATE_LABEL[state]}`}
        className={cn(
          "relative inline-flex items-center justify-center rounded-full border bg-[#0d0d0d]",
          dim,
        )}
        style={{
          borderColor: state === "idle" ? "rgba(255,255,255,0.22)" : accent,
        }}
      >
        {/* Idle breathing ring */}
        {state === "idle" ? (
          <>
            <span
              aria-hidden="true"
              className="absolute inset-2 rounded-full border border-white/25 motion-reduce:animate-none"
              style={{ animation: "planx-orb-breathe 3.6s ease-in-out infinite" }}
            />
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full bg-white/80"
            />
          </>
        ) : null}

        {/* Listening waveform */}
        {state === "listening" ? (
          <>
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-[#1878FF]/60 animate-ping motion-reduce:animate-none"
            />
            <span className="relative flex h-8 items-center gap-1" aria-hidden="true">
              {[0.5, 1, 0.72, 0.92, 0.48].map((h, i) => (
                <span
                  key={i}
                  className="w-[3px] rounded-full bg-[#1878FF] motion-reduce:animate-none"
                  style={{
                    height: `${Math.round(h * 100)}%`,
                    animation: `planx-bar 0.75s ease-in-out ${i * 110}ms infinite`,
                  }}
                />
              ))}
            </span>
          </>
        ) : null}

        {/* Thinking precision orbit */}
        {state === "thinking" ? (
          <>
            <span
              aria-hidden="true"
              className="absolute inset-2 rounded-full border border-dashed border-[#BC35FF]/70 motion-reduce:animate-none"
              style={{ animation: "planx-orb-orbit 4s linear infinite" }}
            >
              <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[#BC35FF]" />
            </span>
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-[#BC35FF]"
            />
          </>
        ) : null}

        {/* Speaking dual-tone pulse + waveform */}
        {state === "speaking" ? (
          <>
            <span
              aria-hidden="true"
              className="absolute inset-1.5 rounded-full border border-[#FF00FF]/60 motion-reduce:animate-none"
              style={{ animation: "planx-orb-breathe 1.1s ease-in-out infinite" }}
            />
            <span className="relative flex h-9 items-center gap-1" aria-hidden="true">
              {[0.4, 0.9, 1, 0.75, 0.55].map((h, i) => (
                <span
                  key={i}
                  className="w-[3px] rounded-full motion-reduce:animate-none"
                  style={{
                    height: `${Math.round(h * 100)}%`,
                    backgroundColor: i % 2 === 0 ? "#FF00FF" : "#1878FF",
                    animation: `planx-bar 0.65s ease-in-out ${i * 95}ms infinite`,
                  }}
                />
              ))}
            </span>
          </>
        ) : null}
      </div>

      <span
        className="font-mono text-[10px] font-medium uppercase tracking-[0.12em]"
        style={{ color: state === "idle" ? "var(--scene-muted)" : accent }}
      >
        [ {STATE_LABEL[state]} ]
      </span>
    </div>
  );
}
