import type {
  AccentTone,
  AppSnapshot,
  CreateGoalInput,
  Goal,
  GoalCategory,
  ProgressStats,
  SamplePlanCard,
  Task,
} from "@planx/types";
import { addDays, DEFAULT_TIMEZONE, getIsoWeekday, getTodayDateString } from "@/lib/date";

export const SAMPLE_PLANS: SamplePlanCard[] = [
  {
    id: "sample-dsa-90",
    slug: "dsa-90-days",
    title: "DSA 90 Days",
    category: "dsa",
    durationLabel: "90 DAYS",
    dailyCommitmentLabel: "90 MIN / DAY",
    accent: "blue",
    tagline:
      "Original topic sequence from arrays and sliding windows through trees, graphs, and dynamic programming.",
    sampleDays: [
      { day: "DAY 01", focus: "Complexity intuition & prefix sums", minutes: 60 },
      { day: "DAY 02", focus: "Two-pointer invariants on sorted arrays", minutes: 75 },
      { day: "DAY 03", focus: "Sliding window patterns & dry runs", minutes: 90 },
    ],
  },
  {
    id: "sample-web-dev",
    slug: "web-dev-foundations",
    title: "Web Dev Sprint",
    category: "web-dev",
    durationLabel: "45 DAYS",
    dailyCommitmentLabel: "75 MIN / DAY",
    accent: "purple",
    tagline:
      "Build full-stack habits across semantic HTML, TypeScript, React state, API design, and deployment.",
    sampleDays: [
      { day: "DAY 01", focus: "Accessible document layout & CSS grid", minutes: 60 },
      { day: "DAY 02", focus: "Type-safe forms & client validation", minutes: 75 },
      { day: "DAY 03", focus: "Async data caching & error boundaries", minutes: 75 },
    ],
  },
  {
    id: "sample-exam-prep",
    slug: "semester-exam-prep",
    title: "Exam Prep",
    category: "exam-prep",
    durationLabel: "30 DAYS",
    dailyCommitmentLabel: "120 MIN / DAY",
    accent: "orange",
    tagline:
      "Split syllabus chapters into daily recall blocks, spaced revision passes, and timed mock papers.",
    sampleDays: [
      { day: "DAY 01", focus: "Syllabus map & weak-topic audit", minutes: 60 },
      { day: "DAY 02", focus: "Core theorems + active recall flashcards", minutes: 90 },
      { day: "DAY 03", focus: "Previous-year set & mistake log", minutes: 120 },
    ],
  },
  {
    id: "sample-system-design",
    slug: "system-design-basics",
    title: "System Design",
    category: "custom",
    durationLabel: "28 DAYS",
    dailyCommitmentLabel: "60 MIN / DAY",
    accent: "yellow",
    tagline:
      "Readable architecture drills covering HTTP, caching, queues, relational indexing, and trade-off notes.",
    sampleDays: [
      { day: "DAY 01", focus: "Latency budgets & back-of-the-envelope math", minutes: 60 },
      { day: "DAY 02", focus: "Read-through vs write-behind caching", minutes: 60 },
      { day: "DAY 03", focus: "Rate limiters & sliding windows", minutes: 60 },
    ],
  },
];

const TOPIC_LIBRARY: Record<
  GoalCategory,
  Array<{ title: string; summary: string; tag: string; minutes: number; resources: string[] }>
