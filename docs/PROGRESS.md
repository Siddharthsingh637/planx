# PlanX — Progress Log

## Real Backend Module Checklist

- [x] Analyze the current implementation and write the backend plan.
- [x] Approve the build order.
- [x] Foundation and PostgreSQL readiness
- [x] Resolve decisions before implementing their dependent modules.
- [x] Auth, users and ownership fixtures
- [x] Plans, phases, days, tasks, DSA catalog and progress
- [x] OpenRouter adapter, generation and SSE
- [x] Draft commit, revisions and regeneration
- [x] Assistant tools and confirmations
- [x] Rate limits, AI usage and quotas
- [x] Gemini Live token issuance
- [x] Generated types, PostgreSQL CI setup and original catalog seed
- [x] Frontend API wiring and responsive verification

## 2026-12-25 — Live workspace integration

- **Roadmaps and progress:** Added owner-scoped plan, day, task and progress services. Migrations `0004`–`0006` add roadmap write versions, task events, persisted drafts and the original DSA catalog. Saving, archiving, task completion, notes, rescheduling and reordering use PostgreSQL.
- **Generation and assistant:** Added OpenRouter structured phase generation with SSE, repair, preset caching and user-scoped usage accounting. Studio supports manual drafts, AI refine, atomic save and versioned regeneration. Assistant turns use a typed tool registry and persist explicit confirmations. Migrations `0007`–`0010` persist confirmation data, voice allowances, request endpoints and final table names.
- **Voice and usage:** Added the three-minute Gemini Live grant, direct browser connection and text fallback. Added the 100,000-token daily allowance. Browser testing exposed that the shared sign-in limiter throttled session hydration. Session/provider reads now use a separate limit while sign-in remains limited to 10 requests per minute per IP.
- **Web and CI:** Replaced mock login, local snapshots, demo data and simulation with credentialed requests and generated types. Signed-in workspaces start empty. Added PostgreSQL 16 to CI and a generated-types drift check.
- **Verification:** All 37 API tests passed on PostgreSQL 17.11, including two-account isolation, confirmation idempotency, long draft streaming, validation repair, regeneration and OpenRouter transport retries. Alembic checked ORM parity and passed the downgrade/re-upgrade round trip. The production Next.js build passed. Chromium verified signup, no seeded data, manual draft, saved roadmap, task completion, progress, assistant, system status, read-only email, logout and persisted login at 1440×900 and 390×844.
- **Open:** Live OpenRouter, Google OAuth and Gemini Live calls require deployment credentials. Their live-provider behavior was not exercised in the local browser run. PostgreSQL 16 verification is configured in CI.

## 2026-12-25 — Auth and user settings

- **Built:** Email signup/login with Argon2id, Google authorization code flow with S256 PKCE and verified ID tokens, secure cookie sessions, CSRF, logout, rotation and per-IP auth limits. Added authenticated profile, timezone, voice preference and owner-checked active-plan endpoints.
- **Decisions:** Use configurable localhost URLs, a six-character password minimum, read-only login emails, a conflict for matching Google emails, a rolling 30-minute idle timeout and a seven-day absolute expiry. Active-plan selection stores the preference. Roadmap lifecycle rules are pending.
- **Files:** `apps/api/app/modules/{auth,users}/`, `app/core/{config,rate_limit}.py`, `app/models/roadmap.py`, `app/main.py`, Alembic revisions `0002_auth_sessions` and `0003_user_preferences`, `alembic/env.py`, `pyproject.toml`, `uv.lock`, `.env.example`, `tests/{conftest,test_auth,test_google_oauth}.py` and the backend docs. Refreshed Graphify.
- **Checks:** All 33 API tests passed on isolated PostgreSQL 17.11. Ruff, strict mypy, lock and OpenAPI checks passed. Alembic upgraded, checked ORM parity, downgraded to `0001`, and reapplied both revisions. Mocked Google HTTPS exchanges verified PKCE and signed-token rejection cases. Authlib emits an upstream deprecation warning for its HTTPX transport.
- **Open:** Live Google callback verification needs configured Google credentials. Frontend wiring remains in the final rollout. PostgreSQL 16 verification is part of CI setup.

## 2026-12-25 — Backend foundation

- **Built:** FastAPI lifespan and per-request DB sessions, `/ready` with bounded migration-head verification, shared API errors, request IDs, redacted request logs, exact-origin CORS and security headers. Fixed Alembic logging configuration and kept the existing baseline revision.
- **Files:** `apps/api/app/main.py`, `app/api/health.py`, `app/core/{config,database,errors,http}.py`, `apps/api/alembic.ini`, `alembic/env.py`, `apps/api/{package.json,pyproject.toml}`, `tests/test_foundation.py`, `.env.example` and the backend docs. Refreshed Graphify.
- **Checks:** Ruff and strict mypy passed. Pytest passed all 19 tests. The OpenAPI exporter and TypeScript generation succeeded. On isolated PostgreSQL 17.11, Alembic upgraded, checked ORM parity, downgraded and upgraded again. `/ready` returned 503 before migration and 200 afterward. PostgreSQL 16 is the deployment target and still needs CI verification.
- **Next:** Auth and user settings after the account and deployment policy decisions in `BACKEND_PLAN.md`.

