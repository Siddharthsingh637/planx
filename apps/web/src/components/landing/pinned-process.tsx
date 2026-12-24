"use client";

import type { VoiceState } from "@planx/types";
import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AssistantOrb } from "@/components/assistant/assistant-orb";
import { MagneticButton } from "@/components/ui/magnetic-button";

interface StepItem {
  index: string;
  title: string;
  description: string;
  capabilities: string[];
  accent: string;
  href: string;
}

const PROCESS_STEPS: StepItem[] = [
  {
    index: "01",
    title: "GOAL",
    description:
      "Define what you are learning, how many days you have, your daily study minutes, and the rest days you want protected.",
    capabilities: [
      "GOAL CATEGORY: DSA / WEB DEV / EXAM / CUSTOM",
      "EXPLICIT DAILY TIME BUDGET",
      "REST WEEKDAYS RESPECTED AUTOMATICALLY",
      "ORIGINAL CURATED DSA TOPIC CATALOG",
    ],
    accent: "#1878FF",
    href: "/onboarding",
  },
  {
    index: "02",
    title: "PLAN",
    description:
      "AI proposes structured study content validated with Pydantic. Backend code assigns exact calendar dates and order in your timezone.",
    capabilities: [
      "SCHEMA-VALIDATED JSON GENERATION",
      "SINGLE RETRY THEN CLEAR ERROR",
      "NO LLM-INVENTED CALENDAR DATES",
      "ASIA/KOLKATA DEFAULT DAY BOUNDARY",
    ],
    accent: "#BC35FF",
    href: "/plan",
  },
  {
    index: "03",
    title: "TALK",
    description:
      "Tap the mic or type to ask what is scheduled today, mark tasks done, or shift sessions to tomorrow using typed user-scoped tools.",
    capabilities: [
      "BROWSER WEB SPEECH API (FREE MVP)",
      "MANUAL MIC TRIGGER — NEVER ALWAYS ON",
      "GET_TODAY_PLAN · MARK_DONE · RESCHEDULE",
      "DESKTOP AGENT (HEY PLANX): COMING SOON",
    ],
    accent: "#FF00FF",
    href: "/assistant",
  },
  {
    index: "04",
    title: "TRACK",
    description:
      "Open Today view for a sharp checklist, deterministic progress ring, streak calculation, and frictionless one-tap rescheduling.",
    capabilities: [
      "CODE-COMPUTED COMPLETION & STREAKS",
      "OVERDUE TASKS PULLED FORWARD CLEANLY",
      "DRAG TO REORDER & QUICK RESCHEDULE",
      "WEEK & DAY CALENDAR WITH DRAWER",
    ],
    accent: "#FF4200",
    href: "/dashboard",
  },
];

