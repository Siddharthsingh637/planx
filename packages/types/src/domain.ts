export type GoalCategory = "dsa" | "web-dev" | "exam-prep" | "custom";
export type SkillLevel = "beginner" | "intermediate" | "advanced";
export type GoalStatus = "active" | "paused" | "completed" | "archived";
export type TaskStatus = "pending" | "done" | "skipped";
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
  ttsEnabled: boolean;
  speechRate: number;
  selectedVoiceName: string | null;
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  category: GoalCategory;
  description: string;
  skillLevel: SkillLevel;
  dailyMinutes: number;
  targetDays: number;
  startDate: string; // YYYY-MM-DD in user's timezone
  restWeekdays: number[]; // ISO weekdays 1..7 (Mon=1 .. Sun=7)
  status: GoalStatus;
  accent: AccentTone;
  createdAt: string;
}

export interface Task {
  id: string;
  goalId: string;
  goalTitle: string;
  title: string;
  summary: string;
  topicTag: string;
  dayIndex: number;
  orderInDay: number;
  scheduledDate: string; // YYYY-MM-DD in user's timezone
  estimatedMinutes: number;
  status: TaskStatus;
  completedAt: string | null;
  rescheduleCount: number;
  resources: string[];
}

export interface PlanDay {
  date: string; // YYYY-MM-DD
  dayIndex: number | null;
  isRestDay: boolean;
  tasks: Task[];
  totalMinutes: number;
  completedMinutes: number;
}

export interface AssistantToolEvent {
  name: "get_today_plan" | "mark_done" | "reschedule_task" | "explain_topic";
  summary: string;
  affectedTaskId?: string;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  toolEvents?: AssistantToolEvent[];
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

export interface CreateGoalInput {
  title: string;
  category: GoalCategory;
  skillLevel: SkillLevel;
  dailyMinutes: number;
  targetDays: number;
  restWeekdays: number[];
  description?: string;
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
}

export interface AppSnapshot {
  user: UserProfile;
  goals: Goal[];
  tasks: Task[];
  messages: AssistantMessage[];
  voiceSettings: VoiceSettings;
}
