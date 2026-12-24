# Graph Report - plan-x  (2026-12-24)

## Corpus Check
- 101 files · ~29,496 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 4, .example 1, .ini 1)

## Summary
- 722 nodes · 1263 edges · 45 communities (30 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bf55ed2e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- env.py
- PlanX — Backend Architecture
- plan/page.tsx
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
- react@^19.1.0
- use-speech.ts
- web/tsconfig.json
- scripts
- types/tsconfig.json
- About PlanX
- PlanX — Engineering Rules & Context
- ui/tsconfig.json
- ref_react
- ui/src/index.ts
- @planx/types@workspace:*
- clsx@^2.1.1
- postcss.config.mjs
- .claude/CLAUDE.md
- pnpm-workspace.yaml
- planx-api
- @planx/ui@workspace:*
- layout.tsx
- Reference Analysis — Visual Grammar & Motion Mapping
- 2026-12-24 — Rebuild Start: Reference Analysis & Token System
- framer-motion
- @radix-ui/react-switch
- @radix-ui/react-tabs

## God Nodes (most connected - your core abstractions)
1. `cn()` - 26 edges
2. `useUIStore` - 25 edges
3. `lucide-react` - 21 edges
4. `PlanPage()` - 20 edges
5. `next` - 19 edges
6. `DashboardPage()` - 17 edges
7. `compilerOptions` - 17 edges
8. `AssistantConsole()` - 15 edges
9. `MagneticButton()` - 14 edges
10. `addDays()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Assistant Design (Typed User-Scoped Tools)` --references--> `LLMProvider`  [INFERRED]
  docs/BACKEND_ARCHITECTURE.md → apps/api/app/providers/llm.py
- `MVP Scope` --references--> `LLMProvider`  [INFERRED]
  docs/PRD.md → apps/api/app/providers/llm.py
- `Module Structure` --references--> `GeminiProvider`  [INFERRED]
  docs/BACKEND_ARCHITECTURE.md → apps/api/app/providers/gemini.py
- `Module Structure` --references--> `LLMProvider`  [INFERRED]
  docs/BACKEND_ARCHITECTURE.md → apps/api/app/providers/llm.py
- `AssistantOrb()` --calls--> `cn()`  [EXTRACTED]
  apps/web/src/components/assistant/assistant-orb.tsx → packages/ui/src/cn.ts

## Import Cycles
- None detected.

## Communities (45 total, 15 thin omitted)

### Community 0 - "env.py"
Cohesion: 0.05
Nodes (11): do_run_migrations(), run_async_migrations(), run_migrations_offline(), run_migrations_online(), get_health(), HealthResponse, get_settings(), Settings (+3 more)

### Community 1 - "PlanX — Backend Architecture"
Cohesion: 0.06
Nodes (25): GeminiProvider, LLMProvider, LLMResponse, LLMUsage, AI Token Budgets & Caching, Assistant Design (Typed User-Scoped Tools), Authentication Flow (OAuth 2.0 + Secure Sessions), Database Schema Draft (+17 more)

### Community 2 - "plan/page.tsx"
Cohesion: 0.06
Nodes (47): nextConfig, AssistantPage(), DashboardPage(), TaskRow(), LoginPage(), NotFound(), GOAL_TYPES, OnboardingPage() (+39 more)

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
Nodes (17): dependencies, class-variance-authority@^0.7.1, gsap@^3.15.1, lenis@^1.3.32, lucide-react@^0.503.0, next@^15.5.0, @radix-ui/react-dialog@^1.3.6, react-dom@^19.1.0 (+9 more)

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
Cohesion: 0.09
Nodes (40): dataClient, readSnapshot(), addDays(), getIsoWeekday(), getTodayDateString(), getWeekDates(), findBestMatchingTask(), MockAssistantResult (+32 more)

### Community 18 - "use-speech.ts"
Cohesion: 0.20
Nodes (9): SpeechRecognitionCtor, SpeechRecognitionErrorEventLike, SpeechRecognitionEventLike, SpeechRecognitionInstance, SpeechRecognitionResultItem, SpeechRecognitionResultLike, UseSpeechOptions, UseSpeechResult (+1 more)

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

### Community 25 - "ref_react"
Cohesion: 0.07
Nodes (38): HomePage(), AssistantOrb(), STATE_ACCENT, STATE_LABEL, DarkFaqSection(), FAQ_CARDS, FEATURED_ROWS, FeaturedPlanStrips() (+30 more)

### Community 30 - "ui/src/index.ts"
Cohesion: 0.12
Nodes (25): metadata, StatusPage(), HealthStatus(), fetchHealth(), HealthResponse, Badge(), BadgeProps, badgeVariants (+17 more)

### Community 39 - "layout.tsx"
Cohesion: 0.32
Nodes (5): geistMono, geistSans, metadata, RootLayout(), Providers()

### Community 40 - "Reference Analysis — Visual Grammar & Motion Mapping"
Cohesion: 0.29
Nodes (6): 1. Measured Type Scale, 2. Spacing, Radii & Grid, 3. Color & Scene Inversion System, 4. Motion Curves & Key Mechanics, 5. Section-by-Section Mapping to PlanX, Reference Analysis — Visual Grammar & Motion Mapping

### Community 41 - "2026-12-24 — Rebuild Start: Reference Analysis & Token System"
Cohesion: 0.33
Nodes (5): 2026-12-24 — Rebuild Start: Reference Analysis & Token System, Decisions, Done, PlanX — Progress Log, Rebuild Checklist (Reference-Calibrated)

### Community 44 - "@radix-ui/react-switch"
Cohesion: 0.33
Nodes (4): @radix-ui/react-accordion@^1.3.6, @radix-ui/react-switch@^1.4.6, @radix-ui/react-accordion, @radix-ui/react-switch

## Knowledge Gaps
- **4 isolated node(s):** `@planx/config/tsconfig/nextjs.json`, `@planx/config/tsconfig/base.json`, `@planx/config/tsconfig/react-library.json`, `planx-api`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 335 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `lucide-react` connect `plan/page.tsx` to `ref_react`, `dependencies`, `devDependencies`, `ui/src/index.ts`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **What connects `@planx/config/tsconfig/nextjs.json`, `@planx/config/tsconfig/base.json`, `@planx/config/tsconfig/react-library.json` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `env.py` be split into smaller, more focused modules?**
  _Cohesion score 0.054693877551020405 - nodes in this community are weakly interconnected._
- **Why does `next` connect `plan/page.tsx` to `layout.tsx`, `dependencies`, `devDependencies`, `ref_react`, `ui/src/index.ts`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `PlanX — Backend Architecture` be split into smaller, more focused modules?**
  _Cohesion score 0.05832147937411095 - nodes in this community are weakly interconnected._
- **Why does `useUIStore` connect `plan/page.tsx` to `ref_react`, `ui/src/index.ts`, `layout.tsx`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `plan/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06225520511234797 - nodes in this community are weakly interconnected._