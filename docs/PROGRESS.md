# PlanX — Progress Log

## 2026-12-28 — Spoken roadmap confirmations

- The assistant accepts a final spoken save or cancellation for the pending proposal. The hands-free reply window starts after playback and lasts twenty seconds. Later replies can include the wake name. Button and voice decisions share the authenticated mutation and duplicate-submit guard.
- Task prompts and acknowledgements use Gemini audio. Provider failure displays the result and error in the panel. Live sessions wait for audio after a tool-only turn.
- Verified spoken save, dismissal, ambiguous wording, duplicate results, timeout and rejected proposals in Chromium at desktop and mobile widths using simulated speech. The isolated PostgreSQL suite passed all 58 tests.

## 2026-12-28 — Gemini Live voice selection

- Added six saved voice presets and microphone-free previews. The named assistant streams native audio and requests authenticated roadmap answers and change proposals. Gemini session grants constrain the voice, tools, expiry and number of uses.
- Verified native Kore preview audio and an Aoede roadmap tool exchange against the configured Gemini service using synthetic data. All 58 API tests passed. Desktop and mobile Chromium tests covered voice selection, preview, greeting, task confirmation and quota fallback with simulated speech. Physical microphone recognition and voice preference still depend on the user's device and listening experience.

## 2026-12-28 — Voice completion by task number

- The voice panel uses the saved name in command examples and opens automatically for edit review. Completion commands bypass cached daily answers.
- Added numbered completion in the saved Today order and a single confirmation for both tasks on a two-task day. Spoken briefings preserve the original numbers when skipping completed tasks. Confirmations check the active roadmap, version, ownership and local day before saving.
- All 57 API tests passed on isolated PostgreSQL. Ruff, mypy, web lint, TypeScript and the web smoke test passed. Simulated Chromium speech at 390px and 1440px verified wake name changes, ignoring other names, cached answers, command routing, confirmation and dismissal. Physical microphone recognition remains device-dependent.

## 2026-12-27 — Voice task changes

- Added voice proposals for completing, rescheduling and renaming tasks in the active roadmap. Ambiguous task names request clarification. Changes require confirmation in the voice panel and use the existing ownership and roadmap version checks.
- Verified the API suite and tested all three actions against temporary PostgreSQL. Chromium verified voice confirmation controls with simulated speech at desktop and mobile widths.

## 2026-12-27 — Friendly voice and date questions

- Added a voice system prompt for intent selection and friendly, factual spoken replies. Voice accepts ISO dates and English month names, using the learner timezone year when omitted. Specific dates query owned pending tasks.
- Added automatic preference for common female English voices installed on the device and a voice selector in Settings. Voice playback uses the browser speech engine without a paid API. Date parsing and a dated task were verified against PostgreSQL. Physical voice quality depends on the device.

## 2026-12-27 — Faster voice replies

- Prepared account-scoped answers from one plan/task query. Enabled a one-minute in-memory browser cache with invalidation on workspace changes, wake-prefix refresh and a local date check. Preloaded installed voices and shortened the wait before resuming recognition.
- Bounded voice classification and request waits. Temporary API failures allow another voice question. API tests passed (40), including ownership and CSRF. Web lint, typecheck, smoke test, Ruff and mypy passed. Simulated Chromium speech tests covered wake filtering, cached speech, fallback and recovery on desktop and mobile. Physical audio latency remains device-dependent.

## 2026-12-27 — Named voice assistant and separate Chat

- Applied migration 0011 for per-account wake names. Added opt-in browser wake recognition, one-question activation, microphone controls and browser speech output. Chat retains conversation history and confirmed actions.
- Added a read-only question endpoint with authenticated profile and roadmap lookups. AI can select a validated intent. The server supplies all answer text.
- All 40 API tests passed on isolated PostgreSQL. Chromium verified setup, wake filtering, microphone denial and shutdown, and chat at 390px and 1440px using simulated speech and account data. Real microphone and browser recognition service behavior still need device testing.

## 2026-12-27 — Studio generation and provider throttling

- Reproduced OpenRouter HTTP 429 on the configured free GLM model. Switched the local planner to `nvidia/nemotron-3.5-super-vl:free`, disabled optional reasoning for its structured responses and clarified the required number of days per phase.
- Repeated provider throttling now produces a specific stream error. Rejected 429 requests release their token reservations. Verified retry and quota handling in the 39-test API suite. Ruff and mypy passed.
- A live OpenRouter request through the Studio API generated both phases, persisted a seven-day draft on isolated UTF-8 PostgreSQL and emitted the complete event.

## 2026-12-27 — Prisma Postgres startup fix

- Diagnosed the API startup failure from the local environment file. Prisma's raw `postgres://` URL and `sslmode=require` parameter were incompatible with this app's SQLAlchemy asyncpg driver. Corrected only the URL scheme and SSL query parameter in the ignored `apps/api/.env` file.
- Connected to the configured Prisma Postgres 17.2 instance, applied all existing Alembic migrations through `0010`, and verified API startup and `/ready` returned 200. Increased the local and example readiness timeout to 10 seconds after a 3-second check timed out on the hosted connection.

## 2026-12-25 — Direct PostgreSQL setup

- Removed the local Docker Compose file and its environment placeholders. Documented the direct Prisma Postgres TCP URL format and asyncpg SSL setting in the API environment example and backend guide.
- GitHub Actions retains its isolated PostgreSQL service for integration tests. Live Prisma Postgres connectivity awaits user credentials.

## 2026-12-25 — Homepage chunks and Google sign-in

- Confirmed the live homepage referenced a missing development chunk. Removed the unconditional deletion of the development output on startup and restarted the compiler. The homepage and its JavaScript both returned HTTP 200.
- Both auth forms now show Google sign-in and explain provider unavailability. Browser callback failures return to login. Added service-specific environment examples and Google setup instructions.
- Verified the homepage and both forms in Chromium at 1440px and 390px, including unavailable and simulated enabled provider states. All 39 API tests passed on isolated PostgreSQL, including simultaneous Google/password signup and email collisions in both registration orders. Web build, typecheck, lint and smoke tests passed. A second dev launch on the occupied port preserved the running chunk. Live Google consent requires credentials. The local development database still needs startup and migration after Docker Desktop resumes from its manual pause.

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
