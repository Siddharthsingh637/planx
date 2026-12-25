"use client";

import type { Task } from "@planx/types";
import { Badge } from "@planx/ui";
import { motion, Reorder, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CalendarArrowUp,
  Compass,
  GripVertical,
  Mic,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { DashboardSkeleton, EmptyState, ErrorState } from "@/components/state-views";
import { MagneticButton } from "@/components/ui/magnetic-button";
import {
  useToday,
  useReorderTasks,
  useRescheduleTask,
  useSetTaskStatus,
} from "@/hooks/use-planx-data";
import {
  addDays,
  DEFAULT_TIMEZONE,
  formatDisplayDate,
  formatDuration,
  getTodayDateString,
} from "@/lib/date";
import { adaptPlan, adaptProgress, adaptTask } from "@/lib/data-client";
import { useSession } from "@/hooks/use-session";
import { useUIStore } from "@/stores/ui-store";

function ProgressRing({ percent }: { percent: number }) {
  const reduced = useReducedMotion();
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (Math.max(0, Math.min(100, percent)) / 100) * circumference;

  return (
    <div className="relative inline-flex h-[132px] w-[132px] shrink-0 items-center justify-center">
      <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="8"
        />
        <motion.circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke="var(--accent-blue)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={reduced ? { strokeDashoffset: targetOffset } : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: reduced ? 0 : 0.64, ease: [0.36, 0.33, 0, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-3xl font-medium leading-none tabular-nums text-[var(--fg-primary)]">
          {percent}%
        </span>
        <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
          TODAY
        </span>
      </div>
    </div>
  );
}

function CheckStrokeButton({
  checked,
  label,
  onClick,
}: {
  checked: boolean;
  label: string;
  onClick: () => void;
}) {
  const reduced = useReducedMotion();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={checked}
      aria-label={label}
      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] focus-visible:ring-offset-2 ${
        checked
          ? "border-[var(--accent-blue)] bg-[var(--accent-blue)] text-white"
          : "border-[var(--border-strong)] bg-transparent hover:border-[var(--accent-blue)]"
      }`}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
        <motion.path
          d="M3.2 8.4 6.5 11.7 12.8 4.8"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </button>
  );
}

export default function DashboardPage() {
  const { data, isLoading, isError, refetch } = useToday();
  const reorder = useReorderTasks();
  const session = useSession();
  const setStatus = useSetTaskStatus();
  const reschedule = useRescheduleTask();
  const openVoiceAgent = useUIStore((state) => state.openVoiceAgent);
  const reduced = useReducedMotion();

  const timezone = session.data?.user.timezone ?? DEFAULT_TIMEZONE;
  const today = data?.date ?? getTodayDateString(timezone);
  const tomorrow = addDays(today, 1);
  const activePlan = data?.plan ? adaptPlan(data.plan, data.plan) : null;
  const serverTodayTasks = useMemo(
    () => data?.today_tasks.map((task) => adaptTask(task, data.plan?.title ?? "")) ?? [],
    [data],
  );

  const [orderedIds, setOrderedIds] = useState<string[]>([]);

  useEffect(() => {
    setOrderedIds(serverTodayTasks.map((task) => task.id));
  }, [serverTodayTasks]);

  const orderedTodayTasks = useMemo(() => {
    const byId = new Map(serverTodayTasks.map((t) => [t.id, t]));
    return orderedIds
      .map((id) => byId.get(id))
      .filter((t): t is Task => Boolean(t));
  }, [orderedIds, serverTodayTasks]);

  const handleToggle = (task: Task) => {
    setStatus.mutate({
      taskId: task.id,
      status: task.status === "done" ? "pending" : "done",
    });
  };

  const handleMoveTomorrow = (task: Task) => {
    reschedule.mutate({ taskId: task.id, newDate: tomorrow });
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1160px] px-4 md:px-8">
        {setStatus.error || reschedule.error || reorder.error ? (
          <p role="alert" className="mb-4 text-sm text-[var(--accent-orange)]">{(setStatus.error ?? reschedule.error ?? reorder.error)?.message}</p>
        ) : null}
        {isLoading ? (
          <DashboardSkeleton />
        ) : isError || !data ? (
          <ErrorState
            message="Could not load your workspace data."
            onRetry={() => void refetch()}
          />
        ) : !activePlan ? (
          <EmptyState
            title="Start your first N-day roadmap"
            description="Open Planner Studio to pick a track, choose 30/60/100 or custom days, and generate your phased schedule."
            actionLabel="Open Planner Studio"
            actionHref="/studio"
          />
        ) : (
          (() => {
            const stats = adaptProgress(data.progress);
            const currentDayNum = data.plan?.current_day_number ?? 0;
            const overdueTasks = data.overdue_tasks.map((task) => adaptTask(task, activePlan.title));
            const todayPct =
              stats.totalMinutesToday === 0
                ? 0
                : Math.round((stats.completedMinutesToday / stats.totalMinutesToday) * 100);

            const shortDate = formatDisplayDate(
              today,
              { day: "numeric", month: "short" },
              timezone,
            ).toUpperCase();

            return (
              <div className="space-y-10">
                {/* Editorial date heading + Active Day badge */}
                <header className="flex flex-wrap items-end justify-between gap-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge tone="blue">
                        DAY {currentDayNum} OF {activePlan.durationDays}
                      </Badge>
                      <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                        [ {timezone} · {formatDisplayDate(today, { weekday: "long" }, timezone).toUpperCase()} ]
                      </span>
                    </div>
                    <h1 className="mt-3 font-sans text-[clamp(40px,7.5vw,88px)] font-bold uppercase leading-[0.86] tracking-[-0.045em] text-[var(--fg-primary)]">
                      TODAY, {shortDate}
                    </h1>
                    <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                      {activePlan.title}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <MagneticButton
                      onClick={() => openVoiceAgent(true)}
                      className="h-11 bg-[var(--fg-primary)] px-5 text-[var(--bg-primary)]"
                    >
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                      Talk to PlanX
                    </MagneticButton>
                    <Link href="/studio">
                      <MagneticButton className="h-11 border border-[var(--border-strong)] bg-transparent px-4 text-[var(--fg-primary)]">
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        New roadmap
                      </MagneticButton>
                    </Link>
                  </div>
                </header>

                {/* Progress Ring + Hairline Metrics Surface */}
                <section
                  aria-label="Daily progress"
                  className="grid grid-cols-1 items-center gap-8 rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:grid-cols-[auto_1fr] md:gap-12 md:p-8"
                >
                  <ProgressRing percent={todayPct} />

                  <dl className="grid grid-cols-2 gap-y-6 gap-x-8 md:grid-cols-3 md:divide-x md:divide-[var(--border-subtle)]">
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                        [ TIME TODAY ]
                      </dt>
                      <dd className="mt-2 font-sans text-3xl font-bold tracking-[-0.03em] tabular-nums md:text-4xl">
                        {formatDuration(stats.completedMinutesToday)}
                        <span className="text-[var(--fg-muted)]">
                          {" "}/ {formatDuration(stats.totalMinutesToday)}
                        </span>
                      </dd>
                    </div>
                    <div className="md:pl-8">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                        [ STREAK ]
                      </dt>
                      <dd className="mt-2 font-sans text-3xl font-bold tracking-[-0.03em] tabular-nums md:text-4xl">
                        {stats.streakDays}
                        <span className="ml-1 font-mono text-sm font-medium uppercase text-[var(--accent-orange)]">
                          DAYS
                        </span>
                      </dd>
                    </div>
                    <div className="col-span-2 md:col-span-1 md:pl-8">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                        [ ROADMAP PROGRESS ]
                      </dt>
                      <dd className="mt-2 font-sans text-3xl font-bold tracking-[-0.03em] tabular-nums md:text-4xl">
                        {stats.completionPercent}%
                        <span className="ml-2 font-mono text-xs font-medium text-[var(--fg-muted)]">
                          {stats.completedTasks}/{stats.totalTasks}
                        </span>
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* Overdue alert strip */}
                {overdueTasks.length > 0 ? (
                  <section aria-labelledby="overdue-label" className="space-y-2">
                    <p
                      id="overdue-label"
                      className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--accent-orange)]"
                    >
                      [ OVERDUE · {overdueTasks.length} TASK{overdueTasks.length > 1 ? "S" : ""} ]
                    </p>
                    <div className="divide-y divide-[var(--border-subtle)] rounded-[13.5px] border border-[var(--accent-orange)]/40 bg-[var(--bg-surface)] px-5">
                      {overdueTasks.slice(0, 4).map((task) => (
                        <div
                          key={task.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-4"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <CheckStrokeButton
                              checked={task.status === "done"}
                              label={`Mark "${task.title}" done`}
                              onClick={() => handleToggle(task)}
                            />
                            <span className="truncate text-sm font-medium">{task.title}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleMoveTomorrow(task)}
                            className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent-orange)] hover:underline"
                          >
                            Move to tomorrow →
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}

                {/* Hairline-divided reorderable Today list */}
                <section aria-labelledby="today-list-heading">
                  <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                        [ DRAG TO REORDER · {orderedTodayTasks.length} TASKS ]
                      </p>
                      <h2
                        id="today-list-heading"
                        className="mt-1 font-sans text-2xl font-bold uppercase tracking-[-0.03em] md:text-3xl"
                      >
                        Today&apos;s checklist
                      </h2>
                    </div>
                    <Link
                      href={`/plans/${activePlan.id}`}
                      className="px-link-sweep inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-primary)]"
                    >
                      <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                      Full roadmap
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  {orderedTodayTasks.length === 0 ? (
                    <EmptyState
                      title="Rest day or open schedule"
                      description="No tasks are scheduled for today. Open your roadmap heatmap to inspect or pull a day forward."
                      actionLabel="Open roadmap"
                      actionHref={`/plans/${activePlan.id}`}
                    />
                  ) : (
                    <div className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 md:px-6">
                      <Reorder.Group
                        axis="y"
                        values={orderedTodayTasks}
                        onReorder={(next) => setOrderedIds(next.map((t) => t.id))}
                        className="divide-y divide-[var(--border-subtle)]"
                      >
                        {orderedTodayTasks.map((task, idx) => {
                          const isDone = task.status === "done";
                          return (
                            <Reorder.Item
                              key={task.id}
                              value={task}
                              onDragEnd={() => {
                                if (orderedIds.some((id, index) => id !== serverTodayTasks[index]?.id)) {
                                  reorder.mutate({ plan_id: activePlan.id, scheduled_date: today, ordered_task_ids: orderedIds }, {
                                    onError: () => setOrderedIds(serverTodayTasks.map((item) => item.id)),
                                  });
                                }
                              }}
                              initial={reduced ? false : { opacity: 0, y: 12 }}
                              animate={{ opacity: isDone ? 0.56 : 1, y: 0 }}
                              transition={{
                                duration: reduced ? 0 : 0.36,
                                delay: reduced ? 0 : idx * 0.04,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="flex flex-wrap items-center justify-between gap-4 py-5"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                <span
                                  aria-hidden="true"
                                  className="cursor-grab text-[var(--fg-muted)] active:cursor-grabbing"
                                  title="Drag to reorder"
                                >
                                  <GripVertical className="h-4 w-4" />
                                </span>

                                <CheckStrokeButton
                                  checked={isDone}
                                  label={`Mark "${task.title}" as ${isDone ? "pending" : "done"}`}
                                  onClick={() => handleToggle(task)}
                                />

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                                    <span>[ {task.topicTag} ]</span>
                                    <span>DAY {task.dayNumber}</span>
                                    <span>{task.difficulty}</span>
                                  </div>
                                  <p
                                    className={`mt-1 text-base font-medium leading-[1.3] md:text-lg ${
                                      isDone ? "line-through" : ""
                                    }`}
                                  >
                                    {task.title}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-4 pl-10 sm:pl-0">
                                <span className="font-mono text-[12px] tabular-nums text-[var(--fg-muted)]">
                                  {task.estimatedMinutes}M
                                </span>
                                {!isDone ? (
                                  <button
                                    type="button"
                                    onClick={() => handleMoveTomorrow(task)}
                                    title={`Reschedule to ${tomorrow}`}
                                    aria-label={`Move "${task.title}" to tomorrow`}
                                    className="px-link-sweep inline-flex items-center gap-1.5 rounded-[4px] font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
                                  >
                                    <CalendarArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span className="hidden sm:inline">Tomorrow</span>
                                  </button>
                                ) : (
                                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-blue)]">
                                    DONE
                                  </span>
                                )}
                              </div>
                            </Reorder.Item>
                          );
                        })}
                      </Reorder.Group>
                    </div>
                  )}
                </section>
              </div>
            );
          })()
        )}
      </div>
    </AppShell>
  );
}
