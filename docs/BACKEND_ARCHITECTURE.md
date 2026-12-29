# PlanX — Backend Architecture

## Overview

The PlanX backend (`apps/api`) is a modular FastAPI application using Python 3.12+, Pydantic v2, SQLAlchemy 2 (async) with `asyncpg`, PostgreSQL 16, and Alembic for all schema migrations. Dependencies and tooling are managed with `uv`.

The backend is the single source of truth for authentication, data ownership, N-day roadmap scheduling, calendar dates (`Asia/Kolkata`), phase continuity ($1 \dots N$), progress metrics, rate limiting, template caching, token/cost logging, and all LLM calls.

### Live application

The web app uses FastAPI sessions and PostgreSQL for accounts, roadmaps, tasks, settings and chat. New accounts start with no roadmaps or messages. Studio supports manual planning and can stream generated drafts when OpenRouter is configured. The DSA catalog migration installs PlanX-authored topics. The application has no demo account, workspace reset, or browser-local data mode.

### Local setup

Copy `apps/api/.env.example` to `apps/api/.env` and `apps/web/.env.example` to `apps/web/.env.local`. Set `DATABASE_URL` to a direct PostgreSQL TCP connection, then apply the schema with `cd apps/api && uv run alembic upgrade head`. Run `pnpm dev` from the repository root. The web app defaults to `http://localhost:3000` and the API to `http://localhost:8000`. Browser deployments can set `NEXT_PUBLIC_API_URL` through the web environment. For Prisma Postgres, copy the direct URL from the Connect dialog, replace `postgres://` with `postgresql+asyncpg://`, and replace `sslmode=require` with `ssl=require` for asyncpg. Use that URL for both the API and Alembic. A `prisma+postgres://` Accelerate URL cannot be used by this PostgreSQL driver.

Configure `OPENROUTER_API_KEY`, `OPENROUTER_MODEL_PLANNER` and `OPENROUTER_MODEL_ASSISTANT` to enable the AI planner and text assistant. Configure `GEMINI_API_KEY` and `GEMINI_LIVE_MODEL` for Gemini Live. Create a Google OAuth client of type Web application, register the exact callback URL below, and set `OAUTH_GOOGLE_CLIENT_ID` and `OAUTH_GOOGLE_CLIENT_SECRET` in the API environment. Restart the API to enable the Google buttons on login and signup. Manual Studio, email authentication, tasks and progress work with PostgreSQL alone.

## API Foundation

- `GET /health` reports application liveness. `GET /ready` checks PostgreSQL connectivity and compares the active Alembic revisions to the heads shipped with the app. It returns `503` through the shared error envelope if the DB is unavailable or the schema is out of date.
- The FastAPI lifespan owns the async engine and session factory. `get_db_session` yields a session per request. Apply migrations through Alembic before admitting traffic.
- API errors include `error.code`, `error.message`, `error.request_id` and optional validation `error.fields`. Responses carry `X-Request-ID`, which correlates with request logs. Logs record the HTTP method, route template, status, duration and completion without request inputs. Keep Uvicorn's raw access logger disabled in deployed entry points.
- `CORS_ORIGINS` accepts one exact web origin. The API exposes `X-Request-ID` and `Retry-After` to that origin and adds framing, content-sniffing and referrer protections to responses. `READINESS_TIMEOUT_SECONDS` sets the DB probe deadline.

## Auth and User Settings

- Email signup and login use Argon2id with a six-character minimum. Accounts use case-insensitive email uniqueness. A profile can update its display name and IANA timezone. Login email is read-only.
- `__Host-planx_session` is an opaque Secure, HttpOnly, SameSite=Lax cookie. The database stores a SHA-256 digest, a sliding 30-minute idle expiry and a seven-day absolute expiry. Rotation revokes the previous token and preserves the original absolute expiry. Logout revokes the active token and clears the cookie.
- The API validates the configured web origin on writes. Protected writes also require `X-CSRF-Token` from the current `AuthSession`. Signup and login accept JSON. Sign-in routes share an in-memory limit of 10 requests per minute per IP. Session and provider reads have a separate 120-per-minute bucket.
- Google sign-in uses an authorization code, S256 PKCE, and signed five-minute browser state. It verifies the ID token signature, issuer, audience, expiry, nonce and verified email. Returning users resolve by Google subject. A new subject with a matching account email receives `409 email_conflict` for JSON clients. Browser callback failures return to the login form with a fixed error code. Password signup also rejects an address already used by Google, case-insensitively.
- Local defaults are `http://localhost:3000` for the web origin and `http://localhost:8000/api/v1/auth/google/callback` for the callback. Configure `CORS_ORIGINS`, `OAUTH_GOOGLE_REDIRECT_URI` and both Google credentials for deployment. Set a shared random `SESSION_SECRET` of at least 32 bytes in production or for multiple workers. Single-process development can use an ephemeral secret.
- Active-plan selection uses the signed-in user's plan scope and a same-owner foreign key. Selection stores the preference. Plan status transitions belong to the roadmap module.

