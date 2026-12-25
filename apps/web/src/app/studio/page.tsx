"use client";

import type {
  PlanDayRecord,
  PlanPhase,
  SkillLevel,
  StudioDraftInput,
  Task,
  components,
} from "@planx/types";
import { Badge, Input, Label, Textarea } from "@planx/ui";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GripVertical,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { useSaveRoadmap } from "@/hooks/use-planx-data";
import { useGoogleSignIn, useSession } from "@/hooks/use-session";
import { adaptDraft, apiWrite, draftEdits, streamDraft, studioInput, type StudioPayload } from "@/lib/data-client";
import { addDays, DEFAULT_TIMEZONE, formatDisplayDate, formatDuration, getTodayDateString } from "@/lib/date";
import {
  getTrackDef,
  GOAL_TRACKS,
} from "@/lib/roadmap-engine";
import { useUIStore } from "@/stores/ui-store";

const STEP_LABELS = [
  "Track",
  "Duration",
  "Profile",
  "Prompt",
  "Generate",
  "Customize",
  "Activate",
];

const WEEKDAYS = [
  { iso: 1, label: "Mon" },
  { iso: 2, label: "Tue" },
  { iso: 3, label: "Wed" },
  { iso: 4, label: "Thu" },
  { iso: 5, label: "Fri" },
  { iso: 6, label: "Sat" },
  { iso: 7, label: "Sun" },
];

const ACCENT_HEX: Record<string, string> = {
  blue: "var(--accent-blue)",
  purple: "var(--accent-purple)",
  magenta: "var(--accent-magenta)",
  orange: "var(--accent-orange)",
  yellow: "var(--accent-yellow)",
};

