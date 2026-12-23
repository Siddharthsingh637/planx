# PlanX — Progress Log

## 2026-12-23 — Initial Repository Setup

### Done
- Scaffolded `Turborepo` + `pnpm` workspace monorepo (`apps/web`, `apps/api`, `packages/ui`, `packages/types`, `packages/config`).
- Wired `apps/api` into Turborepo via `apps/api/package.json` so `pnpm dev`, `lint`, `typecheck`, `test`, and `build` run both frontend and backend.
- Created `apps/api` with FastAPI, Pydantic v2, SQLAlchemy 2 (async) + `asyncpg`, Alembic (initialized with no feature tables), `ruff`, `mypy` (strict), `pytest`, `GET /health`, and a stubbed `LLMProvider` / `GeminiProvider` adapter.
- Created `apps/web` with Next.js (App Router), strict TypeScript, Tailwind CSS v4, `shadcn/ui` config, TanStack Query, Zustand, Geist Sans + Geist Mono, light/dark theme tokens, and a `/` status page calling `GET /health`.
- Created `packages/types` with offline OpenAPI-to-TypeScript generation (`pnpm generate:types`) and `packages/ui` with the shared `Button` component and `cn` helper.
- Added `docker-compose.yml` (PostgreSQL 16 + healthcheck + `Asia/Kolkata` timezone), `.env.example`, `.gitignore`, and `.github/workflows/ci.yml`.
- Authored `docs/ABOUT.md`, `docs/PRD.md`, `docs/BACKEND_ARCHITECTURE.md`, `docs/DESIGN_THEME.md`, `docs/PROGRESS.md`, and root `CLAUDE.md`.
- Installed JS and Python dependencies (`pnpm install`, `uv sync --project apps/api --dev`) and generated `packages/types/src/generated/api.d.ts` directly from FastAPI OpenAPI schema (`pnpm generate:types`).
- Verified all checks pass: `ruff check` + `ruff format --check`, `eslint` across all JS/TS packages, `mypy --strict` (12 files), `tsc --noEmit` across all TS packages, `pytest` (1 passed), `node --test` (1 passed), and production builds (`apps/api` compileall + `apps/web` `next build`).
- Installed and configured Graphify (`graphifyy` 0.9.128, `graphify install --project`, `graphify claude install --project`, `graphify update .` -> 485 nodes, 560 edges, 38 communities in `graphify-out/`, git hooks + merge driver).
- Initialized git repository on `main` and created the initial setup commit.

### In progress
- None (setup session complete).

### Next
- User to provide the verbatim RNGS design reference so it can be saved unedited at `docs/reference/design-rngs.md` and cross-checked against `docs/DESIGN_THEME.md`.
- Begin MVP Milestone 1 (only after approval): Auth module (`auth` — Google OAuth 2.0 + secure sessions) + initial Alembic migration for `users`, `oauth_accounts`, `sessions`.

### Decisions
- **Python type checker:** `mypy` in `strict` mode with the Pydantic plugin.
- **OpenAPI type generation:** `openapi-typescript` consuming `apps/api/openapi.json` exported directly from FastAPI (no running server required in CI).
- **LLM provider boundary:** Backend-only `LLMProvider` protocol in `apps/api/app/providers/llm.py` with `GeminiProvider` stubbed until feature work begins.
- **Voice MVP:** Browser Web Speech API (`SpeechRecognition` / `speechSynthesis`) with text fallback — no paid voice services.
- **Fonts:** Geist Sans + Geist Mono (open license) replacing commercial Haffer; no external hotlinking of source site fonts.
- **Timezone:** `Asia/Kolkata` default; UTC `TIMESTAMPTZ` for instants, `DATE` for local calendar days.
- **Design reference file:** Left `docs/reference/design-rngs.md` uncreated rather than fabricating content; `docs/reference/.gitkeep` reserves the folder until the user supplies the verbatim file.
