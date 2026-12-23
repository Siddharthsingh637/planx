"use client";

import { Badge, Button } from "@planx/ui";
import { ArrowRight, Check, Mic } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const HERO_DAYS = [
  {
    day: "DAY 01",
    date: "MON",
    title: "Prefix sums & complexity bounds",
    minutes: "60M",
    accent: "var(--accent-blue)",
  },
  {
    day: "DAY 02",
    date: "TUE",
    title: "Two-pointer invariants",
    minutes: "75M",
    accent: "var(--accent-purple)",
  },
  {
    day: "DAY 03",
    date: "WED",
    title: "Sliding window patterns",
    minutes: "90M",
    accent: "var(--accent-orange)",
  },
  {
    day: "DAY 04",
    date: "THU",
    title: "Binary search on answers",
    minutes: "75M",
    accent: "var(--accent-magenta)",
  },
  {
    day: "DAY 05",
    date: "FRI",
    title: "Monotonic stack dry runs",
    minutes: "60M",
    accent: "var(--accent-yellow)",
  },
];

function HeroDayCardsVisual() {
  const [filledCount, setFilledCount] = useState(5);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setFilledCount(5);
      return;
    }

    setFilledCount(2);
    const id = window.setInterval(() => {
      setFilledCount((prev) => (prev >= HERO_DAYS.length ? 1 : prev + 1));
    }, 1500);
    return () => window.clearInterval(id);
  }, []);

  const progressPct = Math.round((filledCount / HERO_DAYS.length) * 100);

  return (
    <div
      className="relative rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:p-6"
      aria-label="Animated preview of daily study plan cards filling up"
    >
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-blue)]"
          />
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--fg-secondary)]">
            DSA TRACK / WEEK 01
          </span>
        </div>
        <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--fg-primary)]">
          {filledCount}/{HERO_DAYS.length} SCHEDULED
        </span>
      </div>

      <div className="space-y-2.5">
        {HERO_DAYS.map((item, idx) => {
          const active = idx < filledCount;
          const isCurrent = idx === filledCount - 1;
          return (
            <div
              key={item.day}
              className="flex items-center justify-between gap-3 rounded-[6px] border bg-[var(--bg-elevated)] px-3.5 py-3 transition-[border-color,opacity,transform] duration-[640ms] ease-[cubic-bezier(0.36,0.33,0,1)] motion-reduce:transition-none"
              style={{
                borderColor: isCurrent ? item.accent : "var(--border-subtle)",
                opacity: active ? 1 : 0.42,
                transform: active ? "translateX(0px)" : "translateX(6px)",
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border transition-colors duration-[480ms] ease-[cubic-bezier(0.36,0.33,0,1)] motion-reduce:transition-none"
                  style={{
                    backgroundColor: active ? item.accent : "transparent",
                    borderColor: active ? item.accent : "var(--border-subtle)",
                    color: item.accent === "var(--accent-yellow)" ? "#000000" : "#ffffff",
                  }}
                >
                  {active ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : null}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                    <span>{item.day}</span>
                    <span>·</span>
                    <span>{item.date}</span>
                  </div>
                  <p className="truncate text-sm font-medium text-[var(--fg-primary)]">
                    {item.title}
                  </p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--fg-secondary)]">
                {item.minutes}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
          <span>Schedule balance</span>
          <span className="tabular-nums text-[var(--fg-primary)]">{progressPct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-[6px] bg-[var(--border-subtle)]">
          <div
            className="h-full rounded-[6px] bg-[var(--fg-primary)] transition-[width] duration-[640ms] ease-[cubic-bezier(0.36,0.33,0,1)] motion-reduce:transition-none"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function HeroSection() {
  return (
    <section className="mx-auto max-w-[1280px] px-5 pt-14 pb-20 md:px-10 md:pt-24 md:pb-28">
      <div className="grid grid-cols-1 items-end gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7" data-reveal="hero">
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <Badge tone="yellow">AI STUDY & GOAL PLANNER</Badge>
            <Badge tone="neutral">IST · ASIA/KOLKATA DEFAULT</Badge>
          </div>

          <h1 className="text-[clamp(2.9rem,7.2vw,6.2rem)] font-bold uppercase leading-[0.89] tracking-[-0.045em] text-[var(--fg-primary)]">
            Plan your next chapter with AI.
          </h1>

          <p className="mt-7 max-w-[54ch] text-base leading-[1.6] text-[var(--fg-secondary)] md:text-lg">
            Turn any goal — DSA, web engineering, or exam prep — into a clean day-wise
            schedule. Dates are calculated in code, tasks reschedule cleanly, and your
            voice assistant keeps today in focus.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/signup">
              <Button variant="primary" size="lg">
                Start free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <a href="#voice">
              <Button variant="secondary" size="lg">
                <Mic className="h-4 w-4" aria-hidden="true" />
                See voice demo
              </Button>
            </a>
          </div>

          <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
            Web Speech API voice · Listens only when you tap the mic
          </p>
        </div>

        <div className="lg:col-span-5" data-reveal="hero">
          <HeroDayCardsVisual />
        </div>
      </div>
    </section>
  );
}
