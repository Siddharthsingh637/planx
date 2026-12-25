# PlanX — Progress Log

## Real Backend Module Checklist

- [x] Analyze the current implementation and write the backend plan.
- [x] Approve the build order.
- [x] Foundation and PostgreSQL readiness
- [ ] Resolve decisions before implementing their dependent modules.
- [x] Auth, users and ownership fixtures
- [ ] Plans, phases, days, tasks, DSA catalog and progress
- [ ] OpenRouter adapter, generation and SSE
- [ ] Draft commit, revisions and regeneration
- [ ] Assistant tools and confirmations
- [ ] Rate limits, AI usage and quotas
- [ ] Gemini Live token issuance
- [ ] Generated types, CI and demo seed
- [ ] Frontend API wiring and responsive verification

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

## Rebuild Checklist (Reference-Calibrated)

- [x] `docs/reference/ANALYSIS.md` — Reference analysis from measured `styles.css` & DOM
- [x] Design tokens & `--scene-dark` color-mix inversion system in `globals.css`
- [x] Landing 1: Floating glass pill nav (`hide/show` on scroll) + `START FREE` button
- [x] Landing 2: Full-width `127.5px` hero + SVG brush draw-in + char reveal + drifting preview
- [x] Landing 3: Inertia draggable gallery of PlanX mockup cards + desktop `DRAG` cursor
- [x] Landing 4: Statement (scroll word fade + animated underline) + truthful facts count-up
- [x] Landing 5: Infinite topic-chip marquee (bordered tiles)
- [x] Landing 6: Chapter heading + `[ FEATURED PLANS ]` scroll-scrubbed horizontal strips
- [x] Landing 7: Pinned 4-step section (`01 GOAL`, `02 PLAN`, `03 TALK`, `04 TRACK`)
- [x] Landing 8: `--scene-dark: 100%` inversion + oversized FAQ cards
- [x] Landing 9: Full-bleed overlapping black footer + oversized CTA + shifting menu + `PLANX` wordmark
- [x] Playwright contact sheet comparison at `1440px` and `390px`
- [x] Dashboard: Floating pill nav, giant `TODAY` date, animated progress ring, hairline rows, stroke check, drag reorder
- [x] Plan view: Week strip + timeline + shared-layout task detail drawer
- [x] Assistant: 4-state animated orb + word-by-word streaming transcript + mono controls
- [x] Final pass: reduced motion, AA contrast, keyboard/ARIA, mobile, lint/typecheck/build

---

## 2026-12-24 — Visual Polish & Playwright Verification Pass

### Done
- Captured real Playwright screenshots of PlanX and the local reference snapshot at `1440×900` and `390×844` (light & dark mode).
- Fixed 4 real visual issues found in the first pass:
  1. Added `isolate` + `z-10` on the hero `<h1>` / `DAILY` wrapper so the SVG brush stroke renders cleanly behind the black letters instead of behind the canvas.
  2. Switched `--text-statement` and `--text-footer-menu` from Tailwind v4 `text-[var(--...)]` (collided with text color utility) to explicit `style={{ fontSize: ... }}` across `statement-and-facts.tsx`, `featured-plan-strips.tsx`, `dark-faq.tsx`, and `oversized-footer.tsx`.
  3. Moved sticky process card titles (`01 GOAL`, `02 PLAN`, `03 TALK`, `04 TRACK`) to top-left so overlapping sticky headers never crop them.
  4. Simplified the `PlanX` icon mark to a crisp geometric `X` (previous `P` mark read slightly like `R`).
- Verified zero console errors, zero horizontal overflow across all tested routes at `1440px` and `390px`, Geist Sans & Geist Mono loaded (`127.5px / 108.375px / -6.375px` hero metrics), and dark mode verified via real theme toggle click.
- Generated side-by-side contact sheet at conversation scratch dir (`shots/contact-sheet-1440.png`).

---

## 2026-12-24 — Rebuild Start: Reference Analysis & Token System

### Done
- Extracted exact measured tokens, fluid `clamp()` formulas, radii, easing curves, 3-column sticky card grid, and `--scene-dark` `color-mix()` inversion mechanic directly from `/Users/siddharth/Downloads/rngs-co/styles.css` and `index.html`.
- Wrote `docs/reference/ANALYSIS.md` mapping every reference measurement and section to original PlanX equivalents.
- Rebuilt `apps/web/src/app/globals.css` with exact measured tokens, scene inversion variables, button hover scale (`1.055`, `360ms cubic-bezier(.22,1,.36,1)`), underline sweep, `scroll-cue-sheen`, marquee, voice orb keyframes, and full `prefers-reduced-motion` reset.

### Decisions
- Original PlanX visual assets only (SVG brush word, CSS/React rendered PlanX UI mockups). Zero copied HTML, class names, copy, videos, logos, or fonts.
- Keep existing typed mock data layer (`data-client.ts`), domain types (`packages/types`), and assistant logic (`assistant-engine.ts`).
