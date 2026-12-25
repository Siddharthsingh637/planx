"use client";

import type { DayHeatmapState, PlanDayRecord, Task, TaskStatus } from "@planx/types";
import { Badge, Input, Label, Textarea } from "@planx/ui";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Archive,
  Calendar,
  Check,
  Copy,
  History,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DashboardSkeleton, EmptyState, ErrorState } from "@/components/state-views";
import { MagneticButton } from "@/components/ui/magnetic-button";
import {
  useAdjustPlan,
  useAppSnapshot,
  useAddTask,
  useDuplicatePlan,
  useRegenerateRemainingDays,
  useRescheduleTask,
  useSetActivePlan,
  useSetPlanStatus,
  useSetTaskStatus,
  useUpdateDayNotes,
} from "@/hooks/use-planx-data";
import { DEFAULT_TIMEZONE, formatDisplayDate, formatDuration, getTodayDateString } from "@/lib/date";
import { getCurrentDayNumber, getDayHeatmapState, getRemainingDays } from "@/lib/roadmap-engine";

const ACCENT_MAP: Record<string, string> = {
  blue: "var(--accent-blue)",
  purple: "var(--accent-purple)",
  magenta: "var(--accent-magenta)",
  orange: "var(--accent-orange)",
  yellow: "var(--accent-yellow)",
};

const HEATMAP_STYLE: Record<DayHeatmapState, string> = {
  done: "bg-[var(--accent-blue)] border-[var(--accent-blue)] text-white",
  partial: "bg-[var(--accent-purple)] border-[var(--accent-purple)] text-white",
  missed: "bg-[var(--accent-orange)] border-[var(--accent-orange)] text-white",
  rest: "border-dashed border-[var(--border-subtle)] bg-transparent text-[var(--fg-muted)]",
  upcoming: "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]",
};

