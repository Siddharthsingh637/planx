import type { AssistantToolEvent, Task } from "@planx/types";
import { addDays, formatDuration, getTodayDateString } from "@/lib/date";

export interface MockAssistantResult {
  reply: string;
  toolEvents: AssistantToolEvent[];
  markDoneTaskId?: string;
  reschedule?: { taskId: string; newDate: string };
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function findBestMatchingTask(query: string, tasks: Task[], preferPending: boolean): Task | undefined {
  const cleanQuery = normalize(query);
  if (!cleanQuery) return undefined;

  const stopWords = new Set([
    "mark",
    "done",
    "complete",
    "completed",
    "finish",
    "finished",
    "move",
    "reschedule",
    "push",
    "shift",
    "to",
    "for",
    "tomorrow",
    "today",
    "task",
    "the",
    "my",
    "please",
    "as",
    "a",
    "an",
  ]);
  const tokens = cleanQuery.split(" ").filter((t) => t.length > 1 && !stopWords.has(t));
  if (tokens.length === 0) return undefined;

  let best: Task | undefined;
  let bestScore = 0;

  for (const task of tasks) {
    const haystack = normalize(`${task.title} ${task.topicTag} ${task.summary}`);
    let score = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) score += 2;
    }
    if (haystack.includes(tokens.join(" "))) score += 3;
    if (preferPending && task.status === "pending") score += 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = task;
    }
  }

  return bestScore >= 2 ? best : undefined;
}

export function runMockAssistant(
  input: string,
  tasks: Task[],
  timezone: string,
): MockAssistantResult {
  const normalized = normalize(input);
  const today = getTodayDateString(timezone);
  const tomorrow = addDays(today, 1);

  if (
    normalized.includes("plan for today") ||
    normalized.includes("todays plan") ||
    normalized.includes("today plan") ||
    normalized.includes("what is my plan") ||
    normalized.includes("whats my plan") ||
    normalized.includes("what do i have today") ||
    normalized === "today"
  ) {
    const todayTasks = tasks.filter((t) => t.scheduledDate === today);
    if (todayTasks.length === 0) {
      return {
        reply: "You have no tasks scheduled for today. You can pull a task forward from the Plan view or create a new goal.",
        toolEvents: [{ name: "get_today_plan", summary: "0 tasks scheduled for today" }],
      };
    }
    const pending = todayTasks.filter((t) => t.status === "pending");
    const doneCount = todayTasks.filter((t) => t.status === "done").length;
    const totalMins = todayTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);
    const pendingNames = pending.map((t) => `${t.title} (${t.estimatedMinutes}m)`).join(", ");
    const reply =
      pending.length === 0
        ? `All ${todayTasks.length} tasks for today (${formatDuration(totalMins)}) are complete. Nice pace.`
        : `Today you have ${todayTasks.length} tasks totaling ${formatDuration(totalMins)}. ${doneCount} done so far. Up next: ${pendingNames}.`;

    return {
      reply,
      toolEvents: [
        {
          name: "get_today_plan",
          summary: `${todayTasks.length} tasks (${doneCount} done, ${pending.length} pending)`,
        },
      ],
    };
  }

  if (
    normalized.startsWith("mark ") ||
    normalized.includes("mark done") ||
    normalized.includes("complete ") ||
    normalized.includes("finished ")
  ) {
    const match = findBestMatchingTask(input, tasks, true);
    if (!match) {
      return {
        reply: "I could not match that to a task in your plan. Try mentioning part of the task title, like \"Mark binary search done\".",
        toolEvents: [{ name: "mark_done", summary: "No matching task found" }],
      };
    }
    if (match.status === "done") {
      return {
        reply: `"${match.title}" is already marked done.`,
        toolEvents: [{ name: "mark_done", summary: `Already done: ${match.title}`, affectedTaskId: match.id }],
      };
    }
    return {
      reply: `Done. I marked "${match.title}" as completed and updated your progress.`,
      toolEvents: [{ name: "mark_done", summary: `Completed: ${match.title}`, affectedTaskId: match.id }],
      markDoneTaskId: match.id,
    };
  }

  if (
    normalized.includes("move ") ||
    normalized.includes("reschedule ") ||
    normalized.includes("push ") ||
    normalized.includes("shift ")
  ) {
    const match = findBestMatchingTask(input, tasks, true);
    if (!match) {
      return {
        reply: "Tell me which task to move, for example: \"Move monotonic stack to tomorrow\".",
        toolEvents: [{ name: "reschedule_task", summary: "No matching task found" }],
      };
    }
    const targetDate = normalized.includes("today") ? today : tomorrow;
    const label = targetDate === today ? "today" : "tomorrow";
    return {
      reply: `Moved "${match.title}" to ${label} (${targetDate}). Your schedule and daily minutes are updated.`,
      toolEvents: [
        {
          name: "reschedule_task",
          summary: `Moved "${match.title}" → ${targetDate}`,
          affectedTaskId: match.id,
        },
      ],
      reschedule: { taskId: match.id, newDate: targetDate },
    };
  }

  if (normalized.includes("explain ")) {
    const topic = input.replace(/^.*explain\s+/i, "").trim() || "this topic";
    return {
      reply: `Quick intuition for ${topic}: start with the smallest concrete example, identify the invariant that never breaks, write down time and space bounds, then test empty and single-element cases. (Mock reply — live Gemini explanations connect in the backend milestone.)`,
      toolEvents: [{ name: "explain_topic", summary: `Outlined intuition for "${topic}"` }],
    };
  }

  return {
    reply:
      "I can help check your schedule and update tasks. Try asking \"What is my plan for today?\", \"Mark binary search done\", or \"Move monotonic stack to tomorrow\".",
    toolEvents: [],
  };
}
