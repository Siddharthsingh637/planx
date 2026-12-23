"use client";

import type { Task, TaskStatus } from "@planx/types";
import { Badge, Button, Card, CardTile, Input, Label } from "@planx/ui";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  X,
} from "lucide-react";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { DashboardSkeleton, EmptyState, ErrorState } from "@/components/state-views";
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

function statusTone(status: TaskStatus): "blue" | "neutral" | "yellow" {
  if (status === "done") return "neutral";
  if (status === "skipped") return "yellow";
  return "blue";
}

export default function PlanPage() {
  const { data, isLoading, isError, refetch } = useAppSnapshot();
  const setStatus = useSetTaskStatus();
  const reschedule = useRescheduleTask();

  const timezone = data?.user.timezone ?? DEFAULT_TIMEZONE;
  const today = getTodayDateString(timezone);

  const [anchorDate, setAnchorDate] = useState(today);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [moveDate, setMoveDate] = useState(today);
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");

  const weekDates = getWeekDates(anchorDate);
  const restWeekdays = new Set(data?.goals[0]?.restWeekdays ?? []);

  const openTask = (task: Task) => {
    setSelectedTask(task);
    setMoveDate(task.scheduledDate);
  };

  const applyReschedule = () => {
    if (!selectedTask || !moveDate) return;
    reschedule.mutate({ taskId: selectedTask.id, newDate: moveDate });
    setSelectedTask({ ...selectedTask, scheduledDate: moveDate, rescheduleCount: selectedTask.rescheduleCount + 1 });
  };

  const applyStatus = (status: TaskStatus) => {
    if (!selectedTask) return;
    setStatus.mutate({ taskId: selectedTask.id, status });
    setSelectedTask({ ...selectedTask, status });
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1180px] px-5 py-8 md:px-10 md:py-10">
        {isLoading ? (
          <DashboardSkeleton />
        ) : isError || !data ? (
          <ErrorState
            message="Could not load your study plan."
            onRetry={() => void refetch()}
          />
        ) : (
          (() => {
            const filteredTasks =
              filter === "all"
                ? data.tasks
                : data.tasks.filter((t) => t.status === filter);
            const dayTasks = filteredTasks
              .filter((t) => t.scheduledDate === anchorDate)
              .sort((a, b) => a.orderInDay - b.orderInDay);

            return (
              <div className="space-y-7">
                <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                      Schedule · {timezone}
                    </p>
                    <h1 className="mt-2 text-[clamp(2rem,4vw,3.2rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
                      Your plan
                    </h1>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label="Previous week"
                      onClick={() => setAnchorDate((d) => addDays(d, -7))}
                      className="h-9 w-9 px-0"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setAnchorDate(today)}
                    >
                      Today
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label="Next week"
                      onClick={() => setAnchorDate((d) => addDays(d, 7))}
                      className="h-9 w-9 px-0"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </header>

                <Tabs.Root defaultValue="week" className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <Tabs.List className="inline-flex rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
                      <Tabs.Trigger
                        value="week"
                        className="rounded-[4px] px-4 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--fg-secondary)] data-[state=active]:bg-[var(--fg-primary)] data-[state=active]:text-[var(--bg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
                      >
                        Week view
                      </Tabs.Trigger>
                      <Tabs.Trigger
                        value="day"
                        className="rounded-[4px] px-4 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--fg-secondary)] data-[state=active]:bg-[var(--fg-primary)] data-[state=active]:text-[var(--bg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
                      >
                        Day view
                      </Tabs.Trigger>
                    </Tabs.List>

                    <div className="flex flex-wrap gap-1.5">
                      {(["all", "pending", "done", "skipped"] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setFilter(status)}
                          className={`rounded-[6px] border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                            filter === status
                              ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                              : "border-[var(--border-subtle)] bg-transparent text-[var(--fg-secondary)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Week View */}
                  <Tabs.Content value="week">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
                      {weekDates.map((dateStr) => {
                        const isToday = dateStr === today;
                        const isRest = restWeekdays.has(getIsoWeekday(dateStr));
                        const tasksForDay = filteredTasks
                          .filter((t) => t.scheduledDate === dateStr)
                          .sort((a, b) => a.orderInDay - b.orderInDay);
                        const totalMins = tasksForDay.reduce(
                          (acc, t) => acc + t.estimatedMinutes,
                          0,
                        );

                        return (
                          <Card
                            key={dateStr}
                            className={`flex min-h-[190px] flex-col p-3.5 ${
                              isToday ? "border-[var(--accent-blue)]" : ""
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setAnchorDate(dateStr)}
                              className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] rounded-[4px]"
                            >
                              <div>
                                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                                  {formatShortWeekday(dateStr)}
                                </p>
                                <p className="font-mono text-lg font-medium tabular-nums">
                                  {formatDayNumber(dateStr)}
                                </p>
                              </div>
                              {isToday ? (
                                <Badge tone="blue" className="px-1.5 py-0.5 text-[9px]">
                                  Today
                                </Badge>
                              ) : isRest ? (
                                <Badge tone="yellow" className="px-1.5 py-0.5 text-[9px]">
                                  Rest
                                </Badge>
                              ) : totalMins > 0 ? (
                                <span className="font-mono text-[10px] tabular-nums text-[var(--fg-muted)]">
                                  {formatDuration(totalMins)}
                                </span>
                              ) : null}
                            </button>

                            <div className="mt-2.5 flex-1 space-y-2">
                              {tasksForDay.length === 0 ? (
                                <p className="py-3 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                                  {isRest ? "Rest day" : "Open"}
                                </p>
                              ) : (
                                tasksForDay.map((task) => (
                                  <button
                                    key={task.id}
                                    type="button"
                                    onClick={() => openTask(task)}
                                    className={`w-full rounded-[6px] border p-2.5 text-left transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                                      task.status === "done"
                                        ? "border-[var(--border-subtle)] bg-[var(--bg-primary)] opacity-70"
                                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                                    }`}
                                  >
                                    <p
                                      className={`text-xs font-medium leading-[1.35] ${
                                        task.status === "done" ? "line-through" : ""
                                      }`}
                                    >
                                      {task.title}
                                    </p>
                                    <div className="mt-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                                      <span>{task.estimatedMinutes}m</span>
                                      <span>{task.status}</span>
                                    </div>
                                  </button>
                                ))
                              )}
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  </Tabs.Content>

                  {/* Day View */}
                  <Tabs.Content value="day" className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-xl font-bold uppercase tracking-[-0.025em]">
                        {formatDisplayDate(anchorDate, {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        }, timezone)}
                      </h2>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAnchorDate((d) => addDays(d, -1))}
                        >
                          Prev day
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAnchorDate((d) => addDays(d, 1))}
                        >
                          Next day
                        </Button>
                      </div>
                    </div>

                    {dayTasks.length === 0 ? (
                      <EmptyState
                        title="No tasks on this day"
                        description="Switch to Week view to browse nearby days or reschedule a pending session here."
                        actionLabel="Create a new goal"
                        actionHref="/onboarding"
                      />
                    ) : (
                      <div className="space-y-3">
                        {dayTasks.map((task) => (
                          <CardTile
                            key={task.id}
                            className="flex flex-wrap items-center justify-between gap-4 p-5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge tone={statusTone(task.status)}>{task.status}</Badge>
                                <Badge tone="neutral">{task.topicTag}</Badge>
                              </div>
                              <h3 className="mt-2 text-base font-semibold">
                                {task.title}
                              </h3>
                              <p className="mt-1 text-sm text-[var(--fg-secondary)]">
                                {task.summary}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[var(--fg-secondary)]">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                {task.estimatedMinutes}m
                              </span>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => openTask(task)}
                              >
                                Details
                              </Button>
                            </div>
                          </CardTile>
                        ))}
                      </div>
                    )}
                  </Tabs.Content>
                </Tabs.Root>

                {/* Task Detail Drawer / Dialog */}
                <Dialog.Root
                  open={Boolean(selectedTask)}
                  onOpenChange={(open) => {
                    if (!open) setSelectedTask(null);
                  }}
                >
                  <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
                    <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col justify-between overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-primary)] p-6">
                      {selectedTask ? (
                        <>
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge tone={statusTone(selectedTask.status)}>
                                  {selectedTask.status}
                                </Badge>
                                <Badge tone="neutral">{selectedTask.topicTag}</Badge>
                              </div>
                              <Dialog.Close asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label="Close task details"
                                  className="h-8 w-8 px-0"
                                >
                                  <X className="h-4 w-4" aria-hidden="true" />
                                </Button>
                              </Dialog.Close>
                            </div>

                            <Dialog.Title className="mt-5 text-2xl font-bold tracking-[-0.025em]">
                              {selectedTask.title}
                            </Dialog.Title>
                            <Dialog.Description className="mt-2 text-sm leading-[1.6] text-[var(--fg-secondary)]">
                              {selectedTask.summary}
                            </Dialog.Description>

                            <dl className="mt-6 grid grid-cols-2 gap-3 rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                              <div>
                                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                                  Day / Goal
                                </dt>
                                <dd className="mt-1 font-mono text-xs">
                                  Day {selectedTask.dayIndex} · {selectedTask.goalTitle}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                                  Estimate
                                </dt>
                                <dd className="mt-1 font-mono text-xs tabular-nums">
                                  {selectedTask.estimatedMinutes} min
                                </dd>
                              </div>
                              <div>
                                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                                  Scheduled
                                </dt>
                                <dd className="mt-1 font-mono text-xs tabular-nums">
                                  {selectedTask.scheduledDate}
                                </dd>
                              </div>
                              <div>
                                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                                  Reschedules
                                </dt>
                                <dd className="mt-1 font-mono text-xs tabular-nums">
                                  {selectedTask.rescheduleCount}
                                </dd>
                              </div>
                            </dl>

                            <div className="mt-6">
                              <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                                Study checklist
                              </p>
                              <ul className="mt-2.5 space-y-2">
                                {selectedTask.resources.map((item) => (
                                  <li
                                    key={item}
                                    className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--fg-primary)]"
                                  >
                                    {item}
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                              <Label htmlFor="reschedule-date">Reschedule date</Label>
                              <div className="mt-2 flex gap-2">
                                <Input
                                  id="reschedule-date"
                                  type="date"
                                  value={moveDate}
                                  onChange={(e) => setMoveDate(e.target.value)}
                                />
                                <Button
                                  variant="secondary"
                                  size="md"
                                  onClick={applyReschedule}
                                >
                                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                  Move
                                </Button>
                              </div>
                            </div>
                          </div>

                          <div className="mt-8 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-5">
                            <Button
                              variant="primary"
                              size="md"
                              className="flex-1"
                              onClick={() =>
                                applyStatus(selectedTask.status === "done" ? "pending" : "done")
                              }
                            >
                              <Check className="h-4 w-4" aria-hidden="true" />
                              {selectedTask.status === "done" ? "Mark pending" : "Mark done"}
                            </Button>
                            <Button
                              variant="secondary"
                              size="md"
                              onClick={() => applyStatus("skipped")}
                            >
                              Skip
                            </Button>
                          </div>
                        </>
                      ) : null}
                    </Dialog.Content>
                  </Dialog.Portal>
                </Dialog.Root>
              </div>
            );
          })()
        )}
      </div>
    </AppShell>
  );
}