## UI-to-Backend Capability Matrix

Every route and action in `apps/web` maps directly to backend endpoints and tables:

| UI Surface / Route | User Actions & Displayed Data | Backend Endpoints | Primary Tables |
| --- | --- | --- | --- |
| **Auth (`/login`, `/signup`)** | Google OAuth sign-in, email/password signup & login, sign out | `GET /api/v1/auth/google/start`, `GET /api/v1/auth/google/callback`, `POST /api/v1/auth/signup`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` | `users`, `oauth_accounts`, `sessions` |
| **Shell (`AppShell`, Top Bar, `⌘K`)** | Active plan switcher, IST date, theme (client), quick route/plan jump | `GET /api/v1/plans`, `PUT /api/v1/users/me/active-plan` | `users`, `plans` |
| **Today (`/dashboard`)** | Active day badge (`DAY X OF N`), progress ring, overdue strip, **drag-reorderable** Today checklist, toggle done, move to tomorrow | `GET /api/v1/today`, `PATCH /api/v1/tasks/{task_id}/status`, `POST /api/v1/tasks/{task_id}/reschedule`, `POST /api/v1/tasks/reorder` | `plans`, `plan_days`, `tasks` |
| **My Plans (`/plans`)** | Plan cards filtered by `all`/`active`/`paused`/`archived`, progress %, remaining days, set active | `GET /api/v1/plans`, `POST /api/v1/plans/{plan_id}/activate` | `plans`, `tasks`, `users` |
| **Roadmap (`/plans/[id]`, `/plan`)** | Phase Journey Bar, N-day heatmap (`done`/`partial`/`missed`/`upcoming`/`rest`), Day Detail Drawer, notes, lifecycle (`Pause`, `Extend`, `Shorten`, `Regenerate Remaining`, `Duplicate`, `Archive`), revision log | `GET /api/v1/plans/{plan_id}`, `PATCH /api/v1/plans/{plan_id}/status`, `POST /api/v1/plans/{plan_id}/adjust`, `POST /api/v1/plans/{plan_id}/regenerate-remaining`, `POST /api/v1/plans/{plan_id}/duplicate`, `PATCH /api/v1/plans/{plan_id}/days/{day_number}/notes` | `plans`, `phases`, `plan_days`, `tasks`, `plan_revisions` |
| **Planner Studio (`/studio`)** | 7-step flow: track/custom track, $N$ days (`7..365`), weekday/weekend split, rest days, weak topics, prompt, SSE streaming chunks, **pre-save NL refine & customizer**, Save & Activate | `POST /api/v1/plans/preview-outline`, `POST /api/v1/plans/generate/stream`, `POST /api/v1/plans/refine-draft`, `POST /api/v1/plans` | `plans`, `phases`, `plan_days`, `tasks`, `plan_revisions`, `ai_cache`, `ai_usage` |
| **Chat (`/assistant`)** | Transcript, `spokenSummary`, `richDetails`, `toolEvents`, **Confirmation Cards** (`Confirm & Save` / `Dismiss`), Studio draft handoff, clear chat | `GET /api/v1/assistant/messages`, `POST /api/v1/assistant/message`, `POST /api/v1/assistant/confirmations/{message_id}`, `DELETE /api/v1/assistant/messages` | `assistant_messages`, `plans`, `tasks`, `plan_revisions`, `ai_usage`, `ai_cache` |
| **Progress (`/progress`)** | Streak, completion %, logged hours, overdue count, Planned vs. Actual cumulative chart, topic coverage breakdown | `GET /api/v1/progress` | `plans`, `plan_days`, `tasks` |
| **Settings (`/settings`)** | Display name, read-only email, timezone (`Asia/Kolkata`), TTS toggle, speech rate, voice selection | `PATCH /api/v1/users/me`, `PATCH /api/v1/users/me/voice-settings` | `users` |
| **Status (`/status`)** | Backend health check | `GET /health` | — |

## Module Structure

Product logic lives under `apps/api/app/modules/<module>/`:

| Module | Responsibility |
| --- | --- |
| `auth` | Google OAuth 2.0 PKCE login/callback, email/password signup & login with Argon2id, SHA-256 opaque session tokens (`HttpOnly` cookies), `get_current_user` dependency, CSRF origin verification. |
| `users` | User profile & timezone updates (`Asia/Kolkata` default), active roadmap selection (`active_plan_id`), and persistent voice preferences (`tts_enabled`, `speech_rate`, `selected_voice_name`). |
| `plans` | N-day roadmap CRUD, SSE sequential chunked generation with OpenRouter, Pydantic schema validation + 1 repair retry, pre-save NL draft refinement, lifecycle actions (`pause`, `resume`, `extend`, `shorten`, `regenerate_remaining`, `duplicate`, `archive`), `plan_revisions` versioning, preset template caching. |
| `tasks` | Today checklist & overdue queries, drag-and-drop `order_in_day` persistence, status transitions (`pending`, `done`, `skipped`), single-task rescheduling (syncing `day_number` & `phase_id`), day notes persistence. |
| `progress` | Deterministic server-side computation of streaks, completion percentages, logged vs. planned minutes, cumulative `timeline_points[]`, and `topic_coverage[]`. |
| `assistant` | Conversational text turns, prompt-injection `<user_goal_input>` delimiters, typed user-scoped tool registry (`get_today_plan`, `get_progress`, `explain_topic`, `switch_plan`, `mark_done`, `reschedule_task`, `create_plan_from_prompt`, `adjust_plan`), and 2-phase HITL confirmation commit endpoint. |
| `dsa_catalog` | PlanX's own curated original catalog of DSA topics, subtopics, difficulty levels, prerequisites, and estimated minutes. Zero scraped or copyrighted content. |

Shared infrastructure lives in:
- `app/core/`: settings, database engine/session factory, security helpers (Argon2id, cookie/CSRF helpers), deterministic N-day scheduler, rate limiter, error handlers.
- `app/models/`: SQLAlchemy 2 declarative ORM models imported by Alembic.
- `app/providers/`: OpenRouter structured generation and tool calling with per-user usage accounting.

## Layering Rule (`router > service > repository`)

```text
HTTP Request
   │
   ▼