> = {
  dsa: [
    {
      title: "Complexity analysis & prefix sums",
      summary: "Practice identifying time/space bounds and build a reusable prefix-sum template from scratch.",
      tag: "ARRAYS",
      minutes: 45,
      resources: ["Write 3 dry runs on paper", "Time-space complexity table"],
    },
    {
      title: "Two-pointer invariants on sorted arrays",
      summary: "Walk through converging pointers and prove why moving the limiting pointer never skips valid pairs.",
      tag: "TWO POINTERS",
      minutes: 45,
      resources: ["Trace boundary inputs", "Compare brute force vs linear scan"],
    },
    {
      title: "Variable-size sliding window",
      summary: "Master expand-and-shrink loops using a frequency map and practice handling empty and duplicate cases.",
      tag: "SLIDING WINDOW",
      minutes: 60,
      resources: ["Window invariant checklist", "Trace worst-case step count"],
    },
    {
      title: "Binary search on monotonic answers",
      summary: "Frame optimization prompts as yes/no predicates and avoid off-by-one infinite loops.",
      tag: "BINARY SEARCH",
      minutes: 50,
      resources: ["Half-open interval notes", "Test min/max bounds"],
    },
    {
      title: "Stack patterns & monotonic stacks",
      summary: "Solve next-greater and span prompts by tracking unresolved indices in strictly ordered stacks.",
      tag: "STACK",
      minutes: 45,
      resources: ["Index vs value trace", "Review LIFO edge cases"],
    },
    {
      title: "Recursion trees & backtracking",
      summary: "Draw decision trees clearly before coding base cases, pruning rules, and state restoration.",
      tag: "RECURSION",
      minutes: 60,
      resources: ["Draw call stack depth", "State undo checklist"],
    },
    {
      title: "Binary tree traversals (DFS & BFS)",
      summary: "Implement preorder, inorder, postorder, and level-order traversals iteratively and recursively.",
      tag: "TREES",
      minutes: 55,
      resources: ["Queue vs stack comparison", "Null-child boundary checks"],
    },
    {
      title: "Graph representation & BFS shortest path",
      summary: "Build adjacency lists cleanly and trace unweighted shortest paths with visited-on-enqueue logic.",
      tag: "GRAPHS",
      minutes: 60,
      resources: ["Disconnected graph test", "Cycle detection note"],
    },
    {
      title: "Dynamic programming: 1D state transitions",
      summary: "Move from top-down memoization to bottom-up tabulation by naming state and transition explicitly.",
      tag: "DP",
      minutes: 65,
      resources: ["State definition sheet", "Space-optimization drill"],
    },
    {
      title: "Hash maps & frequency grouping",
      summary: "Trade memory for linear lookup time and document collision and ordering considerations.",
      tag: "HASHING",
      minutes: 40,
      resources: ["Key canonicalization drill", "Memory trade-off note"],
    },
  ],
  "web-dev": [
    {
      title: "Semantic HTML & landmark structure",
      summary: "Refactor a multi-section page using header, nav, main, section, and accessible heading order.",
      tag: "HTML",
      minutes: 40,
      resources: ["Keyboard tab-order check", "Landmark outline"],
    },
    {
      title: "CSS Grid & responsive rhythm",
      summary: "Build fluid layouts from 390px to 1440px using intrinsic grid tracks and consistent spacing tokens.",
      tag: "CSS",
      minutes: 50,
      resources: ["Mobile overflow audit", "Fluid clamp() scale"],
    },
    {
      title: "Strict TypeScript data modeling",
      summary: "Model API responses with discriminated unions and eliminate unchecked index access.",
      tag: "TYPESCRIPT",
      minutes: 45,
      resources: ["Narrowing drill", "Zero-any audit"],
    },
    {
      title: "React component composition",
      summary: "Split stateful containers from pure display components with explicit prop interfaces.",
      tag: "REACT",
      minutes: 50,
      resources: ["State colocation guide", "Accessible focus management"],
    },
    {
      title: "Async state & error boundaries",
      summary: "Handle loading skeletons, empty states, retries, and stale-while-revalidate caching cleanly.",
      tag: "DATA",
      minutes: 55,
      resources: ["Empty/error matrix", "Query key conventions"],
    },
    {
      title: "Accessible forms & inline validation",
      summary: "Wire explicit labels, aria-invalid attributes, and clear inline feedback messages.",
      tag: "A11Y",
      minutes: 45,
      resources: ["Screen reader label check", "Keyboard submit flow"],
    },
  ],
  "exam-prep": [
    {
      title: "Syllabus audit & priority map",
      summary: "Rank every chapter by exam weight and current comfort to allocate revision days realistically.",
      tag: "PLAN",
      minutes: 45,
      resources: ["Chapter weight sheet", "Mark weak areas"],
    },
    {
      title: "Active recall: core definitions",
      summary: "Close notes and rewrite key definitions, formulas, and proofs from memory before verifying.",
      tag: "RECALL",
      minutes: 50,
      resources: ["Blank-sheet summary", "Highlight gaps"],
    },
    {
      title: "Worked examples walkthrough",
      summary: "Solve 3 representative problems step by step, pausing to justify every intermediate rule.",
      tag: "PRACTICE",
      minutes: 60,
      resources: ["Mistake log", "Time per question note"],
    },
    {
      title: "Timed mini-mock section",
      summary: "Run a strict 45-minute practice block with zero notes and review only missed reasoning steps.",
      tag: "MOCK",
      minutes: 60,
      resources: ["Error classification", "Formula revision"],
    },
    {
      title: "Spaced repetition review pass",
      summary: "Revisit topics from three days ago and condense tricky concepts into crisp cue cards.",
      tag: "REVIEW",
      minutes: 40,
      resources: ["Flashcard pass", "One-page cheat sheet"],
    },
  ],
  custom: [
    {
      title: "Scope breakdown & milestones",
      summary: "Break the goal into clear weekly checkpoints with concrete outputs instead of vague reading.",
      tag: "FOUNDATION",
      minutes: 40,
      resources: ["Milestone checklist", "Reference index"],
    },
    {
      title: "Core concepts deep dive",
      summary: "Study the smallest set of foundational concepts that unlock the rest of your plan.",
      tag: "CONCEPT",
      minutes: 50,
      resources: ["Own-words summary", "Open questions list"],
    },
    {
      title: "Applied practice block",
      summary: "Build or write one small artifact applying today's idea without referencing the guide directly.",
      tag: "PRACTICE",
      minutes: 60,
      resources: ["Reflection note", "Next-step tweak"],
    },
    {
      title: "Weekly synthesis & review",
      summary: "Consolidate notes, check remaining schedule pace, and reschedule anything left unfinished.",
      tag: "REVIEW",
      minutes: 40,
      resources: ["Progress check", "Next-week focus"],
    },
  ],
};

