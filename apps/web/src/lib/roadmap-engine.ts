import type { AccentTone, DayHeatmapState, GoalCategory, GoalTrack, Plan, PlanDayRecord, Task } from "@planx/types";

export interface TrackDefinition {
  id: GoalTrack;
  label: string;
  shortLabel: string;
  category: GoalCategory;
  description: string;
  accent: AccentTone;
  suggestedTopics: string[];
  starterPrompts: string[];
}

export const GOAL_TRACKS: TrackDefinition[] = [
  {
    id: "placements",
    label: "Placements",
    shortLabel: "PLACEMENTS",
    category: "dsa",
    description: "End-to-end campus & product company interview prep combining DSA, CS core, SQL, and mock drills.",
    accent: "blue",
    suggestedTopics: ["Graphs", "DP", "SQL", "OS", "DBMS", "System Design"],
    starterPrompts: [
      "100 days to crack product company interviews, I know Java, weak in graphs and DP, 3h weekdays, 5h weekends",
      "60 days campus placement sprint focusing on core DSA, DBMS, and aptitude basics",
    ],
  },
  {
    id: "dsa",
    label: "DSA",
    shortLabel: "DSA",
    category: "dsa",
    description: "PlanX original topic taxonomy from complexity & arrays to trees, graphs, greedy, and dynamic programming.",
    accent: "blue",
    suggestedTopics: ["Arrays", "Sliding Window", "Trees", "Graphs", "DP", "Greedy"],
    starterPrompts: [
      "90 days DSA mastery in Python, beginner in recursion and dynamic programming",
      "30 days sharp revision of sliding window, binary search, trees, and graph BFS/DFS",
    ],
  },
  {
    id: "web-dev",
    label: "Web Development",
    shortLabel: "WEB DEV",
    category: "web-dev",
    description: "Semantic HTML, modern CSS, strict TypeScript, React state, API design, testing, and deployment.",
    accent: "purple",
    suggestedTopics: ["TypeScript", "React", "Next.js", "APIs", "CSS Grid", "Testing"],
    starterPrompts: [
      "60 days to build full-stack TypeScript & Next.js apps with portfolio deployments",
      "30 days React state, accessibility, and performance sprint, 2h daily",
    ],
  },
  {
    id: "data-science",
    label: "Data Science",
    shortLabel: "DATA SCI",
    category: "custom",
    description: "Python data wrangling, statistics, SQL analytics, visualization, feature engineering, and ML workflows.",
    accent: "purple",
    suggestedTopics: ["Statistics", "SQL", "Pandas", "ML", "EDA", "Evaluation"],
    starterPrompts: [
      "90 days data science roadmap covering statistics, SQL, EDA, and classic ML models",
    ],
  },
  {
    id: "aptitude",
    label: "Aptitude",
    shortLabel: "APTITUDE",
    category: "exam-prep",
    description: "Quantitative reasoning, probability, logical puzzles, data interpretation, and timed verbal drills.",
    accent: "yellow",
    suggestedTopics: ["Probability", "Permutations", "DI", "Puzzles", "Speed Math"],
    starterPrompts: [
      "30 days quantitative aptitude and timed DI drills before placement online assessments",
    ],
  },
  {
    id: "competitive-exams",
    label: "Competitive Exams",
    shortLabel: "EXAMS",
    category: "exam-prep",
    description: "Syllabus mapping, active recall passes, spaced repetition cycles, error logs, and full mock papers.",
    accent: "orange",
    suggestedTopics: ["Core Theory", "Active Recall", "Mock Tests", "Revision", "Weak Chapters"],
    starterPrompts: [
      "100 days structured competitive exam prep with weekly mock tests and revision blocks",
    ],
  },
  {
    id: "system-design",
    label: "System Design",
    shortLabel: "SYS DESIGN",
    category: "custom",
    description: "Latency budgets, caching, storage engines, sharding, queues, rate limiters, and real architecture drills.",
    accent: "magenta",
    suggestedTopics: ["Caching", "Indexing", "Queues", "Consistency", "Rate Limiting"],
    starterPrompts: [
      "45 days practical system design from HTTP fundamentals to distributed trade-offs",
    ],
  },
  {
    id: "custom",
    label: "Build My Own",
    shortLabel: "CUSTOM",
    category: "custom",
    description: "Define any technical or non-technical domain and let PlanX partition it into phased daily blocks.",
    accent: "yellow",
    suggestedTopics: ["Foundations", "Practice", "Projects", "Review"],
    starterPrompts: [
      "60 days to learn Rust systems programming with one small CLI project per phase",
    ],
  },
];

export function getTrackDef(track: GoalTrack): TrackDefinition {
  return GOAL_TRACKS.find((t) => t.id === track) ?? GOAL_TRACKS[0]!;
}

export function getDayHeatmapState(
  day: PlanDayRecord,
  dayTasks: Task[],
  today: string,
): DayHeatmapState {
  if (day.isRestDay && dayTasks.length === 0) return "rest";
  if (dayTasks.length === 0) {
    return day.scheduledDate < today ? "upcoming" : "upcoming";
  }
  const doneCount = dayTasks.filter((t) => t.status === "done").length;
  if (doneCount === dayTasks.length) return "done";
  if (doneCount > 0) return "partial";
  if (day.scheduledDate < today) return "missed";
  return "upcoming";
}

export function getCurrentDayNumber(plan: Plan, today: string): number {
  const s = plan.startDate.split("-").map(Number);
  const t = today.split("-").map(Number);
  const startUtc = Date.UTC(s[0] ?? 2026, (s[1] ?? 1) - 1, s[2] ?? 1);
  const todayUtc = Date.UTC(t[0] ?? 2026, (t[1] ?? 1) - 1, t[2] ?? 1);
  const diffDays = Math.floor((todayUtc - startUtc) / 86_400_000) + 1;
  return Math.max(1, Math.min(plan.durationDays, diffDays));
}

export function getRemainingDays(plan: Plan, today: string): number {
  const current = getCurrentDayNumber(plan, today);
  return Math.max(0, plan.durationDays - current + 1);
}
