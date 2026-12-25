# PlanX — Backend Architecture

## Overview

The PlanX backend (`apps/api`) is a modular FastAPI application using Python 3.12+, Pydantic v2, SQLAlchemy 2 (async) with `asyncpg`, PostgreSQL 16, and Alembic for all schema migrations. Dependencies and tooling are managed with `uv`.

The backend is the single source of truth for authentication, data ownership, calendar dates, task ordering, progress metrics, rate limiting, and all LLM calls.

## API Foundation

- `GET /health` reports application liveness. `GET /ready` checks PostgreSQL connectivity and compares the active Alembic revisions to the heads shipped with the app. It returns `503` through the shared error envelope if the DB is unavailable or the schema is out of date.
- The FastAPI lifespan owns the async engine and session factory. `get_db_session` yields a session per request. Apply migrations through Alembic before admitting traffic.
- API errors include `error.code`, `error.message`, `error.request_id` and optional validation `error.fields`. Responses carry `X-Request-ID`, which correlates with request logs. Logs record the HTTP method, route template, status, duration and completion without request inputs. Keep Uvicorn's raw access logger disabled in deployed entry points.
- `CORS_ORIGINS` accepts one exact web origin. The API exposes `X-Request-ID` and `Retry-After` to that origin and adds framing, content-sniffing and referrer protections to responses. `READINESS_TIMEOUT_SECONDS` sets the DB probe deadline.

## Auth and User Settings

- Email signup and login use Argon2id with a six-character minimum. Accounts use case-insensitive email uniqueness. A profile can update its display name and IANA timezone. Login email is read-only.
- `__Host-planx_session` is an opaque Secure, HttpOnly, SameSite=Lax cookie. The database stores a SHA-256 digest, a sliding 30-minute idle expiry and a seven-day absolute expiry. Rotation revokes the previous token and preserves the original absolute expiry. Logout revokes the active token and clears the cookie.
- The API validates the configured web origin on writes. Protected writes also require `X-CSRF-Token` from the current `AuthSession`. Signup and login accept JSON. Auth routes share an in-memory limit of 10 requests per minute per IP.
- Google sign-in uses an authorization code, S256 PKCE, and signed five-minute browser state. It verifies the ID token signature, issuer, audience, expiry, nonce and verified email. Returning users resolve by Google subject. A new subject with a matching account email receives `409 email_conflict`.
- Local defaults are `http://localhost:3000` for the web origin and `http://localhost:8000/api/v1/auth/google/callback` for the callback. Configure `CORS_ORIGINS`, `OAUTH_GOOGLE_REDIRECT_URI` and both Google credentials for deployment. Set a shared random `SESSION_SECRET` of at least 32 bytes in production or for multiple workers. Single-process development can use an ephemeral secret.
- Active-plan selection uses the signed-in user's plan scope and a same-owner foreign key. Selection stores the preference. Plan status transitions belong to the roadmap module.

## Module Structure

Product logic lives under `apps/api/app/modules/<module>/`:

| Module | Responsibility |
| --- | --- |
| `auth` | OAuth 2.0 login/callback (Google), secure session creation/revocation, Argon2 password hashing utility (for any password-based auth), current-user dependency, timezone preference. |
| `goals` | CRUD for learning goals (title, category, target days, daily minutes, rest days, status). |
| `plans` | AI plan generation orchestration, Pydantic validation of LLM output, single-retry error handling, deterministic date/order assignment, plan versioning. |
| `tasks` | Today view queries, overdue aggregation, status transitions (`pending`, `done`, `skipped`), single & bulk rescheduling, progress calculation. |
| `assistant` | Chat/voice turn endpoint, typed LLM tool registry, execution loop scoped to `current_user.id`, conversation persistence, concise TTS-friendly responses. |
| `dsa_catalog` | PlanX's own curated original catalog of DSA topics, subtopics, prerequisites, and estimated study minutes. Never scraped from Striver/TUF or copyrighted sources. |

Shared infrastructure lives in:
- `app/core/`: settings, database engine/session factory, logging, timezone helpers, rate limiter, error handlers.
- `app/providers/`: `LLMProvider` protocol and concrete adapters (`GeminiProvider` for MVP).

