"use client";

import type { TimelineChartPoint } from "@planx/types";
import { motion, useReducedMotion } from "framer-motion";
import { AppShell } from "@/components/app-shell";
import { DashboardSkeleton, EmptyState, ErrorState } from "@/components/state-views";
import { useAppSnapshot, useProgress } from "@/hooks/use-planx-data";
import { DEFAULT_TIMEZONE, formatDuration } from "@/lib/date";

function PlannedVsActualChart({ points }: { points: TimelineChartPoint[] }) {
  const reduced = useReducedMotion();
  if (points.length < 2) {
    return (
      <p className="py-12 text-center font-mono text-xs uppercase text-[var(--fg-muted)]">
        Not enough roadmap data points yet.
      </p>
    );
  }

  const width = 760;
  const height = 240;
  const padX = 44;
  const padY = 26;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const maxY = Math.max(
    1,
    ...points.map((p) => Math.max(p.plannedCumulative, p.actualCumulative)),
  );
  const maxDay = points[points.length - 1]!.dayNumber;
  const minDay = points[0]!.dayNumber;
  const daySpan = Math.max(1, maxDay - minDay);

  const toX = (d: number) => padX + ((d - minDay) / daySpan) * plotW;
  const toY = (v: number) => padY + plotH - (v / maxY) * plotH;

  const plannedPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(p.dayNumber).toFixed(1)},${toY(p.plannedCumulative).toFixed(1)}`)
    .join(" ");
  const actualPath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(p.dayNumber).toFixed(1)},${toY(p.actualCumulative).toFixed(1)}`)
    .join(" ");

  const yTicks = [0, Math.round(maxY / 2), maxY];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full min-w-[520px]"
        role="img"
        aria-label="Planned versus actual cumulative study minutes chart"
      >
        {/* Horizontal gridlines */}
        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray="4 4"
              />
              <text
                x={padX - 10}
                y={y + 4}
                textAnchor="end"
                fill="var(--fg-muted)"
                className="font-mono text-[10px]"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Planned line */}
        <motion.path
          d={plannedPath}
          fill="none"
          stroke="var(--fg-muted)"
          strokeWidth="2"
          strokeDasharray="6 5"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: reduced ? 0 : 0.72, ease: [0.36, 0.33, 0, 1] }}
        />

        {/* Actual line */}
        <motion.path
          d={actualPath}
          fill="none"
          stroke="var(--accent-blue)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: reduced ? 0 : 0.85, ease: [0.36, 0.33, 0, 1] }}
        />

        {/* X labels */}
        {points
          .filter((_, idx) => idx === 0 || idx === points.length - 1 || idx === Math.floor(points.length / 2))
          .map((p) => (
            <text
              key={p.dayNumber}
              x={toX(p.dayNumber)}
              y={height - 6}
              textAnchor="middle"
              fill="var(--fg-muted)"
              className="font-mono text-[10px]"
            >
              D{p.dayNumber}
            </text>
          ))}
      </svg>
    </div>
  );
}

export default function ProgressPage() {
  const reduced = useReducedMotion();
  const { data, isLoading, isError, refetch } = useAppSnapshot();

  const progress = useProgress();
  const timezone = data?.user.timezone ?? DEFAULT_TIMEZONE;
  const activePlan =
    data?.plans.find((p) => p.id === data.activePlanId) ??
    null;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1220px] space-y-10 px-4 md:px-8">
        <header>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
            [ DETERMINISTIC ANALYTICS · {timezone} ]
          </p>
          <h1 className="mt-3 font-sans text-[clamp(2.4rem,6vw,4.8rem)] font-bold uppercase leading-[0.88] tracking-[-0.045em]">
            Progress
          </h1>
          {activePlan ? (
            <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
              Showing metrics for: {activePlan.title}
            </p>
          ) : null}
        </header>

        {isLoading || (activePlan && progress.isPending) ? (
          <DashboardSkeleton />
        ) : isError || !data || progress.isError ? (
          <ErrorState message="Could not load progress analytics." onRetry={() => { void refetch(); void progress.refetch(); }} />
        ) : !activePlan || !progress.data ? (
          <EmptyState
            title="No roadmap analytics yet"
            description="Create and activate a roadmap to track streaks, logged hours, and topic coverage."
            actionLabel="Open Planner Studio"
            actionHref="/studio"
          />
        ) : (
          (() => {
            const stats = progress.data!;

            return (
              <>
                {/* KPI Row */}
                <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <div className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      [ STREAK ]
                    </dt>
                    <dd className="mt-2 font-sans text-4xl font-bold tabular-nums tracking-[-0.04em]">
                      {stats.streakDays}
                      <span className="ml-1 font-mono text-xs text-[var(--accent-orange)]">DAYS</span>
                    </dd>
                  </div>

                  <div className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      [ COMPLETION ]
                    </dt>
                    <dd className="mt-2 font-sans text-4xl font-bold tabular-nums tracking-[-0.04em]">
                      {stats.completionPercent}%
                    </dd>
                  </div>

                  <div className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      [ LOGGED HOURS ]
                    </dt>
                    <dd className="mt-2 font-sans text-4xl font-bold tabular-nums tracking-[-0.04em]">
                      {formatDuration(stats.totalLoggedMinutes)}
                    </dd>
                  </div>

                  <div className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      [ OVERDUE ]
                    </dt>
                    <dd className="mt-2 font-sans text-4xl font-bold tabular-nums tracking-[-0.04em]">
                      {stats.overdueTasks}
                    </dd>
                  </div>
                </dl>

                {/* Planned vs Actual Chart */}
                <section className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:p-8">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                        [ CUMULATIVE TASKS ]
                      </p>
                      <h2 className="mt-1 font-sans text-xl font-bold uppercase tracking-[-0.025em] md:text-2xl">
                        Planned vs. Actual
                      </h2>
                    </div>

                    <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-0.5 w-5 bg-[var(--fg-muted)]" aria-hidden="true" />
                        Planned
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-0.5 w-5 bg-[var(--accent-blue)]" aria-hidden="true" />
                        Actual
                      </span>
                    </div>
                  </div>

                  <PlannedVsActualChart points={stats.timelinePoints} />
                </section>

                {/* Topic Coverage Breakdown */}
                <section className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:p-8">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                    [ TOPIC COVERAGE BREAKDOWN ]
                  </p>
                  <h2 className="mt-1 font-sans text-xl font-bold uppercase tracking-[-0.025em] md:text-2xl">
                    By subject tag
                  </h2>

                  <div className="mt-6 space-y-4">
                    {stats.topicCoverage.slice(0, 10).map((item, idx) => (
                      <div key={item.topicTag}>
                        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.06em]">
                          <span>{item.topicTag}</span>
                          <span className="tabular-nums text-[var(--fg-muted)]">
                            {item.completedTasks}/{item.totalTasks} · {item.percent}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                          <motion.div
                            initial={reduced ? false : { scaleX: 0 }}
                            animate={{ scaleX: item.percent / 100 }}
                            transition={{
                              duration: reduced ? 0 : 0.6,
                              delay: reduced ? 0 : idx * 0.03,
                              ease: [0.36, 0.33, 0, 1],
                            }}
                            style={{ transformOrigin: "left center" }}
                            className="h-full w-full bg-[var(--accent-blue)]"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            );
          })()
        )}
      </div>
    </AppShell>
  );
}
