import type {
  AppSnapshot, CreateRoadmapPayload, GoalCategory, Plan, PlanDayRecord, PlanPhase, ProgressStats,
  StudioDraftInput, Task, UserProfile, VoiceSettings, components,
} from "@planx/types";
import type { Session } from "@/hooks/use-session";
import { apiJson, apiRequest } from "@/lib/api";
import { addDays } from "@/lib/date";

type Schemas = components["schemas"];
export type StudioPayload = Pick<CreateRoadmapPayload, "plan" | "phases" | "planDays" | "tasks"> & {
  draftId: string;
  draftVersion: number;
};

const ROOT = "/api/v1";
const categoryFor = (track: Plan["track"]): GoalCategory =>
  track === "placements" || track === "dsa" ? "dsa" : track === "web-dev" ? "web-dev" :
    track === "competitive-exams" || track === "aptitude" ? "exam-prep" : "custom";

export function adaptUser(user: Schemas["UserProfile"]): UserProfile {
  return { id: user.id, email: user.email, displayName: user.display_name, timezone: user.timezone, createdAt: user.created_at };
}

export function adaptVoice(voice: Schemas["VoiceSettings"]): VoiceSettings {
  return { wakeName: voice.wake_name, ttsEnabled: voice.tts_enabled, speechRate: voice.speech_rate, selectedVoiceName: voice.selected_voice_name };
}

export function adaptPlan(plan: Schemas["PlanView"], stats?: Schemas["PlanSummary"]): Plan {
  return {
    id: plan.id, userId: plan.user_id, title: plan.title, track: plan.track, category: categoryFor(plan.track),
    customTrackName: plan.custom_track_name ?? undefined, customTrackDescription: plan.custom_track_description ?? undefined,
    description: plan.description ?? "", skillLevel: plan.skill_level, durationDays: plan.duration_days,
    weekdayMinutes: plan.weekday_minutes, weekendMinutes: plan.weekend_minutes, startDate: plan.start_date,
    endDate: plan.end_date, targetOutcome: plan.target_outcome ?? undefined, targetDate: plan.target_date ?? undefined,
    restWeekdays: plan.rest_weekdays, weakTopics: plan.weak_topics, status: plan.status, accent: plan.accent,
    version: plan.version, rowVersion: plan.row_version, sourcePrompt: plan.source_prompt ?? undefined,
    createdAt: plan.created_at, updatedAt: plan.updated_at, totalTasks: stats?.total_tasks,
    completedTasks: stats?.completed_tasks, completionPercent: stats?.completion_percent,
    remainingDays: stats?.remaining_days, currentDayNumber: stats?.current_day_number,
  };
}

export function adaptTask(task: Schemas["TaskView"], title: string): Task {
  return {
    id: task.id, goalId: task.plan_id, planId: task.plan_id, goalTitle: title, phaseId: task.phase_id,
    title: task.title, summary: task.summary, topicTag: task.topic_tag, difficulty: task.difficulty,
    dayIndex: task.day_number, dayNumber: task.day_number, orderInDay: task.order_in_day,
    scheduledDate: task.scheduled_date, estimatedMinutes: task.estimated_minutes, status: task.status,
    completedAt: task.completed_at, rescheduleCount: task.reschedule_count, notes: task.notes, resources: task.resources,
  };
}

export function adaptProgress(progress: Schemas["ProgressResponse"]): ProgressStats {
  return {
    totalTasks: progress.total_tasks, completedTasks: progress.completed_tasks, pendingTasks: progress.pending_tasks,
    skippedTasks: progress.skipped_tasks, overdueTasks: progress.overdue_tasks, completionPercent: progress.completion_percent,
    streakDays: progress.streak_days, totalMinutesToday: progress.total_minutes_today,
    completedMinutesToday: progress.completed_minutes_today, totalLoggedMinutes: progress.total_logged_minutes,
    totalPlannedMinutes: progress.total_planned_minutes,
    topicCoverage: progress.topic_coverage.map((item) => ({
      topicTag: item.topic_tag, totalTasks: item.total_tasks, completedTasks: item.completed_tasks,
      totalMinutes: item.total_minutes, completedMinutes: item.completed_minutes, percent: item.percent,
    })),
    timelinePoints: progress.timeline_points.map((point) => ({
      dayNumber: point.day_number, date: point.date, plannedCumulative: point.planned_cumulative,
      actualCumulative: point.actual_cumulative,
    })),
  };
}

