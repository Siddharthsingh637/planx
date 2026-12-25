# PlanX backend implementation plan

2026-12-25 · Build order approved. Foundation, auth and user settings complete.

## Scope and baseline at planning

Keep the N-day roadmap and existing UI flows. Build the authoritative API in `apps/api` with FastAPI, Pydantic v2, SQLAlchemy 2 async, PostgreSQL 16, Alembic, uv and pytest. Wire the web app after backend verification. Product and operational decisions that need an answer are listed at the end.

| Area | Current code and document gap |
| --- | --- |
| Foundation | `app/main.py` mounts only health, plan generation stubs and one assistant route. An async engine, ORM and reversible `0001_initial_roadmap_schema` exist. Request handlers have no DB-backed services, readiness probe, request IDs, consistent error models or redacted structured logging. A migration file in the checkout does not establish the state of a deployed database. |
| Auth and settings | The architecture specifies email, Google, cookies and active-plan preferences. Login, signup and the shell currently set a Zustand/localStorage flag. The API trusts caller-supplied `X-User-Id` for generation and assistant rate-limit keys. No password verification, OAuth exchange, session lifecycle, CSRF or ownership checks exist. The sample Google callback URL also omits `/api/v1`. |
| Roadmaps and tasks | `data-client.ts` reads/writes a local snapshot. There are no persisted CRUD, lifecycle, notes, reorder or task-event routes. Today drag reorder only changes component state. Mock rescheduling can set dates outside the plan while leaving the task in its original day and phase. Architecture documents coherent moves within the plan and leaves outside dates unresolved. |
| Generation | The Python scheduler and one-repair helper are reusable. Live SSE emits scheduled counts and a terminal `done`, with no generated content or draft. The Gemini text adapter raises `NotImplementedError` when configured. Studio runs `roadmap-engine.ts` and simulates streaming with a timer. The code validates shape but does not check returned phase index or exact day coverage. |
| AI provider and voice | About and architecture specify Gemini for planner/assistant. This brief specifies OpenRouter for both and Gemini only for Live token issuance. The PRD and current UI use Web Speech; the brief calls for a text fallback when Live is unavailable. See voice scope below. |
| Assistant | The router classifies phrases and returns a generic proposal. There is no model tool loop, scoped tool execution, chat persistence or confirmation commit. The PRD requires a card for every assistant mutation, including task completion, rescheduling and switching plans. Current creation confirmation opens Studio for a second explicit Save & Activate. |
| Progress | Today and Progress use the mock `computeProgressStats`, which credits a completed task to its scheduled date, counts estimated minutes as logged minutes, and plots cumulative task counts. The docs call the chart planned vs. actual and describe minutes elsewhere. Time and completion definitions need approval. |
| Schema | `0001` has `dsa_catalog_topics` and `ai_usage_logs`; the brief names `dsa_topics` and `ai_usage`. Neither the architecture table list nor the migration includes `task_events`. The planned UI-parity fields have no migration. Studio has a target date input, but mock generation overwrites it with the computed end date. |
| Types and CI | `pnpm generate:types`, the OpenAPI exporter, CI, Ruff and strict mypy already exist. Committed generated types cover only health. CI regenerates without a diff gate and has no PostgreSQL service. Existing API tests exercise the scheduler, fake-provider repair and header-scoped stubs without a DB. |
| Delivery log | The Stage 7 progress entry records the schema and scaffolding as complete. Live provider calls, SQL-backed auth/data, confirmations, telemetry and frontend API wiring still need implementation. Prior browser checks exercised mock mode. |

Graphify was queried before source inventory. Its symbol output describes an older mock client, so the coverage map below was checked against the working tree.

## Modules and boundaries

| Module | Responsibility |
| --- | --- |
| `core` | Settings, async session lifecycle, error envelope, request IDs, logging, security headers and CORS, rate limiter interface, liveness and DB readiness. |
| `auth` / `users` | Email and Google login, session issuance/rotation/logout, CSRF, user profile, timezone, persisted voice settings and active-plan selection. |
| `plans` / `phases` / `plan_days` / `tasks` | Roadmap aggregate and lifecycle, phase and day editing, checklist/order/rescheduling and task events. Plan creation and duration adjustments own day/phase insertion or removal in an atomic aggregate update. |
| `progress` | Today and deterministic progress calculations, including heatmap, streak, completion, minutes, topic totals and timeline. |
| `generation` | Scheduler, OpenRouter-backed generation and draft refinement, SSE, draft persistence, preset cache, revision snapshots and regeneration of remaining days. |
| `assistant` | Text tool loop, shared text/Live tool dispatcher, chat history and confirmation execution via the owning service. |
| `ai_usage` | Per-user quotas, token reservations, attempt and cache accounting. |
| `dsa_catalog` | Original, migration-seeded browseable topic catalog shared by authenticated users. |
| `voice_token` | Gemini Live ephemeral grants, expiry, per-user mint limit and usage accounting within the approved telemetry scope. |

