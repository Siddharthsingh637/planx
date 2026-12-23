# Graph Report - plan-x  (2026-12-24)

## Corpus Check
- 74 files · ~14,275 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 4, .example 1, .ini 1)

## Summary
- 589 nodes · 799 edges · 41 communities (27 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a3551372`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- env.py
- PlanX — Backend Architecture
- health-status.tsx
- ui/package.json
- types/package.json
- compilerOptions
- config/package.json
- steps
- postgres
- package.json
- components.json
- tasks
- dependencies
- devDependencies
- PlanX — Design Theme
- scripts
- types/src/index.ts
- PlanX — Product Requirements Document (PRD)
- clsx@^2.1.1
- web/tsconfig.json
- scripts
- types/tsconfig.json
- About PlanX
- PlanX — Engineering Rules & Context
- ui/tsconfig.json
- next
- ui/src/index.ts
- framer-motion@^15.0.3
- gsap@^3.15.1
- postcss.config.mjs
- .claude/CLAUDE.md
- pnpm-workspace.yaml
- planx-api
- @planx/ui@workspace:*
- @radix-ui/react-switch@^1.4.6
- @tanstack/react-query

## God Nodes (most connected - your core abstractions)
1. `cn()` - 22 edges
2. `compilerOptions` - 17 edges
3. `PlanX — Backend Architecture` - 11 edges
4. `PlanX — Design Theme` - 10 edges
5. `get_settings()` - 9 edges
6. `compilerOptions` - 9 edges
7. `addDays()` - 8 edges
8. `scripts` - 8 edges
9. `HealthStatus()` - 8 edges
10. `LLMProvider` - 8 edges

## Surprising Connections (you probably didn't know these)
- `Assistant Design (Typed User-Scoped Tools)` --references--> `LLMProvider`  [INFERRED]
  docs/BACKEND_ARCHITECTURE.md → apps/api/app/providers/llm.py
- `MVP Scope` --references--> `LLMProvider`  [INFERRED]
  docs/PRD.md → apps/api/app/providers/llm.py
- `Done` --references--> `GeminiProvider`  [INFERRED]
  docs/PROGRESS.md → apps/api/app/providers/gemini.py
- `Done` --references--> `LLMProvider`  [INFERRED]
  docs/PROGRESS.md → apps/api/app/providers/llm.py
- `Module Structure` --references--> `GeminiProvider`  [INFERRED]
  docs/BACKEND_ARCHITECTURE.md → apps/api/app/providers/gemini.py

## Import Cycles
- None detected.

## Communities (41 total, 14 thin omitted)

### Community 0 - "env.py"
Cohesion: 0.06
Nodes (11): do_run_migrations(), run_async_migrations(), run_migrations_offline(), run_migrations_online(), get_health(), HealthResponse, get_settings(), Settings (+3 more)

### Community 1 - "PlanX — Backend Architecture"
Cohesion: 0.06
Nodes (26): GeminiProvider, LLMProvider, LLMResponse, LLMUsage, AI Token Budgets & Caching, Assistant Design (Typed User-Scoped Tools), Authentication Flow (OAuth 2.0 + Secure Sessions), Database Schema Draft (+18 more)

### Community 2 - "health-status.tsx"
Cohesion: 0.12
Nodes (18): lucide-react@^0.503.0, geistMono, geistSans, metadata, RootLayout(), HomePage(), metadata, StatusPage() (+10 more)

### Community 3 - "ui/package.json"
Cohesion: 0.07
Nodes (36): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, tailwind-merge@^3.2.0, devDependencies, eslint@^9.25.0, @planx/config@workspace:*, react@^19.1.0 (+28 more)

### Community 4 - "types/package.json"
Cohesion: 0.08
Nodes (22): devDependencies, eslint@^9.25.0, openapi-typescript@^7.6.1, @planx/config@workspace:*, typescript@^5.8.0, exports, eslint, @planx/config (+14 more)

### Community 5 - "compilerOptions"
Cohesion: 0.05
Nodes (35): compilerOptions, declaration, declarationMap, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module (+27 more)

### Community 6 - "config/package.json"
Cohesion: 0.12
Nodes (15): baseConfig, dependencies, @eslint/js@^9.25.0, typescript-eslint@^8.31.0, exports, ./eslint/base, ./tsconfig/base.json, ./tsconfig/nextjs.json (+7 more)

### Community 7 - "steps"
Cohesion: 0.10
Nodes (20): name, runs-on, steps, jobs, checks, name, on, pull_request (+12 more)

### Community 8 - "postgres"
Cohesion: 0.10
Nodes (19): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, TZ, interval, retries, test, timeout (+11 more)

### Community 9 - "package.json"
Cohesion: 0.12
Nodes (18): devDependencies, turbo@^2.5.0, typescript@^5.8.0, engines, node, typescript, name, packageManager (+10 more)

### Community 10 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 11 - "tasks"
Cohesion: 0.11
Nodes (17): dependsOn, outputs, cache, persistent, cache, dependsOn, $schema, tasks (+9 more)

### Community 12 - "dependencies"
Cohesion: 0.11
Nodes (19): dependencies, class-variance-authority@^0.7.1, lenis@^1.3.32, @planx/types@workspace:*, @radix-ui/react-accordion@^1.3.6, @radix-ui/react-dialog@^1.3.6, react@^19.1.0, react-dom@^19.1.0 (+11 more)

### Community 13 - "devDependencies"
Cohesion: 0.12
Nodes (23): devDependencies, eslint@^9.25.0, eslint-config-next@^15.5.0, @planx/config@workspace:*, tailwindcss@^4.1.4, @tailwindcss/postcss@^4.1.4, @types/node@^22.14.0, @types/react@^19.1.0 (+15 more)

### Community 14 - "PlanX — Design Theme"
Cohesion: 0.13
Nodes (14): Accent Palette, Accessibility Baseline, Brand & Asset Rules, Color Tokens, Component Rules, Dark Mode (`.dark`), Light Mode (Default), Motion (+6 more)

### Community 15 - "scripts"
Cohesion: 0.17
Nodes (11): name, private, scripts, build, dev, format, lint, openapi (+3 more)

### Community 16 - "types/src/index.ts"
Cohesion: 0.07
Nodes (43): APP_SNAPSHOT_KEY, dataClient, readSnapshot(), addDays(), DEFAULT_TIMEZONE, formatDisplayDate(), formatDuration(), formatShortWeekday() (+35 more)

### Community 17 - "PlanX — Product Requirements Document (PRD)"
Cohesion: 0.20
Nodes (9): Core Problems, Later Phases, Non-Goals, Phase 2 — Desktop Agent ("Hey PlanX"), Phase 3 — Expanded Planning & Insights, PlanX — Product Requirements Document (PRD), Status, Success Metrics (+1 more)

### Community 18 - "clsx@^2.1.1"
Cohesion: 0.33
Nodes (4): clsx@^2.1.1, @radix-ui/react-tabs@^1.2.6, clsx, @radix-ui/react-tabs

### Community 19 - "web/tsconfig.json"
Cohesion: 0.25
Nodes (7): compilerOptions, allowJs, paths, exclude, extends, include, @planx/config/tsconfig/nextjs.json

### Community 20 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 21 - "types/tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, noEmit, exclude, extends, include, @planx/config/tsconfig/base.json

### Community 22 - "About PlanX"
Cohesion: 0.33
Nodes (5): About PlanX, Core Principles, What PlanX Is, What PlanX Is Not, Who It Is For

### Community 23 - "PlanX — Engineering Rules & Context"
Cohesion: 0.40
Nodes (4): graphify, Permanent Rules, PlanX — Engineering Rules & Context, Quick Reference

### Community 24 - "ui/tsconfig.json"
Cohesion: 0.40
Nodes (4): exclude, extends, include, @planx/config/tsconfig/react-library.json

### Community 25 - "next"
Cohesion: 0.50
Nodes (3): nextConfig, next@^15.5.0, next

### Community 30 - "ui/src/index.ts"
Cohesion: 0.14
Nodes (21): BrandMark(), Badge(), BadgeProps, badgeVariants, Button(), ButtonProps, buttonVariants, Card() (+13 more)

## Knowledge Gaps
- **4 isolated node(s):** `@planx/config/tsconfig/nextjs.json`, `@planx/config/tsconfig/base.json`, `@planx/config/tsconfig/react-library.json`, `planx-api`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 288 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@tanstack/react-query` connect `@tanstack/react-query` to `types/src/index.ts`, `health-status.tsx`, `devDependencies`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **What connects `@planx/config/tsconfig/nextjs.json`, `@planx/config/tsconfig/base.json`, `@planx/config/tsconfig/react-library.json` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `env.py` be split into smaller, more focused modules?**
  _Cohesion score 0.055272108843537414 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `dependencies` to `gsap@^3.15.1`, `health-status.tsx`, `@planx/ui@workspace:*`, `@radix-ui/react-switch@^1.4.6`, `@tanstack/react-query`, `devDependencies`, `clsx@^2.1.1`, `next`, `framer-motion@^15.0.3`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `PlanX — Backend Architecture` be split into smaller, more focused modules?**
  _Cohesion score 0.06025641025641026 - nodes in this community are weakly interconnected._
- **Should `health-status.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11965811965811966 - nodes in this community are weakly interconnected._
- **Should `ui/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07207207207207207 - nodes in this community are weakly interconnected._