## Layering Rule (`router > service > repository`)

Every module follows strict unidirectional layering:

```
HTTP Request
   │
   ▼
router.py       Parse/validate HTTP inputs (Pydantic), resolve auth & rate limits, map HTTP status codes.
   │            No business rules or direct SQLAlchemy queries.
   ▼
service.py      Domain logic, ownership checks, deterministic date/progress math, LLM orchestration,
   │            transaction boundaries, token usage logging.
   ▼
repository.py   Async SQLAlchemy queries strictly scoped by `user_id` (where applicable).
                No FastAPI imports, no HTTP exceptions, no LLM calls.
```

Cross-module reads/writes go through the target module's `service.py`, never by reaching into another module's `repository.py`.

## Database Schema Draft

All schema changes occur exclusively via Alembic migrations. Primary keys are UUIDs; timestamps are `TIMESTAMPTZ` stored in UTC.

```text
users
  id                UUID PK
  email             TEXT UNIQUE NOT NULL
  display_name      TEXT NOT NULL
  avatar_url        TEXT NULL
  password_hash     TEXT NULL          -- Argon2id if password auth is enabled
  timezone          TEXT NOT NULL DEFAULT 'Asia/Kolkata'
  created_at        TIMESTAMPTZ NOT NULL
  updated_at        TIMESTAMPTZ NOT NULL

oauth_accounts
  id                UUID PK
  user_id           UUID FK -> users.id ON DELETE CASCADE
  provider          TEXT NOT NULL      -- e.g. 'google'
  provider_user_id  TEXT NOT NULL
  UNIQUE (provider, provider_user_id)

sessions
  id                UUID PK
  user_id           UUID FK -> users.id ON DELETE CASCADE
  token_hash        TEXT UNIQUE NOT NULL  -- SHA-256 hash of opaque session token
  expires_at        TIMESTAMPTZ NOT NULL
  revoked_at        TIMESTAMPTZ NULL
  user_agent        TEXT NULL
  created_at        TIMESTAMPTZ NOT NULL

goals
  id                UUID PK
  user_id           UUID FK -> users.id ON DELETE CASCADE
  title             TEXT NOT NULL
  category          TEXT NOT NULL      -- 'dsa' | 'custom'
  description       TEXT NULL
  skill_level       TEXT NOT NULL      -- 'beginner' | 'intermediate' | 'advanced'
  daily_minutes     INT NOT NULL
  target_days       INT NOT NULL
  start_date        DATE NOT NULL      -- local calendar date in user's timezone
  rest_weekdays     INT[] NOT NULL DEFAULT '{}'  -- ISO weekdays 1..7
  status            TEXT NOT NULL      -- 'active' | 'paused' | 'completed' | 'archived'
  created_at        TIMESTAMPTZ NOT NULL
  updated_at        TIMESTAMPTZ NOT NULL

plans
  id                UUID PK
  user_id           UUID FK -> users.id ON DELETE CASCADE
  goal_id           UUID FK -> goals.id ON DELETE CASCADE
  version           INT NOT NULL
  status            TEXT NOT NULL      -- 'active' | 'superseded'
  llm_provider      TEXT NOT NULL
  llm_model         TEXT NOT NULL
  prompt_hash       TEXT NOT NULL
  created_at        TIMESTAMPTZ NOT NULL
  UNIQUE (goal_id, version)

tasks
  id                UUID PK
  user_id           UUID FK -> users.id ON DELETE CASCADE
  goal_id           UUID FK -> goals.id ON DELETE CASCADE
  plan_id           UUID FK -> plans.id ON DELETE CASCADE
  catalog_topic_id  UUID NULL FK -> dsa_catalog_topics.id
  title             TEXT NOT NULL
  summary           TEXT NULL
  day_index         INT NOT NULL       -- 1-based sequence generated in code
  order_in_day      INT NOT NULL       -- 1-based position within day
  scheduled_date    DATE NOT NULL      -- assigned in code from goal.start_date & rest_weekdays
  estimated_minutes INT NOT NULL
  status            TEXT NOT NULL      -- 'pending' | 'done' | 'skipped'
  completed_at      TIMESTAMPTZ NULL
  reschedule_count  INT NOT NULL DEFAULT 0
  created_at        TIMESTAMPTZ NOT NULL
  updated_at        TIMESTAMPTZ NOT NULL
  INDEX (user_id, scheduled_date, status)

dsa_catalog_topics
  id                UUID PK
  slug              TEXT UNIQUE NOT NULL
  title             TEXT NOT NULL
  category          TEXT NOT NULL      -- e.g. 'arrays', 'trees', 'graphs', 'dp'
  difficulty        TEXT NOT NULL      -- 'foundation' | 'core' | 'advanced'
  sort_order        INT NOT NULL
  estimated_minutes INT NOT NULL
  notes             TEXT NOT NULL      -- original PlanX study guidance

assistant_messages
  id                UUID PK
  user_id           UUID FK -> users.id ON DELETE CASCADE
  role              TEXT NOT NULL      -- 'user' | 'assistant' | 'tool'
  content           TEXT NOT NULL
  tool_name         TEXT NULL
  tool_payload      JSONB NULL
  created_at        TIMESTAMPTZ NOT NULL
  INDEX (user_id, created_at)

ai_usage_logs
  id                UUID PK
  user_id           UUID FK -> users.id ON DELETE CASCADE
  feature           TEXT NOT NULL      -- 'plan_generation' | 'assistant' | 'explain_topic'
  provider          TEXT NOT NULL
  model             TEXT NOT NULL
  prompt_tokens     INT NOT NULL
  completion_tokens INT NOT NULL
  total_tokens      INT NOT NULL
  estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0
  latency_ms        INT NOT NULL
  cache_hit         BOOLEAN NOT NULL DEFAULT FALSE
  success           BOOLEAN NOT NULL
  created_at        TIMESTAMPTZ NOT NULL
  INDEX (user_id, created_at)

ai_cache
  cache_key         TEXT PRIMARY KEY   -- SHA-256 of normalized request + model + schema version
  feature           TEXT NOT NULL
  response_json     JSONB NOT NULL
  expires_at        TIMESTAMPTZ NOT NULL
  created_at        TIMESTAMPTZ NOT NULL
```