router.py       Parse/validate HTTP inputs (Pydantic), resolve current_user, enforce rate limits, return schemas / SSE.
   │            No business rules or direct SQLAlchemy queries.
   ▼
service.py      Domain logic, ownership checks, deterministic N-day scheduling, chunked LLM orchestration,
   │            transaction boundaries, template caching, token/cost logging.
   ▼
repository.py   Async SQLAlchemy queries strictly scoped by `user_id`.
                No FastAPI imports, no HTTP exceptions, no LLM calls.
```

Cross-module reads/writes call the target module's `service.py`, never another module's `repository.py`.

## Database Schema & Alembic Migrations

All schema changes occur exclusively via Alembic migrations. Primary keys are UUIDs; instants are `TIMESTAMPTZ` (UTC); calendar dates are `DATE` (resolved in `user.timezone`, default `Asia/Kolkata`).

### Migration `0001_initial_roadmap_schema` (Applied in Codebase)

Covers `users`, `oauth_accounts`, `sessions`, `dsa_topics`, `plans`, `phases`, `plan_days`, `tasks`, `plan_revisions`, `assistant_messages`, `ai_usage`, and `ai_cache`.

### Auth and user preference migrations

- `0002_auth_sessions` adds the normalized email index, absolute session expiry and session lookup indexes. Existing session expiries past the seven-day bound are capped on upgrade.
- `0003_user_preferences` adds active-plan selection, voice settings and the same-owner active-plan foreign key.
- Revision `0004` adds roadmap concurrency versions and task events. `0005` adds versioned Studio drafts. Later migrations seed the DSA catalog, persist chat confirmations, log voice grants and record AI request endpoints.

```text
ALTER TABLE assistant_messages:
  + spoken_summary        TEXT NULL
  + rich_details          TEXT[] NOT NULL DEFAULT '{}'
  + confirmation_json     JSONB NULL
  + confirmation_expires_at TIMESTAMPTZ NULL
```

### Complete Table Specification

```text
users
  id                      UUID PK
  email                   TEXT UNIQUE NOT NULL
  display_name            TEXT NOT NULL
  avatar_url              TEXT NULL
  password_hash           TEXT NULL          -- Argon2id
  timezone                TEXT NOT NULL DEFAULT 'Asia/Kolkata'
  active_plan_id          UUID NULL  -- FK (id, active_plan_id) -> plans(user_id, id)
  tts_enabled             BOOLEAN NOT NULL DEFAULT TRUE
  speech_rate             DOUBLE PRECISION NOT NULL DEFAULT 1.0
  wake_name               VARCHAR(32) NULL
  selected_voice_name     TEXT NULL
  created_at              TIMESTAMPTZ NOT NULL
  updated_at              TIMESTAMPTZ NOT NULL

oauth_accounts
  id                      UUID PK
  user_id                 UUID FK -> users.id ON DELETE CASCADE
  provider                TEXT NOT NULL
  provider_user_id        TEXT NOT NULL
  UNIQUE (provider, provider_user_id)