export default function PlannerStudioPage() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const session = useSession();
  const providers = useGoogleSignIn();
  const saveRoadmap = useSaveRoadmap();
  const studioPrefill = useUIStore((s) => s.studioPrefill);
  const setStudioPrefill = useUIStore((s) => s.setStudioPrefill);

  const timezone = session.data?.user.timezone ?? DEFAULT_TIMEZONE;
  const today = getTodayDateString(timezone);

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<StudioDraftInput>({
    track: "placements",
    customTrackName: "",
    customTrackDescription: "",
    title: "",
    durationDays: 100,
    skillLevel: "intermediate",
    weekdayHours: 3,
    weekendHours: 5,
    startDate: "",
    restWeekdays: [7],
    targetOutcome: "",
    targetDate: "",
    weakTopics: [],
    prompt: "",
  });

  // Streaming generation state (Step 5)
  const [generated, setGenerated] = useState<StudioPayload | null>(null);
  const [revealedPhaseCount, setRevealedPhaseCount] = useState(0);
  const [streamStatus, setStreamStatus] = useState("");
  const streamController = useRef<AbortController | null>(null);
  const [generating, setGenerating] = useState(false);
  const [refining, setRefining] = useState(false);

  // Pre-save Customizer state (Step 6)
  const [selectedDayNum, setSelectedDayNum] = useState(1);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskMins, setNewTaskMins] = useState(45);
  const [refinementInput, setRefinementInput] = useState("");
  const [refinementNote, setRefinementNote] = useState<string | null>(null);
  const [weakTopicInput, setWeakTopicInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Apply voice-agent prefill if opened from Voice Agent draft flow
  useEffect(() => {
    if (!studioPrefill) return;
    setDraft((prev) => ({
      ...prev,
      ...studioPrefill,
      targetDate: addDays(
        studioPrefill.startDate ?? prev.startDate,
        Math.max(7, Math.min(365, studioPrefill.durationDays ?? prev.durationDays)) - 1,
      ),
    }));
    if (studioPrefill.prompt) {
      setStep(3);
    }
    setStudioPrefill(null);
  }, [studioPrefill, setStudioPrefill]);

  useEffect(() => () => streamController.current?.abort(), []);

  const trackDef = getTrackDef(draft.track);
  const computedEndDate = addDays(draft.startDate || today, draft.durationDays - 1);

  const toggleRestDay = (iso: number) => {
    setDraft((prev) => ({
      ...prev,
      restWeekdays: prev.restWeekdays.includes(iso)
        ? prev.restWeekdays.filter((d) => d !== iso)
        : [...prev.restWeekdays, iso].sort(),
    }));
  };

  const toggleWeakTopic = (topic: string) => {
    setDraft((prev) => ({
      ...prev,
      weakTopics: prev.weakTopics.includes(topic)
        ? prev.weakTopics.filter((t) => t !== topic)
        : [...prev.weakTopics, topic],
    }));
  };

  const addCustomWeakTopic = () => {
    const clean = weakTopicInput.trim();
    if (!clean) return;
    if (!draft.weakTopics.includes(clean)) {
      setDraft((prev) => ({ ...prev, weakTopics: [...prev.weakTopics, clean] }));
    }
    setWeakTopicInput("");
  };

  const prepareDraft = async (manual: boolean) => {
    const account = session.data;
    if (!account || generating) return;
    const controller = new AbortController();
    streamController.current?.abort();
    streamController.current = controller;
    setError(null);
    setGenerated(null);
    setGenerating(true);
    setStep(4);
    setStreamStatus(manual ? "Preparing your study dates…" : "Generating your roadmap…");
    setRevealedPhaseCount(0);
    try {
      const result = manual
        ? await apiWrite<components["schemas"]["DraftResponse"]>("/plans/drafts", "POST", account.csrf_token, studioInput(draft))
        : await streamDraft(draft, account.csrf_token, controller.signal, (name, raw) => {
            if (name === "phase_chunk") {
              const phase = raw as components["schemas"]["PhaseOutlineItem"];
              setRevealedPhaseCount(phase.phase_index);
              setStreamStatus(`Generated phase ${phase.phase_index}, days ${phase.start_day}–${phase.end_day}.`);
            }
          });
      if (controller.signal.aborted) return;
      const payload = adaptDraft(result, account.user.id);
      setGenerated(payload);
      setRevealedPhaseCount(payload.phases.length);
      setSelectedDayNum(payload.planDays.find((day) => !day.isRestDay)?.dayNumber ?? 1);
      setStreamStatus("Roadmap ready to customize.");
      if (manual) setStep(5);
    } catch (failure) {
      if (controller.signal.aborted) return;
      setError(failure instanceof Error ? failure.message : "Could not prepare the roadmap.");
      setStep(3);
    } finally {
      if (streamController.current === controller) setGenerating(false);
    }
  };

  const handleNext = () => {
    setError(null);
    if (step === 0 && draft.track === "custom" && draft.customTrackName.trim().length < 2) {
      setError("Enter a custom track name for Build My Own.");
      return;
    }
    if (step === 1 && (draft.durationDays < 7 || draft.durationDays > 365)) {
      setError("Duration must be between 7 and 365 days.");
      return;
    }
    if (step === 3) {
      void prepareDraft(!providers.data?.planner);
      return;
    }
    setStep((s) => Math.min(6, s + 1));
  };

  const handleRenamePhase = (phaseId: string, nextTitle: string) => {
    setGenerated((prev) =>
      prev
        ? {
            ...prev,
            phases: prev.phases.map((p) => (p.id === phaseId ? { ...p, title: nextTitle } : p)),
          }
        : prev,
    );
  };

  const handleDropTaskOnDay = (taskId: string, targetDayNumber: number) => {
    setGenerated((prev) => {
      if (!prev) return prev;
      const targetDay = prev.planDays.find((d) => d.dayNumber === targetDayNumber);
      if (!targetDay || targetDay.isRestDay) return prev;
      const nextTasks = prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              dayNumber: targetDay.dayNumber,
              dayIndex: targetDay.dayNumber,
              phaseId: targetDay.phaseId,
              scheduledDate: targetDay.scheduledDate,
            }
          : t,
      );
      return { ...prev, tasks: nextTasks };
    });
    setDragTaskId(null);
    setSelectedDayNum(targetDayNumber);
  };

  const handleAddTask = () => {
    const clean = newTaskTitle.trim();
    if (!clean || !generated) return;
    const targetDay = generated.planDays.find((d) => d.dayNumber === selectedDayNum);
    if (!targetDay || targetDay.isRestDay) return;
    const existingCount = generated.tasks.filter((t) => t.dayNumber === selectedDayNum).length;
    const task: Task = {
      id: `custom-task-${Date.now()}`,
      planId: generated.plan.id,
      phaseId: targetDay.phaseId,
      goalId: generated.plan.id,
      goalTitle: generated.plan.title,
      title: clean,
      summary: "Manually added during Planner Studio customization.",
      topicTag: "CUSTOM",
      difficulty: "core",
      dayNumber: targetDay.dayNumber,
      dayIndex: targetDay.dayNumber,
      orderInDay: existingCount + 1,
      scheduledDate: targetDay.scheduledDate,
      estimatedMinutes: Math.max(15, Math.min(240, newTaskMins)),
      status: "pending",
      completedAt: null,
      rescheduleCount: 0,
      notes: "",
      resources: [],
    };
    setGenerated({ ...generated, tasks: [...generated.tasks, task] });
    setNewTaskTitle("");
  };

  const handleDeleteTask = (taskId: string) => {
    setGenerated((prev) =>
      prev ? { ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) } : prev,
    );
  };

  const handleUpdateDayCap = (dayNumber: number, minutes: number) => {
    setGenerated((prev) =>
      prev
        ? {
            ...prev,
            planDays: prev.planDays.map((d) =>
              d.dayNumber === dayNumber
                ? { ...d, targetMinutes: Math.max(0, Math.min(720, minutes)) }
                : d,
            ),
          }
        : prev,
    );
  };

  const handleApplyRefinement = async (instructionRaw?: string) => {
    const instruction = (instructionRaw ?? refinementInput).trim();
    const account = session.data;
    if (!instruction || !generated || !account || refining) return;
    setRefining(true);
    setError(null);
    try {
      const result = await apiWrite<components["schemas"]["DraftResponse"]>(
        "/plans/refine-draft", "POST", account.csrf_token,
        { draft_id: generated.draftId, draft_version: generated.draftVersion, edits: draftEdits(generated), instruction },
      );
      setGenerated(adaptDraft(result, account.user.id));
      setRefinementNote("Refinement applied. Review your changes before saving.");
      setRefinementInput("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not refine the roadmap.");
    } finally {
      setRefining(false);
    }
  };

  const handleSaveAndActivate = async () => {
    if (!generated) return;
    setError(null);
    try {
      const saved = await saveRoadmap.mutateAsync({ payload: generated, activate: true });
      router.replace(`/plans/${saved.plan.id}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save your roadmap.");
    }
  };

  const selectedDay: PlanDayRecord | undefined = useMemo(
    () => generated?.planDays.find((d) => d.dayNumber === selectedDayNum),
    [generated, selectedDayNum],
  );

  const selectedDayTasks = useMemo(
    () => (generated?.tasks ?? []).filter((t) => t.dayNumber === selectedDayNum),
    [generated, selectedDayNum],
  );

  const totalPlanHours = useMemo(() => {
    if (!generated) return 0;
    const mins = generated.tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);
    return Math.round(mins / 60);
  }, [generated]);

  // Visible window of days in customizer strip (compact, scrollable across all N days)
  const visibleDays = useMemo(() => {
    if (!generated) return [];
    return generated.planDays;
  }, [generated]);

  if (!session.data) {
    return (
      <main className="mx-auto max-w-md p-6 pt-20">
        <h1 className="text-3xl font-bold">Planner Studio</h1>
        {session.isPending ? <p role="status">Checking your session…</p> : session.isError
          ? <p role="alert">{session.error.message}</p>
          : <Link className="mt-4 inline-block underline" href="/login">Sign in to create a roadmap</Link>}
      </main>
    );
  }

  const ratioScale = Math.max(0.08, Math.min(1, draft.durationDays / 365));

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--fg-primary)]">
      {/* Minimal Studio Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--scene-nav)] px-4 py-3.5 backdrop-blur-[16px] md:px-8">
        <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] bg-[var(--fg-primary)] text-[var(--bg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
              aria-label="Back to dashboard"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                <path
                  d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </Link>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                [ PLANNER STUDIO ]
              </p>
              <p className="font-mono text-[11px] font-medium uppercase">
                Step {step + 1} / 7 — {STEP_LABELS[step]}
              </p>
            </div>
          </div>

          {/* Step pills (desktop) */}
          <div className="hidden items-center gap-1 lg:flex" aria-label="Studio steps">
            {STEP_LABELS.map((label, idx) => (
              <button
                key={label}
                type="button"
                disabled={idx > step && !generated}
                onClick={() => {
                  if (idx <= step || generated) setStep(idx);
                }}
                className={`rounded-[5px] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors ${
                  idx === step
                    ? "bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                    : idx < step
                      ? "bg-[var(--bg-surface)] text-[var(--fg-primary)]"
                      : "text-[var(--fg-muted)] opacity-50"
                }`}
              >
                {String(idx + 1).padStart(2, "0")} {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/dashboard"
              className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
            >
              Exit
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-4 py-10 md:px-8 md:py-14">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -10 }}
            transition={{ duration: reduced ? 0 : 0.28, ease: [0.36, 0.33, 0, 1] }}
          >
            {/* STEP 1: GOAL TRACK */}
            {step === 0 ? (
              <section>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  [ 01 / GOAL TRACK ]
                </p>
                <h1 className="mt-3 font-sans text-[clamp(2.2rem,5vw,4rem)] font-bold uppercase leading-[0.9] tracking-[-0.04em]">
                  Pick your roadmap track
                </h1>
                <p className="mt-3 max-w-[60ch] text-sm text-[var(--fg-secondary)] md:text-base">
                  Choose one of PlanX&apos;s original curated tracks or define your own subject from scratch.
                </p>

                <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  {GOAL_TRACKS.map((track) => {
                    const selected = draft.track === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            track: track.id,
                            weakTopics: track.suggestedTopics.slice(0, 2),
                          }))
                        }
                        className={`flex flex-col items-start rounded-[13.5px] border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                          selected
                            ? "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)]/60"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-8 rounded-[3px]"
                            style={{ backgroundColor: ACCENT_HEX[track.accent] }}
                          />
                          {selected ? (
                            <Check className="h-4 w-4 text-[var(--fg-primary)]" aria-hidden="true" />
                          ) : null}
                        </div>
                        <span className="mt-4 text-lg font-semibold tracking-[-0.02em]">
                          {track.label}
                        </span>
                        <span className="mt-1.5 text-xs leading-[1.55] text-[var(--fg-secondary)]">
                          {track.description}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {draft.track === "custom" ? (
                  <div className="mt-6 grid grid-cols-1 gap-4 rounded-[13.5px] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 md:grid-cols-2">
                    <div>
                      <Label htmlFor="custom-track-name">Custom field name</Label>
                      <Input
                        id="custom-track-name"
                        value={draft.customTrackName}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, customTrackName: e.target.value }))
                        }
                        placeholder="e.g., Rust Systems Programming"
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="custom-track-desc">Short description</Label>
                      <Input
                        id="custom-track-desc"
                        value={draft.customTrackDescription}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, customTrackDescription: e.target.value }))
                        }
                        placeholder="Ownership, async Tokio, and CLI projects"
                        className="mt-1.5"
                      />
                    </div>
                  </div>
                ) : null}
              </section>
            ) : null}

            {/* STEP 2: DURATION (N DAYS) */}
            {step === 1 ? (
              <section>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  [ 02 / DURATION · 7 TO 365 DAYS ]
                </p>
                <h1 className="mt-3 font-sans text-[clamp(2.2rem,5vw,4rem)] font-bold uppercase leading-[0.9] tracking-[-0.04em]">
                  How many days?
                </h1>
                <p className="mt-3 max-w-[60ch] text-sm text-[var(--fg-secondary)] md:text-base">
                  PlanX builds true multi-phase N-day roadmaps—not fixed weekly calendars.
                </p>

                <div className="mt-8 grid grid-cols-3 gap-3 sm:max-w-[520px]">
                  {[30, 60, 100].map((preset) => {
                    const active = draft.durationDays === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, durationDays: preset }))}
                        className={`rounded-[13.5px] border py-5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                          active
                            ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <span className="block font-sans text-3xl font-bold tabular-nums md:text-4xl">
                          {preset}
                        </span>
                        <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.1em] opacity-75">
                          DAYS
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 max-w-[340px]">
                  <Label htmlFor="custom-duration">Custom duration (7–365 days)</Label>
                  <div className="mt-1.5 flex items-center gap-3">
                    <Input
                      id="custom-duration"
                      type="number"
                      min={7}
                      max={365}
                      value={draft.durationDays}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setDraft((prev) => ({
                          ...prev,
                          durationDays: Number.isFinite(val) ? val : 30,
                        }));
                      }}
                    />
                    <span className="font-mono text-xs uppercase text-[var(--fg-muted)]">days</span>
                  </div>
                </div>

                {/* Live Animated Proportional Timeline Bar */}
                <div className="mt-10 rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em]">
                    <span className="text-[var(--fg-muted)]">
                      [ LIVE HORIZON · {Math.max(7, Math.min(365, draft.durationDays))} DAYS ]
                    </span>
                    <span className="tabular-nums text-[var(--fg-primary)]">
                      {formatDisplayDate(draft.startDate || today, { day: "numeric", month: "short" }, timezone)} →{" "}
                      {formatDisplayDate(computedEndDate, { day: "numeric", month: "short", year: "numeric" }, timezone)}
                    </span>
                  </div>

                  <div className="mt-5 h-10 w-full overflow-hidden rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
                    <motion.div
                      animate={{ scaleX: ratioScale }}
                      transition={{ duration: reduced ? 0 : 0.48, ease: [0.36, 0.33, 0, 1] }}
                      style={{ transformOrigin: "left center" }}
                      className="grid h-full w-full grid-cols-4 gap-1 overflow-hidden rounded-[4px]"
                    >
                      <span className="h-full rounded-[2px] bg-[var(--accent-blue)]" />
                      <span className="h-full rounded-[2px] bg-[var(--accent-purple)]" />
                      <span className="h-full rounded-[2px] bg-[var(--accent-orange)]" />
                      <span className="h-full rounded-[2px] bg-[var(--accent-yellow)]" />
                    </motion.div>
                  </div>

                  <div className="relative mt-3 h-4 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                    <span className="absolute left-0">DAY 01</span>
                    <span className="absolute -translate-x-1/2" style={{ left: `${(60 / 365) * 100}%` }}>60D</span>
                    <span className="absolute -translate-x-1/2" style={{ left: `${(100 / 365) * 100}%` }}>100D</span>
                    <span className="absolute -translate-x-1/2" style={{ left: `${(180 / 365) * 100}%` }}>180D</span>
                    <span className="absolute right-0">365D</span>
                  </div>
                </div>
              </section>
            ) : null}

            {/* STEP 3: LEARNER PROFILE */}
            {step === 2 ? (
              <section>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  [ 03 / LEARNER PROFILE ]
                </p>
                <h1 className="mt-3 font-sans text-[clamp(2.2rem,5vw,4rem)] font-bold uppercase leading-[0.9] tracking-[-0.04em]">
                  Calibrate your pace
                </h1>

                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-5 rounded-[13.5px] bg-[var(--bg-surface)] p-6">
                    <div>
                      <Label>Current skill level</Label>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {(["beginner", "intermediate", "advanced"] as SkillLevel[]).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setDraft((prev) => ({ ...prev, skillLevel: lvl }))}
                            className={`rounded-[6px] border py-2.5 font-mono text-[11px] uppercase tracking-[0.08em] ${
                              draft.skillLevel === lvl
                                ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)]"
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="weekday-hours">Weekday hrs/day</Label>
                        <Input
                          id="weekday-hours"
                          type="number"
                          step={0.5}
                          min={0.5}
                          max={12}
                          value={draft.weekdayHours}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              weekdayHours: Math.max(0.5, Number(e.target.value) || 1),
                            }))
                          }
                          className="mt-1.5"
                        />
                      </div>
                      <div>
                        <Label htmlFor="weekend-hours">Weekend hrs/day</Label>
                        <Input
                          id="weekend-hours"
                          type="number"
                          step={0.5}
                          min={0.5}
                          max={14}
                          value={draft.weekendHours}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              weekendHours: Math.max(0.5, Number(e.target.value) || 2),
                            }))
                          }
                          className="mt-1.5"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="start-date">Start date ({timezone})</Label>
                        <Input
                          id="start-date"
                          type="date"
                          value={draft.startDate || today}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, startDate: e.target.value }))
                          }
                          className="mt-1.5"
                        />
                      </div>
                      <div>
                        <Label htmlFor="target-date">Target date</Label>
                        <Input
                          id="target-date"
                          type="date"
                          value={draft.targetDate || computedEndDate}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, targetDate: e.target.value }))
                          }
                          className="mt-1.5"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-5 rounded-[13.5px] bg-[var(--bg-surface)] p-6">
                    <div>
                      <Label htmlFor="target-outcome">Target outcome</Label>
                      <Input
                        id="target-outcome"
                        value={draft.targetOutcome}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, targetOutcome: e.target.value }))
                        }
                        placeholder="e.g., Ready for product company interviews"
                        className="mt-1.5"
                      />
                    </div>

                    <div>
                      <Label>Weekly rest days</Label>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {WEEKDAYS.map((day) => {
                          const isRest = draft.restWeekdays.includes(day.iso);
                          return (
                            <button
                              key={day.iso}
                              type="button"
                              aria-pressed={isRest}
                              onClick={() => toggleRestDay(day.iso)}
                              className={`rounded-[6px] border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.06em] ${
                                isRest
                                  ? "border-[var(--accent-yellow)] bg-[var(--accent-yellow)] text-black"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)]"
                              }`}
                            >
                              {day.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <Label>Weak topics to reinforce</Label>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {trackDef.suggestedTopics.map((topic) => {
                          const active = draft.weakTopics.includes(topic);
                          return (
                            <button
                              key={topic}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleWeakTopic(topic)}
                              className={`rounded-[6px] border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] ${
                                active
                                  ? "border-[var(--accent-orange)] bg-[var(--accent-orange)] text-white"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)]"
                              }`}
                            >
                              {topic}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2.5 flex gap-2">
                        <Input
                          value={weakTopicInput}
                          onChange={(e) => setWeakTopicInput(e.target.value)}
                          placeholder="Add another weak topic..."
                          aria-label="Add custom weak topic"
                        />
                        <MagneticButton
                          onClick={addCustomWeakTopic}
                          className="h-11 border border-[var(--border-strong)] bg-transparent px-3 text-[var(--fg-primary)]"
                        >
                          Add
                        </MagneticButton>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {/* STEP 4: CONTEXT PROMPT */}
            {step === 3 ? (
              <section>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  [ 04 / CONTEXT PROMPT ]
                </p>
                <h1 className="mt-3 font-sans text-[clamp(2.2rem,5vw,4rem)] font-bold uppercase leading-[0.9] tracking-[-0.04em]">
                  Describe your goal
                </h1>

                <div className="mt-8 space-y-5">
                  <div>
                    <Label htmlFor="studio-prompt">Your goal & constraints</Label>
                    <Textarea
                      id="studio-prompt"
                      rows={5}
                      value={draft.prompt}
                      onChange={(e) => setDraft((prev) => ({ ...prev, prompt: e.target.value }))}
                      placeholder="100 days to crack product company interviews, I know Java, weak in graphs and DP, 3h weekdays, 5h weekends..."
                      className="mt-1.5 text-base"
                    />
                  </div>

                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      [ STARTER PROMPTS ]
                    </p>
                    <div className="mt-2.5 flex flex-col gap-2">
                      {trackDef.starterPrompts.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, prompt: chip }))}
                          className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-left text-sm text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg-primary)]"
                        >
                          “{chip}”
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="studio-title">Roadmap title (optional)</Label>
                    <Input
                      id="studio-title"
                      value={draft.title}
                      onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder={`${trackDef.label} ${draft.durationDays} Days`}
                      className="mt-1.5 max-w-md"
                    />
                  </div>
                </div>
              </section>
            ) : null}

            {/* STEP 5: STREAMING GENERATION */}
            {step === 4 && !generated ? (
              <p role="status" className="py-12">{streamStatus}</p>
            ) : null}
            {step === 4 && generated ? (
              <section aria-live="polite">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent-purple)]">
                      [ 05 / CHUNKED STREAM GENERATION ]
                    </p>
                    <h1 className="mt-3 font-sans text-[clamp(2rem,4.5vw,3.5rem)] font-bold uppercase leading-[0.92] tracking-[-0.04em]">
                      {revealedPhaseCount < generated.phases.length
                        ? "Building your roadmap..."
                        : "Roadmap generated"}
                    </h1>
                  </div>
                  <Badge tone={revealedPhaseCount < generated.phases.length ? "purple" : "blue"}>
                    {revealedPhaseCount} / {generated.phases.length} PHASES
                  </Badge>
                </div>

                <p className="mt-3 font-mono text-xs text-[var(--fg-muted)]">{streamStatus}</p>

                <div className="mt-8 space-y-4">
                  {generated.phases.map((phase, idx) => {
                    const revealed = idx < revealedPhaseCount;
                    const phaseDayCount = phase.endDay - phase.startDay + 1;
                    return (
                      <motion.div
                        key={phase.id}
                        initial={reduced ? false : { opacity: 0, y: 16 }}
                        animate={{ opacity: revealed ? 1 : 0.35, y: 0 }}
                        transition={{ duration: reduced ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
                        className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:p-6"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span
                              className="h-3 w-3 rounded-[3px]"
                              style={{ backgroundColor: ACCENT_HEX[phase.accent] }}
                              aria-hidden="true"
                            />
                            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                              [ PHASE 0{phase.phaseIndex} · DAYS {phase.startDay}–{phase.endDay} ]
                            </span>
                          </div>
                          <span className="font-mono text-[11px] tabular-nums text-[var(--fg-muted)]">
                            {phaseDayCount} days
                          </span>
                        </div>

                        {revealed ? (
                          <>
                            <h2 className="mt-3 text-xl font-bold tracking-[-0.02em]">
                              {phase.title}
                            </h2>
                            <p className="mt-1 text-sm text-[var(--fg-secondary)]">{phase.goal}</p>
                            <div className="mt-4 flex flex-wrap gap-1">
                              {Array.from({ length: Math.min(phaseDayCount, 28) }).map((_, d) => (
                                <span
                                  key={d}
                                  className="h-2.5 w-2.5 rounded-[2px]"
                                  style={{ backgroundColor: ACCENT_HEX[phase.accent], opacity: 0.45 + (d % 3) * 0.2 }}
                                  aria-hidden="true"
                                />
                              ))}
                            </div>
                          </>
                        ) : (
                          <div className="mt-4 space-y-2.5">
                            <div className="h-5 w-48 animate-pulse rounded bg-[var(--border-subtle)] motion-reduce:animate-none" />
                            <div className="h-4 w-80 max-w-full animate-pulse rounded bg-[var(--border-subtle)] motion-reduce:animate-none" />
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* STEP 6: INTERACTIVE PRE-SAVE CUSTOMIZER */}
            {step === 5 && generated ? (
              <section className="space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                      [ 06 / PRE-SAVE CUSTOMIZER ]
                    </p>
                    <h1 className="mt-2 font-sans text-[clamp(2rem,4vw,3.2rem)] font-bold uppercase leading-[0.92] tracking-[-0.04em]">
                      Refine before saving
                    </h1>
                  </div>
                  <p className="font-mono text-xs text-[var(--fg-muted)]">
                    {generated.plan.durationDays} days · {generated.tasks.length} tasks · ~{totalPlanHours}h
                  </p>
                </div>

                {/* Natural-language refinement bar */}
                <div className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 md:p-5">
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <Input
                      value={refinementInput}
                      onChange={(e) => setRefinementInput(e.target.value)}
                      placeholder='Refine: "make it harder", "add more DP", "compress to 60 days"...'
                      aria-label="Natural language refinement"
                      className="flex-1"
                    />
                    <MagneticButton
                      onClick={() => handleApplyRefinement()}
                      className="h-11 bg-[var(--fg-primary)] px-4 text-[var(--bg-primary)]"
                    >
                      <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Refine
                    </MagneticButton>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {["make it harder", "add more DP", "compress to 60 days"].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleApplyRefinement(chip)}
                        className="rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                  {refinementNote ? (
                    <p
                      role="status"
                      className="mt-3 font-mono text-[11px] text-[var(--accent-blue)]"
                    >
                      ✓ {refinementNote}
                    </p>
                  ) : null}
                </div>

                {/* Phase renaming row */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                  {generated.phases.map((phase: PlanPhase) => (
                    <div
                      key={phase.id}
                      className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                        [ P0{phase.phaseIndex} · D{phase.startDay}–{phase.endDay} ]
                      </p>
                      <input
                        value={phase.title}
                        onChange={(e) => handleRenamePhase(phase.id, e.target.value)}
                        aria-label={`Rename Phase ${phase.phaseIndex}`}
                        className="mt-2 w-full rounded-[5px] border border-transparent bg-[var(--bg-elevated)] px-2 py-1.5 text-xs font-semibold focus:border-[var(--accent-blue)] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                {/* Day Strip (drop targets) + Active Day Editor */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
                  <div>
                    <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      [ DROP A TASK ON ANY DAY TILE TO MOVE IT · SHOWING DAYS 1–{visibleDays.length} ]
                    </p>
                    <div className="grid grid-cols-6 gap-2 sm:grid-cols-7">
                      {visibleDays.map((day) => {
                        const count = generated.tasks.filter((t) => t.dayNumber === day.dayNumber).length;
                        const active = day.dayNumber === selectedDayNum;
                        return (
                          <button
                            key={day.id}
                            type="button"
                            onClick={() => setSelectedDayNum(day.dayNumber)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragTaskId) handleDropTaskOnDay(dragTaskId, day.dayNumber);
                            }}
                            className={`rounded-[6px] border p-2 text-left transition-colors ${
                              active
                                ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                                : day.isRestDay
                                  ? "border-dashed border-[var(--border-subtle)] bg-transparent text-[var(--fg-muted)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                            }`}
                          >
                            <span className="block font-mono text-[10px] tabular-nums">
                              D{String(day.dayNumber).padStart(2, "0")}
                            </span>
                            <span className="mt-1 block font-mono text-[9px] opacity-75">
                              {day.isRestDay ? "REST" : `${count}T`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Selected Day Editor */}
                  <div className="rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em]">
                        DAY {selectedDayNum}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                        {selectedDay?.scheduledDate}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                      <Label htmlFor="day-cap-input">Hour cap (min)</Label>
                      <input
                        id="day-cap-input"
                        type="number"
                        min={0}
                        max={720}
                        step={15}
                        value={selectedDay?.targetMinutes ?? 0}
                        onChange={(e) =>
                          handleUpdateDayCap(selectedDayNum, Number(e.target.value) || 0)
                        }
                        className="w-24 rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 font-mono text-xs tabular-nums"
                      />
                    </div>

                    <div className="mt-4 space-y-2">
                      {selectedDayTasks.length === 0 ? (
                        <p className="py-4 text-center font-mono text-[10px] uppercase text-[var(--fg-muted)]">
                          No tasks on this day
                        </p>
                      ) : (
                        selectedDayTasks.map((task) => (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={() => setDragTaskId(task.id)}
                            className="flex items-start justify-between gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                          >
                            <div className="flex min-w-0 items-start gap-2">
                              <GripVertical
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-grab text-[var(--fg-muted)]"
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium">{task.title}</p>
                                <p className="mt-0.5 font-mono text-[9px] uppercase text-[var(--fg-muted)]">
                                  {task.topicTag} · {formatDuration(task.estimatedMinutes)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(task.id)}
                              aria-label={`Delete ${task.title}`}
                              className="rounded p-1 text-[var(--fg-muted)] hover:text-[var(--accent-orange)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="mt-4 flex gap-2 border-t border-[var(--border-subtle)] pt-4">
                      <Input
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder="Add task..."
                        aria-label="New task title"
                        className="h-9 text-xs"
                      />
                      <input
                        type="number"
                        min={15}
                        max={240}
                        value={newTaskMins}
                        onChange={(e) => setNewTaskMins(Number(e.target.value) || 30)}
                        aria-label="Task minutes"
                        className="h-9 w-16 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleAddTask}
                        aria-label="Add task to selected day"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {/* STEP 7: SAVE & ACTIVATE */}
            {step === 6 && generated ? (
              <section>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent-blue)]">
                  [ 07 / SAVE &amp; ACTIVATE ]
                </p>
                <h1 className="mt-3 font-sans text-[clamp(2.2rem,5vw,4rem)] font-bold uppercase leading-[0.9] tracking-[-0.04em]">
                  Launch your roadmap
                </h1>

                <div className="mt-8 rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-sans text-2xl font-bold uppercase tracking-[-0.03em] md:text-3xl">
                      {generated.plan.title}
                    </h2>
                    <Badge tone="blue">{generated.plan.durationDays} DAYS</Badge>
                  </div>

                  <dl className="mt-6 grid grid-cols-2 gap-6 border-t border-[var(--border-subtle)] pt-6 md:grid-cols-4">
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                        Window ({timezone})
                      </dt>
                      <dd className="mt-1 font-mono text-xs tabular-nums">
                        {generated.plan.startDate} → {generated.plan.endDate}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                        Phases
                      </dt>
                      <dd className="mt-1 font-mono text-xs tabular-nums">
                        {generated.phases.length} contiguous (1–{generated.plan.durationDays})
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                        Tasks
                      </dt>
                      <dd className="mt-1 font-mono text-xs tabular-nums">
                        {generated.tasks.length} scheduled (~{totalPlanHours}h)
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                        Daily Split
                      </dt>
                      <dd className="mt-1 font-mono text-xs tabular-nums">
                        {draft.weekdayHours}h / {draft.weekendHours}h wknd
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>
            ) : null}
          </motion.div>
        </AnimatePresence>

        {error ? (
          <p role="alert" className="mt-5 font-mono text-xs text-[var(--accent-orange)]">
            {error}
          </p>
        ) : null}

        {/* Footer nav */}
        <div className="mt-10 flex items-center justify-between border-t border-[var(--border-subtle)] pt-6">
          <MagneticButton
            disabled={generating || refining || saveRoadmap.isPending}
            onClick={() => (step === 0 ? router.push("/dashboard") : setStep((s) => s - 1))}
            className="h-11 border border-[var(--border-subtle)] bg-transparent px-4 text-[var(--fg-primary)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {step === 0 ? "Cancel" : "Back"}
          </MagneticButton>

          {step === 3 && providers.data?.planner ? (
            <button type="button" className="rounded-md border px-3 py-2 text-sm" onClick={() => void prepareDraft(true)}>
              Build manually
            </button>
          ) : null}
          {step < 6 ? (
            <MagneticButton
              disabled={generating || refining || (step === 4 && !generated)}
              onClick={handleNext}
              className="h-11 bg-[var(--fg-primary)] px-5 text-[var(--bg-primary)]"
            >
              {step === 3 ? (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {providers.data?.planner ? "Generate roadmap" : "Build manually"}
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </MagneticButton>
          ) : (
            <MagneticButton
              onClick={() => void handleSaveAndActivate()}
              disabled={saveRoadmap.isPending || refining}
              className="h-12 bg-[var(--accent-blue)] px-6 text-white"
            >
              {saveRoadmap.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Check className="h-4 w-4" aria-hidden="true" />
              )}
              Save &amp; Activate
            </MagneticButton>
          )}
        </div>
      </main>
    </div>
  );
}