Routers parse transport and resolve dependencies. Services validate domain rules, orchestrate cross-module calls and own transaction boundaries. Repositories issue async SQL scoped to the authenticated owner. Session lookup, login identity lookup and the shared catalog/cache have explicit query scopes. Run provider calls outside long DB transactions. Commit generation and adjustment results against the captured base version so a concurrent edit cannot overwrite user progress. Use the owning service for all assistant and direct web mutations.

## PostgreSQL target schema

All instants are UTC `TIMESTAMPTZ`. Calendar days are `DATE`. Each `id` below is a UUID primary key unless stated. Fields are required unless marked `?`. Text labels, arrays and JSON values have bounded Pydantic contracts. Owner tables use explicit indexed ownership predicates. Composite foreign keys keep dependent rows within the same owner and roadmap.

| Table | Columns | Indexes and constraints |
| --- | --- | --- |
| `users` | `id`, `email TEXT`, `display_name TEXT`, `avatar_url TEXT?`, `password_hash TEXT?`, `timezone TEXT` default `Asia/Kolkata`, `active_plan_id UUID?`, `tts_enabled BOOL` default true, `speech_rate DOUBLE PRECISION` default 1, `selected_voice_name TEXT?`, `created_at`, `updated_at` | Unique normalized email; valid IANA zone in service; speech rate 0.7–1.5; conditional same-owner FK `(id,active_plan_id) → plans(user_id,id)`; clear pointer on archive as determined by lifecycle policy. |
| `oauth_accounts` | `id`, `user_id UUID`, `provider TEXT`, `provider_user_id TEXT` | User FK; unique `(provider,provider_user_id)`; index `user_id`. Google identity keyed by verified `sub`. |
| `sessions` | `id`, `user_id UUID`, `token_hash TEXT`, `created_at`, `expires_at`, `absolute_expires_at`, `revoked_at?`, `user_agent TEXT?` | User FK; unique token digest; indexes `(user_id,expires_at)`, `expires_at`; expiry after creation and at or before absolute expiry. Replacements inherit the absolute expiry. |
| `plans` | `id`, `user_id UUID`, `title TEXT`, `track TEXT`, `custom_track_name TEXT?`, `custom_track_description TEXT?`, `description TEXT?`, `skill_level TEXT`, `duration_days INT`, `weekday_minutes INT`, `weekend_minutes INT`, `start_date DATE`, `end_date DATE`, `target_outcome TEXT?`, `target_date DATE?`, `rest_weekdays INT[]`, `weak_topics TEXT[]`, `status TEXT`, `accent TEXT`, `source_prompt TEXT?`, `llm_provider TEXT?`, `llm_model TEXT?`, `prompt_hash TEXT?`, `version INT`, `row_version INT`, `archived_at?`, `created_at`, `updated_at` | User FK; unique `(user_id,id)`; indexes `(user_id,status,updated_at,id)`, `(user_id,start_date)`; duration 7–365; budgets 30–960; `end_date = start_date + duration_days - 1`; enum checks for track, level, accent and lifecycle; ISO weekdays; archive timestamp consistent with status. Version is the revision number, while row version is the optimistic concurrency token for all roadmap writes. |
| `phases` | `id`, `user_id UUID`, `plan_id UUID`, `phase_index INT`, `title TEXT`, `goal TEXT`, `summary TEXT?`, `start_day INT`, `end_day INT`, `accent TEXT` | Same-owner plan FK; unique `(user_id,plan_id,id)`, `(plan_id,phase_index)`; index `(user_id,plan_id)`; positive index and ordered day bounds within 1–365. Service checks exact no-gap/no-overlap partition under plan lock. |
| `plan_days` | `id`, `user_id UUID`, `plan_id UUID`, `phase_id UUID`, `day_number INT`, `scheduled_date DATE`, `theme TEXT`, `target_minutes INT`, `is_rest_day BOOL`, `notes TEXT` | Same-owner phase/plan FK; unique `(plan_id,day_number)` and `(plan_id,scheduled_date)`; composite unique day identity for task FK; index `(user_id,scheduled_date)`; valid day range, 0–960 minutes, zero on rest days. Service checks alignment with plan start and phase ranges. |
| `tasks` | `id`, `user_id UUID`, `plan_id UUID`, `phase_id UUID`, `plan_day_id UUID`, `catalog_topic_id UUID?`, `title TEXT`, `summary TEXT`, `topic_tag TEXT`, `difficulty TEXT`, `day_number INT`, `order_in_day INT?`, `scheduled_date DATE`, `estimated_minutes INT`, `status TEXT`, `completed_at?`, `reschedule_count INT`, `notes TEXT`, `resources TEXT[]`, `deleted_at?`, `created_at`, `updated_at` | Composite FK to owning day including owner, plan, phase, number and date; optional catalog FK; indexes `(user_id,scheduled_date,status)`, `(plan_id,day_number,order_in_day)`; unique `(user_id,plan_id,id)`; deferrable unique `(plan_day_id,order_in_day)` with null position for soft-deleted rows. Check positive order/minutes, enum fields, nonnegative reschedule count and completion timestamp consistency. |
| `task_events` | `id`, `user_id UUID`, `plan_id UUID`, `task_id UUID`, `event_type TEXT`, `from_status TEXT?`, `to_status TEXT?`, `from_date DATE?`, `to_date DATE?`, `created_at` | Same-owner task FK; event types `done`, `status_changed`, `rescheduled`; check fields appropriate to event; indexes `(user_id,created_at)`, `(plan_id,created_at)`, `(task_id,created_at)`. Append only, in the same transaction as the transition. |
| `plan_revisions` | `id`, `user_id UUID`, `plan_id UUID`, `version INT`, `prompt TEXT`, `change_summary TEXT`, `diff_summary TEXT[]`, `snapshot_json JSONB`, `created_at` | Same-owner plan FK; unique `(plan_id,version)`; index `(user_id,plan_id)`; positive version. Store original prompt in first revision and preserve successive refinements and regenerations. |
| `plan_drafts` | `id`, `user_id UUID`, `draft_version INT`, `draft_json JSONB`, `revision_history_json JSONB`, `saved_plan_id UUID?`, `expires_at`, `created_at`, `updated_at` | User FK; same-owner saved plan FK; indexes `(user_id,updated_at)`, `expires_at`; positive draft version. Single commit per draft; a retry returns the saved result. Pre-save edits and refinement history are validated, owner-scoped and expire. |
| `dsa_topics` | `id`, `slug TEXT`, `title TEXT`, `category TEXT`, `difficulty TEXT`, `sort_order INT`, `estimated_minutes INT`, `notes TEXT`, `parent_id UUID?` | Unique slug; optional parent FK; index `(category,sort_order,id)`; valid difficulty, positive minutes and no self-parent. Seed PlanX-written titles, categories and study guidance. |
| `dsa_topic_prerequisites` | `topic_id UUID`, `prerequisite_id UUID` | Both reference `dsa_topics`; composite PK in listed order, reverse index on `prerequisite_id`, no self-reference. Check seed data for cycles. |
| `assistant_messages` | `id`, `user_id UUID`, `role TEXT`, `content TEXT`, `spoken_summary TEXT?`, `rich_details TEXT[]`, `tool_name TEXT?`, `tool_payload JSONB?`, `tool_events JSONB`, `confirmation_json JSONB?`, `confirmation_status TEXT?`, `confirmation_expires_at?`, `confirmation_result_json JSONB?`, `created_at` | User FK; index `(user_id,created_at,id)`; checked role and confirmation state; proposal carries owner-resolved target and precondition. Confirm and dismiss lock the row. Retrying a resolved decision returns its stored result. |
| `ai_usage` | `id`, `user_id UUID`, `endpoint TEXT`, `feature TEXT`, `provider TEXT`, `model TEXT`, `provider_request_id TEXT?`, `request_id TEXT?`, `prompt_tokens INT?`, `completion_tokens INT?`, `total_tokens INT?`, `cost_usd NUMERIC(18,9)?`, `cost_source TEXT?`, `latency_ms INT`, `cache_hit BOOL`, `success BOOL`, `created_at` | User FK; indexes `(user_id,created_at)`, `(user_id,endpoint,created_at)`; nonnegative usage/cost when known. Record each provider attempt and application cache hits. Missing provider usage remains unknown. |
| `ai_daily_budgets` | `user_id UUID`, `budget_date DATE`, `reserved_tokens INT`, `used_tokens INT`, `updated_at` | User FK; composite PK `(user_id,budget_date)`; index `budget_date`; nonnegative counts; row lock when reserving and settling. Ambiguous attempts stay charged against the current window at their reserved bound. |
| `ai_cache` | `cache_key TEXT PK`, `feature TEXT`, `response_json JSONB`, `created_at`, `expires_at` | Expiry index and expiry-after-creation check. Only anonymous preset content templates go in this shared table. |
| `voice_token_grants` | `id`, `user_id UUID`, `model TEXT`, `created_at`, `new_session_expires_at`, `expires_at`, `reserved_minutes NUMERIC(8,3)`; actual duration field subject to telemetry decision | User FK; indexes `(user_id,created_at)`, `expires_at`; positive allowance and ordered expiry timestamps. Keep audit records free of token material. |