sessions
  id                      UUID PK
  user_id                 UUID FK -> users.id ON DELETE CASCADE
  token_hash              TEXT UNIQUE NOT NULL
  expires_at              TIMESTAMPTZ NOT NULL
  absolute_expires_at     TIMESTAMPTZ NOT NULL
  revoked_at              TIMESTAMPTZ NULL
  user_agent              TEXT NULL
  created_at              TIMESTAMPTZ NOT NULL

plans
  id                      UUID PK
  user_id                 UUID FK -> users.id ON DELETE CASCADE
  title                   TEXT NOT NULL
  track                   TEXT NOT NULL      -- 'placements'|'dsa'|'web-dev'|'data-science'|'aptitude'|'competitive-exams'|'system-design'|'custom'
  custom_track_name       TEXT NULL
  custom_track_description TEXT NULL
  description             TEXT NULL
  skill_level             TEXT NOT NULL      -- 'beginner'|'intermediate'|'advanced'
  duration_days           INT NOT NULL       -- CHECK (duration_days >= 7 AND duration_days <= 365)
  weekday_minutes         INT NOT NULL       -- CHECK (weekday_minutes > 0 AND weekday_minutes <= 960)
  weekend_minutes         INT NOT NULL       -- CHECK (weekend_minutes > 0 AND weekend_minutes <= 960)
  start_date              DATE NOT NULL
  end_date                DATE NOT NULL
  target_outcome          TEXT NULL
  target_date             DATE NULL
  rest_weekdays           INT[] NOT NULL DEFAULT '{}'  -- ISO weekdays 1..7
  weak_topics             TEXT[] NOT NULL DEFAULT '{}'
  status                  TEXT NOT NULL      -- 'draft'|'active'|'paused'|'completed'|'archived'
  version                 INT NOT NULL DEFAULT 1
  accent                  TEXT NOT NULL DEFAULT 'blue'
  source_prompt           TEXT NULL
  llm_provider            TEXT NULL
  llm_model               TEXT NULL
  prompt_hash             TEXT NULL
  created_at              TIMESTAMPTZ NOT NULL
  updated_at              TIMESTAMPTZ NOT NULL
  INDEX (user_id, status)

phases
  id                      UUID PK
  plan_id                 UUID FK -> plans.id ON DELETE CASCADE
  user_id                 UUID FK -> users.id ON DELETE CASCADE
  phase_index             INT NOT NULL       -- 1-based contiguous
  title                   TEXT NOT NULL
  goal                    TEXT NOT NULL
  summary                 TEXT NULL
  start_day               INT NOT NULL       -- 1..duration_days
  end_day                 INT NOT NULL       -- start_day..duration_days (contiguous, zero gaps)
  accent                  TEXT NOT NULL DEFAULT 'blue'
  UNIQUE (plan_id, phase_index)
  CHECK (start_day >= 1 AND end_day >= start_day)

plan_days
  id                      UUID PK
  plan_id                 UUID FK -> plans.id ON DELETE CASCADE
  phase_id                UUID FK -> phases.id ON DELETE CASCADE
  user_id                 UUID FK -> users.id ON DELETE CASCADE
  day_number              INT NOT NULL       -- 1..duration_days
  scheduled_date          DATE NOT NULL      -- assigned deterministically in code
  theme                   TEXT NOT NULL
  target_minutes          INT NOT NULL
  is_rest_day             BOOLEAN NOT NULL DEFAULT FALSE
  notes                   TEXT NOT NULL DEFAULT ''
  UNIQUE (plan_id, day_number)
  INDEX (user_id, scheduled_date)

tasks
  id                      UUID PK
  user_id                 UUID FK -> users.id ON DELETE CASCADE
  plan_id                 UUID FK -> plans.id ON DELETE CASCADE
  phase_id                UUID FK -> phases.id ON DELETE CASCADE
  plan_day_id             UUID FK -> plan_days.id ON DELETE CASCADE
  catalog_topic_id        UUID NULL FK -> dsa_topics.id
  title                   TEXT NOT NULL
  summary                 TEXT NOT NULL DEFAULT ''
  topic_tag               TEXT NOT NULL
  difficulty              TEXT NOT NULL DEFAULT 'core'  -- 'foundation'|'core'|'advanced'
  day_number              INT NOT NULL
  order_in_day            INT NOT NULL
  scheduled_date          DATE NOT NULL
  estimated_minutes       INT NOT NULL
  status                  TEXT NOT NULL DEFAULT 'pending'  -- 'pending'|'done'|'skipped'
  completed_at            TIMESTAMPTZ NULL
  reschedule_count        INT NOT NULL DEFAULT 0
  notes                   TEXT NOT NULL DEFAULT ''
  resources               TEXT[] NOT NULL DEFAULT '{}'
  created_at              TIMESTAMPTZ NOT NULL
  updated_at              TIMESTAMPTZ NOT NULL
  INDEX (user_id, scheduled_date, status)
  INDEX (plan_id, day_number, order_in_day)

