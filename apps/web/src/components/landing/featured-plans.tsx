import type { AccentTone } from "@planx/types";
import { Badge, Button } from "@planx/ui";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { SAMPLE_PLANS } from "@/lib/mock/seed";

const TONE_MAP: Record<AccentTone, "blue" | "purple" | "orange" | "yellow" | "magenta"> = {
  blue: "blue",
  purple: "purple",
  orange: "orange",
  yellow: "yellow",
  magenta: "magenta",
};

export function FeaturedPlansSection() {
  return (
    <section
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
              Featured plans
            </p>
            <h2 className="mt-3 text-[clamp(2rem,4vw,3.5rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
              Start from a blueprint
            </h2>
          </div>
          <Link href="/signup">
            <Button variant="secondary" size="sm">
              Create custom goal
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>

      <div
        className="no-scrollbar mt-10 flex gap-5 overflow-x-auto px-5 pb-2 md:px-10"
      >
        {SAMPLE_PLANS.map((plan, index) => (
          <div
            key={plan.id}
            className="flex min-w-[300px] max-w-[380px] flex-1 shrink-0 flex-col justify-between rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 md:min-w-[340px]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                  0{index + 1} / PLAN
                </span>
                <Badge tone={TONE_MAP[plan.accent]}>{plan.durationLabel}</Badge>
              </div>
              <h3 className="mt-5 text-2xl font-bold uppercase tracking-[-0.03em]">
                {plan.title}
              </h3>
              <p className="mt-3 text-sm leading-[1.6] text-[var(--fg-secondary)]">
                {plan.tagline}
              </p>
            </div>

            <div className="mt-7 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                {plan.dailyCommitmentLabel}
              </span>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--fg-primary)] hover:text-[var(--accent-blue)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] rounded-[4px]"
              >
                Use track
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
