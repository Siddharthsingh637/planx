"use client";

import type { Task, TaskStatus } from "@planx/types";
import { Badge, Input, Label } from "@planx/ui";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Calendar, Check, Clock, X } from "lucide-react";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { DashboardSkeleton, EmptyState, ErrorState } from "@/components/state-views";
import { MagneticButton } from "@/components/ui/magnetic-button";
import {
  useAppSnapshot,
  useRescheduleTask,
  useSetTaskStatus,
} from "@/hooks/use-planx-data";
import {
  addDays,
  DEFAULT_TIMEZONE,
  formatDayNumber,
  formatDisplayDate,
  formatDuration,
  formatShortWeekday,
  getIsoWeekday,
  getTodayDateString,
  getWeekDates,
} from "@/lib/date";

export default function PlanPage() {
  const { data, isLoading, isError, refetch } = useAppSnapshot();
  const setStatus = useSetTaskStatus();
  const reschedule = useRescheduleTask();
  const reduced = useReducedMotion();

  const timezone = data?.user.timezone ?? DEFAULT_TIMEZONE;
  const today = getTodayDateString(timezone);

  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [moveDate, setMoveDate] = useState(today);
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");

  const weekDates = getWeekDates(selectedDate);
  const restWeekdays = new Set(data?.goals[0]?.restWeekdays ?? []);

  const openTask = (task: Task) => {
    setSelectedTask(task);
    setMoveDate(task.scheduledDate);
  };

  const applyReschedule = () => {
    if (!selectedTask || !moveDate) return;
    reschedule.mutate({ taskId: selectedTask.id, newDate: moveDate });
    setSelectedTask({
      ...selectedTask,
      scheduledDate: moveDate,
      rescheduleCount: selectedTask.rescheduleCount + 1,
    });
  };

  const applyStatus = (status: TaskStatus) => {
    if (!selectedTask) return;
    setStatus.mutate({ taskId: selectedTask.id, status });
    setSelectedTask({ ...selectedTask, status });
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1160px] px-[var(--nav-edge)]">
        {isLoading ? (
          <DashboardSkeleton />
        ) : isError || !data ? (
          <ErrorState
            message="Could not load your plan timeline."
            onRetry={() => void refetch()}
          />
        ) : (
          (() => {
            const visible =
              filter === "all"
                ? data.tasks
                : data.tasks.filter((t) => t.status === filter);
            const dayTasks = visible
              .filter((t) => t.scheduledDate === selectedDate)
              .sort((a, b) => a.orderInDay - b.orderInDay);
            const monthLabel = formatDisplayDate(
              selectedDate,
              { month: "long", year: "numeric" },
              timezone,
            ).toUpperCase();

            return (
              <div className="space-y-10">
                <header className="flex flex-wrap items-end justify-between gap-6">
                  <div>
                    <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                      [ TIMELINE · {timezone} ]
                    </p>
                    <h1 className="mt-3 font-sans text-[clamp(40px,7vw,84px)] font-bold uppercase leading-[0.88] tracking-[-0.045em]">
                      {monthLabel}
                    </h1>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous week"
                      onClick={() => setSelectedDate((d) => addDays(d, -7))}
                      className="px-btn inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <MagneticButton
                      onClick={() => setSelectedDate(today)}
                      className="h-10 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-[var(--fg-primary)]"
                    >
                      Today
                    </MagneticButton>
                    <button
                      type="button"
                      aria-label="Next week"
                      onClick={() => setSelectedDate((d) => addDays(d, 7))}
                      className="px-btn inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </header>

                {/* Week strip with shared layoutId indicator */}
                <div
                  role="tablist"
                  aria-label="Select day"
                  className="grid grid-cols-7 gap-2 rounded-[13.5px] bg-[var(--bg-surface)] p-2"
                >
                  {weekDates.map((dateStr) => {
                    const active = dateStr === selectedDate;
                    const isToday = dateStr === today;
                    const count = visible.filter((t) => t.scheduledDate === dateStr).length;
                    const isRest = restWeekdays.has(getIsoWeekday(dateStr));

                    return (
                      <button
                        key={dateStr}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setSelectedDate(dateStr)}
                        className="relative flex flex-col items-center rounded-[6px] py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
                      >
                        {active ? (
                          <motion.span
                            layoutId="plan-active-day"
                            transition={{
                              duration: reduced ? 0 : 0.36,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="absolute inset-0 rounded-[6px] bg-[var(--fg-primary)]"
                          />
                        ) : null}
                        <span
                          className={`relative z-10 font-mono text-[10px] uppercase tracking-[0.08em] ${
                            active ? "text-[var(--bg-primary)]/70" : "text-[var(--fg-muted)]"
                          }`}
                        >
                          {formatShortWeekday(dateStr)}
                        </span>
                        <span
                          className={`relative z-10 mt-1 font-sans text-xl font-bold tabular-nums md:text-2xl ${
                            active ? "text-[var(--bg-primary)]" : "text-[var(--fg-primary)]"
                          }`}
                        >
                          {formatDayNumber(dateStr)}
                        </span>
                        <span
                          className={`relative z-10 mt-1 font-mono text-[9px] uppercase tracking-[0.08em] ${
                            active
                              ? "text-[var(--bg-primary)]/80"
                              : isToday
                                ? "text-[var(--accent-blue)]"
                                : "text-[var(--fg-muted)]"
                          }`}
                        >
                          {isRest ? "REST" : count > 0 ? `${count}T` : "—"}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Filter row */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                  <h2 className="font-sans text-xl font-bold uppercase tracking-[-0.025em] md:text-2xl">
                    {formatDisplayDate(
                      selectedDate,
                      { weekday: "long", day: "numeric", month: "long" },
                      timezone,
                    )}
                  </h2>

                  <div className="flex flex-wrap gap-1.5">
                    {(["all", "pending", "done", "skipped"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setFilter(st)}
                        className={`rounded-[6px] border px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] transition-colors ${
                          filter === st
                            ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                            : "border-[var(--border-subtle)] bg-transparent text-[var(--fg-muted)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Timeline rows */}
                {dayTasks.length === 0 ? (
                  <EmptyState
                    title="Open day"
                    description="No tasks match this date and filter. Pick another day in the week strip or generate a new goal."
                    actionLabel="New goal"
                    actionHref="/onboarding"
                  />
                ) : (
                  <div className="space-y-3">
                    {dayTasks.map((task) => {
                      const isDone = task.status === "done";
                      return (
                        <motion.button
                          key={task.id}
                          layoutId={`task-card-${task.id}`}
                          type="button"
                          onClick={() => openTask(task)}
                          className="flex w-full flex-wrap items-center justify-between gap-4 rounded-[13.5px] bg-[var(--bg-surface)] p-5 text-left transition-colors hover:bg-[var(--bg-surface)]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] md:p-6"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                              <Badge tone={isDone ? "neutral" : "blue"}>{task.topicTag}</Badge>
                              <span>[ DAY {task.dayIndex} · {task.status} ]</span>
                            </div>
                            <h3
                              className={`mt-2.5 text-lg font-semibold tracking-[-0.02em] md:text-xl ${
                                isDone ? "text-[var(--fg-muted)] line-through" : ""
                              }`}
                            >
                              {task.title}
                            </h3>
                            <p className="mt-1 max-w-[60ch] text-sm text-[var(--fg-secondary)]">
                              {task.summary}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-4">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[12px] tabular-nums text-[var(--fg-muted)]">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              {formatDuration(task.estimatedMinutes)}
                            </span>
                            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-primary)]">
                              Open →
                            </span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {/* Shared-layout Task Detail Drawer */}
                <AnimatePresence>
                  {selectedTask ? (
                    <>
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduced ? 0 : 0.24 }}
                        onClick={() => setSelectedTask(null)}
                        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]"
                      />
                      <motion.aside
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="drawer-task-title"
                        initial={reduced ? false : { x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ duration: reduced ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] }}
                        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[460px] flex-col justify-between overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-primary)] p-6 md:p-8"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <Badge tone={selectedTask.status === "done" ? "neutral" : "blue"}>
                              {selectedTask.topicTag}
                            </Badge>
                            <button
                              type="button"
                              onClick={() => setSelectedTask(null)}
                              aria-label="Close task detail drawer"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>

                          <h2
                            id="drawer-task-title"
                            className="mt-6 font-sans text-3xl font-bold uppercase leading-[0.95] tracking-[-0.035em]"
                          >
                            {selectedTask.title}
                          </h2>
                          <p className="mt-3 text-sm leading-[1.6] text-[var(--fg-secondary)]">
                            {selectedTask.summary}
                          </p>

                          <dl className="mt-7 grid grid-cols-2 gap-4 rounded-[13.5px] bg-[var(--bg-surface)] p-5 font-mono text-xs">
                            <div>
                              <dt className="text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                                Scheduled
                              </dt>
                              <dd className="mt-1 tabular-nums">{selectedTask.scheduledDate}</dd>
                            </div>
                            <div>
                              <dt className="text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                                Estimate
                              </dt>
                              <dd className="mt-1 tabular-nums">{selectedTask.estimatedMinutes} min</dd>
                            </div>
                            <div>
                              <dt className="text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                                Day / Goal
                              </dt>
                              <dd className="mt-1">Day {selectedTask.dayIndex}</dd>
                            </div>
                            <div>
                              <dt className="text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                                Moves
                              </dt>
                              <dd className="mt-1 tabular-nums">{selectedTask.rescheduleCount}</dd>
                            </div>
                          </dl>

                          <div className="mt-7">
                            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                              [ STUDY CHECKLIST ]
                            </p>
                            <ul className="mt-3 divide-y divide-[var(--border-subtle)] rounded-[13.5px] bg-[var(--bg-surface)] px-4">
                              {selectedTask.resources.map((item) => (
                                <li key={item} className="py-3 text-sm">
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="mt-7">
                            <Label htmlFor="drawer-reschedule-date">Reschedule date</Label>
                            <div className="mt-2 flex gap-2">
                              <Input
                                id="drawer-reschedule-date"
                                type="date"
                                value={moveDate}
                                onChange={(e) => setMoveDate(e.target.value)}
                              />
                              <MagneticButton
                                onClick={applyReschedule}
                                className="h-11 shrink-0 border border-[var(--border-strong)] bg-transparent px-4 text-[var(--fg-primary)]"
                              >
                                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                Move
                              </MagneticButton>
                            </div>
                          </div>
                        </div>

                        <div className="mt-8 flex gap-2.5 border-t border-[var(--border-subtle)] pt-5">
                          <MagneticButton
                            onClick={() =>
                              applyStatus(selectedTask.status === "done" ? "pending" : "done")
                            }
                            className="h-12 flex-1 bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                            {selectedTask.status === "done" ? "Mark pending" : "Mark done"}
                          </MagneticButton>
                          <MagneticButton
                            onClick={() => applyStatus("skipped")}
                            className="h-12 border border-[var(--border-strong)] bg-transparent px-5 text-[var(--fg-primary)]"
                          >
                            Skip
                          </MagneticButton>
                        </div>
                      </motion.aside>
                    </>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })()
        )}
      </div>
    </AppShell>
  );
}