Preserve `0001`. Add reversible changes for auth/user parity, roadmap constraints and task events, catalog rename and seed, draft storage, assistant state, AI usage rename/budgets, and voice grants. Preserve existing rows on rename. Backfill auth expiry, normalized email and ordering/ownership fields before validating tightened constraints. Check for conflicting data and stop for resolution if a migration would otherwise merge accounts or discard roadmap history. Verify base → head, head → base revision → head, and ORM/schema parity on isolated PostgreSQL. Catalog downgrade removes the original seed records by stable identifiers, with nullable task references handled explicitly.

## REST and SSE contracts

The product API uses `/api/v1` plus the explicit `POST /voice/token` path in the brief. Tables below show paths relative to `/api/v1` unless a path is marked root. JSON fields use snake_case. Requests never accept an owner identifier. Protected writes require credentialed cookies, an allowed web origin and a session-bound CSRF header. Unowned objects return `404`. Successful JSON contracts below return `200` unless noted. Common errors use `ErrorResponse { error: { code, message, request_id, fields? } }`; rate limits include `Retry-After`.

### Shared models

- `AuthSession` includes `user: UserProfile` (id, email, display_name, avatar_url, timezone, created_at), `active_plan_id`, `voice_settings` (tts_enabled, speech_rate, selected_voice_name), `expires_at` and `csrf_token`.
- `PlanGenerationRequest` includes `track`, `custom_field?: { name, description }`, `title?`, `duration_days`, `skill_level`, `weekday_minutes`, `weekend_minutes`, `start_date?`, `target_outcome?`, `target_date?`, `rest_weekdays[]`, `weak_topics[]`, `prompt`. Custom field name/description use existing DB columns. Server resolves the authenticated user's timezone and keeps the requested target date separate from the computed end date.
- `DraftPayload` includes validated generation inputs, `title`, `description`, editable phase labels and contiguous ranges, day themes/caps/notes, and ordered task content. A versioned `DraftResponse` adds `draft_id`, `draft_version`, `expires_at`, and server-computed dates/totals. Commit accepts a typed editable payload plus the current draft version. The service resolves identity, schedule, status, AI provenance and revision snapshots.
- `PlanSummary` includes id, title, track, custom field, description, duration, dates, status, accent, skill level, revision and row versions, task totals, current day, remaining days and completion percent. `RoadmapDetail` includes `plan` with full profile/scheduling inputs, `phases: Phase[]`, `plan_days: PlanDay[]`, `tasks: Task[]`, and `revisions: RevisionSummary[]`. Phase and task models expose UI content and order. Day includes date, phase, theme, notes, budget, task-minute totals and heatmap state. Revision summaries include version, prompt, change/diff summary and timestamp.
- `TodayResponse` includes active or requested plan, effective date, current day, today tasks, overdue tasks, planned/completed minutes, streak and completion percent. `ProgressResponse` includes effective date and scope, counts by status, overdue, completion percent, streak, planned/logged minutes, per-topic counts and minutes, and dated cumulative planned/actual points with an explicit unit.
- `AssistantMessage` includes id, role, content, created_at, spoken_summary, rich_details, typed tool_events and optional `Confirmation`. Confirmation variants are `mark_done`, `reschedule_task`, `switch_plan`, `create_plan_from_prompt` and `adjust_plan`. Cards carry id/state/expiry, title, summary, before/after and validated action-specific preview data. Approval uses the persisted proposal. Text and Live use the same schemas and service.

