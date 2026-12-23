# Graph Report - plan-x  (2026-12-24)

## Corpus Check
- 85 files · ~18,124 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 4, .example 1, .ini 1)

## Summary
- 632 nodes · 918 edges · 47 communities (28 shown, 19 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dbcb2ebf`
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
- get_settings
- @radix-ui/react-tabs@^1.2.6
- web/tsconfig.json
- scripts
- types/tsconfig.json
- About PlanX
- PlanX — Engineering Rules & Context
- ui/tsconfig.json
- app/page.tsx
- ui/src/index.ts
- framer-motion@^15.0.3
- GeminiProvider
- postcss.config.mjs
- .claude/CLAUDE.md
- pnpm-workspace.yaml
- planx-api
- health.py
- @radix-ui/react-switch@^1.4.6
- database.py
- class-variance-authority@^0.7.1
- lenis
- @radix-ui/react-accordion
- react@^19.1.0
- zustand

## God Nodes (most connected - your core abstractions)
1. `cn()` - 22 edges
2. `compilerOptions` - 17 edges
3. `lucide-react` - 13 edges
4. `HomePage()` - 12 edges
5. `PlanX — Backend Architecture` - 11 edges
6. `next` - 11 edges
7. `PlanX — Design Theme` - 10 edges
8. `get_settings()` - 9 edges
9. `compilerOptions` - 9 edges
10. `LLMProvider` - 8 edges

## Surprising Connections (you probably didn't know these)
- `Done` --references--> `GeminiProvider`  [INFERRED]
  docs/PROGRESS.md → apps/api/app/providers/gemini.py
- `Module Structure` --references--> `GeminiProvider`  [INFERRED]
  docs/BACKEND_ARCHITECTURE.md → apps/api/app/providers/gemini.py
- `Assistant Design (Typed User-Scoped Tools)` --references--> `LLMProvider`  [INFERRED]
  docs/BACKEND_ARCHITECTURE.md → apps/api/app/providers/llm.py
- `MVP Scope` --references--> `LLMProvider`  [INFERRED]
  docs/PRD.md → apps/api/app/providers/llm.py
- `Done` --references--> `LLMProvider`  [INFERRED]
  docs/PROGRESS.md → apps/api/app/providers/llm.py

## Import Cycles
- None detected.

## Communities (47 total, 19 thin omitted)

### Community 0 - "env.py"
Cohesion: 0.19
Nodes (4): do_run_migrations(), run_async_migrations(), run_migrations_offline(), run_migrations_online()

### Community 1 - "PlanX — Backend Architecture"
Cohesion: 0.05
Nodes (32): LLMProvider, AI Token Budgets & Caching, Assistant Design (Typed User-Scoped Tools), Authentication Flow (OAuth 2.0 + Secure Sessions), Database Schema Draft, Layering Rule (`router > service > repository`), Module Structure, Overview (+24 more)

### Community 2 - "health-status.tsx"
Cohesion: 0.14
Nodes (15): geistMono, geistSans, metadata, RootLayout(), metadata, StatusPage(), HealthStatus(), Providers() (+7 more)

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
Cohesion: 0.12
Nodes (17): dependencies, clsx@^2.1.1, gsap@^3.15.1, lucide-react@^0.503.0, next@^15.5.0, @planx/types@workspace:*, @planx/ui@workspace:*, @radix-ui/react-dialog@^1.3.6 (+9 more)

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
Nodes (42): APP_SNAPSHOT_KEY, dataClient, readSnapshot(), addDays(), DEFAULT_TIMEZONE, formatDisplayDate(), formatDuration(), formatShortWeekday() (+34 more)

### Community 17 - "get_settings"
Cohesion: 0.21
Nodes (3): get_settings(), Settings, create_app()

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

### Community 25 - "app/page.tsx"
Cohesion: 0.08
Nodes (29): nextConfig, HomePage(), BrandMark(), DarkFooter(), ACCENT_HEX, DraggableGallerySection(), FAQ_ITEMS, FaqSection() (+21 more)

### Community 30 - "ui/src/index.ts"
Cohesion: 0.16
Nodes (20): Badge(), BadgeProps, badgeVariants, Button(), ButtonProps, buttonVariants, Card(), CardTile() (+12 more)

### Community 32 - "GeminiProvider"
Cohesion: 0.25
Nodes (3): GeminiProvider, LLMResponse, LLMUsage

### Community 41 - "class-variance-authority@^0.7.1"
Cohesion: 0.33
Nodes (4): class-variance-authority@^0.7.1, tailwind-merge@^3.2.0, class-variance-authority, tailwind-merge

## Knowledge Gaps
- **4 isolated node(s):** `@planx/config/tsconfig/nextjs.json`, `@planx/config/tsconfig/base.json`, `@planx/config/tsconfig/react-library.json`, `planx-api`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 302 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `lucide-react` connect `app/page.tsx` to `health-status.tsx`, `dependencies`, `devDependencies`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **What connects `@planx/config/tsconfig/nextjs.json`, `@planx/config/tsconfig/base.json`, `@planx/config/tsconfig/react-library.json` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PlanX — Backend Architecture` be split into smaller, more focused modules?**
  _Cohesion score 0.05263157894736842 - nodes in this community are weakly interconnected._
- **Why does `next` connect `app/page.tsx` to `health-status.tsx`, `dependencies`, `devDependencies`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `health-status.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1383399209486166 - nodes in this community are weakly interconnected._
- **Why does `@tanstack/react-query` connect `dependencies` to `types/src/index.ts`, `health-status.tsx`, `devDependencies`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `ui/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07207207207207207 - nodes in this community are weakly interconnected._