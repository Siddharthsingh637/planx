"use client";

import { Badge } from "@planx/ui";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      <div className="flex flex-col justify-between px-5 py-6 md:px-10 md:py-8 lg:col-span-7">
        <div className="flex items-center justify-between">
          <BrandMark />
          <ThemeToggle compact />
        </div>

        <main className="mx-auto my-12 w-full max-w-[440px]">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
            {eyebrow}
          </p>
          <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-[1.6] text-[var(--fg-secondary)]">
            {subtitle}
          </p>
          <div className="mt-8">{children}</div>
        </main>

        <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
          Mock authentication · UI preview only · No credentials sent
        </p>
      </div>

      <aside className="hidden flex-col justify-between border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 lg:col-span-5 lg:flex">
        <div className="flex items-center justify-between">
          <Badge tone="yellow">DEMO WORKSPACE</Badge>
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
            IST · ASIA/KOLKATA
          </span>
        </div>

        <div className="my-auto space-y-3 py-10">
          {[
            { day: "DAY 01", topic: "Prefix sums & bounds", mins: "45M", color: "var(--accent-blue)" },
            { day: "DAY 02", topic: "Two-pointer invariants", mins: "45M", color: "var(--accent-purple)" },
            { day: "DAY 03", topic: "Sliding window patterns", mins: "60M", color: "var(--accent-orange)" },
            { day: "DAY 04", topic: "Binary search answers", mins: "45M", color: "var(--accent-magenta)" },
          ].map((row) => (
            <div
              key={row.day}
              className="flex items-center justify-between rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="h-8 w-2 rounded-[4px]"
                  style={{ backgroundColor: row.color }}
                />
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                    {row.day}
                  </span>
                  <p className="text-sm font-medium">{row.topic}</p>
                </div>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[var(--fg-secondary)]">
                {row.mins}
              </span>
            </div>
          ))}
        </div>

        <p className="max-w-sm text-sm leading-[1.6] text-[var(--fg-secondary)]">
          Sign in to explore Today view, week/day calendar planning, rescheduling, and
          the browser Web Speech assistant against local mock data.
        </p>
      </aside>
    </div>
  );
}