export function adaptWorkspace(session: Session, plans: Plan[], detail?: Schemas["RoadmapDetail"]): AppSnapshot {
  return {
    user: adaptUser(session.user), activePlanId: session.active_plan_id, voiceSettings: adaptVoice(session.voice_settings),
    plans, goals: [], messages: [],
    phases: detail?.phases.map((phase) => ({
      id: phase.id, planId: phase.plan_id, phaseIndex: phase.phase_index, title: phase.title, goal: phase.goal,
      summary: phase.summary ?? "", startDay: phase.start_day, endDay: phase.end_day, accent: phase.accent,
    })) ?? [],
    planDays: detail?.plan_days.map((day) => ({
      id: day.id, planId: day.plan_id, phaseId: day.phase_id, dayNumber: day.day_number,
      scheduledDate: day.scheduled_date, theme: day.theme, targetMinutes: day.target_minutes,
      isRestDay: day.is_rest_day, notes: day.notes,
    })) ?? [],
    tasks: detail?.tasks.map((task) => adaptTask(task, detail.plan.title)) ?? [],
    revisions: detail?.revisions.map((revision) => ({
      id: revision.id, planId: revision.plan_id, version: revision.version, prompt: revision.prompt,
      changeSummary: revision.change_summary, diffSummary: revision.diff_summary, createdAt: revision.created_at,
    })) ?? [],
  };
}

export function studioInput(draft: StudioDraftInput): Schemas["PlanCreateRequest"] {
  return {
    track: draft.track, timezone: "Asia/Kolkata", custom_track_name: draft.track === "custom" ? draft.customTrackName : null,
    custom_track_description: draft.track === "custom" ? draft.customTrackDescription : null,
    title: draft.title || null, duration_days: draft.durationDays, skill_level: draft.skillLevel,
    weekday_minutes: Math.round(draft.weekdayHours * 60), weekend_minutes: Math.round(draft.weekendHours * 60),
    start_date: draft.startDate || null, rest_weekdays: draft.restWeekdays, weak_topics: draft.weakTopics,
    target_outcome: draft.targetOutcome || null, target_date: draft.targetDate || null, prompt: draft.prompt,
  };
}

export function adaptDraft(draft: Schemas["DraftResponse"], owner: string): StudioPayload {
  const { inputs, content } = draft;
  const plan: Plan = {
    id: draft.draft_id, userId: owner, title: content.title, track: inputs.track, category: categoryFor(inputs.track),
    customTrackName: inputs.custom_track_name ?? undefined, customTrackDescription: inputs.custom_track_description ?? undefined,
    description: content.description, skillLevel: inputs.skill_level, durationDays: inputs.duration_days,
    weekdayMinutes: inputs.weekday_minutes, weekendMinutes: inputs.weekend_minutes, startDate: draft.start_date,
    endDate: draft.end_date, targetOutcome: inputs.target_outcome ?? undefined, targetDate: inputs.target_date ?? undefined,
    restWeekdays: inputs.rest_weekdays ?? [], weakTopics: inputs.weak_topics ?? [], status: "draft",
    accent: content.phases[0]?.accent ?? "blue", version: draft.draft_version, rowVersion: draft.draft_version,
    sourcePrompt: inputs.prompt, createdAt: "", updatedAt: "",
  };
  const phases: PlanPhase[] = content.phases.map((phase, index) => ({
    id: `${draft.draft_id}-phase-${index + 1}`, planId: plan.id, phaseIndex: index + 1,
    title: phase.title, goal: phase.goal, summary: phase.summary, accent: phase.accent,
    startDay: phase.start_day, endDay: phase.end_day,
  }));
  const tasks: Task[] = [];
  const planDays: PlanDayRecord[] = content.days.map((day) => {
    const phase = phases.find((item) => day.day_number >= item.startDay && day.day_number <= item.endDay);
    if (!phase) throw new Error("PlanX returned an invalid phase range.");
    const scheduledDate = addDays(draft.start_date, day.day_number - 1);
    const weekday = new Date(`${scheduledDate}T12:00:00Z`).getUTCDay() || 7;
    for (const [index, task] of (day.tasks ?? []).entries()) {
      tasks.push(adaptTask({
        ...task, resources: task.resources ?? [], id: `${draft.draft_id}-day-${day.day_number}-task-${index}`,
        plan_id: plan.id, phase_id: phase.id, day_number: day.day_number,
        order_in_day: index + 1, scheduled_date: scheduledDate, status: "pending", completed_at: null, reschedule_count: 0,
      }, plan.title));
    }
    return {
      id: `${draft.draft_id}-day-${day.day_number}`, planId: plan.id, phaseId: phase.id,
      dayNumber: day.day_number, scheduledDate, theme: day.theme, targetMinutes: day.target_minutes,
      isRestDay: (inputs.rest_weekdays ?? []).includes(weekday), notes: day.notes,
    };
  });
  return { draftId: draft.draft_id, draftVersion: draft.draft_version, plan, phases, planDays, tasks };
}

