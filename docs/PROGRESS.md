# PlanX — Progress Log

## UI Pages Checklist

- [x] `/` — Marketing landing page (10 sections)
- [x] `/login` — Mocked login (OAuth + validated email form)
- [x] `/signup` — Mocked signup (OAuth + validated email form)
- [x] `/onboarding` — Multi-step goal creation wizard
- [ ] `/dashboard` — Today view (date, tasks, progress, streak, assistant entry)
- [ ] `/plan` — Calendar/timeline (week & day views, task detail drawer)
- [ ] `/assistant` — Full-screen text + voice assistant (`useSpeech`)
- [ ] Floating assistant panel on app pages
- [ ] `/settings` — Profile, timezone, theme, voice settings
- [x] `/status` — Live `/health` check page
- [ ] `not-found.tsx` — Custom 404 page
- [ ] Global states: dark/light mode, skeletons, empty states, error states, `prefers-reduced-motion`, 390px + 1440px browser check

---

## 2026-12-24 — UI Milestone: Design Tokens, `packages/ui`, Domain Types & Mock Layer

### Done
- Extended `packages/ui` with shared, token-styled primitives: `Badge`, `Card`, `CardTile`, `Input`, `Label`, `Textarea`, `Skeleton`, `Separator`, `Progress`, and `VoiceIndicator` (`idle`, `listening`, `thinking`, `speaking`).
- Installed `gsap`, `lenis`, `framer-motion`, and Radix UI primitives (`dialog`, `accordion`, `tabs`, `switch`) in `apps/web`.
- Updated `apps/web/src/app/globals.css` with full CSS variable tokens (light/dark + `--bg-footer`, `--fg-inverse`), accent palette, Tailwind v4 `@theme inline`, speaking waveform keyframes, and `prefers-reduced-motion` reset.
- Added strict domain types in `packages/types/src/domain.ts` mirroring `docs/BACKEND_ARCHITECTURE.md`.
- Built deterministic `Asia/Kolkata` date helpers (`apps/web/src/lib/date.ts`), curated mock seed & plan generator (`apps/web/src/lib/mock/seed.ts`), mock assistant parser (`apps/web/src/lib/mock/assistant-engine.ts`), single swappable `dataClient` (`apps/web/src/lib/data-client.ts`), and TanStack Query hooks (`apps/web/src/hooks/use-planx-data.ts`).
- Moved the live `/health` status page to `/status` so `/` can serve the marketing landing page.
- Added `BrandMark`, `ThemeToggle`, and extended `useUIStore` with persisted theme, mocked auth flag, assistant drawer state, and voice state.

### In progress
- Building the 10-section marketing landing page (`/`).

### Next
- Auth & onboarding (`/login`, `/signup`, `/onboarding`)
- App shell, `/dashboard`, `/plan`
- Voice assistant UI (`useSpeech`, floating panel, `/assistant`)
- `/settings`, empty/error/loading states, 404
- Browser verification at `1440px` and `390px` (light & dark)

### Open issues
- `docs/reference/design-rngs.md`, `docs/reference/rngs-clone-prompt.md`, and `docs/reference/rngs/` were not present in the repo; UI follows `docs/DESIGN_THEME.md`.
- `frontend-design` skill is not installed in this environment.

### Decisions
- **Single swappable mock boundary:** All UI data reads/writes go through `apps/web/src/lib/data-client.ts` backed by `localStorage` so connecting the FastAPI backend later changes one file.
- **No invented metrics or testimonials:** All landing copy, sample plan previews, and assistant demos use real product mechanics only.

---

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
- Initialized git repository on `main` and created the initial setup commit (`bd72869`).