function accentForCategory(category: GoalCategory): AccentTone {
  switch (category) {
    case "dsa":
      return "blue";
    case "web-dev":
      return "purple";
    case "exam-prep":
      return "orange";
    default:
      return "yellow";
  }
}

export function generateDeterministicTasksForGoal(goal: Goal): Task[] {
  const templates = TOPIC_LIBRARY[goal.category];
  const tasks: Task[] = [];
  const restSet = new Set(goal.restWeekdays);

  let currentDate = goal.startDate;
  let dayIndex = 1;
  let templateCursor = 0;
  let safety = 0;

  while (dayIndex <= Math.min(goal.targetDays, 21) && safety < 60) {
    safety += 1;
    if (restSet.has(getIsoWeekday(currentDate))) {
      currentDate = addDays(currentDate, 1);
      continue;
    }

    let usedMinutes = 0;
    let orderInDay = 1;

    while (usedMinutes < goal.dailyMinutes && orderInDay <= 3) {
      const tpl = templates[templateCursor % templates.length];
      if (!tpl) break;
      const estimated = Math.min(tpl.minutes, Math.max(25, goal.dailyMinutes - usedMinutes + 10));
      tasks.push({
        id: `task-${goal.id}-${dayIndex}-${orderInDay}`,
        goalId: goal.id,
        goalTitle: goal.title,
        title: tpl.title,
        summary: tpl.summary,
        topicTag: tpl.tag,
        dayIndex,
        orderInDay,
        scheduledDate: currentDate,
        estimatedMinutes: estimated,
        status: "pending",
        completedAt: null,
        rescheduleCount: 0,
        resources: tpl.resources,
      });
      usedMinutes += estimated;
      orderInDay += 1;
      templateCursor += 1;
      if (goal.dailyMinutes <= 60 && orderInDay > 1) break;
    }

    dayIndex += 1;
    currentDate = addDays(currentDate, 1);
  }

  return tasks;
}

