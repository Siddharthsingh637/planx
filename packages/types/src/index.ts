import type { components, paths } from "./generated/api";

export type { components, paths };
export type HealthResponse = components["schemas"]["HealthResponse"];

export type {
  AccentTone,
  AppSnapshot,
  AssistantMessage,
  AssistantToolEvent,
  CreateGoalInput,
  Goal,
  GoalCategory,
  GoalStatus,
  PlanDay,
  ProgressStats,
  SamplePlanCard,
  SkillLevel,
  Task,
  TaskStatus,
  UserProfile,
  VoiceSettings,
  VoiceState,
} from "./domain";
