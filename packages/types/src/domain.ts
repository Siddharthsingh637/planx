export type GoalCategory = "dsa" | "web-dev" | "exam-prep" | "custom";

export type GoalTrack =
  | "placements"
  | "dsa"
  | "web-dev"
  | "data-science"
  | "aptitude"
  | "competitive-exams"
  | "system-design"
  | "custom";

export type SkillLevel = "beginner" | "intermediate" | "advanced";
export type GoalStatus = "active" | "paused" | "completed" | "archived";
export type PlanStatus = "draft" | "active" | "paused" | "completed" | "archived";
export type TaskStatus = "pending" | "done" | "skipped";
export type DifficultyLevel = "foundation" | "core" | "advanced";
export type DayHeatmapState = "done" | "partial" | "missed" | "upcoming" | "rest";
export type VoiceState = "idle" | "listening" | "thinking" | "speaking";
export type AccentTone = "blue" | "purple" | "magenta" | "orange" | "yellow";

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  timezone: string;
  createdAt: string;
}

export interface VoiceSettings {
  wakeName: string | null;
  ttsEnabled: boolean;
  speechRate: number;
  selectedVoiceName: string | null;
}

export interface Plan {
  id: string;
  userId: string;
  title: string;
  track: GoalTrack;
  category: GoalCategory;
  customTrackName?: string;
  customTrackDescription?: string;
  description: string;
  skillLevel: SkillLevel;
  durationDays: number; // 7..365
  weekdayMinutes: number;
  weekendMinutes: number;
  startDate: string; // YYYY-MM-DD in user's timezone
  endDate: string; // YYYY-MM-DD computed deterministically
  targetOutcome?: string;
  targetDate?: string;
  restWeekdays: number[]; // ISO weekdays 1..7 (Mon=1 .. Sun=7)
  weakTopics: string[];
  status: PlanStatus;
  accent: AccentTone;
  version: number;
  rowVersion: number;
  totalTasks?: number;
  completedTasks?: number;
  completionPercent?: number;
  remainingDays?: number;
  currentDayNumber?: number;
  sourcePrompt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlanPhase {
  id: string;
  planId: string;
  phaseIndex: number; // 1-based contiguous
  title: string;
  goal: string;
  summary: string;
  startDay: number; // 1..durationDays
  endDay: number; // startDay..durationDays
  accent: AccentTone;
}

export interface PlanDayRecord {
  id: string;
  planId: string;
  phaseId: string;
  dayNumber: number; // 1..durationDays
  scheduledDate: string; // YYYY-MM-DD
  theme: string;
  targetMinutes: number;
  isRestDay: boolean;
  notes: string;
}

export interface PlanRevision {
  id: string;
  planId: string;
  version: number;
  prompt: string;
  changeSummary: string;
  diffSummary: string[];
  createdAt: string;
}

/** Legacy alias preserved for landing page / existing references */
export interface Goal {
  id: string;
  userId: string;
  title: string;
  category: GoalCategory;
  description: string;
  skillLevel: SkillLevel;
  dailyMinutes: number;
  targetDays: number;
  startDate: string;
  restWeekdays: number[];
  status: GoalStatus;
  accent: AccentTone;
  createdAt: string;
}

export interface Task {
  id: string;
  planId: string;
  phaseId: string;
  goalId: string; // mirrors planId for seamless compatibility
  goalTitle: string;
  title: string;
  summary: string;
  topicTag: string;
  difficulty: DifficultyLevel;
  dayNumber: number; // 1..durationDays
  dayIndex: number; // mirrors dayNumber
  orderInDay: number; // 1-based within day
  scheduledDate: string; // YYYY-MM-DD in user's timezone
  estimatedMinutes: number;
  status: TaskStatus;
  completedAt: string | null;
  rescheduleCount: number;
  notes: string;
  resources: string[];
}

export interface PlanDay {
  date: string;
  dayIndex: number | null;
  isRestDay: boolean;
  tasks: Task[];
  totalMinutes: number;
  completedMinutes: number;
}

export type AssistantToolName =
  | "get_today_plan"
  | "get_progress"
  | "mark_done"
  | "reschedule_task"
  | "explain_topic"
  | "switch_plan"
  | "create_plan_from_prompt"
  | "adjust_plan";

export interface AssistantToolEvent {
  name: AssistantToolName;
  summary: string;
  affectedTaskId?: string;
}

export type AdjustPlanAction = "extend" | "shorten" | "make_harder" | "add_topic";

export type VoiceConfirmationAction =
  | {
      id: string;
      kind: "mark_done";
      title: string;
      summary: string;
      beforeLabel: string;
      afterLabel: string;
      taskIds: string[];
      status: "pending" | "confirmed" | "dismissed";
    }
  | {
      id: string;
      kind: "mark_done" | "rename_task";
      title: string;
      summary: string;
      beforeLabel: string;
      afterLabel: string;
      taskId: string;
      status: "pending" | "confirmed" | "dismissed";
    }
  | {
      id: string;
      kind: "reschedule_task";
      title: string;
      summary: string;
      beforeLabel: string;
      afterLabel: string;
      taskId: string;
      newDate: string;
      status: "pending" | "confirmed" | "dismissed";
    }
  | {
      id: string;
      kind: "switch_plan";
      title: string;
      summary: string;
      beforeLabel: string;
      afterLabel: string;
      planId: string;
      status: "pending" | "confirmed" | "dismissed";
    }
  | {
      id: string;
      kind: "adjust_plan";
      title: string;
      summary: string;
      beforeLabel: string;
      afterLabel: string;
      planId: string;
      action: AdjustPlanAction;
      value: string | number;
      status: "pending" | "confirmed" | "dismissed";
    }
  | {
      id: string;
      kind: "create_plan_draft";
      title: string;
      summary: string;
      beforeLabel: string;
      afterLabel: string;
      draft: Partial<StudioDraftInput>;
      status: "pending" | "confirmed" | "dismissed";
    };

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  spokenSummary?: string;
  richDetails?: string[];
  createdAt: string;
  toolEvents?: AssistantToolEvent[];
  confirmation?: VoiceConfirmationAction;
}

