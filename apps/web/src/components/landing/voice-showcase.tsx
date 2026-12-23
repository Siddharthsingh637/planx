"use client";

import type { VoiceState } from "@planx/types";
import { Badge, Button, VoiceIndicator } from "@planx/ui";
import { Mic, Play, RotateCcw, Wrench } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface DemoFrame {
  state: VoiceState;
  userText: string;
  toolLine: string | null;
  assistantText: string | null;
  showTasks: boolean;
}

const DEMO_FRAMES: DemoFrame[] = [
  {
    state: "idle",
    userText: "",
    toolLine: null,
    assistantText: "Tap \"Run scripted demo\" to preview the PlanX voice turn.",
    showTasks: false,
  },
  {
    state: "listening",
    userText: "What's my plan for today?",
    toolLine: null,
    assistantText: null,
    showTasks: false,
  },
  {
    state: "thinking",
    userText: "What's my plan for today?",
    toolLine: "get_today_plan(target_date: \"Asia/Kolkata\")",
    assistantText: null,
    showTasks: false,
  },
  {
    state: "speaking",
    userText: "What's my plan for today?",
    toolLine: "get_today_plan → 3 tasks (1 done, 2 pending)",
    assistantText:
      "You have 3 tasks scheduled today totaling 2 hours. Sliding window is done. Up next: Binary search on monotonic answers (45m) and Monotonic stack dry runs (30m).",
    showTasks: true,
  },
];

export function VoiceShowcaseSection() {
  const [step, setStep] = useState(3);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const runDemo = () => {
    clearTimers();
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setStep(3);
      return;
    }

    setStep(1);
    timersRef.current.push(
      window.setTimeout(() => setStep(2), 1150),
      window.setTimeout(() => setStep(3), 2400),
    );
  };

  const frame = DEMO_FRAMES[step] ?? DEMO_FRAMES[0]!;

  return (
    <section id="voice" className="mx-auto max-w-[1280px] px-5 py-20 md:px-10 md:py-28">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Badge tone="blue">Voice assistant preview</Badge>
          <h2 className="mt-5 text-[clamp(2rem,4vw,3.5rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
            Ask out loud. Update in seconds.
          </h2>
          <p className="mt-5 text-base leading-[1.6] text-[var(--fg-secondary)]">
            MVP runs on the browser Web Speech API with zero paid voice services and a
            full text fallback. It only listens after you tap the microphone — never in
            the background.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="primary" size="md" onClick={runDemo}>
              {step === 3 ? (
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Run scripted demo
            </Button>
            <Link href="/signup">
              <Button variant="secondary" size="md">
                Open assistant
              </Button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {(["idle", "listening", "thinking", "speaking"] as VoiceState[]).map((s, idx) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  clearTimers();
                  setStep(idx);
                }}
                className={`rounded-[6px] border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                  frame.state === s
                    ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                    : "border-[var(--border-subtle)] bg-transparent text-[var(--fg-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7" data-reveal="card">
          <div className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-5">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                >
                  <Mic className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.1em]">
                    PlanX Assistant
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                    Scripted preview · Manual mic trigger
                  </p>
                </div>
              </div>
              <VoiceIndicator state={frame.state} />
            </div>

            <div className="mt-6 space-y-4" aria-live="polite">
              {frame.userText ? (
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-[13.5px] rounded-br-[4px] bg-[var(--fg-primary)] px-4 py-3 text-sm text-[var(--bg-primary)]">
                    {frame.userText}
                  </div>
                </div>
              ) : null}

              {frame.toolLine ? (
                <div className="inline-flex items-center gap-2 rounded-[6px] border border-[var(--accent-purple)]/40 bg-[var(--bg-elevated)] px-3 py-1.5 font-mono text-[11px] text-[var(--fg-secondary)]">
                  <Wrench
                    className="h-3 w-3 shrink-0 text-[var(--accent-purple)]"
                    aria-hidden="true"
                  />
                  <span>{frame.toolLine}</span>
                </div>
              ) : null}

              {frame.assistantText ? (
                <div className="max-w-[92%] rounded-[13.5px] rounded-bl-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3.5 text-sm leading-[1.6] text-[var(--fg-primary)]">
                  {frame.assistantText}
                </div>
              ) : (
                <div className="rounded-[13.5px] border border-dashed border-[var(--border-subtle)] px-4 py-3.5 font-mono text-xs text-[var(--fg-muted)]">
                  {frame.state === "listening"
                    ? "Transcribing speech locally in your browser…"
                    : "Calling user-scoped tool to fetch today's tasks…"}
                </div>
              )}

              {frame.showTasks ? (
                <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2">
                  <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent-blue)]">
                      Pending · 45M
                    </p>
                    <p className="mt-1 text-xs font-medium">
                      Binary search on monotonic answers
                    </p>
                  </div>
                  <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent-orange)]">
                      Pending · 30M
                    </p>
                    <p className="mt-1 text-xs font-medium">Monotonic stack dry runs</p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