function StepMockup({ index }: { index: string }) {
  const [orbState, setOrbState] = useState<VoiceState>("speaking");

  if (index === "01") {
    return (
      <div className="flex h-full flex-col justify-between gap-6">
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-white/55">
          <span>[ NEW GOAL WIZARD ]</span>
          <span className="text-[#1878FF]">STEP 01 / 04</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "DSA 90D", active: true },
            { label: "WEB DEV", active: false },
            { label: "EXAM PREP", active: false },
            { label: "CUSTOM", active: false },
          ].map((item) => (
            <div
              key={item.label}
              className={`rounded-[6px] border p-4 font-mono text-xs uppercase tracking-[0.08em] ${
                item.active
                  ? "border-[#1878FF] bg-[#1878FF]/15 text-white"
                  : "border-white/15 bg-white/5 text-white/60"
              }`}
            >
              {item.label}
            </div>
          ))}
        </div>
        <div className="space-y-2 rounded-[6px] border border-white/12 bg-white/5 p-4 font-mono text-[11px] text-white/75">
          <div className="flex justify-between">
            <span>DAILY BUDGET</span>
            <span className="text-white tabular-nums">90 MIN</span>
          </div>
          <div className="flex justify-between">
            <span>REST DAY</span>
            <span className="text-[#FFF000]">SUNDAY</span>
          </div>
        </div>
      </div>
    );
  }

  if (index === "02") {
    return (
      <div className="flex h-full flex-col justify-between gap-5">
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-white/55">
          <span>[ PYDANTIC VALIDATED ]</span>
          <span className="text-[#BC35FF]">OK · DATES IN CODE</span>
        </div>
        <div className="space-y-2.5">
          {[
            { d: "DAY 01", t: "Prefix sums & bounds", dt: "24 DEC", m: "45M" },
            { d: "DAY 02", t: "Two-pointer invariants", dt: "25 DEC", m: "45M" },
            { d: "DAY 03", t: "Sliding window patterns", dt: "26 DEC", m: "60M" },
            { d: "DAY 04", t: "Binary search predicates", dt: "27 DEC", m: "50M" },
          ].map((r) => (
            <div
              key={r.d}
              className="flex items-center justify-between gap-3 rounded-[6px] border border-white/12 bg-white/5 px-3.5 py-3"
            >
              <div className="min-w-0">
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#BC35FF]">
                  {r.d} · {r.dt}
                </span>
                <p className="truncate text-sm font-medium text-white">{r.t}</p>
              </div>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-white/60">
                {r.m}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (index === "03") {
    return (
      <div className="flex h-full flex-col items-center justify-between gap-6 text-center">
        <div className="flex w-full items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-white/55">
          <span>[ WEB SPEECH ]</span>
          <span className="text-[#FF00FF]">VOICE DEMO</span>
        </div>

        <AssistantOrb state={orbState} size="lg" />

        <div className="w-full space-y-2 text-left">
          <div className="rounded-[6px] border border-white/12 bg-white/5 px-3.5 py-2.5 font-mono text-[11px] text-white/80">
            YOU: &ldquo;What is my plan for today?&rdquo;
          </div>
          <div className="rounded-[6px] border border-[#FF00FF]/35 bg-[#FF00FF]/10 px-3.5 py-2.5 text-xs leading-[1.5] text-white">
            Today has 3 tasks (2h total). Sliding window is done. Up next: Binary search
            on monotonic answers (45m).
          </div>
          <div className="flex flex-wrap justify-center gap-1.5 pt-2">
            {(["idle", "listening", "thinking", "speaking"] as VoiceState[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setOrbState(s)}
                className={`rounded-[4px] border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] ${
                  orbState === s
                    ? "border-white bg-white text-black"
                    : "border-white/20 text-white/65 hover:border-white/50"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-white/55">
        <span>[ TODAY VIEW ]</span>
        <span className="text-[#FF4200]">STREAK · 4 DAYS</span>
      </div>
      <div className="flex items-center gap-6">
        <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0" aria-hidden="true">
          <circle cx="60" cy="60" r="48" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="10" />
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            stroke="#FF4200"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="301.59"
            strokeDashoffset="98"
            transform="rotate(-90 60 60)"
          />
          <text
            x="60"
            y="65"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="22"
            fontWeight="700"
            fontFamily="var(--font-geist-mono), monospace"
          >
            67%
          </text>
        </svg>
        <div className="space-y-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-white/75">
          <p className="text-white">2 OF 3 TASKS DONE</p>
          <p>90 MIN COMPLETED</p>
          <p className="text-[#FFF000]">30 MIN REMAINING</p>
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2.5 rounded-[6px] border border-white/12 bg-white/5 px-3.5 py-2.5">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] bg-[#1878FF] text-white">
            <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
          </span>
          <span className="text-xs text-white/55 line-through">Sliding window patterns</span>
        </div>
        <div className="flex items-center gap-2.5 rounded-[6px] border border-white/12 bg-white/5 px-3.5 py-2.5">
          <span className="inline-block h-4 w-4 rounded-[4px] border border-white/50" />
          <span className="text-xs text-white">Monotonic stack dry runs</span>
        </div>
      </div>
    </div>
  );
}

export function PinnedProcessSection() {
  return (
    <section
      id="process"
      aria-labelledby="process-label"
      className="px-[var(--nav-edge)] py-[var(--content-section-gap)]"
    >
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <p
          id="process-label"
          className="font-mono text-[12px] uppercase tracking-[0.06em] text-[var(--scene-muted)]"
        >
          [ HOW IT WORKS · 01–04 ]
        </p>
        <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--scene-muted)]">
          SCROLL TO STEP THROUGH
        </p>
      </div>

      {/* Reference-exact 3-column sticky stacked card architecture */}
      <div className="space-y-6 lg:space-y-10">
        {PROCESS_STEPS.map((step, idx) => (
          <article
            key={step.index}
            className="grid grid-cols-1 gap-8 rounded-[var(--radius-service)] border border-[var(--scene-border)] bg-[var(--scene-surface)] p-5 md:p-7 lg:sticky lg:grid-cols-[minmax(0,440fr)_minmax(0,400fr)_minmax(0,680fr)] lg:gap-10 lg:p-4 lg:pl-12 lg:min-h-[520px]"
            style={{
              top: `calc(88px + ${idx * 14}px)`,
              zIndex: idx + 1,
            }}
          >
            {/* Col 1: Huge step title */}
            <div className="flex flex-col justify-between lg:py-6">
              <span
                className="font-mono text-[12px] font-medium uppercase tracking-[0.1em]"
                style={{ color: step.accent }}
              >
                [ {step.index} ]
              </span>
              <h3 className="mt-6 font-sans text-[clamp(42px,5vw,76px)] font-bold uppercase leading-[0.88] tracking-[-0.045em] text-[var(--scene-ink)] lg:mt-auto">
                {step.title}
              </h3>
            </div>

            {/* Col 2: Copy + mono capability list + Explore CTA */}
            <div className="flex flex-col justify-between gap-8 lg:py-6">
              <p className="text-[17px] leading-[1.5] text-[var(--scene-ink)] md:text-[19px]">
                {step.description}
              </p>

              <div className="space-y-6">
                <ul className="space-y-2 border-t border-[var(--scene-border)] pt-4 font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--scene-muted)]">
                  {step.capabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-2">
                      <span style={{ color: step.accent }} aria-hidden="true">
                        —
                      </span>
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>

                <Link href={step.href} className="inline-flex">
                  <MagneticButton className="h-11 bg-[var(--scene-ink)] px-5 text-[var(--scene-bg)]">
                    Explore more
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </MagneticButton>
                </Link>
              </div>
            </div>

            {/* Col 3: Rounded dark UI mockup panel */}
            <div className="min-h-[340px] rounded-[var(--radius-service)] bg-[#0A0A0A] p-6 text-white md:p-8 lg:min-h-full">
              <StepMockup index={step.index} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