plan_revisions
  id                      UUID PK
  plan_id                 UUID FK -> plans.id ON DELETE CASCADE
  user_id                 UUID FK -> users.id ON DELETE CASCADE
  version                 INT NOT NULL
  prompt                  TEXT NOT NULL      -- original prompt or refinement instruction
  change_summary          TEXT NOT NULL
  diff_summary            TEXT[] NOT NULL DEFAULT '{}'
  snapshot_json           JSONB NOT NULL
  created_at              TIMESTAMPTZ NOT NULL
  UNIQUE (plan_id, version)

dsa_topics
  id                      UUID PK
  slug                    TEXT UNIQUE NOT NULL
  title                   TEXT NOT NULL
  category                TEXT NOT NULL
  difficulty              TEXT NOT NULL      -- 'foundation'|'core'|'advanced'
  sort_order              INT NOT NULL
  estimated_minutes       INT NOT NULL
  notes                   TEXT NOT NULL      -- original PlanX study guidance

assistant_messages
  id                      UUID PK
  user_id                 UUID FK -> users.id ON DELETE CASCADE
  role                    TEXT NOT NULL      -- 'user'|'assistant'|'tool'
  content                 TEXT NOT NULL
  spoken_summary          TEXT NULL          -- concise TTS string [planned]
  rich_details            TEXT[] NOT NULL DEFAULT '{}'  -- [planned]
  tool_name               TEXT NULL
  tool_payload            JSONB NULL
  confirmation_json       JSONB NULL         -- serialized VoiceConfirmationAction [planned]
  confirmation_status     TEXT NULL          -- 'pending'|'confirmed'|'dismissed' [planned]
  created_at              TIMESTAMPTZ NOT NULL
  INDEX (user_id, created_at)

ai_usage
  id                      UUID PK
  user_id                 UUID FK -> users.id ON DELETE CASCADE
  feature                 TEXT NOT NULL      -- 'plan_generation'|'plan_refinement'|'assistant'|'explain_topic'
  provider                TEXT NOT NULL
  model                   TEXT NOT NULL
  prompt_tokens           INT NOT NULL
  completion_tokens       INT NOT NULL
  total_tokens            INT NOT NULL
  estimated_cost_usd      NUMERIC(10, 6) NOT NULL DEFAULT 0
  latency_ms              INT NOT NULL
  cache_hit               BOOLEAN NOT NULL DEFAULT FALSE
  success                 BOOLEAN NOT NULL
  created_at              TIMESTAMPTZ NOT NULL
  INDEX (user_id, created_at)

ai_cache
  cache_key               TEXT PRIMARY KEY   -- SHA-256 of normalized (track, duration_days, skill_level, model, schema_version)
  feature                 TEXT NOT NULL
  response_json           JSONB NOT NULL
  expires_at              TIMESTAMPTZ NOT NULL
  created_at              TIMESTAMPTZ NOT NULL