export function createInitialSnapshot(): AppSnapshot {
  const today = getTodayDateString(DEFAULT_TIMEZONE);
  const start = addDays(today, -3);
  const userId = "user-demo-01";

  const dsaGoal: Goal = {
    id: "goal-dsa-90",
    userId,
    title: "DSA 90 Days",
    category: "dsa",
    description:
      "Steady daily practice covering PlanX's original curated track from array patterns to graphs and DP.",
    skillLevel: "intermediate",
    dailyMinutes: 90,
    targetDays: 90,
    startDate: start,
    restWeekdays: [7],
    status: "active",
    accent: "blue",
    createdAt: new Date().toISOString(),
  };

  const tasks: Task[] = [
    {
      id: "task-d1-1",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Complexity analysis & prefix sums",
      summary: "Practice identifying time/space bounds and write a clean prefix-sum helper from scratch.",
      topicTag: "ARRAYS",
      dayIndex: 1,
      orderInDay: 1,
      scheduledDate: addDays(today, -3),
      estimatedMinutes: 45,
      status: "done",
      completedAt: new Date(Date.now() - 86_400_000 * 3).toISOString(),
      rescheduleCount: 0,
      resources: ["Write 3 dry runs on paper", "Time-space complexity table"],
    },
    {
      id: "task-d2-1",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Two-pointer invariants on sorted arrays",
      summary: "Walk through converging pointers and prove why moving the limiting pointer stays correct.",
      topicTag: "TWO POINTERS",
      dayIndex: 2,
      orderInDay: 1,
      scheduledDate: addDays(today, -2),
      estimatedMinutes: 45,
      status: "done",
      completedAt: new Date(Date.now() - 86_400_000 * 2).toISOString(),
      rescheduleCount: 0,
      resources: ["Trace boundary inputs", "Compare brute force vs linear scan"],
    },
    {
      id: "task-d3-1",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Hash maps & frequency grouping",
      summary: "Trade memory for linear lookup time and document collision and ordering considerations.",
      topicTag: "HASHING",
      dayIndex: 3,
      orderInDay: 1,
      scheduledDate: addDays(today, -1),
      estimatedMinutes: 40,
      status: "done",
      completedAt: new Date(Date.now() - 86_400_000).toISOString(),
      rescheduleCount: 0,
      resources: ["Key canonicalization drill", "Memory trade-off note"],
    },
    {
      id: "task-today-1",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Sliding window patterns",
      summary: "Master expand-and-shrink loops using a frequency map and handle empty or duplicate inputs cleanly.",
      topicTag: "SLIDING WINDOW",
      dayIndex: 4,
      orderInDay: 1,
      scheduledDate: today,
      estimatedMinutes: 45,
      status: "done",
      completedAt: new Date().toISOString(),
      rescheduleCount: 0,
      resources: ["Window invariant checklist", "Trace worst-case step count"],
    },
    {
      id: "task-today-2",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Binary search on monotonic answers",
      summary: "Reframe optimization questions as yes/no predicates and keep half-open interval bounds crisp.",
      topicTag: "BINARY SEARCH",
      dayIndex: 4,
      orderInDay: 2,
      scheduledDate: today,
      estimatedMinutes: 45,
      status: "pending",
      completedAt: null,
      rescheduleCount: 0,
      resources: ["Half-open interval notes", "Test min/max bounds"],
    },
    {
      id: "task-today-3",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Monotonic stack dry runs",
      summary: "Trace next-greater and span problems by storing unresolved indices in an ordered stack.",
      topicTag: "STACK",
      dayIndex: 4,
      orderInDay: 3,
      scheduledDate: today,
      estimatedMinutes: 30,
      status: "pending",
      completedAt: null,
      rescheduleCount: 0,
      resources: ["Index vs value trace", "Review LIFO edge cases"],
    },
    {
      id: "task-d5-1",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Recursion trees & backtracking",
      summary: "Sketch decision trees before coding base cases, pruning conditions, and state restoration.",
      topicTag: "RECURSION",
      dayIndex: 5,
      orderInDay: 1,
      scheduledDate: addDays(today, 1),
      estimatedMinutes: 60,
      status: "pending",
      completedAt: null,
      rescheduleCount: 0,
      resources: ["Draw call stack depth", "State undo checklist"],
    },
    {
      id: "task-d5-2",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Linked list pointer rewiring",
      summary: "Reverse segments cleanly using dummy head nodes and verify tail connections.",
      topicTag: "LINKED LIST",
      dayIndex: 5,
      orderInDay: 2,
      scheduledDate: addDays(today, 1),
      estimatedMinutes: 35,
      status: "pending",
      completedAt: null,
      rescheduleCount: 0,
      resources: ["Dummy-node diagram", "Single-node test case"],
    },
    {
      id: "task-d6-1",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Binary tree traversals (DFS & BFS)",
      summary: "Implement preorder, inorder, postorder, and level-order traversals iteratively and recursively.",
      topicTag: "TREES",
      dayIndex: 6,
      orderInDay: 1,
      scheduledDate: addDays(today, 2),
      estimatedMinutes: 55,
      status: "pending",
      completedAt: null,
      rescheduleCount: 0,
      resources: ["Queue vs stack comparison", "Null-child boundary checks"],
    },
    {
      id: "task-d7-1",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Graph representation & BFS shortest path",
      summary: "Construct adjacency lists cleanly and trace unweighted shortest paths with visited-on-enqueue.",
      topicTag: "GRAPHS",
      dayIndex: 7,
      orderInDay: 1,
      scheduledDate: addDays(today, 3),
      estimatedMinutes: 60,
      status: "pending",
      completedAt: null,
      rescheduleCount: 0,
      resources: ["Disconnected graph test", "Cycle detection note"],
    },
    {
      id: "task-d8-1",
      goalId: dsaGoal.id,
      goalTitle: dsaGoal.title,
      title: "Dynamic programming: 1D state transitions",
      summary: "Move from memoized recursion to bottom-up tabulation with explicit state naming.",
      topicTag: "DP",
      dayIndex: 8,
      orderInDay: 1,
      scheduledDate: addDays(today, 4),
      estimatedMinutes: 65,
      status: "pending",
      completedAt: null,
      rescheduleCount: 0,
      resources: ["State definition sheet", "Space-optimization drill"],
    },
  ];

  return {
    user: {
      id: userId,
      email: "learner@planx.local",
      displayName: "Aarav",
      timezone: DEFAULT_TIMEZONE,
      createdAt: new Date(Date.now() - 86_400_000 * 4).toISOString(),
    },
    goals: [dsaGoal],
    tasks,
    messages: [
      {
        id: "msg-welcome-1",
        role: "assistant",
        content:
          "Welcome back. Tap the mic or type to check today's plan, mark a task done, or move a topic to tomorrow.",
        createdAt: new Date().toISOString(),
      },
    ],
    voiceSettings: {
      ttsEnabled: true,
      speechRate: 1.0,
      selectedVoiceName: null,
    },
  };
}