### Infrastructure, auth and users

| Method and path | Request model | Response model |
| --- | --- | --- |
| `GET /health` (root) | — | Existing `HealthResponse` |
| `GET /ready` (root) | — | `ReadyResponse { status }`, `503` when DB or required schema is unavailable |
| `POST /auth/signup` | `SignupRequest { display_name, email, password, timezone? }` | `AuthSession` (`201`, sets cookie) |
| `POST /auth/login` | `LoginRequest { email, password }` | `AuthSession` (sets cookie) |
| `GET /auth/google/start` | `GoogleStartQuery { intent?: 'login' or 'signup' }` | `302` to Google, with short-lived OAuth state cookie |
| `GET /auth/google/callback` | `GoogleCallbackQuery { code?, state?, error? }` | `302` to approved web route, with session cookie on success |
| `GET /auth/me` | — | `AuthSession` |
| `POST /auth/session/rotate` | — | `AuthSession` (replaces and revokes previous token) |
| `POST /auth/logout` | — | `204` (revokes session and clears cookie) |
| `PATCH /users/me` | `ProfilePatch { display_name?, timezone? }` | `UserResponse { user }` with read-only login email |
| `PATCH /users/me/voice-settings` | `VoiceSettingsPatch { tts_enabled?, speech_rate?, selected_voice_name? }` | `VoiceSettingsResponse { voice_settings }` |
| `PUT /users/me/active-plan` | `ActivePlanRequest { plan_id }` | `ActivePlanResponse { active_plan_id }` |