```

## REST & SSE API Contract (`/api/v1`)

All protected endpoints resolve `current_user` from the `HttpOnly` session cookie and scope every SQL query by `user_id = current_user.id`. Writes require the configured `Origin` and a session-bound CSRF header. Signup and login require the origin and JSON content.

### 1. Auth & User Preferences

| Method & Path | Request Body / Params | Response (`200`/`201`) | Notes |
| --- | --- | --- | --- |
| `GET /api/v1/auth/google/start` | `?intent=login` or `signup` | `302 Redirect` | Sets signed OAuth attempt cookie |
| `GET /api/v1/auth/google/callback` | `?code=&state=` | `302 Redirect` to `/dashboard` or `/studio` | Verifies OAuth identity and sets session cookie |
| `POST /api/v1/auth/signup` | `{ display_name, email, password, timezone? }` | `AuthSession` | Hashes password with Argon2id, creates session cookie |
| `POST /api/v1/auth/login` | `{ email, password }` | `AuthSession` | Verifies Argon2id digest and creates session cookie |
| `POST /api/v1/auth/logout` | — | `204 No Content` | Sets `sessions.revoked_at = NOW()` and clears cookie |
| `GET /api/v1/auth/me` | — | `AuthSession` | Refreshes idle expiry and returns CSRF token |
| `POST /api/v1/auth/session/rotate` | — | `AuthSession` | Replaces and revokes the session token |
| `PATCH /api/v1/users/me` | `{ display_name?, timezone? }` | `{ user }` | Validates `ZoneInfo(timezone)` before saving |
| `PATCH /api/v1/users/me/voice-settings` | `{ tts_enabled?, speech_rate?, wake_name?, selected_voice_name? }` | `{ voice_settings }` | Validates `speech_rate` in `0.7..1.5` |
| `PUT /api/v1/users/me/active-plan` | `{ plan_id: UUID }` | `{ active_plan_id }` | Verifies ownership (`plan.user_id == current_user.id`) |

### 2. Planner Studio (Generation, Pre-Save Customizer & Commit)

| Method & Path | Request Body | Response | Notes |
| --- | --- | --- | --- |
| `POST /api/v1/plans/preview-outline` | `PlanCreateRequest` | `PlanOutlineResponse` | Implemented baseline; returns contiguous `1..N` phase ranges + `cache_key` |
| `POST /api/v1/plans/generate/stream` | `PlanCreateRequest` | `text/event-stream` (SSE) | Streams `outline` -> `phase_chunk` (with generated day themes + tasks) -> `complete` (unsaved draft payload) or `error` |
| `POST /api/v1/plans/refine-draft` | `{ draft: DraftPayload, instruction: str }` | `{ draft: DraftPayload, change_summary: str, diff_summary: str[] }` | Stateless NL refinement (`make it harder`, `add more DP`, `compress to 60 days`) preserving manual edits before commit |
| `POST /api/v1/plans` | `{ draft: DraftPayload, activate: bool = true }` | `RoadmapDetailResponse` (`201`) | Validates phase continuity `1..N` and day totals server-side; persists `plans` + `phases` + `plan_days` + `tasks` + `plan_revisions(v1)` in 1 transaction; updates `users.active_plan_id` if `activate=true` |

### 3. Plans & Roadmap Lifecycle

| Method & Path | Request Body / Params | Response | Notes |
| --- | --- | --- | --- |
| `GET /api/v1/plans` | `?status=all\|active\|paused\|archived` | `{ plans: PlanSummary[] }` | Includes computed `completed_tasks`, `total_tasks`, `current_day_number`, `remaining_days` |
| `GET /api/v1/plans/{plan_id}` | — | `RoadmapDetailResponse` | Returns `plan`, `phases[]`, `plan_days[]`, `tasks[]`, `revisions[]` |
| `POST /api/v1/plans/{plan_id}/activate` | — | `{ active_plan_id }` | Sets `users.active_plan_id` and resumes if paused (optional) |
| `PATCH /api/v1/plans/{plan_id}/status` | `{ status: 'active'\|'paused'\|'archived' }` | `{ plan }` | If archiving active plan, auto-promotes newest non-archived plan or `null` |
| `POST /api/v1/plans/{plan_id}/adjust` | `{ action: 'extend'\|'shorten'\|'make_harder'\|'add_topic', value }` | `RoadmapDetailResponse` | Mutates future days/tasks, creates `plan_revisions(v+1)` |
| `POST /api/v1/plans/{plan_id}/regenerate-remaining` | — | `RoadmapDetailResponse` | Locks all `status='done'` tasks and `day_number < current_day`, rebalances/regenerates remaining days, creates `plan_revisions(v+1)` |
| `POST /api/v1/plans/{plan_id}/duplicate` | — | `{ plan: PlanSummary }` (`201`) | Clones plan, phases, days, tasks (`status='pending'`, notes cleared) as `paused` v1 |
| `PATCH /api/v1/plans/{plan_id}/days/{day_number}/notes` | `{ notes: str }` | `{ plan_day }` | Updates `plan_days.notes` for Day Detail Drawer |

### 4. Today, Tasks & Progress

| Method & Path | Request Body / Params | Response | Notes |
| --- | --- | --- | --- |
| `GET /api/v1/today` | `?plan_id=UUID` (defaults to `user.active_plan_id`) | `TodayResponse` | Returns `active_plan`, `current_day_number`, `today_date`, `today_tasks[]`, `overdue_tasks[]`, `today_minutes_total`, `today_minutes_done`, `streak_days`, `overall_completion_percent` |
| `PATCH /api/v1/tasks/{task_id}/status` | `{ status: 'pending'\|'done'\|'skipped' }` | `{ task }` | Sets `completed_at = NOW()` when `done`, else `NULL` |
| `POST /api/v1/tasks/{task_id}/reschedule` | `{ new_date: date }` | `{ task }` | Resolves matching `plan_day` if within plan window, syncs `day_number` + `phase_id`, increments `reschedule_count` |
| `POST /api/v1/tasks/reorder` | `{ plan_id: UUID, scheduled_date: date, ordered_task_ids: UUID[] }` | `{ tasks: Task[] }` | Persists drag-and-drop `order_in_day` (`1..K`) from Today checklist |
| `GET /api/v1/progress` | `?plan_id=UUID` | `ProgressResponse` | Returns KPI totals, `topic_coverage[]`, and `timeline_points[]` for Planned vs. Actual SVG chart |

### 5. Named voice assistant and chat confirmations

Revision `0011_voice_wake_name` stores an optional account name for voice activation. The browser remembers listening opt-in per account and owns microphone permissions. Web Speech recognition may process audio online. When voice is enabled, `POST /api/v1/voice/briefing` prepares common answers from the authenticated account. The browser reuses them for up to 60 seconds, invalidates them on workspace edits and checks the local date before playback. Hearing the wake name can warm the cache. Questions with ISO or English month dates query the signed-in learner’s active roadmap for that date. The voice intent classifier uses a friendly system prompt and answers use verified task data. Unmatched final questions go to `POST /api/v1/voice/question`, where optional AI classification uses a single attempt with a three-second HTTP timeout. The server checks the session, CSRF and rate limit. It resolves common phrases directly and can use OpenRouter for a validated choice among permitted lookups. The server formats the reply from the signed-in user's profile and owned active roadmap. Gemini streams assistant speech in the selected preset. Voice questions never enter chat history. Voice task changes create a confirmation proposal through the shared assistant tools. The voice panel confirms or dismisses it through the existing confirmation endpoint. Completion, rescheduling and renaming enforce ownership and roadmap version checks. Proposal records appear in chat history. The floating assistant sends the recognized wake question over a direct Gemini Live WebSocket and streams native audio with captions. The browser posts to the authenticated, CSRF-protected `/voice/token` route for a single-use grant. FastAPI binds the model, selected voice, instructions and roadmap tool to the grant. A tool request resolves the original spoken question against `/api/v1/voice/question`; repeated calls within a turn reuse its result. The browser opens the panel when the server returns a confirmation ID. If Live is unavailable the assistant displays the answer in the panel. Spoken decisions are matched to the current proposal and sent through the same confirmation mutation as the panel buttons. Gemini voices the outcome returned by PlanX. Setup and playback errors are visible in the panel.

Settings stores a Gemini preset in the existing selected_voice_name column. Existing device voice values use Aoede for Gemini. A preview grant selects a preset without saving it or requesting a microphone. Previews have a separate allowance of twelve grants per account per hour and a thirty-second maximum. Conversations allow five grants per hour, a three-minute maximum per grant and close after thirty idle seconds. Hosting provider quotas apply independently.

Voice edit commands bypass cached answers. For numbered completion, the server selects the active roadmap’s non-deleted tasks for the learner’s local day in dashboard order. The numbering includes completed tasks. “Both” requires exactly two tasks on that day. A single mark_done confirmation stores one or two unfinished IDs in `today_task_ids`. Confirming rechecks the owned plan version, active selection, local day and task states, then records each completion event and updates the plan once in the same transaction.


| Method & Path | Request Body / Params | Response | Notes |
| --- | --- | --- | --- |
| `GET /api/v1/assistant/messages` | `?limit=50` | `{ messages: AssistantMessage[] }` | Loads history + any pending `confirmation` cards |
| `POST /api/v1/assistant/message` | `{ message: str, active_plan_id?: UUID }` | `{ user_message, assistant_message }` | Executes read tools immediately; for mutating intents (`mark_done`, `reschedule_task`, `switch_plan`, `adjust_plan`, `create_plan_from_prompt`), returns `confirmation` (`status='pending'`) without modifying plans/tasks |
| `POST /api/v1/assistant/confirmations/{message_id}` | `{ decision: 'confirmed'\|'dismissed' }` | `{ assistant_message, affected: { plan_id?, task_id?, active_plan_id? } }` | Atomic DB execution on `confirmed`; `create_plan_draft` marks confirmed and UI opens `/studio` prefilled |
| `DELETE /api/v1/assistant/messages` | — | `204 No Content` | Clears `assistant_messages` for `current_user.id` |

## Chunked N-Day Plan Generation & Refinement Flow

```text
PlanCreateRequest (Pydantic-validated; 7 <= duration_days <= 365)
   │
   ▼