export interface SamplePlanCard {
  id: string;
  slug: string;
  title: string;
  category: GoalCategory;
  durationLabel: string;
  dailyCommitmentLabel: string;
  accent: AccentTone;
  tagline: string;
  sampleDays: Array<{
    day: string;
    focus: string;
    minutes: number;
  }>;
}

export interface StudioDraftInput {
  track: GoalTrack;
  customTrackName: string;
  customTrackDescription: string;
  title: string;
  durationDays: number;
  skillLevel: SkillLevel;
  weekdayHours: number;
  weekendHours: number;
  startDate: string;
  restWeekdays: number[];
  targetOutcome: string;
  targetDate: string;
  weakTopics: string[];
  prompt: string;
}

export interface CreateGoalInput {
  title: string;
  category: GoalCategory;
  skillLevel: SkillLevel;
  dailyMinutes: number;
  targetDays: number;
  restWeekdays: number[];
  description?: string;
}

export interface CreateRoadmapPayload {
  plan: Plan;
  phases: PlanPhase[];
  planDays: PlanDayRecord[];
  tasks: Task[];
  revision: PlanRevision;
}

export interface TopicCoverageItem {
  topicTag: string;
  totalTasks: number;
  completedTasks: number;
  totalMinutes: number;
  completedMinutes: number;
  percent: number;
}

export interface TimelineChartPoint {
  dayNumber: number;
  date: string;
  plannedCumulative: number;
  actualCumulative: number;
}

export interface ProgressStats {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  skippedTasks: number;
  overdueTasks: number;
  completionPercent: number;
  streakDays: number;
  totalMinutesToday: number;
  completedMinutesToday: number;
  totalLoggedMinutes: number;
  totalPlannedMinutes: number;
  topicCoverage: TopicCoverageItem[];
  timelinePoints: TimelineChartPoint[];
}

export interface AppSnapshot {
  user: UserProfile;
  activePlanId: string | null;
  plans: Plan[];
  phases: PlanPhase[];
  planDays: PlanDayRecord[];
  tasks: Task[];
  revisions: PlanRevision[];
  goals: Goal[];
  messages: AssistantMessage[];
  voiceSettings: VoiceSettings;
}