## 2026-12-24 — Backend analysis and plan

- **Completed:** Read the project docs, queried Graphify, and inventoried the current FastAPI, types and web data flows.
- **Files:** Added `AGENTS.md` as a copy of `CLAUDE.md` and wrote `docs/BACKEND_PLAN.md` with schema, API contracts, mock coverage and build order.
- **Verification:** Compared the two rules files and audited the mock-method mapping against the current `data-client.ts`. Application tests were deferred to implementation.
- **Open decisions:** See `docs/BACKEND_PLAN.md`. The build order was approved before foundation work began.

## Master Implementation Checklist (N-Day Roadmap Build)

- [x] **Stage 1:** Update `PRD.md`, `BACKEND_ARCHITECTURE.md`, `DESIGN_THEME.md` + N-day roadmap architecture & schema
- [x] **Stage 2:** Dashboard shell, collapsible sidebar / tablet rail / mobile bottom nav, top bar plan switcher, theme toggle, and `Cmd/Ctrl+K` command palette
- [x] **Stage 3:** Planner Studio 7-step flow, live timeline stretch, mock streaming generation, and drag-and-drop customizer
- [x] **Stage 4:** Roadmap view (`/plans/[id]` & `/plan`), Phase Journey Bar, N-day heatmap, Day Detail Drawer, and lifecycle actions
- [x] **Stage 5:** Directly invokable Voice Agent UI orb, `useSpeech` + text fallback, global hotkeys (`V` / `Cmd+Shift+Space`), and human-in-the-loop Confirmation Cards
- [x] **Stage 6:** `Today` (`/dashboard`), `My Plans` (`/plans`), and `Progress` (`/progress`) views + empty states
- [x] **Stage 7:** Alembic migrations, SQLAlchemy ORM models, FastAPI endpoints, chunked Gemini generation with Pydantic validation, rate limiting, prompt-injection delimiters, and caching
- [x] **Stage 8:** Final audit — browser QA (`1440px` & `390px`), WCAG AA & keyboard navigation pass, `prefers-reduced-motion` verification, lint/typecheck/test/build, and visual polish fixes

---

## 2026-12-24 — Complete Stages 1–8 Delivery & Visual Polish

### Built Features
- **Stage 1 (Docs & Paradigm Pivot):** Rewrote `docs/PRD.md`, `docs/BACKEND_ARCHITECTURE.md`, and extended `docs/DESIGN_THEME.md` for N-day roadmaps ($7 \le N \le 365$, presets `30`/`60`/`100`, custom input).
- **Stage 2 (Shell, Types, Engine & Palette):**
  - Expanded `@planx/types` (`packages/types/src/domain.ts`, `index.ts`) with full N-day roadmap, phase, day record, revision, studio draft, and HITL confirmation types.
  - Built deterministic scheduler & original PlanX taxonomy in `apps/web/src/lib/roadmap-engine.ts` (zero LLM dates; contiguous `1..N` phase ranges; weekday/weekend budgets; `Asia/Kolkata` date math).
  - Upgraded `apps/web/src/lib/mock/seed.ts`, `assistant-engine.ts`, `data-client.ts`, `use-planx-data.ts`, and `ui-store.ts`.
  - Built collapsible left sidebar / tablet rail / mobile bottom nav + sticky top bar (`AppShell`) and `Cmd/Ctrl + K` `CommandPalette`.
