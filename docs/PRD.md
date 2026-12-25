# PlanX — Product Requirements Document (PRD)

## Status

- **Stage:** Setup & Architecture Baseline
- **Last updated:** 2026-12-23
- **Default timezone:** `Asia/Kolkata`

## Target Users

1. **CS / Engineering Students:** Preparing for DSA interviews, placements, and coursework with tight deadlines (typically 2–12 weeks) and limited daily hours.
2. **Self-Learners:** Working through structured goals (programming languages, frameworks, math, certifications, languages) with variable daily availability.

## Core Problems

1. **Planning paralysis:** Learners spend hours building schedules in Notion or spreadsheets and still end up unsure what matters on Day 1 versus Day 30.
2. **Fragile plans:** Missing one or two days causes cascading guilt and stale dates; manually shifting 40 remaining tasks breaks momentum.
3. **High-friction check-ins:** Updating progress and reviewing today's focus often requires too many clicks, so learners stop tracking altogether.
4. **Unreliable AI wrappers:** Naive LLM chat planners hallucinate dates, lose track of completed tasks, and produce inconsistent schemas that cannot be rendered or updated reliably.

## MVP Scope

The MVP delivers a complete, reliable web loop with zero paid voice services:

1. **Authentication**
   - Email/password and Google sign-in. Passwords require at least six characters. Login email is read-only. A new Google identity that matches an existing email receives an account conflict.
   - Secure cookie sessions expire after 30 minutes of inactivity or seven days in total. Users can edit their display name, timezone and voice preferences.
   - Sign-out, session expiration, and user timezone preference (default `Asia/Kolkata`).
2. **Goal Creation**
   - Create a study/learning goal with title, category (`dsa` or `custom`), target duration or end date, daily study budget (minutes/hours), preferred rest days, and current experience level.
   - For DSA goals, seed context from PlanX's own curated original `dsa_catalog` (no scraped/copyrighted sheets).
3. **AI-Generated Day-Wise Plan**
   - Backend calls Gemini (free tier) behind the `LLMProvider` adapter.
   - LLM returns structured JSON strictly validated by Pydantic; on failure, retry once, then fail with a clear user-facing error.
   - Backend code assigns actual calendar dates, task ordering, and durations using the user's timezone — never trusting LLM-generated dates.
4. **Today View**
   - Displays all tasks scheduled for the user's local "today" across active goals, overdue tasks, daily progress counters (computed in code), and estimated remaining effort.
5. **Task Completion & Rescheduling**
   - Mark tasks `done`, `skipped`, or `pending`.
   - Reschedule a single task to a specific date or push missed tasks forward without breaking goal invariants.
   - Manual task edits keep progress percentages accurate immediately.
6. **Text & Voice Assistant (Web)**
   - Conversational drawer/panel supporting both text input and browser Web Speech API (`SpeechRecognition` for STT, `speechSynthesis` for TTS).
   - Assistant executes typed backend tools scoped strictly to the authenticated user:
     - `get_today_plan`
     - `mark_done`
     - `reschedule_task`
     - `explain_topic`
   - Clear fallback to text input when Web Speech API is unavailable in a browser.
   - Explicit voice UI states: `idle`, `listening`, `thinking`, `speaking`.

## Later Phases

### Phase 2 — Desktop Agent ("Hey PlanX")
- Downloadable desktop application built as an **Electron wrapper** around the same PlanX web app and calling the same authenticated backend assistant tools.
- Local wake-word detection for `"Hey PlanX"` with push-to-talk fallback and explicit microphone status indicator.
- System tray integration, quick daily briefing popup, and OS notifications.

### Phase 3 — Expanded Planning & Insights
- Adaptive reprioritization suggestions based on actual completion velocity.
- Multiple plan templates beyond DSA (system design, web development, exam prep).
- Optional export to calendar (`.ics`) and streak/consistency analytics computed deterministically in code.
- Additional LLM provider adapters (e.g., Anthropic, OpenAI, local Ollama) behind the existing interface.

## Non-Goals

- Paid voice/STT/TTS providers during MVP (no ElevenLabs, Deepgram, or OpenAI Realtime).
- Scraping, importing, or redistributing copyrighted sheets (e.g., Striver/TUF) or problem statements.
- Built-in code execution sandbox, online judge, or proctored quizzes.
- Real-time multiplayer study rooms, social feeds, or public leaderboards.
- Native iOS/Android apps during MVP (responsive web comes first).

## Success Metrics

| Category | Metric | Target / Signal |
| --- | --- | --- |
| Activation | % of signed-up users who generate a valid day-wise plan within their first session | ≥ 70% |
| Reliability | Valid Pydantic-parsed plans on first try or single retry | ≥ 98% |
| Engagement | % of active users viewing Today or talking to the assistant ≥ 3 days/week | ≥ 40% |
| Actionability | % of assistant turns invoking a tool that successfully completes (`get_today_plan`, `mark_done`, `reschedule_task`, `explain_topic`) | ≥ 95% |
| Latency | Non-AI endpoints p95 response time | < 250 ms |
| Cost & Efficiency | Median daily LLM tokens per active user stays within Gemini free-tier budgets | 100% within budget |
| Resilience | Users who reschedule a missed task and complete a task within the next 48 hours | ≥ 50% |