export function draftEdits(payload: StudioPayload): Schemas["DraftContent"] {
  return {
    title: payload.plan.title, description: payload.plan.description,
    phases: payload.phases.map((phase) => ({
      title: phase.title, goal: phase.goal, summary: phase.summary, start_day: phase.startDay,
      end_day: phase.endDay, accent: phase.accent,
    })),
    days: payload.planDays.map((day) => ({
      day_number: day.dayNumber, theme: day.theme, target_minutes: day.targetMinutes, notes: day.notes,
      tasks: payload.tasks.filter((task) => task.dayNumber === day.dayNumber).sort((a,b) => a.orderInDay - b.orderInDay)
        .map((task) => ({
          title: task.title, summary: task.summary, topic_tag: task.topicTag, difficulty: task.difficulty,
          estimated_minutes: task.estimatedMinutes, notes: task.notes, resources: task.resources,
        })),
    })),
  };
}

export async function readPlans(signal: AbortSignal): Promise<Plan[]> {
  const plans: Plan[] = [];
  let cursor: string | null = null;
  do {
    const path: string = cursor ? `${ROOT}/plans?limit=100&cursor=${encodeURIComponent(cursor)}` : `${ROOT}/plans?limit=100`;
    const page: Schemas["PlanListResponse"] = await apiJson(path, { signal });
    plans.push(...page.plans.map((plan) => adaptPlan(plan, plan)));
    cursor = page.next_cursor ?? null;
  } while (cursor);
  return plans.sort((a,b) => b.createdAt.localeCompare(a.createdAt));
}

export function apiRead<T>(path: string, signal?: AbortSignal): Promise<T> {
  return apiJson<T>(`${ROOT}${path}`, { signal });
}

export function apiWrite<T>(path: string, method: string, csrf: string, body?: object): Promise<T> {
  return apiJson<T>(`${ROOT}${path}`, { method, body: body ? JSON.stringify(body) : undefined }, csrf);
}

export async function streamDraft(
  draft: StudioDraftInput, csrf: string, signal: AbortSignal,
  onEvent: (name: string, data: unknown) => void,
): Promise<Schemas["DraftResponse"]> {
  const response = await apiRequest(`${ROOT}/plans/generate/stream`, {
    method: "POST", body: JSON.stringify(studioInput(draft)), headers: { Accept: "text/event-stream" }, signal,
  }, csrf);
  if (!response.body) throw new Error("The generation stream is unavailable.");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += value;
      let separator = buffer.indexOf("\n\n");
      while (separator >= 0) {
        const event = buffer.slice(0, separator);
        buffer = buffer.slice(separator + 2);
        separator = buffer.indexOf("\n\n");
        const lines = event.split("\n");
        const name = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
        const json = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n");
        if (!name || !json) continue;
        if (name === "complete") return JSON.parse(json) as Schemas["DraftResponse"];
        if (name === "error") {
          const error = JSON.parse(json) as Schemas["ErrorResponse"];
          throw new Error(error.error.message);
        }
        onEvent(name, JSON.parse(json) as unknown);
      }
    }
    throw new Error("Generation stopped before the roadmap was ready.");
  } finally {
    await reader.cancel().catch(() => {});
  }
}

export function adaptMessage(message: Schemas["AssistantMessageView"]): AppSnapshot["messages"][number] {
  const base: AppSnapshot["messages"][number] = {
    id: message.id, role: message.role, content: message.content, createdAt: message.created_at,
    spokenSummary: message.spoken_summary ?? undefined, richDetails: message.rich_details,
  };
  const card = message.confirmation;
  if (!card) return base;
  const labels = {
    id: card.id, title: card.title, summary: card.summary,
    beforeLabel: card.before_label, afterLabel: card.after_label, status: card.status,
  };
  if (card.kind === "mark_done" && card.today_task_ids?.length) {
    base.confirmation = { ...labels, kind: card.kind, taskIds: card.today_task_ids };
  } else if ((card.kind === "mark_done" || card.kind === "rename_task") && card.task_id) {
    base.confirmation = { ...labels, kind: card.kind, taskId: card.task_id };
  } else if (card.kind === "reschedule_task" && card.task_id && card.new_date) {
    base.confirmation = { ...labels, kind: card.kind, taskId: card.task_id, newDate: card.new_date };
  } else if (card.kind === "switch_plan" && card.plan_id) {
    base.confirmation = { ...labels, kind: card.kind, planId: card.plan_id };
  } else if (card.kind === "adjust_plan" && card.plan_id && card.action) {
    base.confirmation = { ...labels, kind: card.kind, planId: card.plan_id, action: card.action, value: card.value ?? "" };
  } else if (card.kind === "create_plan_draft" && card.draft) {
    base.confirmation = { ...labels, kind: card.kind, draft: {
      prompt: card.draft.prompt, ...(card.draft.track ? { track: card.draft.track } : {}),
      ...(card.draft.duration_days ? { durationDays: card.draft.duration_days } : {}),
    } };
  }
  return base;
}