- **Stage 3 (Planner Studio):** Full 7-step flow at `/studio` (with `/onboarding` redirect): 8 track cards including `Build My Own`, `30/60/100`/custom duration with animated `scaleX` timeline bar, learner profile (weekday/weekend split, rest days, weak topics), context prompt + starter chips, sequential chunked streaming reveal, interactive pre-save customizer (phase rename, drag-and-drop across days, day cap editor, add/delete tasks, NL refinement bar), and Save & Activate.
- **Stage 4 (Roadmap View & Lifecycle):** Built `apps/web/src/components/roadmap/roadmap-view.tsx`, `/plans/[id]`, and `/plan`: Phase Journey Bar with `D{n}` marker, N-day heatmap encoding `done`/`partial`/`missed`/`upcoming`/`rest`, Day Detail Drawer (tasks, reschedule, notes), lifecycle actions (`Pause`/`Resume`, `Extend`, `Shorten`, `Regenerate Remaining`, `Duplicate`, `Archive`), and Revision History.
- **Stage 5 (Voice Agent & HITL Safety):** Upgraded `assistant-console.tsx` & `assistant-floating-panel.tsx`: single-trigger auto-listen (`Talk to PlanX`, `V`, `Cmd/Ctrl+Shift+Space`, Command Palette), explicit `idle`/`listening`/`thinking`/`speaking` orb states, concise TTS replies + rich on-screen details, seamless text fallback, and interactive Confirmation Cards for every mutation.
- **Stage 6 (Core Dashboard Views):** Upgraded `Today` (`/dashboard`), added `My Plans` (`/plans`) with status filters & empty states, and added `Progress` (`/progress`) with KPI cards, Planned vs. Actual SVG line chart, and topic coverage breakdown.
- **Stage 7 (Backend, Alembic, Chunking & Security):**
  - SQLAlchemy 2 ORM models (`apps/api/app/models/roadmap.py`) and Alembic migration (`apps/api/alembic/versions/0001_initial_roadmap_schema.py`) covering `users`, `oauth_accounts`, `sessions`, `plans`, `phases`, `plan_days`, `tasks`, `plan_revisions`, `dsa_catalog_topics`, `assistant_messages`, `ai_usage_logs`, and `ai_cache`.
  - Pure Python deterministic scheduler & prompt-injection delimiter isolation (`app/core/scheduler.py`), sliding-window rate limiter (`app/core/rate_limit.py`), chunked Gemini adapter (`app/providers/gemini.py`), Pydantic 1-retry validation service (`app/modules/plans/`), and user-scoped HITL assistant router (`app/modules/assistant/`).
  - Unit & API tests (`apps/api/tests/test_roadmap_backend.py`) covering phase range continuity, budgets, prompt-injection stripping, cache keys, rate limiting, 1-retry repair validation, and HITL confirmation proposals.
- **Stage 8 (Verification & QA Fixes):**
  - Fixed Next.js dev/build `.next` chunk collision (`Cannot find module './283.js'`): isolated `PHASE_DEVELOPMENT_SERVER` output to `.next-dev` in `apps/web/next.config.ts`, added `rm -rf .next-dev` to `apps/web/package.json` `dev` script, and ignored `.next-dev/**` in `.gitignore` and `apps/web/eslint.config.mjs`. Verified `http://localhost:3000/` and `http://localhost:3000/dashboard` both return HTTP 200 with zero runtime errors.
  - **UI-Aligned Backend Architecture Plan:** Audited all frontend routes (`/dashboard`, `/plans`, `/plans/[id]`, `/studio`, `/assistant`, `/progress`, `/settings`, `/login`, `/signup`, `/status`) and `dataClient` against `apps/api`. Updated `docs/BACKEND_ARCHITECTURE.md` with the UI-to-backend capability matrix, planned Alembic migration `0002_ui_parity_fields` (`users.active_plan_id`, `users` voice settings, `assistant_messages` confirmation/rich-detail fields), complete `/api/v1` REST/SSE endpoint catalog (including `/tasks/reorder`, `/plans/refine-draft`, `/plans/{id}/regenerate-remaining`, and `/assistant/confirmations/{id}`), and mock-to-API rollout milestones (`B1`–`B4`).
  - Zero explicit `any` across `apps/web/src` and `packages/types/src`.
  - Verified `aria-live="polite"` on voice/streaming/feedback regions and `prefers-reduced-motion` globally and per-component.
  - Real browser QA verified `/dashboard`, `/plans`, `/plans/plan-placements-100`, `/studio`, `/assistant`, `/progress` at `1440×900` and `390×844` with zero console errors and zero horizontal overflow.
  - Fixed all polish findings from browser QA:
    1. Removed redundant floating bottom-right mic FAB (top bar already hosts `Talk to PlanX`) to eliminate overlap with heatmap days, chart labels, and mobile task cards.
    2. Moved Phase Journey Bar `D{n}` marker cleanly above the bar so it never collides with phase duration labels.
    3. Positioned Studio Step 2 Live Horizon ticks proportionally (`60/365`, `100/365`, `180/365`) to match the bar fill.
    4. Changed top bar plan switcher loading text to `Loading…` instead of flashing `No Active Plan`.
    5. Wrapped Voice Agent quick-prompt chips so all 6 are visible without right-edge clipping, and tuned streaming interval to `20ms`.

### Verification Results
- Backend: `ruff check` (passed), `ruff format --check` (22 files clean), `mypy --strict` (no issues in 22 source files), `pytest` (9 passed in 0.26s).
- Frontend: `eslint` (passed), `tsc --noEmit` (passed for `@planx/types` and `@planx/web`), `node --test` (passed), `next build` (15/15 routes compiled cleanly).

### Open Notes
- Git commits were not run automatically because `/usr/bin/git` inside the sandbox is blocked by `xcode-select` permission restrictions. Run `git status` and commit in your local shell when ready.
- Live Gemini generation activates once `GEMINI_API_KEY` is provided in the backend environment and wired into `GeminiProvider.generate_text`.
