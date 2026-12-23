# About PlanX

## What PlanX Is

PlanX is an AI-powered study and goal planner with a built-in AI voice assistant. A learner defines a goal (for example, preparing Data Structures & Algorithms over 60 days, learning system design, or preparing for an exam), and PlanX generates a structured day-wise study plan tailored to their pace and schedule.

Once a plan is active, PlanX becomes a daily execution partner. Users can open the web app — or talk to the assistant directly using voice or text — to ask *"what is my plan for today?"*, mark tasks complete, reschedule missed or heavy days, and ask for concise explanations of a topic they are stuck on.

## Who It Is For

- **Students** preparing for semester exams, coding interviews, placements, or competitive tests who need structure across multiple weeks without manually maintaining spreadsheets.
- **Self-learners and career switchers** studying technical or non-technical subjects alongside college or a full-time job who frequently miss a day and need frictionless rescheduling instead of abandoning the whole plan.
- **Learners who prefer conversational workflows** and want a fast voice/text check-in ("done with binary trees, push graphs to tomorrow") rather than digging through nested menus.

## Core Principles

1. **Deterministic scheduling, creative content.** Dates, task order, streaks, and completion percentages are always computed in backend code. The LLM only generates plan content and conversational phrasing.
2. **User-scoped safety by construction.** Every assistant tool call executes on behalf of the authenticated user only — never crossing tenant boundaries.
3. **Original content only.** Built-in study catalogs (including DSA topics) are curated internally. PlanX does not scrape or reproduce paid or copyrighted problem sheets.
4. **Provider-agnostic AI.** All LLM calls run exclusively on the backend behind a provider adapter (Gemini free tier in MVP), making future model swaps straightforward.
5. **Accessible, fast, low-friction.** MVP voice uses the browser Web Speech API (zero paid voice vendor cost) and ships with light/dark themes and `prefers-reduced-motion` support.

## What PlanX Is Not

- **Not a generic to-do list or note-taking app.** It does not aim to replace Notion, Obsidian, or task managers for arbitrary personal chores.
- **Not a code judge or online IDE.** It does not compile, execute, or grade submitted code.
- **Not a copyrighted course aggregator.** It does not mirror Striver/TUF sheets, LeetCode premium editorials, or third-party textbooks.
- **Not an autonomous background agent in MVP.** The always-on desktop wrapper with the `"Hey PlanX"` wake word is explicitly a later phase, not part of MVP.
- **Not a social network or leaderboard platform.** Focus is on individual progress and consistency.