Use Argon2id and opaque random sessions with only a digest stored. Use Secure, HttpOnly, SameSite cookies and exact-origin policy. Signup and login require allowed-origin JSON requests. The Google callback validates the single-use code flow, signed state, S256 PKCE and ID token issuer, audience, expiry, nonce and subject. Use a maintained OAuth library and approved redirects. [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect) · [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [OWASP CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) · [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

### Roadmaps, execution and progress

| Method and path | Request model | Response model |
| --- | --- | --- |
| `GET /plans` | `PlanListQuery { status?, cursor?, limit? }` | `PlanListResponse { plans: PlanSummary[], next_cursor? }` |
| `GET /plans/{plan_id}` | UUID path | `RoadmapDetail` |
| `POST /plans` | `PlanCommitRequest { draft_id, draft_version, edits?: DraftEdits, activate }` | `RoadmapDetail` (`201`) |
| `PATCH /plans/{plan_id}` | `PlanPatch { title?, description?, target_outcome?, target_date?, expected_row_version }` | `RoadmapDetail` |
| `POST /plans/{plan_id}/activate` | UUID path | `ActivePlanResponse`; shares validation with `PUT /users/me/active-plan` |
| `PATCH /plans/{plan_id}/status` | `PlanStatusPatch { status: active, paused or archived, expected_row_version }` | `PlanStatusResponse { plan, active_plan_id }` |
| `POST /plans/{plan_id}/duplicate` | UUID path | `PlanResponse { plan }` (`201`), fresh IDs, completion reset and new v1 |
| `POST /plans/{plan_id}/adjust` | `PlanAdjustRequest` discriminated by action: extend/shorten carry `duration_days`, make_harder has no value, add_topic carries `topic`; all carry `expected_row_version` | `RoadmapDetail` with new revision; direct roadmap action |
| `PATCH /plans/{plan_id}/phases/{phase_id}` | `PhasePatch { title?, goal?, summary?, expected_row_version }` | `PhaseResponse { phase, row_version }` |
| `PATCH /plans/{plan_id}/days/{day_number}` | `PlanDayPatch { theme?, target_minutes?, expected_row_version }` | `PlanDayResponse { plan_day, row_version }` |
| `PATCH /plans/{plan_id}/days/{day_number}/notes` | `DayNotesPatch { notes }` | `PlanDayResponse` |
| `POST /plans/{plan_id}/days/{day_number}/tasks` | `TaskCreateRequest { title, summary?, topic_tag, difficulty, estimated_minutes, catalog_topic_id?, notes?, resources? }` | `TaskResponse { task, row_version }` (`201`) |
| `PATCH /tasks/{task_id}` | `TaskPatch` with optional editable task content fields | `TaskResponse` |
| `DELETE /tasks/{task_id}` | UUID path | `204`; soft delete |
| `PATCH /tasks/{task_id}/status` | `TaskStatusPatch { status: pending, done or skipped }` | `TaskResponse`; repeat of the same state is idempotent |
| `POST /tasks/{task_id}/reschedule` | `TaskRescheduleRequest { new_date }` | `TaskResponse`; date/day/phase/order and event updated atomically |
| `POST /tasks/reorder` | `TaskReorderRequest { plan_id, scheduled_date, ordered_task_ids[] }` | `TaskListResponse { tasks, row_version }`; require exact current day membership and unique IDs |
| `GET /today` | `TodayQuery { plan_id? }` | `TodayResponse` |
| `GET /progress` | `ProgressQuery { plan_id? }` | `ProgressResponse` |
| `GET /dsa/topics` | `DsaTopicsQuery { category?, difficulty?, cursor?, limit? }` | `DsaTopicsResponse { topics, next_cursor? }`; each topic has id, slug, title, category, difficulty, minutes, notes, parent and prerequisite IDs |

Plan detail and Today provide task/day/phase reads. Aggregate creation and duration changes keep all days and phase ranges complete. Shortening must follow the approved task-history policy before removing days or phases. Dates, ordering, revisions and dashboard counts are constructed from validated server state.

### Generation, assistant and voice

| Method and path | Request model | Response model |
| --- | --- | --- |
| `POST /plans/preview-outline` | `PlanGenerationRequest` | `PlanOutlineResponse { duration_days, start_date, end_date, timezone, chunked_generation, phases[] }` |
| `POST /plans/generate/stream` | `PlanGenerationRequest` | `text/event-stream` with `OutlineEvent`, `PhaseChunkEvent`, terminal `DraftCompleteEvent` or `GenerationErrorEvent` |
| `POST /plans/refine-draft` | `RefineDraftRequest { draft_id, draft_version, edits?: DraftEdits, instruction }` | `DraftRefinementResponse { draft: DraftResponse, change_summary, diff_summary[] }` |
| `POST /plans/{plan_id}/regenerate-remaining` | `RegenerateRemainingRequest { prompt?, expected_row_version }` | `RoadmapDetail` with new revision. For long plans, SSE progress with terminal `RegenerationCompleteEvent { roadmap: RoadmapDetail }` or `GenerationErrorEvent`. |
| `GET /assistant/messages` | `AssistantHistoryQuery { limit?, before? }` | `AssistantHistoryResponse { messages, next_cursor? }` |
| `POST /assistant/message` | `AssistantTurnRequest { message, active_plan_id? }` | `AssistantTurnResponse { user_message, assistant_message }` |
| `POST /assistant/tools/{name}` | `AssistantToolRequest` discriminated by tool name, validated against the path | `AssistantToolResult`, a typed read result or persisted confirmation with message ID |
| `POST /assistant/confirmations/{message_id}` | `ConfirmationDecision { decision: confirmed or dismissed }` | `ConfirmationResponse { assistant_message, affected: { plan_id?, task_id?, active_plan_id? }, studio_draft? }`; create flow pending approval |
| `DELETE /assistant/messages` | — | `204`; scope to the current user's chat and invalidate its pending cards |
| `POST /voice/token` (root) | — | `VoiceTokenResponse { token, model, grant_id, new_session_expires_at, expires_at, max_session_seconds }`; `503 voice_not_configured` when disabled |

`/plans/validate-chunk` is baseline validation scaffolding. Invoke the validator inside generation and tests. Confirm any external dependency on this route before removing it from the public contract.

SSE carries `outline` with computed ranges, `phase_chunk` with the validated phase and days/tasks, and `complete` with `DraftResponse`. The `error` event uses `ErrorResponse` after headers have been sent. Advertise `text/event-stream` and register the event payload models in OpenAPI. The web client uses a credentialed POST with fetch streaming and abort support. No plan is created when a client disconnects during generation.

The generation protocol supplies phase ranges and asks the model for plan title/description, phase goals, daily themes and task content. Validate types, allowed fields, exact offsets and phase membership, and apply deterministic dates, target budgets, order and totals. Plans of 60+ days generate sequentially by phase. Each invalid content result gets one repair with sanitized validation feedback. Bound transient retries/backoff separately and honor usable `Retry-After` within the request deadline. Count every attempt against the AI budget. Regeneration captures a consistent source revision, preserves the approved locked days/tasks, validates the new content and persists the new revision atomically. [OpenRouter structured outputs](https://openrouter.ai/docs/guides/features/structured-outputs) · [OpenRouter error handling](https://openrouter.ai/docs/api_reference/errors-and-debugging)

Use a provider-neutral `LLMProvider` for structured content and tool turns, with env-selected OpenRouter planner and assistant models. Check configured model support for structured output and tool calling. Cache only validated, date-free preset content, keyed on normalized track, duration, level, model and schema version with the documented seven-day TTL. Apply per-user dates/budgets on each use; requests with personal prompt, custom fields or weak topics bypass the shared cache. Read provider token and cost metadata and log cache/retry outcomes using the request ID. [OpenRouter tool calling](https://openrouter.ai/docs/guides/features/tool-calling) · [OpenRouter usage accounting](https://openrouter.ai/docs/cookbook/administration/usage-accounting)

| Allowed tool | Argument model | Server result |
| --- | --- | --- |
| `get_today_plan` | `{ target_date?: date }` | `TodayResponse` for caller's active plan |
| `get_progress` | `{ plan_id?: UUID }` | Scoped `ProgressResponse` |
| `explain_topic` | `{ topic: str, level?: SkillLevel }` | `TopicExplanation { explanation, spoken_summary }` |
| `mark_done` | `{ task_id: UUID }` | Confirmation proposal with current task status |
| `reschedule_task` | `{ task_id: UUID, new_date: date }` | Confirmation proposal with validated destination |
| `switch_plan` | `{ plan_id?: UUID, query?: str }` with one selector | Confirmation proposal with resolved owned plan |
| `create_plan_from_prompt` | `{ prompt: str, track?: Track, duration_days?: int }` | Creation preview for confirmation and Studio handoff or inline save, per approval |
| `adjust_plan` | `{ plan_id: UUID, adjustment: PlanAdjustRequest fields except expected_row_version }` | Before/after preview with captured current version and confirmation |

Treat prompts, retrieved content and provider tool arguments as untrusted. Dispatch exact allowlisted tool names, validate arguments with Pydantic and inject the authenticated caller in code. Verify target ownership at preview and again inside the confirmation transaction. Resolve confirmations using server-held data and reject stale operations. Confirmed adjustments write the reviewed change and revision once. Confirm and dismiss come from the user-facing action, never the provider's tool registry.

Gemini Live sends audio directly between browser and Google if the browser flow is in scope. Scope each token to the selected Live model, constrained session configuration, one new session, short start window and an absolute expiry. The PlanX API can audit issued allowance. A token issuer has no observation of actual connection length in that direct flow. See the voice decision below for measurement. [Gemini Live ephemeral tokens](https://aistudio.google.com/docs/live-api/ephemeral-tokens) · [Gemini Live session management](https://aistudio.google.com/docs/live-api/session-management)

## Frontend mock coverage

Paths below are relative to `/api/v1` unless specified. The API client uses generated wire types and TanStack Query with granular auth, plan list/detail, Today, Progress and chat keys. Convert wire casing at the adapter boundary. Invalidate or update the affected keys on a successful mutation. Clear user-derived query data across account changes.

| Mock operation or local behavior | API-backed flow |
| --- | --- |
| `dataClient.getSnapshot` | Compose `GET /auth/me`, `/plans`, `/plans/{id}`, `/today`, `/progress` and `/assistant/messages` per consumer. No all-user-data fetch on shell mount. |
| `dataClient.resetMockData` | Dev-only mock reset. In API mode the demo seed is a CLI operation. Product decision below if an authenticated demo reset endpoint is required. |
| `dataClient.setActivePlan` | `PUT /users/me/active-plan`; `POST /plans/{id}/activate` for the explicit activation action. |
| `dataClient.saveRoadmap` | `POST /plans`; route using the returned server plan ID. |
| `dataClient.setPlanStatus` | `PATCH /plans/{id}/status` for pause/resume/archive. |
| `dataClient.duplicatePlan` | `POST /plans/{id}/duplicate`. |
| `dataClient.adjustPlan` | `POST /plans/{id}/adjust` for direct UI changes; assistant calls use a confirmation. |
| `dataClient.regenerateRemainingDays` | `POST /plans/{id}/regenerate-remaining`; current local day derived on the server. |
| `dataClient.updateDayNotes` | `PATCH /plans/{id}/days/{day_number}/notes`. |
| `dataClient.setTaskStatus` | `PATCH /tasks/{id}/status`. |
| `dataClient.rescheduleTask` | `POST /tasks/{id}/reschedule`. |
| `dataClient.createGoal` / `buildGoalFromInput` | No current page calls this legacy hook. If retained, adapt `CreateGoalInput` to `POST /plans/generate/stream` and `POST /plans` on explicit save. The current mock writes a goal that is replaced by the plan-derived goal list. |
| `dataClient.updateProfile` | `PATCH /users/me`; signup uses `POST /auth/signup`. |
| `dataClient.updateVoiceSettings` | `PATCH /users/me/voice-settings`. |
| `dataClient.sendAssistantMessage` / `runMockAssistant` | `POST /assistant/message`. Live client tool calls use `POST /assistant/tools/{name}`. |
| `dataClient.resolveConfirmation` | `POST /assistant/confirmations/{message_id}`; returned affected IDs drive invalidation and Studio handoff. |
| `dataClient.clearMessages` | `DELETE /assistant/messages`, then refresh history and show the UI empty/welcome state. |
| `signInMock`, `signOutMock`, persisted auth flag | `POST /auth/signup`, `POST /auth/login`, Google start/callback, `GET /auth/me`, session rotation and `POST /auth/logout`. Remove Studio's implicit login in API mode. |
| Studio `buildRoadmapFromDraft` and timer reveal | `POST /plans/preview-outline` and `POST /plans/generate/stream`. Outline holds computed ranges and SSE reveals validated chunks. |
| Studio `applyRefinementToDraft` and local customizer | `POST /plans/refine-draft` with current manual edits. Stage phase labels, task changes and day caps locally, then include them in `POST /plans`. |
| Today local drag order | `POST /tasks/reorder`. |
| `computeProgressStats`, local Today/read filters, plan day and heatmap calculations | `GET /progress`, `GET /today`, `GET /plans` and `GET /plans/{id}`. Keep UI formatting and chart rendering in the web app. |
| `createInitialSnapshot`, `planToLegacyGoal`, static sample cards and track definitions | Development setup and presentation helpers. Runtime workspace data comes from auth and plan queries. Use the dev seed CLI for a persisted demo and `GET /dsa/topics` for DSA topic suggestions. |
| `fetchHealth` | Keep root `GET /health`; `GET /ready` for operational readiness. |
| Browser voice trigger | Root `POST /voice/token` when Live wiring is approved, shared assistant tools and confirmations, always-available text mode. |

Keep `NEXT_PUBLIC_API_MODE=mock` for UI development and roll out API mode one surface at a time. Cover login/signup and shell, settings, Studio, My Plans and Roadmap, Today, Progress, Assistant and Status. Verify each swapped page with real API data at 1440px and 390px, including auth failure, empty/loading/error states, confirmation, speech fallback, keyboard access and reduced motion as applicable. Preserve layout and interaction patterns from `DESIGN_THEME.md`.

## Build order and verification

1. **Foundation.** Verify the Alembic baseline. Configure app lifespan, DB injection and readiness, request ID/error models, exact CORS origin and redacted logs. Preserve health and the existing type-generation entry point.
2. **Auth and users.** Add user/settings and session migrations, Argon2id, Google, cookies, CSRF, rotation and auth test fixtures for two real accounts. Test expiry, replay/revocation, credential handling, and profile/active-plan ownership.
3. **Roadmaps and progress.** Add constrained repositories and CRUD/lifecycle services, day notes, reorder and task events. Test cross-account reads/writes and cross-plan child IDs across detail, status, activation, duplication, tasks, reorder and progress. Test boundaries, concurrent edits, timezones, status events and locked history.
4. **Generation.** Extend `LLMProvider`, add OpenRouter, validate exact day coverage and wire phase SSE. Use fake providers and stubbed HTTP transports in tests. Cover complete/error termination, short and long plans, wrong/duplicate/missing days, retry success/failure and partial streams.
5. **Drafts, confirmation and revisions.** Add draft/refinement storage and explicit commit, adjustment preview, and remaining-days regeneration. Test locked days/tasks, original prompt, revisions, stale preview, repeated save and rollback. Add confirmation execution as a shared service for the next module.
6. **Assistant.** Add tool dispatch, message/history routes and shared tool endpoint. Test rejected tool names, forged IDs, extra parameters, injection-like prompts, foreign cards, repeat confirms, and every mutation requiring the explicit user action.
7. **Limits and usage.** Install rate limiter interface in auth/AI dependencies before enabling provider routes. Wire DB quota reservations, provider attempts and preset cache. Start from the architecture's auth 10/min per IP, generation 5/hour per user and assistant 20/min per user, with quota values pending. Apply shared buckets to direct and assistant-mediated generation. Return `429` and test quotas, cache eligibility, isolation and backoff. Document the in-memory per-process limiter and Redis swap.
8. **Voice token.** Add authenticated Gemini Live issuance, expiry and owner-scoped usage auditing per the decision below. Test disabled configuration, caps, rate limits, constrained model/expiry and error redaction using fakes.
9. **Types, CI and seed.** Add an isolated PostgreSQL 16 service with separate `TEST_DATABASE_URL`, run migrations, Ruff, strict mypy, pytest, web checks and a generated-type diff gate. Keep `pnpm generate:types` reproducible without provider credentials. Seed topics in a reversible migration and add an idempotent development-only demo user and original 30-day roadmap seed. Update `.env.example` for DB/test DB, origin/redirects, session/CSRF, Google OAuth, OpenRouter key/base/model settings, Gemini key/model, limits, seed inputs and web mode/base URL. Use blank secret placeholders.
10. **Frontend wiring.** Swap the surfaces in the coverage map with API-mode browser QA and check mock mode. Update `PROGRESS.md` after each module with files, tests, outcomes and open decisions. Update the PRD and architecture when behavior changes. Keep module commits small and avoid staging unrelated working-tree changes. Refresh Graphify after code changes.

For backend tests, apply migrations to dedicated PostgreSQL test storage and isolate data between cases. Keep fake providers and clocks deterministic. Validate OpenAPI matches actual redirects, cookie/header requirements, error response codes and SSE events. No provider credentials or live provider traffic are required by CI.

## Approved account and deployment policy

Use `http://localhost:3000` as the default web origin and `http://localhost:8000/api/v1/auth/google/callback` as the default Google redirect URI. Configure deployment URLs through `CORS_ORIGINS`, `OAUTH_GOOGLE_REDIRECT_URI` and the web API base URL. Return `409 email_conflict` when a new Google identity matches an existing account. Keep login email read-only. Require passwords of at least six characters. Use a 30-minute sliding idle expiry and a seven-day absolute expiry that rotation preserves.

## Decisions needed before implementation

1. **Activation and pause.** Can multiple plans have status `active` with one selected plan, or does activation pause the previous one? Does selecting a paused plan resume it? Does pause freeze/shift the calendar or only change status? Which plan, if any, should be selected on archive? Should a fully done plan transition automatically to `completed`?
2. **Locked history and rescheduling.** For regenerate/shorten, should we lock every past day plus all done tasks as the architecture describes, or only fully completed days as the brief states? What should happen to pending work on a locked day or a date removed by shortening? Should reschedule reject outside-plan dates and rest days, or support an explicit extension/override?
3. **Progress definitions.** Should streaks use actual local completion dates or scheduled dates, and do rest days interrupt them? Should logged hours continue using task estimates or collect actual minutes? Should the chart count tasks or minutes, and should the planned line use the latest schedule or an original/revision baseline? What scope should Progress show when no active plan is selected?
4. **Assistant-created plans.** Should confirmation open a prefilled Studio draft and require Save & Activate, as the PRD/UI do, or should the assistant card show a complete roadmap preview and persist it on one confirmation tap? Is the existing PRD rule of confirming task moves, done and plan switches still the intended behavior? The plan keeps those confirmations.
5. **AI and Live limits.** What per-user daily AI quota and time window, per-request token ceilings, Live mint rate and maximum duration should we enforce? Should Live be token-only in this build or should the web wiring open a direct Gemini session when configured? Is logged issued allowance sufficient, or do you need observed elapsed time? Actual duration needs approved telemetry, such as a client-reported duration with documented accuracy limits or a provider-side usage feed if available. Should existing Web Speech remain selectable, or should missing Gemini configuration fall directly to text?
6. **Legacy/dev behavior.** Is the proposed mapping for `createGoal` and the mock-only reset enough, or do you need a dedicated compatibility endpoint or authenticated demo reset? Does any consumer outside this checkout rely on the stub `/plans/validate-chunk` or hold data from an applied `0001` migration?
