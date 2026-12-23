import { Badge } from "@planx/ui";
import {
  CalendarClock,
  Layers,
  Laptop,
  LineChart,
  Mic,
  Sparkles,
} from "lucide-react";

const FEATURES = [
  {
    icon: Sparkles,
    badge: "CORE",
    badgeTone: "blue" as const,
    title: "AI day-wise plans",
    description:
      "Structured JSON validated with Pydantic. Calendar dates and rest days are assigned deterministically in backend code.",
  },
  {
    icon: Layers,
    badge: "ORIGINAL",
    badgeTone: "purple" as const,
    title: "Curated DSA tracks",
    description:
      "Organized around PlanX's own topic sequence — never scraped or copied from paid or copyrighted sheets.",
  },
  {
    icon: Mic,
    badge: "WEB SPEECH",
    badgeTone: "magenta" as const,
    title: "Voice & text assistant",
    description:
      "Check today's plan, mark tasks done, or reschedule by voice or text using explicit user-scoped tools.",
  },
  {
    icon: CalendarClock,
    badge: "FLEXIBLE",
    badgeTone: "orange" as const,
    title: "One-line rescheduling",
    description:
      "Miss a day without losing momentum. Shift individual sessions or push pending work forward cleanly.",
  },
  {
    icon: LineChart,
    badge: "ACCURATE",
    badgeTone: "yellow" as const,
    title: "Deterministic progress",
    description:
      "Streaks, completion percentages, and daily minutes are computed in code in your local timezone (default Asia/Kolkata).",
  },
  {
    icon: Laptop,
    badge: "COMING SOON",
    badgeTone: "outline" as const,
    title: "Desktop agent (\"Hey PlanX\")",
    description:
      "Phase 2 Electron wrapper around the same PlanX web app and assistant tools, adding an optional wake word later.",
  },
];

export function FeaturesGridSection() {
  return (
    <section
      id="features"
      className="mx-auto max-w-[1280px] px-5 py-20 md:px-10 md:py-28"
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
        Capabilities
      </p>
      <h2 className="mt-3 max-w-2xl text-[clamp(2rem,4vw,3.5rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
        Everything needed to finish what you start
      </h2>

      <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feat) => {
          const Icon = feat.icon;
          const isComingSoon = feat.badge === "COMING SOON";
          return (
            <article
              key={feat.title}
              data-reveal="card"
              className={`rounded-[13.5px] border p-6 transition-colors duration-[480ms] ease-[cubic-bezier(0.36,0.33,0,1)] motion-reduce:transition-none ${
                isComingSoon
                  ? "border-dashed border-[var(--border-strong)]/40 bg-[var(--bg-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <Badge tone={feat.badgeTone}>{feat.badge}</Badge>
              </div>
              <h3 className="mt-5 text-lg font-semibold tracking-[-0.015em]">
                {feat.title}
              </h3>
              <p className="mt-2.5 text-sm leading-[1.6] text-[var(--fg-secondary)]">
                {feat.description}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
