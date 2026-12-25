import type { components, paths } from "./generated/api";

export type { components, paths };
export type HealthResponse = components["schemas"]["HealthResponse"];

export type {
  AccentTone,
  AdjustPlanAction,
  AppSnapshot,
  AssistantMessage,
  AssistantToolEvent,
  AssistantToolName,
  CreateGoalInput,
  CreateRoadmapPayload,
  DayHeatmapState,
  DifficultyLevel,
  Goal,
  GoalCategory,
  GoalStatus,
  GoalTrack,
  Plan,
  PlanDay,
  PlanDayRecord,
  PlanPhase,
  PlanRevision,
  PlanStatus,
  ProgressStats,
  SamplePlanCard,
  SkillLevel,
  StudioDraftInput,
  Task,
  TaskStatus,
  TimelineChartPoint,
  TopicCoverageItem,
  UserProfile,
  VoiceConfirmationAction,
  VoiceSettings,
  VoiceState,
} from "./domain";
