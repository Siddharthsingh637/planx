"use client";

import type { Task } from "@planx/types";
import { Badge, Button, Card, CardTile, Progress } from "@planx/ui";
import {
  ArrowRight,
  CalendarArrowUp,
  Check,
  Clock,
  Flame,
  Mic,
  Plus,
} from "lucide-react";
import Link from "next/link";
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
  formatDisplayDate,
  formatDuration,
  getTodayDateString,
} from "@/lib/date";
import { computeProgressStats } from "@/lib/mock/seed";
import { useUIStore } from "@/stores/ui-store";

function TaskRow({
  task,
  tomorrowDate,
  onToggle,
  onMoveTomorrow,
}: {
  task: Task;
  tomorrowDate: string;
  onToggle: (task: Task) => void;
  onMoveTomorrow: (task: Task) => void;
}) {
  const isDone = task.status === "done";
  return (
    <CardTile className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors duration-[320ms] ease-[cubic-bezier(0.36,0.33,0,1)] motion-reduce:transition-none">
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <button
          type="button"
          onClick={() => onToggle(task)}
          aria-pressed={isDone}
          aria-label={`Mark "${task.title}" as ${isDone ? "pending" : "done"}`}
          className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] focus-visible:ring-offset-2 ${
            isDone
              ? "border-[var(--accent-blue)] bg-[var(--accent-blue)] text-white"
              : "border-[var(--border-strong)] bg-transparent"
          }`}
        >
          {isDone ? <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" /> : null}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={isDone ? "neutral" : "blue"}>{task.topicTag}</Badge>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
              Day {task.dayIndex} · {task.goalTitle}
            </span>
          </div>
          <p
            className={`mt-1.5 text-sm font-medium md:text-base ${
              isDone ? "text-[var(--fg-muted)] line-through" : "text-[var(--fg-primary)]"
            }`}
          >
            {task.title}
          </p>
          <p className="mt-1 text-xs leading-[1.5] text-[var(--fg-secondary)]">
            {task.summary}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[var(--fg-secondary)]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {task.estimatedMinutes}m
        </span>
        {!isDone ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onMoveTomorrow(task)}
            title={`Move to ${tomorrowDate}`}
            aria-label={`Move "${task.title}" to tomorrow`}
          >
            <CalendarArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Tomorrow</span>
          </Button>
        ) : null}
      </div>
    </CardTile>
  );
}

export default function DashboardPage() {
  const { data, isLoading, isError, refetch } = useAppSnapshot();
  const setStatus = useSetTaskStatus();
  const reschedule = useRescheduleTask();
  const setAssistantOpen = useUIStore((state) => state.setAssistantOpen);

  const timezone = data?.user.timezone ?? DEFAULT_TIMEZONE;
  const today = getTodayDateString(timezone);
  const tomorrow = addDays(today, 1);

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
      <div className="mx-auto max-w-[1100px] px-5 py-8 md:px-10 md:py-10">
        {isLoading ? (
          <DashboardSkeleton />
        ) : isError || !data ? (
          <ErrorState
            message="Could not load your mock workspace data."
            onRetry={() => void refetch()}
          />
        ) : (
          (() => {
            const stats = computeProgressStats(data.tasks, timezone);
            const todayTasks = data.tasks
              .filter((t) => t.scheduledDate === today)
              .sort((a, b) => a.orderInDay - b.orderInDay);
            const overdueTasks = data.tasks.filter(
              (t) => t.scheduledDate < today && t.status === "pending",
            );
            const todayPct =
              stats.totalMinutesToday === 0
                ? 0
                : Math.round((stats.completedMinutesToday / stats.totalMinutesToday) * 100);

            return (
              <div className="space-y-8">
                {/* Header */}
                <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                      {formatDisplayDate(today, {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      }, timezone)}{" "}
                      · {timezone}
                    </p>
                    <h1 className="mt-2 text-[clamp(2rem,4vw,3.2rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
                      Today, {data.user.displayName}
                    </h1>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => setAssistantOpen(true)}
                    >
                      <Mic className="h-4 w-4" aria-hidden="true" />
                      Ask PlanX
                    </Button>
                    <Link href="/onboarding">
                      <Button variant="secondary" size="md">
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        New goal
                      </Button>
                    </Link>
                  </div>
                </header>

                {/* Metrics Strip */}
                <section
                  aria-label="Progress summary"
                  className="grid grid-cols-2 gap-4 lg:grid-cols-4"
                >
                  <Card className="p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      Today progress
                    </p>
                    <p className="mt-2 font-mono text-3xl font-medium tabular-nums">
                      {todayPct}%
                    </p>
                    <Progress
                      value={todayPct}
                      label="Today completion percentage"
                      className="mt-3"
                    />
                  </Card>

                  <Card className="p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      Current streak
                    </p>
                    <p className="mt-2 flex items-center gap-2 font-mono text-3xl font-medium tabular-nums">
                      <Flame className="h-6 w-6 text-[var(--accent-orange)]" aria-hidden="true" />
                      {stats.streakDays}d
                    </p>
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                      Computed in code
                    </p>
                  </Card>

                  <Card className="p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      Time today
                    </p>
                    <p className="mt-2 font-mono text-3xl font-medium tabular-nums">
                      {formatDuration(stats.totalMinutesToday)}
                    </p>
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                      {formatDuration(stats.completedMinutesToday)} done
                    </p>
                  </Card>

                  <Card className="p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      Overall plan
                    </p>
                    <p className="mt-2 font-mono text-3xl font-medium tabular-nums">
                      {stats.completionPercent}%
                    </p>
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                      {stats.completedTasks}/{stats.totalTasks} tasks
                    </p>
                  </Card>
                </section>

                {/* Assistant Prompt Banner */}
                <Card className="flex flex-wrap items-center justify-between gap-4 border-[var(--accent-blue)]/35 bg-[var(--bg-surface)] p-5">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-[var(--accent-blue)] text-white"
                    >
                      <Mic className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">
                        Quick voice check-in
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--fg-secondary)]">
                        Try &ldquo;What is my plan for today?&rdquo;, &ldquo;Mark binary search done&rdquo;, or &ldquo;Move monotonic stack to tomorrow&rdquo;.
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setAssistantOpen(true)}
                  >
                    Open panel
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </Card>

                {/* Overdue */}
                {overdueTasks.length > 0 ? (
                  <section aria-labelledby="overdue-heading" className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge tone="orange">Overdue ({overdueTasks.length})</Badge>
                      <h2
                        id="overdue-heading"
                        className="font-mono text-xs uppercase tracking-[0.1em] text-[var(--fg-secondary)]"
                      >
                        Pull forward when ready
                      </h2>
                    </div>
                    <div className="space-y-2.5">
                      {overdueTasks.map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          tomorrowDate={tomorrow}
                          onToggle={handleToggle}
                          onMoveTomorrow={handleMoveTomorrow}
                        />
                      ))}
                    </div>
                  </section>
                ) : null}

                {/* Today Tasks */}
                <section aria-labelledby="today-tasks-heading" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2
                      id="today-tasks-heading"
                      className="text-xl font-bold uppercase tracking-[-0.025em]"
                    >
                      Scheduled for today ({todayTasks.length})
                    </h2>
                    <Link
                      href="/plan"
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                    >
                      Full calendar
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  {todayTasks.length === 0 ? (
                    <EmptyState
                      title="Nothing scheduled for today"
                      description="Check your upcoming week in the Plan view or create a new goal to generate daily tasks."
                      actionLabel="Open plan view"
                      actionHref="/plan"
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {todayTasks.map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          tomorrowDate={tomorrow}
                          onToggle={handleToggle}
                          onMoveTomorrow={handleMoveTomorrow}
                        />
                      ))}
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
