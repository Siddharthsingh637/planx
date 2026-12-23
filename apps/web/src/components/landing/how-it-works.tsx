import { CalendarRange, CheckCircle2, Mic } from "lucide-react";

const STEPS = [
  {
    number: "01",
    label: "SET GOAL",
    title: "Define your target, pace, and rest days",
    body: "Pick DSA, Web Dev, Exam Prep, or a custom goal. Choose how many days you have, your daily minutes, and your current level.",
    accent: "var(--accent-blue)",
    icon: CalendarRange,
    preview: ["90 days · 90 min/day", "Rest day: Sunday", "Level: Intermediate"],
  },
  {
    number: "02",
    label: "GET DAILY PLAN",
    title: "Receive a structured day-by-day schedule",
    body: "AI generates focused study topics while code validates the schema and assigns exact calendar dates in your local timezone.",
    accent: "var(--accent-purple)",
    icon: CheckCircle2,
    preview: ["DAY 01 · Prefix sums", "DAY 02 · Two pointers", "DAY 03 · Sliding window"],
  },
  {
    number: "03",
    label: "TALK TO PLANX",
    title: "Check in, complete, or reschedule by voice",
    body: "Tap the mic or type naturally to ask what is scheduled today, mark tasks done, or move heavy sessions to tomorrow.",
    accent: "var(--accent-orange)",
    icon: Mic,
    preview: ["\"What's my plan today?\"", "\"Mark binary search done\"", "\"Move stack to tomorrow\""],
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
          How it works
        </p>
        <h2 className="mt-3 text-[clamp(2rem,4vw,3.5rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
          Three steps to steady progress
        </h2>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.number}
                data-reveal="card"
                className="flex flex-col justify-between rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 md:p-7"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="font-mono text-xs font-medium tracking-[0.1em]"
                      style={{ color: step.accent }}
                    >
                      {step.number} / {step.label}
                    </span>
                    <Icon
                      className="h-4 w-4 text-[var(--fg-secondary)]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold leading-[1.2] tracking-[-0.02em]">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-[1.6] text-[var(--fg-secondary)]">
                    {step.body}
                  </p>
                </div>

                <ul className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-4">
                  {step.preview.map((line) => (
                    <li
                      key={line}
                      className="rounded-[6px] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[11px] text-[var(--fg-primary)]"
                    >
                      {line}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
