"use client";

import type { PlanStatus } from "@planx/types";
import { Badge } from "@planx/ui";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { DashboardSkeleton, EmptyState, ErrorState } from "@/components/state-views";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { useAppSnapshot, useSetActivePlan } from "@/hooks/use-planx-data";
import { DEFAULT_TIMEZONE, getTodayDateString } from "@/lib/date";
import { getCurrentDayNumber, getRemainingDays } from "@/lib/roadmap-engine";

const ACCENT_MAP: Record<string, string> = {
  blue: "var(--accent-blue)",
  purple: "var(--accent-purple)",
  magenta: "var(--accent-magenta)",
  orange: "var(--accent-orange)",
  yellow: "var(--accent-yellow)",
};

export default function MyPlansPage() {
  const reduced = useReducedMotion();
  const { data, isLoading, isError, refetch } = useAppSnapshot();
  const setActivePlan = useSetActivePlan();
  const [filter, setFilter] = useState<"all" | PlanStatus>("all");

  const timezone = data?.user.timezone ?? DEFAULT_TIMEZONE;
  const today = getTodayDateString(timezone);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1220px] space-y-10 px-4 md:px-8">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
              [ ROADMAPS LIBRARY ]
            </p>
            <h1 className="mt-3 font-sans text-[clamp(2.4rem,6vw,4.8rem)] font-bold uppercase leading-[0.88] tracking-[-0.045em]">
              My Plans
            </h1>
          </div>

          <Link href="/studio">
            <MagneticButton className="h-11 bg-[var(--fg-primary)] px-5 text-[var(--bg-primary)]">
              <Plus className="h-4 w-4" aria-hidden="true" />
              New roadmap
            </MagneticButton>
          </Link>
        </header>

        {/* Status Filters */}
        <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4">
          {(["all", "active", "paused", "archived"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-[6px] border px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] transition-colors ${
                filter === status
                  ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                  : "border-[var(--border-subtle)] text-[var(--fg-muted)] hover:border-[var(--border-strong)]"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {isLoading ? (
          <DashboardSkeleton />
        ) : isError || !data ? (
          <ErrorState message="Could not load your plans." onRetry={() => void refetch()} />
        ) : (
          (() => {
            const visible =
              filter === "all"
                ? data.plans.filter((p) => p.status !== "archived")
                : data.plans.filter((p) => p.status === filter);

            if (visible.length === 0) {
              return (
                <EmptyState
                  title={filter === "all" ? "No roadmaps yet" : `No ${filter} roadmaps`}
                  description="Launch Planner Studio to build a custom N-day roadmap tailored to your hours and weak topics."
                  actionLabel="Create roadmap"
                  actionHref="/studio"
                />
              );
            }

            return (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {visible.map((plan, idx) => {
                  const pct = plan.completionPercent ?? 0;
                  const remaining = plan.remainingDays ?? getRemainingDays(plan, today);
                  const currentDay = plan.currentDayNumber ?? getCurrentDayNumber(plan, today);
                  const isActive = data.activePlanId === plan.id;

                  return (
                    <motion.article
                      key={plan.id}
                      initial={reduced ? false : { opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: reduced ? 0 : 0.36,
                        delay: reduced ? 0 : idx * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className={`flex flex-col justify-between rounded-[13.5px] border bg-[var(--bg-surface)] p-6 transition-colors ${
                        isActive ? "border-[var(--border-strong)]" : "border-[var(--border-subtle)]"
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge tone={plan.accent === "yellow" ? "yellow" : "blue"}>
                            {plan.track.replace("-", " ").toUpperCase()}
                          </Badge>
                          <span
                            className={`rounded-[5px] border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] ${
                              isActive
                                ? "border-[var(--accent-blue)] text-[var(--accent-blue)]"
                                : "border-[var(--border-subtle)] text-[var(--fg-muted)]"
                            }`}
                          >
                            {isActive ? "ACTIVE" : plan.status.toUpperCase()}
                          </span>
                        </div>

                        <h2 className="mt-4 font-sans text-xl font-bold tracking-[-0.025em]">
                          {plan.title}
                        </h2>
                        <p className="mt-1.5 line-clamp-2 text-sm text-[var(--fg-secondary)]">
                          {plan.description}
                        </p>

                        {/* Progress bar */}
                        <div className="mt-6">
                          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em]">
                            <span className="text-[var(--fg-muted)]">
                              DAY {currentDay} / {plan.durationDays}
                            </span>
                            <span className="tabular-nums text-[var(--fg-primary)]">{pct}%</span>
                          </div>
                          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                            <motion.div
                              initial={reduced ? false : { scaleX: 0 }}
                              animate={{ scaleX: pct / 100 }}
                              transition={{ duration: reduced ? 0 : 0.64, ease: [0.36, 0.33, 0, 1] }}
                              style={{
                                transformOrigin: "left center",
                                backgroundColor: ACCENT_MAP[plan.accent] ?? "var(--accent-blue)",
                              }}
                              className="h-full w-full"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                          {remaining} days left
                        </span>
                        <div className="flex items-center gap-3">
                          {!isActive && plan.status !== "archived" ? (
                            <button
                              type="button"
                              onClick={() => setActivePlan.mutate(plan.id)}
                              className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                            >
                              Set active
                            </button>
                          ) : null}
                          <Link
                            href={`/plans/${plan.id}`}
                            className="px-link-sweep inline-flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--fg-primary)]"
                          >
                            Open
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            );
          })()
        )}
      </div>
    </AppShell>
  );
}
