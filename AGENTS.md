# PlanX — Engineering Rules & Context

This repository is **PlanX**, an AI-powered study and goal planner with an AI voice assistant (monorepo: `Turborepo` + `pnpm` workspaces + `apps/web` Next.js + `apps/api` FastAPI/`uv`).

## Quick Reference

- `pnpm dev` — run both `apps/web` (port `3000`) and `apps/api` (port `8000`)
- `pnpm lint` — ESLint (TS/React) + Ruff check & format check (Python)
- `pnpm typecheck` — `tsc --noEmit` + `mypy --strict`
- `pnpm test` — Node smoke tests + `pytest`
- `pnpm build` — Next.js production build + Python syntax verification
- `pnpm generate:types` — export FastAPI OpenAPI schema and regenerate `packages/types/src/generated/api.d.ts`

Key docs:
- `docs/ABOUT.md` — product identity and scope boundaries
- `docs/PRD.md` — MVP vs later desktop agent ("Hey PlanX"), non-goals, metrics
- `docs/BACKEND_ARCHITECTURE.md` — modules, layering, schema draft, auth, tools, AI budgets
- `docs/DESIGN_THEME.md` — tokens, typography, motion, voice UI states, accessibility
- `docs/PROGRESS.md` — dated log of Done, In progress, Next, Decisions
- `docs/reference/design-rngs.md` — immutable design reference (do not edit)

## Permanent Rules

1. Before any task, read `docs/PROGRESS.md` and the relevant doc. Query Graphify before searching raw files.
2. After any task, update `docs/PROGRESS.md` and any doc the change made outdated.
3. Plan first for changes touching more than 3 files, the schema, or auth.
4. Ask when a requirement is unclear. Do not invent APIs, data, or library behaviour.
5. Strict TypeScript and typed Python. Tests for services and auth. Small commits.
6. Schema changes only through Alembic migrations.
7. Never commit secrets. Hash passwords with Argon2. Validate all input.
8. Rate limit auth and AI endpoints. Log AI tokens and cost per user.
9. Dates, task ordering, and progress numbers are computed in code. The LLM only generates plan content and phrases answers.
10. LLM plan output must pass Pydantic schema validation. Retry once, then fail clearly.
11. Assistant tools can only read and write the logged-in user's own data.
12. The DSA topic catalog is our own curated list. Do not scrape or copy Striver/TUF sheets or any other paid or copyrighted content.
13. For any UI work, use the `frontend-design` skill and follow `docs/DESIGN_THEME.md`. Build UI one section at a time and check it in the browser before moving on.
14. Respect `prefers-reduced-motion` in every animation.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