export function RoadmapView({ planId }: { planId?: string }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const { data, isLoading, isError, refetch } = useAppSnapshot({ planId, detail: true });

  const setActivePlan = useSetActivePlan();
  const setPlanStatus = useSetPlanStatus();
  const duplicatePlan = useDuplicatePlan();
  const adjustPlan = useAdjustPlan();
  const regenerate = useRegenerateRemainingDays();
  const setTaskStatus = useSetTaskStatus();
  const rescheduleTask = useRescheduleTask();
  const updateDayNotes = useUpdateDayNotes();
  const addTask = useAddTask();
  const [newTitle, setNewTitle] = useState("");

  const [selectedDayNum, setSelectedDayNum] = useState<number | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [rescheduleDates, setRescheduleDates] = useState<Record<string, string>>({});
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const timezone = data?.user.timezone ?? DEFAULT_TIMEZONE;
  const today = getTodayDateString(timezone);

  const plan = useMemo(() => {
    if (!data) return null;
    if (planId) return data.plans.find((p) => p.id === planId) ?? null;
    return (
      data.plans.find((p) => p.id === data.activePlanId) ??
      null
    );
  }, [data, planId]);

  const phases = useMemo(() => {
    if (!data || !plan) return [];
    return data.phases
      .filter((ph) => ph.planId === plan.id)
      .sort((a, b) => a.phaseIndex - b.phaseIndex);
  }, [data, plan]);

  const planDays = useMemo(() => {
    if (!data || !plan) return [];
    return data.planDays
      .filter((d) => d.planId === plan.id)
      .sort((a, b) => a.dayNumber - b.dayNumber);
  }, [data, plan]);

  const planTasks = useMemo(() => {
    if (!data || !plan) return [];
    return data.tasks.filter((t) => t.planId === plan.id);
  }, [data, plan]);

  const revisions = useMemo(() => {
    if (!data || !plan) return [];
    return data.revisions
      .filter((r) => r.planId === plan.id)
      .sort((a, b) => b.version - a.version);
  }, [data, plan]);

  const tasksByDay = useMemo(() => {
    const map = new Map<number, Task[]>();
    for (const task of planTasks) {
      const list = map.get(task.dayNumber) ?? [];
      list.push(task);
      map.set(task.dayNumber, list);
    }
    return map;
  }, [planTasks]);

  const selectedDay: PlanDayRecord | null = useMemo(() => {
    if (selectedDayNum === null) return null;
    return planDays.find((d) => d.dayNumber === selectedDayNum) ?? null;
  }, [planDays, selectedDayNum]);

  useEffect(() => {
    if (selectedDay) {
      setNotesDraft(selectedDay.notes);
    }
  }, [selectedDay]);

  const flash = (msg: string) => {
    setStatusFeedback(msg);
    setTimeout(() => setStatusFeedback(null), 2600);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1220px] px-4 md:px-8">
        <DashboardSkeleton />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-[1220px] px-4 md:px-8">
        <ErrorState message="Could not load roadmap." onRetry={() => void refetch()} />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="mx-auto max-w-[1220px] px-4 md:px-8">
        <EmptyState
          title="No active roadmap"
          description="Create your first N-day roadmap inside Planner Studio."
          actionLabel="Open Planner Studio"
          actionHref="/studio"
        />
      </div>
    );
  }

  const currentDayNum = getCurrentDayNumber(plan, today);
  const remainingDays = getRemainingDays(plan, today);
  const totalTasks = planTasks.length;
  const doneTasks = planTasks.filter((t) => t.status === "done").length;
  const overallPct = totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100);
  const markerPct = Math.max(0, Math.min(100, ((currentDayNum - 0.5) / plan.durationDays) * 100));

  const selectedDayTasks = selectedDay
    ? (tasksByDay.get(selectedDay.dayNumber) ?? []).sort((a, b) => a.orderInDay - b.orderInDay)
    : [];

  const handleToggleTask = (task: Task) => {
    const next: TaskStatus = task.status === "done" ? "pending" : "done";
    setTaskStatus.mutate({ taskId: task.id, status: next });
  };

  const handleReschedule = (task: Task) => {
    const newDate = rescheduleDates[task.id] ?? task.scheduledDate;
    if (!newDate) return;
    rescheduleTask.mutate({ taskId: task.id, newDate }, { onSuccess: () => flash(`Moved "${task.title}" → ${newDate}`) });
  };

  const handleSaveNotes = () => {
    if (!selectedDay) return;
    updateDayNotes.mutate({ planId: plan.id, dayNumber: selectedDay.dayNumber, notes: notesDraft }, { onSuccess: () => flash(`Saved Day ${selectedDay.dayNumber} notes`) });
  };

  return (
    <div className="mx-auto max-w-[1220px] space-y-10 px-4 md:px-8">
      {/* Editorial Header */}
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{plan.track.replace("-", " ").toUpperCase()}</Badge>
            <Badge tone={plan.status === "active" ? "neutral" : "yellow"}>
              {plan.status.toUpperCase()}
            </Badge>
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
              [ DAY {currentDayNum} OF {plan.durationDays} · v{plan.version} ]
            </span>
          </div>
          <h1 className="mt-3 font-sans text-[clamp(2.2rem,5.5vw,4.5rem)] font-bold uppercase leading-[0.88] tracking-[-0.045em]">
            {plan.title}
          </h1>
          <p className="mt-2.5 max-w-[65ch] text-sm text-[var(--fg-secondary)]">
            {plan.description}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <div className="flex items-baseline gap-2">
            <span className="font-sans text-4xl font-bold tabular-nums tracking-[-0.04em]">
              {overallPct}%
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
              {remainingDays}D LEFT
            </span>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
            {plan.startDate} → {plan.endDate} ({timezone})
          </p>
        </div>
      </header>

      {/* Lifecycle Action Bar */}
      <section
        aria-label="Roadmap lifecycle actions"
        className="flex flex-wrap items-center gap-2 rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
      >
        {data.activePlanId !== plan.id ? (
          <MagneticButton
            onClick={() => {
              setActivePlan.mutate(plan.id, { onSuccess: () => flash(`Selected "${plan.title}"`) });
            }}
            className="h-9 bg-[var(--fg-primary)] px-3.5 text-[10px] text-[var(--bg-primary)]"
          >
            Set active
          </MagneticButton>
        ) : null}

        <MagneticButton
          onClick={() => {
            const next = plan.status === "paused" ? "active" : "paused";
            setPlanStatus.mutate({ planId: plan.id, status: next, rowVersion: plan.rowVersion }, { onSuccess: () => flash(next === "paused" ? "Roadmap paused" : "Roadmap resumed") });
          }}
          className="h-9 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-[10px] text-[var(--fg-primary)]"
        >
          {plan.status === "paused" ? (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {plan.status === "paused" ? "Resume" : "Pause"}
        </MagneticButton>

        <MagneticButton
          onClick={() => {
            const target = Math.min(365, plan.durationDays + 14);
            adjustPlan.mutate({ planId: plan.id, action: "extend", value: target, rowVersion: plan.rowVersion }, { onSuccess: () => flash(`Extended roadmap to ${target} days`) });
          }}
          className="h-9 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-[10px] text-[var(--fg-primary)]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Extend +14d
        </MagneticButton>

        <MagneticButton
          disabled={plan.durationDays <= 14}
          onClick={() => {
            const target = Math.max(7, plan.durationDays - 10);
            adjustPlan.mutate({ planId: plan.id, action: "shorten", value: target, rowVersion: plan.rowVersion }, { onSuccess: () => flash(`Shortened roadmap to ${target} days`) });
          }}
          className="h-9 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-[10px] text-[var(--fg-primary)]"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          Shorten -10d
        </MagneticButton>

        <MagneticButton
          onClick={() => {
            regenerate.mutate({ planId: plan.id, rowVersion: plan.rowVersion }, { onSuccess: () => flash("Remaining days regenerated") });
          }}
          className="h-9 border border-[var(--accent-blue)]/40 bg-[var(--accent-blue)]/10 px-3 text-[10px] text-[var(--accent-blue)]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Regenerate remaining
        </MagneticButton>

        <MagneticButton
          onClick={() => duplicatePlan.mutate(plan.id, { onSuccess: (result) => router.push(`/plans/${result.newPlanId}`) })}
          className="h-9 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-[10px] text-[var(--fg-primary)]"
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          Duplicate
        </MagneticButton>

        <MagneticButton
          onClick={() => {
            setPlanStatus.mutate({ planId: plan.id, status: "archived", rowVersion: plan.rowVersion }, { onSuccess: () => router.push("/plans") });
          }}
          className="h-9 border border-[var(--accent-orange)]/40 bg-transparent px-3 text-[10px] text-[var(--accent-orange)]"
        >
          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
          Archive
        </MagneticButton>

        {setActivePlan.error || setPlanStatus.error || adjustPlan.error || regenerate.error || duplicatePlan.error ? (
          <p role="alert" className="w-full px-2 text-sm text-[var(--accent-orange)]">
            {(setActivePlan.error ?? setPlanStatus.error ?? adjustPlan.error ?? regenerate.error ?? duplicatePlan.error)?.message}
          </p>
        ) : null}
        {statusFeedback ? (
          <span
            role="status"
            aria-live="polite"
            className="ml-auto font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-blue)]"
          >
            ✓ {statusFeedback}
          </span>
        ) : null}
      </section>

      {/* PHASE JOURNEY BAR */}
      <section
        aria-label="Phase journey bar"
        className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
            [ PHASE JOURNEY BAR · {phases.length} PHASES ]
          </p>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-blue)]">
            CURRENT DAY {currentDayNum}
          </span>
        </div>

        <div className="relative mt-8">
          {/* Live CURRENT DAY marker above bar (zero label collision) */}
          <div
            className="pointer-events-none absolute -top-6 z-20 flex flex-col items-center"
            style={{ left: `${markerPct}%`, transform: "translateX(-50%)" }}
          >
            <span className="whitespace-nowrap rounded-[3px] bg-[var(--fg-primary)] px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase leading-none text-[var(--bg-primary)]">
              D{currentDayNum}
            </span>
            <span className="mt-0.5 h-2 w-2 rotate-45 bg-[var(--fg-primary)]" aria-hidden="true" />
          </div>

          <div className="flex h-12 w-full gap-1 overflow-hidden rounded-[6px]">
            {phases.map((phase) => {
              const spanDays = phase.endDay - phase.startDay + 1;
              const phaseTasks = planTasks.filter((t) => t.phaseId === phase.id);
              const phaseDone = phaseTasks.filter((t) => t.status === "done").length;
              const phaseFill = phaseTasks.length === 0 ? 0 : phaseDone / phaseTasks.length;

              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => setSelectedDayNum(phase.startDay)}
                  style={{ flexGrow: spanDays }}
                  title={`Phase ${phase.phaseIndex}: ${phase.title} (Days ${phase.startDay}–${phase.endDay})`}
                  className="group relative h-full min-w-[36px] overflow-hidden rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
                >
                  <motion.span
                    initial={reduced ? false : { scaleX: 0 }}
                    animate={{ scaleX: phaseFill }}
                    transition={{ duration: reduced ? 0 : 0.64, ease: [0.36, 0.33, 0, 1] }}
                    style={{
                      transformOrigin: "left center",
                      backgroundColor: ACCENT_MAP[phase.accent] ?? "var(--accent-blue)",
                    }}
                    className="absolute inset-0 opacity-85"
                    aria-hidden="true"
                  />
                  <span className="relative z-10 flex h-full items-center justify-between px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.04em] mix-blend-difference text-white">
                    <span className="truncate">P0{phase.phaseIndex}</span>
                    <span className="hidden sm:inline">{spanDays}D</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Phase legend cards */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {phases.map((phase) => {
            const phaseTasks = planTasks.filter((t) => t.phaseId === phase.id);
            const done = phaseTasks.filter((t) => t.status === "done").length;
            const pct = phaseTasks.length === 0 ? 0 : Math.round((done / phaseTasks.length) * 100);
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => setSelectedDayNum(phase.startDay)}
                className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-left transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                  <span>D{phase.startDay}–D{phase.endDay}</span>
                  <span className="tabular-nums">{pct}%</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold leading-snug">{phase.title}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* N-DAY CALENDAR HEATMAP */}
      <section aria-labelledby="heatmap-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
              [ {plan.durationDays}-DAY HEATMAP · CLICK ANY DAY TO INSPECT ]
            </p>
            <h2
              id="heatmap-heading"
              className="mt-1 font-sans text-2xl font-bold uppercase tracking-[-0.03em] md:text-3xl"
            >
              Daily execution grid
            </h2>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
            {(
              [
                { label: "Done", cls: "bg-[var(--accent-blue)]" },
                { label: "Partial", cls: "bg-[var(--accent-purple)]" },
                { label: "Missed", cls: "bg-[var(--accent-orange)]" },
                { label: "Upcoming", cls: "bg-[var(--bg-elevated)] border border-[var(--border-subtle)]" },
                { label: "Rest", cls: "border border-dashed border-[var(--border-subtle)]" },
              ] as const
            ).map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <span className={`h-3 w-3 rounded-[3px] ${item.cls}`} aria-hidden="true" />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 md:p-6">
          <div
            className="grid gap-1.5 sm:gap-2"
            style={{
              gridTemplateColumns: "repeat(auto-fill, minmax(36px, 1fr))",
            }}
          >
            {planDays.map((day) => {
              const dayTasks = tasksByDay.get(day.dayNumber) ?? [];
              const state = getDayHeatmapState(day, dayTasks, today);
              const isToday = day.scheduledDate === today;

              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setSelectedDayNum(day.dayNumber)}
                  aria-label={`Day ${day.dayNumber}, ${day.scheduledDate}, status ${state}, ${dayTasks.length} tasks`}
                  title={`Day ${day.dayNumber} · ${day.scheduledDate} · ${state.toUpperCase()}`}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-[5px] border font-mono text-[10px] font-medium tabular-nums transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] focus-visible:ring-offset-1 ${
                    HEATMAP_STYLE[state]
                  } ${isToday ? "ring-2 ring-[var(--fg-primary)] ring-offset-1" : ""}`}
                >
                  <span>{day.dayNumber}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Revisions Log */}
      {revisions.length > 0 ? (
        <section aria-labelledby="revisions-heading" className="space-y-3">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <h2 id="revisions-heading">[ REVISION HISTORY · {revisions.length} ]</h2>
          </div>
          <div className="divide-y divide-[var(--border-subtle)] rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5">
            {revisions.slice(0, 6).map((rev) => (
              <div key={rev.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-blue)]">
                    v{rev.version}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                    {rev.createdAt.slice(0, 10)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium">{rev.changeSummary}</p>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)]">Prompt: “{rev.prompt}”</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* DAY DETAIL DRAWER */}
      <AnimatePresence>
        {selectedDay ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.2 }}
              onClick={() => setSelectedDayNum(null)}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="day-drawer-title"
              initial={reduced ? false : { x: "100%" }}
              animate={{ x: 0 }}
              exit={reduced ? undefined : { x: "100%" }}
              transition={{ duration: reduced ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[480px] flex-col overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-primary)] p-6 md:p-7"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                    [ DAY {selectedDay.dayNumber} OF {plan.durationDays} · {selectedDay.scheduledDate} ]
                  </p>
                  <h2
                    id="day-drawer-title"
                    className="mt-2 font-sans text-2xl font-bold uppercase leading-[0.98] tracking-[-0.03em]"
                  >
                    {selectedDay.theme}
                  </h2>
                  <p className="mt-1 font-mono text-[11px] text-[var(--fg-muted)]">
                    {formatDisplayDate(
                      selectedDay.scheduledDate,
                      { weekday: "long", day: "numeric", month: "long" },
                      timezone,
                    )}{" "}
                    · {selectedDay.isRestDay ? "REST DAY" : formatDuration(selectedDay.targetMinutes)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDayNum(null)}
                  aria-label="Close day detail drawer"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Tasks */}
              <div className="mt-6 space-y-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                  [ TASKS · {selectedDayTasks.length} ]
                </p>
                {selectedDayTasks.length === 0 ? (
                  <div className="rounded-[10px] border border-dashed border-[var(--border-subtle)] p-5 text-center font-mono text-xs text-[var(--fg-muted)]">
                    Rest day or no scheduled blocks.
                  </div>
                ) : (
                  selectedDayTasks.map((task) => {
                    const isDone = task.status === "done";
                    return (
                      <div
                        key={task.id}
                        className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleTask(task)}
                            aria-pressed={isDone}
                            aria-label={`Mark "${task.title}" as ${isDone ? "pending" : "done"}`}
                            className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                              isDone
                                ? "border-[var(--accent-blue)] bg-[var(--accent-blue)] text-white"
                                : "border-[var(--border-strong)] bg-transparent"
                            }`}
                          >
                            {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                              {task.topicTag} · {task.difficulty.toUpperCase()} · {task.estimatedMinutes}M
                            </p>
                            <p
                              className={`mt-1 text-sm font-semibold ${
                                isDone ? "text-[var(--fg-muted)] line-through" : ""
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--fg-secondary)]">
                              {task.summary}
                            </p>

                            {/* Single-task reschedule */}
                            <div className="mt-3 flex items-center gap-2">
                              <Input
                                type="date"
                                aria-label={`Reschedule date for ${task.title}`}
                                value={rescheduleDates[task.id] ?? task.scheduledDate}
                                onChange={(e) =>
                                  setRescheduleDates((prev) => ({
                                    ...prev,
                                    [task.id]: e.target.value,
                                  }))
                                }
                                className="h-8 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => handleReschedule(task)}
                                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[5px] border border-[var(--border-strong)] px-2.5 font-mono text-[10px] uppercase"
                              >
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                Move
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Personal Day Notes */}
              <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                <Label htmlFor="day-notes-textarea">Personal notes</Label>
                {!selectedDay.isRestDay && plan.status !== "archived" ? (
                  <form className="mb-3 flex flex-wrap items-center gap-2" onSubmit={(event) => {
                    event.preventDefault();
                    const title = newTitle.trim();
                    if (title) addTask.mutate({ planId: plan.id, day: selectedDay.dayNumber, title, minutes: 30 }, { onSuccess: () => setNewTitle("") });
                  }}>
                    <Input aria-label="New task" placeholder="New study task" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} maxLength={140} />
                    <button type="submit" disabled={!newTitle.trim() || addTask.isPending} className="rounded-md border px-3 py-1.5 text-sm">Add 30-minute task</button>
                  </form>
                ) : null}
                {addTask.error || setTaskStatus.error || rescheduleTask.error || updateDayNotes.error ? (
                  <p role="alert" className="mb-2 text-sm text-[var(--accent-orange)]">{(addTask.error ?? setTaskStatus.error ?? rescheduleTask.error ?? updateDayNotes.error)?.message}</p>
                ) : null}
                <Textarea
                  id="day-notes-textarea"
                  rows={4}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Write takeaways, tricky edge cases, or links to revisit..."
                  className="mt-2 text-sm"
                />
                <div className="mt-3 flex items-center justify-between">
                  <Link
                    href="/dashboard"
                    className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                  >
                    Go to Today →
                  </Link>
                  <MagneticButton
                    onClick={handleSaveNotes}
                    className="h-9 bg-[var(--fg-primary)] px-4 text-[10px] text-[var(--bg-primary)]"
                  >
                    Save notes
                  </MagneticButton>
                </div>
              </div>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
