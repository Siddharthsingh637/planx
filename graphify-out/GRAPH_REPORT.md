# Graph Report - plan-x  (2026-12-23)

## Corpus Check
- 60 files · ~8,093 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .example 1, .ini 1)

## Summary
- 485 nodes · 560 edges · 38 communities (26 shown, 12 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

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
- compilerOptions
- PlanX — Product Requirements Document (PRD)
- web/package.json
- web/tsconfig.json
- scripts
- types/tsconfig.json
- About PlanX
- PlanX — Engineering Rules & Context
- ui/tsconfig.json
- next
- lucide-react
- @planx/config@workspace:*
- typescript@^5.8.0
- postcss.config.mjs
- .claude/CLAUDE.md
- pnpm-workspace.yaml
- planx-api

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 17 edges
2. `PlanX — Backend Architecture` - 11 edges
3. `PlanX — Design Theme` - 10 edges
4. `get_settings()` - 9 edges
5. `LLMProvider` - 9 edges
6. `compilerOptions` - 9 edges
7. `GeminiProvider` - 8 edges
8. `scripts` - 8 edges
9. `postgres` - 8 edges
10. `scripts` - 8 edges

## Surprising Connections (you probably didn't know these)
- `Assistant Design (Typed User-Scoped Tools)` --references--> `LLMProvider`  [INFERRED]
  docs/BACKEND_ARCHITECTURE.md → apps/api/app/providers/llm.py
- `MVP Scope` --references--> `LLMProvider`  [INFERRED]
  docs/PRD.md → apps/api/app/providers/llm.py
- `Module Structure` --references--> `GeminiProvider`  [INFERRED]
  docs/BACKEND_ARCHITECTURE.md → apps/api/app/providers/gemini.py
- `Decisions` --references--> `GeminiProvider`  [INFERRED]
  docs/PROGRESS.md → apps/api/app/providers/gemini.py
- `Done` --references--> `GeminiProvider`  [INFERRED]
  docs/PROGRESS.md → apps/api/app/providers/gemini.py

## Import Cycles
- None detected.

## Communities (38 total, 12 thin omitted)

### Community 0 - "env.py"
Cohesion: 0.06
Nodes (11): do_run_migrations(), run_async_migrations(), run_migrations_offline(), run_migrations_online(), get_health(), HealthResponse, get_settings(), Settings (+3 more)

### Community 1 - "PlanX — Backend Architecture"
Cohesion: 0.07
Nodes (22): GeminiProvider, LLMProvider, LLMResponse, LLMUsage, AI Token Budgets & Caching, Assistant Design (Typed User-Scoped Tools), Authentication Flow (OAuth 2.0 + Secure Sessions), Database Schema Draft (+14 more)

### Community 2 - "health-status.tsx"
Cohesion: 0.09
Nodes (21): geistMono, geistSans, metadata, RootLayout(), HomePage(), HealthStatus(), Providers(), fetchHealth() (+13 more)

### Community 3 - "ui/package.json"
Cohesion: 0.07
Nodes (36): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, tailwind-merge@^3.2.0, devDependencies, eslint@^9.25.0, @planx/config@workspace:*, react@^19.1.0 (+28 more)

### Community 4 - "types/package.json"
Cohesion: 0.08
Nodes (22): devDependencies, eslint@^9.25.0, openapi-typescript@^7.6.1, @planx/config@workspace:*, typescript@^5.8.0, exports, eslint, @planx/config (+14 more)

### Community 5 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, declaration, declarationMap, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module (+16 more)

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
Cohesion: 0.13
Nodes (15): dependencies, class-variance-authority@^0.7.1, @planx/ui@workspace:*, react@^19.1.0, react-dom@^19.1.0, tailwind-merge@^3.2.0, @tanstack/react-query@^5.74.0, zustand@^5.0.3 (+7 more)

### Community 13 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, eslint@^9.25.0, eslint-config-next@^15.5.0, tailwindcss@^4.1.4, @tailwindcss/postcss@^4.1.4, @types/node@^22.14.0, @types/react@^19.1.0, @types/react-dom@^19.1.0 (+7 more)

### Community 14 - "PlanX — Design Theme"
Cohesion: 0.13
Nodes (14): Accent Palette, Accessibility Baseline, Brand & Asset Rules, Color Tokens, Component Rules, Dark Mode (`.dark`), Light Mode (Default), Motion (+6 more)

### Community 15 - "scripts"
Cohesion: 0.17
Nodes (11): name, private, scripts, build, dev, format, lint, openapi (+3 more)

### Community 16 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, declaration, declarationMap, incremental, jsx, lib, noEmit, plugins (+3 more)

### Community 17 - "PlanX — Product Requirements Document (PRD)"
Cohesion: 0.20
Nodes (9): Core Problems, Later Phases, Non-Goals, Phase 2 — Desktop Agent ("Hey PlanX"), Phase 3 — Expanded Planning & Insights, PlanX — Product Requirements Document (PRD), Status, Success Metrics (+1 more)

### Community 18 - "web/package.json"
Cohesion: 0.22
Nodes (8): clsx@^2.1.1, @planx/types@workspace:*, clsx, name, private, type, version, @planx/types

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

## Knowledge Gaps
- **4 isolated node(s):** `planx-api`, `@planx/config/tsconfig/nextjs.json`, `@planx/config/tsconfig/base.json`, `@planx/config/tsconfig/react-library.json`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 268 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `MVP Scope` connect `PlanX — Backend Architecture` to `PlanX — Product Requirements Document (PRD)`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `planx-api`, `@planx/config/tsconfig/nextjs.json`, `@planx/config/tsconfig/base.json` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `env.py` be split into smaller, more focused modules?**
  _Cohesion score 0.058279370952821465 - nodes in this community are weakly interconnected._
- **Should `PlanX — Backend Architecture` be split into smaller, more focused modules?**
  _Cohesion score 0.06685633001422475 - nodes in this community are weakly interconnected._
- **Should `health-status.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08961593172119488 - nodes in this community are weakly interconnected._
- **Should `ui/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07207207207207207 - nodes in this community are weakly interconnected._
- **Should `types/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07586206896551724 - nodes in this community are weakly interconnected._