export function buildGoalFromInput(userId: string, input: CreateGoalInput, timezone: string): {
  goal: Goal;
  tasks: Task[];
} {
  const startDate = getTodayDateString(timezone);
  const goal: Goal = {
    id: `goal-${Date.now()}`,
    userId,
    title: input.title.trim(),
    category: input.category,
    description:
      input.description?.trim() ||
      `Daily ${input.targetDays}-day plan at ${input.dailyMinutes} minutes per study day.`,
    skillLevel: input.skillLevel,
    dailyMinutes: input.dailyMinutes,
    targetDays: input.targetDays,
    startDate,
    restWeekdays: input.restWeekdays,
    status: "active",
    accent: accentForCategory(input.category),
    createdAt: new Date().toISOString(),
  };

  return {
    goal,
    tasks: generateDeterministicTasksForGoal(goal),
  };
}

export function computeProgressStats(tasks: Task[], timezone: string): ProgressStats {
  const today = getTodayDateString(timezone);
  let completedTasks = 0;
  let pendingTasks = 0;
  let skippedTasks = 0;
  let overdueTasks = 0;
  let totalMinutesToday = 0;
  let completedMinutesToday = 0;

  const doneDates = new Set<string>();

  for (const task of tasks) {
    if (task.status === "done") {
      completedTasks += 1;
      doneDates.add(task.scheduledDate);
    } else if (task.status === "skipped") {
      skippedTasks += 1;
    } else {
      pendingTasks += 1;
      if (task.scheduledDate < today) {
        overdueTasks += 1;
      }
    }

    if (task.scheduledDate === today) {
      totalMinutesToday += task.estimatedMinutes;
      if (task.status === "done") {
        completedMinutesToday += task.estimatedMinutes;
      }
    }
  }

  let streakDays = 0;
  let cursor = doneDates.has(today) ? today : addDays(today, -1);
  while (doneDates.has(cursor) && streakDays < 365) {
    streakDays += 1;
    cursor = addDays(cursor, -1);
  }

  const totalTasks = tasks.length;
  const completionPercent =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    skippedTasks,
    overdueTasks,
    completionPercent,
    streakDays,
    totalMinutesToday,
    completedMinutesToday,
  };
}
