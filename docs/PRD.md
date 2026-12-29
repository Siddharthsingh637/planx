# PlanX — Product Requirements Document (PRD)

## Status

- **Stage:** N-Day Roadmap Architecture & Full Product Build
- **Last updated:** 2026-12-24
- **Default timezone:** `Asia/Kolkata`

## Core Paradigm: N-Day Roadmaps

Plans are **no longer weekly planners**. A PlanX plan is a structured, multi-phase **N-day roadmap** where:
- **$7 \le N \le 365$** days (quick presets for **30**, **60**, and **100** days plus custom input).
- Every roadmap is partitioned into contiguous **phases** covering days $1 \dots N$ with zero gaps or overlaps.
- Every day has a deterministic calendar date (computed in `Asia/Kolkata` or the user's configured timezone), weekday/weekend hour budget, rest-day awareness, daily theme, ordered tasks, and personal notes.
- Plans carry a complete lifecycle: `draft` → `active` / `paused` / `completed` / `archived`, with **Extend**, **Shorten**, **Regenerate Remaining Days** (locking completed days), **Duplicate**, and **Archive** actions.
- Every prompt and subsequent natural-language refinement is versioned in `plan_revisions`.

## Target Users

1. **CS / Engineering Students:** Preparing for placements, DSA interviews, coursework, and competitive exams across 30–100+ day sprints with weekday/weekend availability splits.
2. **Self-Learners & Career Switchers:** Working through structured roadmaps (Web Development, Data Science, Aptitude, System Design, or custom tracks) who need realistic pacing and low-friction recovery when days are missed.

## Core Problems

1. **Planning paralysis:** Learners spend hours structuring multi-month spreadsheets without clarity on phases, pacing, or what matters on Day 1 versus Day 63.
2. **Fragile schedules:** Missing one or two days causes cascading guilt and stale dates; manually shifting 40+ remaining tasks breaks momentum.
3. **High-friction check-ins:** Updating progress and reviewing today's focus requires too many clicks, so learners stop tracking altogether.
4. **Unreliable AI wrappers:** Naive LLM chat planners hallucinate dates, truncate long 100-day outputs, lose track of completed days, and mutate plans silently.

## MVP Scope

1. **Dashboard Shell & Navigation**
   - Persistent collapsible left sidebar (desktop), icon-only rail (tablet), bottom tab bar (mobile `390px`).
   - Top bar with active plan switcher, current `Asia/Kolkata` date, global **"Talk to PlanX"** trigger pill, and light/dark theme toggle.
   - Command Palette (`Cmd/Ctrl + K`) to switch plans, navigate views, launch Planner Studio, or invoke the Voice Agent.
2. **Planner Studio (7-Step Guided Creation Flow)**
   - **Step 1 — Goal Track:** `Placements`, `DSA`, `Web Development`, `Data Science`, `Aptitude`, `Competitive Exams`, `System Design`, or `Build My Own` (custom field name + description).
   - **Step 2 — Duration ($N$ Days):** `30`, `60`, `100`, or custom ($7\text{–}365$) paired with a live animated proportional timeline bar.
   - **Step 3 — Learner Profile:** Skill level, weekday vs. weekend daily hours, start date, weekly rest days, target outcome/date, and weak topics.
   - **Step 4 — Context Prompt:** Free-text prompt with clickable starter chips.
   - **Step 5 — Draft:** Stream OpenRouter phase generation or start a manual roadmap with assigned dates.
   - **Step 6 — Interactive Pre-Save Customizer:** Rename phases, drag-and-drop tasks across days with smooth reflow, adjust daily hour caps, add/delete tasks, and run natural-language refinements (*"make it harder"*, *"add more DP"*, *"compress to 60 days"*).
   - **Step 7 — Save & Activate:** Persists the roadmap (with initial revision snapshot) and activates it on the dashboard.
3. **Roadmap View & Plan Lifecycle**
   - Horizontal **Phase Journey Bar** spanning days $1 \dots N$ with completion fill and live `CURRENT DAY` marker.
   - Interactive **N-Day Calendar Heatmap** encoding `done`, `partial`, `missed`, `upcoming`, and `rest` states.
   - **Day Detail Drawer** with daily theme, task checklist, notes, mark-done toggles, and single-task rescheduling.
   - Lifecycle actions: `Pause`/`Resume`, `Extend`, `Shorten`, `Regenerate Remaining Days`, `Duplicate`, and `Archive`.
4. **Core Dashboard Views**
   - **Today:** Editorial date header, active day badge (`DAY X OF N`), animated task checklist with reorder/reschedule, SVG progress ring, and quick voice shortcut.
   - **My Plans:** Responsive card grid showing track tag, progress bar, remaining days, status pill, and empty state CTA.
   - **Progress:** Streak counter, completion rate, logged hours, topic coverage breakdown, and planned-vs-actual timeline chart.
5. **Named voice assistant and separate Chat**
   - The floating button, top bar, command palette and voice shortcuts open setup and listening controls. Each learner chooses a name of 2–32 English letters and spaces, up to three words. Browser microphone access is opt-in.
   - While the authenticated workspace is open, browser speech recognition waits for the name or “Hey” followed by the name. One question can follow immediately or within nine seconds. Closing the panel keeps listening enabled. Turning off the microphone stops recognition and speech.
   - Settings offers six Gemini presets with audible previews. After the wake name, Gemini can greet the learner and ask FastAPI for roadmap data or a proposed change. The panel displays the answer if Gemini audio is unavailable. A pending edit accepts a spoken save or cancellation for twenty seconds after the prompt. Afterward, the learner can use the wake name or the panel buttons.
   - Spoken answers cover the signed-in learner’s profile, active roadmap, today, tomorrow, overdue tasks and progress. Chat has its own history, typed tools and confirmation cards for edits.
   - Voice can propose completing, renaming or moving a task by title. Learners can also say “complete the second task” using the saved order on Today. Completed tasks keep their numbers. “Complete both tasks” works when exactly two tasks are scheduled today. The panel previews the affected tasks and asks for one confirmation.
6. **Backend, Chunking & Security**
   - Email/password and Google sign-in. Passwords require at least six characters. Login email is read-only. A new Google identity that matches an existing email receives an account conflict.
   - Secure cookie sessions expire after 30 minutes of inactivity or seven days in total. Users can edit their display name, timezone and voice preferences.
   - FastAPI + SQLAlchemy 2 (async) + PostgreSQL 16 + Alembic migrations (`plans`, `phases`, `plan_days`, `tasks`, `plan_revisions`).
   - Sequential phase-chunk generation for roadmaps $\ge 60$ days with SSE streaming progress to the UI.
   - Strict Pydantic validation on all LLM outputs (1 automatic repair retry, then clear error).
   - Prompt-injection isolation delimiters, strict `current_user.id` tool scoping, rate limiting, per-user token/cost logging, and preset template caching (`track` + `duration_days` + `level`).
7. **Deterministic Code vs. LLM Boundary**
   - LLM generates *content only* (titles, summaries, phase goals, day themes, tasks, difficulty, resource hints).
   - Backend/client code deterministically computes calendar dates (`Asia/Kolkata`), phase day-range continuity ($1 \dots N$), weekday/weekend hour budgets, time totals, and completion/streak metrics.
8. **Original Content Policy**
   - PlanX's DSA topic catalog is entirely original and internally curated. Zero scraping or copying of Striver, TUF, or copyrighted sheets. Zero fake testimonials or invented metrics.

## Later Phases

### Phase 2 — Desktop Agent ("Hey PlanX")
- Electron wrapper around PlanX web app using the same authenticated backend assistant tools, local wake-word detection, push-to-talk fallback, system tray, and OS notifications.

### Phase 3 — Extended Integrations
- `.ics` calendar export, Google/OAuth production hardening, additional `LLMProvider` adapters (Anthropic, OpenAI, Ollama), and Redis-backed distributed rate limiting.

## Non-Goals

- Wake detection after the browser closes or suspends the workspace.
- Scraping or redistributing third-party copyrighted sheets.
- Built-in online judge or code execution sandbox.
- Social feeds, multiplayer study rooms, or public leaderboards.
- Native mobile apps during MVP (responsive web down to `390px`).

## Success Metrics

| Category | Metric | Target / Signal |
| --- | --- | --- |
| Activation | % of learners generating and activating a valid N-day roadmap in session 1 | ≥ 70% |
| Reliability | Valid Pydantic-parsed phase chunks on first attempt or 1 repair retry | ≥ 98% |
| Continuity | Zero phase day-range gaps or overlaps across all generated roadmaps ($1 \dots N$) | 100% |
| Actionability | % of confirmed assistant tool calls succeeding cleanly | ≥ 95% |
| Latency | Non-AI endpoints p95 response time | < 250 ms |
| Safety | Zero silent mutations without Confirmation Card approval | 100% |
| Cost | Preset template cache hit rate for common `(track, duration_days, level)` combos | Tracked per day |