Isolate user prompt inside <user_goal_input>...</user_goal_input> delimiters
   │
   ▼
Check ai_cache using SHA-256(track, duration_days, skill_level, schema_version)
   ├── hit (and no custom prompt/weak topics): load reusable base template JSON
   └── miss:
         ▼
         Phase Outline Step (deterministic day partition covering 1..N with zero gaps)
         ▼
         Sequential Phase Chunk Generation (plans >= 60 days generate 1 phase per chunk):
            - Call LLMProvider.generate_structured() for content ONLY (no dates)
            - Validate chunk against GeneratedPhaseChunkSchema (Pydantic)
            - Invalid? Retry ONCE with exact validation error feedback
            - Still invalid? Log failure in ai_usage_logs, yield SSE `error` event
            - Valid? Yield SSE `phase_chunk` event so Studio Step 5 reveals sequentially
   │
   ▼
Deterministic Scheduler (pure Python in app/core/scheduler.py):
   - Assigns calendar dates in user.timezone (default Asia/Kolkata)
   - Applies weekday_minutes vs weekend_minutes caps & skips rest_weekdays
   - Verifies phase ranges cover 1..N with zero gaps or overlaps
   │
   ▼
Yield SSE `complete` event with unsaved DraftPayload for Studio Step 6 Customizer
   │
   ▼ (optional) POST /api/v1/plans/refine-draft (NL refinement before save)
   ▼ (Step 7)  POST /api/v1/plans -> persist plan + phases + plan_days + tasks + v1 revision in 1 transaction