## Authentication Flow (OAuth 2.0 + Secure Sessions)

1. Client hits `GET /auth/google/start`. Backend generates a cryptographically random `state` (and PKCE `code_verifier`), stores them in a short-lived signed `HttpOnly` cookie, and redirects to Google's authorization endpoint.
2. Google redirects back to `GET /auth/google/callback?code=...&state=...`.
3. Backend validates `state`, exchanges `code` + `code_verifier` for tokens server-side, verifies the ID token signature and issuer/audience, and resolves or creates the `users` + `oauth_accounts` record.
4. Backend generates an opaque 32-byte random session token, stores only its SHA-256 `token_hash` in `sessions`, and sets the token in a cookie with `HttpOnly`, `Secure` (in production), `SameSite=Lax`, and an explicit expiry.
5. Every protected endpoint resolves `current_user` from the session cookie (verifying non-expired and non-revoked). CSRF protection uses `SameSite=Lax` plus origin checking on state-changing requests.
6. `POST /auth/logout` marks `revoked_at = NOW()` and clears the cookie.
7. If password-based authentication is ever added, passwords are hashed exclusively with **Argon2id** (`argon2-cffi`). Plaintext passwords are never logged or stored.

## Assistant Design (Typed User-Scoped Tools)

The assistant endpoint (`POST /assistant/message`) accepts user text (typed or transcribed by the browser Web Speech API) and returns:
- `reply_text`: concise conversational text (safe to render and pass to `speechSynthesis`).
- `executed_tools`: typed summary of actions taken so the UI can invalidate relevant TanStack Query caches (e.g., `["today"]`).

The LLM never writes SQL and never accepts a `user_id` parameter. Tool dispatch injects `user_id = current_user.id` in backend code:

| Tool Name | Input Schema (Pydantic) | Behavior |
| --- | --- | --- |
| `get_today_plan` | `{ target_date: date \| None = None }` | Reads tasks for the user's local today (or requested date) plus overdue items and computed progress summary. |
| `mark_done` | `{ task_id: UUID }` | Verifies ownership (`task.user_id == current_user.id`), sets `status='done'` and `completed_at=NOW()`, returns updated task and today's progress. |
| `reschedule_task` | `{ task_id: UUID, new_date: date }` | Verifies ownership, validates `new_date`, updates `scheduled_date` and increments `reschedule_count`. |
| `explain_topic` | `{ topic: str, level: Literal["beginner","intermediate","advanced"] \| None = None }` | Checks `ai_cache`, otherwise calls `LLMProvider` for a concise, structured explanation tailored for study and reading aloud. |

Each tool call validates arguments with Pydantic before execution and validates tool outputs before returning them to the LLM. Maximum tool-call rounds per turn is strictly bounded (e.g., 3 rounds) to prevent runaway loops.

## Plan Generation Flow

```text
Goal Input (validated by Pydantic)
   │
   ▼
Build constrained prompt (+ curated dsa_catalog topics if category == 'dsa')
   │   Note: NO calendar dates requested from the LLM.
   ▼
Check ai_cache (normalized goal + model + prompt schema version)
   │ miss
   ▼
Call LLMProvider.generate_structured() (Gemini free tier)
   │
   ▼
Validate JSON against GeneratedPlanSchema (Pydantic)
   │ invalid? ──► Retry ONCE with validation error feedback
   │ still invalid? ──► Log failure in ai_usage_logs, return clear 502 error
   ▼
Deterministic Scheduler (pure Python):
   - Assigns day_index (1..N), order_in_day (1..K)
   - Skips goal.rest_weekdays starting from goal.start_date
   - Computes scheduled_date in user's timezone
   - Computes total_days & total_minutes
   ▼
Persist plan + tasks in one DB transaction; mark previous active plan superseded
   │
   ▼
Log token usage in ai_usage_logs & cache validated template JSON in ai_cache
```

## Rate Limiting

- **Auth endpoints** (`/auth/*`): strict per-IP and per-session sliding window (e.g., 10 requests/minute on login/callback) to prevent brute-force and callback abuse.
- **AI endpoints** (`/plans/generate`, `/assistant/message`, `/assistant/explain`): per-user AND per-IP limits (e.g., 15 assistant turns/minute, 5 plan generations/hour) to protect the Gemini free-tier quota.
- **MVP backend:** in-process limiter wrapped behind a clean interface so it can move to Redis when scaling beyond one replica.
- Exceeded limits return `429 Too Many Requests` with `Retry-After`.

## AI Token Budgets & Caching

- Every LLM call writes a row to `ai_usage_logs` with `user_id`, `feature`, `provider`, `model`, `prompt_tokens`, `completion_tokens`, `total_tokens`, `estimated_cost_usd`, `latency_ms`, `cache_hit`, and `success`.
- Enforce per-user daily token budgets (configurable via env) before calling the LLM; return a clear `429` budget message if exceeded.
- **Caching:**
  - `explain_topic` responses cached by normalized `(topic, level, model)` in `ai_cache` (TTL: 14 days).
  - Generated plan *content* templates (without user dates) cached by normalized `(goal spec, catalog version, model)` (TTL: 7 days).
  - Personal tool calls (`get_today_plan`, `mark_done`, `reschedule_task`) are **never** cached across users or across writes.
- Hard output token caps (`max_output_tokens`) and concise system prompts keep voice replies crisp and cheap.

## Timezone Handling

- Default timezone across the backend and database containers is **`Asia/Kolkata`** (IST, UTC+05:30).
- All absolute timestamps (`created_at`, `updated_at`, `completed_at`, `expires_at`) are stored in PostgreSQL as **`TIMESTAMPTZ` in UTC**.
- All calendar-day concepts (`goal.start_date`, `task.scheduled_date`, "today") are stored as **`DATE`** and resolved exclusively via Python's `zoneinfo.ZoneInfo(user.timezone)` (falling back to `Asia/Kolkata`).
- API responses expose ISO-8601 UTC timestamps for instants and `YYYY-MM-DD` strings for calendar dates.
- "Today" is never derived from the server OS clock directly or trusted from an unvalidated LLM string.
