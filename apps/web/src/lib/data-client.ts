import type {
  AppSnapshot,
  AssistantMessage,
  CreateGoalInput,
  TaskStatus,
  UserProfile,
  VoiceSettings,
} from "@planx/types";
import { runMockAssistant } from "@/lib/mock/assistant-engine";
import { buildGoalFromInput, createInitialSnapshot } from "@/lib/mock/seed";

/**
 * Single swappable data client for PlanX web UI.
 * Right now it reads and writes typed mock data in localStorage.
 * Swapping to the real FastAPI backend later only requires replacing this module.
 */

const STORAGE_KEY = "planx.mockSnapshot.v1";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function readSnapshot(): AppSnapshot {
  if (typeof window === "undefined") {
    return createInitialSnapshot();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialSnapshot();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as AppSnapshot;
  } catch {
    return createInitialSnapshot();
  }
}

function writeSnapshot(snapshot: AppSnapshot): AppSnapshot {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore storage quota errors
    }
  }
  return snapshot;
}

export const dataClient = {
  async getSnapshot(): Promise<AppSnapshot> {
    await delay(180);
    return readSnapshot();
  },

  async resetMockData(): Promise<AppSnapshot> {
    await delay(150);
    return writeSnapshot(createInitialSnapshot());
  },

  async setTaskStatus(taskId: string, status: TaskStatus): Promise<AppSnapshot> {
    await delay(80);
    const snapshot = readSnapshot();
    const tasks = snapshot.tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            status,
            completedAt: status === "done" ? new Date().toISOString() : null,
          }
        : task,
    );
    return writeSnapshot({ ...snapshot, tasks });
  },

  async rescheduleTask(taskId: string, newDate: string): Promise<AppSnapshot> {
    await delay(100);
    const snapshot = readSnapshot();
    const tasks = snapshot.tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            scheduledDate: newDate,
            rescheduleCount: task.rescheduleCount + 1,
          }
        : task,
    );
    return writeSnapshot({ ...snapshot, tasks });
  },

  async createGoal(input: CreateGoalInput): Promise<AppSnapshot> {
    await delay(320);
    const snapshot = readSnapshot();
    const { goal, tasks: generated } = buildGoalFromInput(
      snapshot.user.id,
      input,
      snapshot.user.timezone,
    );
    return writeSnapshot({
      ...snapshot,
      goals: [goal, ...snapshot.goals],
      tasks: [...generated, ...snapshot.tasks],
    });
  },

  async updateProfile(patch: Partial<Pick<UserProfile, "displayName" | "email" | "timezone">>): Promise<AppSnapshot> {
    await delay(120);
    const snapshot = readSnapshot();
    return writeSnapshot({
      ...snapshot,
      user: { ...snapshot.user, ...patch },
    });
  },

  async updateVoiceSettings(patch: Partial<VoiceSettings>): Promise<AppSnapshot> {
    await delay(80);
    const snapshot = readSnapshot();
    return writeSnapshot({
      ...snapshot,
      voiceSettings: { ...snapshot.voiceSettings, ...patch },
    });
  },

  async sendAssistantMessage(text: string): Promise<{
    snapshot: AppSnapshot;
    replyMessage: AssistantMessage;
  }> {
    await delay(420);
    const snapshot = readSnapshot();
    const userMsg: AssistantMessage = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      content: text.trim(),
      createdAt: new Date().toISOString(),
    };

    const result = runMockAssistant(text, snapshot.tasks, snapshot.user.timezone);

    let nextTasks = snapshot.tasks;
    if (result.markDoneTaskId) {
      nextTasks = nextTasks.map((t) =>
        t.id === result.markDoneTaskId
          ? { ...t, status: "done", completedAt: new Date().toISOString() }
          : t,
      );
    }
    if (result.reschedule) {
      const { taskId, newDate } = result.reschedule;
      nextTasks = nextTasks.map((t) =>
        t.id === taskId
          ? { ...t, scheduledDate: newDate, rescheduleCount: t.rescheduleCount + 1 }
          : t,
      );
    }

    const replyMessage: AssistantMessage = {
      id: `msg-a-${Date.now() + 1}`,
      role: "assistant",
      content: result.reply,
      createdAt: new Date().toISOString(),
      toolEvents: result.toolEvents,
    };

    const nextSnapshot = writeSnapshot({
      ...snapshot,
      tasks: nextTasks,
      messages: [...snapshot.messages, userMsg, replyMessage],
    });

    return { snapshot: nextSnapshot, replyMessage };
  },

  async clearMessages(): Promise<AppSnapshot> {
    await delay(100);
    const snapshot = readSnapshot();
    const freshWelcome: AssistantMessage = {
      id: `msg-welcome-${Date.now()}`,
      role: "assistant",
      content:
        "Conversation cleared. Ask about today's plan, mark a task done, or move a task to tomorrow.",
      createdAt: new Date().toISOString(),
    };
    return writeSnapshot({
      ...snapshot,
      messages: [freshWelcome],
    });
  },
};