```

## Assistant Design (Scoped Typed Tools + Human-in-the-Loop)

All assistant tool dispatch injects `user_id = current_user.id` in backend code. The LLM never supplies `user_id` and never writes SQL.

| Tool Name | Input Schema | Mutates? | Safety Behavior |
| --- | --- | --- | --- |
| `get_today_plan` | `{ target_date?: date }` | No | Immediate read of user's local today tasks & progress |
| `get_progress` | `{ plan_id?: UUID }` | No | Returns streak, completion rate, logged hours, topic breakdown |
| `explain_topic` | `{ topic: str, level?: str }` | No | Cached concise explanation + spoken summary |
| `switch_plan` | `{ plan_id?: UUID, query?: str }` | **Yes (UI/User)** | Returns **Confirmation Card** -> commits `PUT /users/me/active-plan` on confirm |
| `mark_done` | `{ task_id: UUID }` | **Yes** | Returns **Confirmation Card** -> commits `status='done'` on confirm |
| `reschedule_task` | `{ task_id: UUID, new_date: date }` | **Yes** | Returns **Confirmation Card** -> updates `scheduled_date` on confirm |
| `create_plan_from_prompt` | `{ prompt: str, track?: str, duration_days?: int }` | **Yes** | Returns **Planner Studio Draft** preview card -> opens `/studio` prefilled (never saves silently) |
| `adjust_plan` | `{ plan_id: UUID, action: 'extend'\|'shorten'\|'make_harder'\|'add_topic', value?: str\|int }` | **Yes** | Returns **Confirmation Card** with before/after summary -> executes adjustment + creates revision on confirm |

## Web data flow

The web session query hydrates from `GET /api/v1/auth/me`. TanStack Query keeps per-account plan lists, roadmap details, Today, progress and assistant history. The shared transport sends credentialed requests and attaches the session CSRF token on writes. Generated OpenAPI wire types are converted into view models at the adapter boundary.

Studio creates an owned draft with `POST /api/v1/plans/drafts` for manual work or receives a draft in the final OpenRouter SSE event. It passes the draft ID, version and manual edits to `POST /api/v1/plans`. Saving the same draft again returns its persisted plan. Archive clears the selected plan. Multiple plans can stay active, and selecting a paused plan preserves its status and dates.

The assistant requires a confirmation for changes. Plan creation opens Studio, where the learner can review the draft and explicitly save it. Gemini Live grants are issued for up to three minutes and audit the allowance issued. Actual microphone use occurs in the browser. The shared tool endpoint uses the same ownership and confirmation checks as text chat.

## Security, Rate Limiting & Cost Controls

- **Prompt-injection defense:** User prompt text is stripped of control markers and wrapped in `<user_goal_input>...</user_goal_input>` structural delimiters (`isolate_user_prompt`); system prompts treat contents strictly as untrusted learner goal data.
- **Strict user-ID scoping:** Every repository query includes `WHERE user_id = :current_user_id`.
- **Rate limiting:** Sliding window limiter behind an abstract interface (in-process for MVP, Redis-ready):
  - Sign-in/session mutations: `10 req/min` per IP. Session hydration/provider reads: `120 req/min` per IP.
  - Generation & refinement endpoints (`/api/v1/plans/generate/*`, `/refine-draft`, `/adjust`, `/regenerate-remaining`): `5 req/hour` per user
  - Assistant endpoints (`/api/v1/assistant/message`): `20 req/min` per user
  - Exceeded limits return `429 Too Many Requests` with `Retry-After`.
- **Token & cost logging:** OpenRouter attempts and preset cache hits write `ai_usage` with `prompt_tokens`, `completion_tokens`, `total_tokens`, `estimated_cost_usd`, `latency_ms`, `cache_hit`, `success`.
- **Preset caching:** Identical `(track, duration_days, skill_level)` requests reuse cached base template JSON from `ai_cache` (TTL: 7 days) before deterministic date scheduling.
- **Argon2id:** Password auth hashes exclusively with Argon2id (`argon2-cffi`).

## Timezone Handling

- Default timezone: **`Asia/Kolkata`** (IST, UTC+05:30).
- Instants stored as UTC `TIMESTAMPTZ`; calendar dates stored as `DATE` and computed via `zoneinfo.ZoneInfo(user.timezone)`.
