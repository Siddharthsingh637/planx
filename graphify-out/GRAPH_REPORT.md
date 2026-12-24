# Graph Report - plan-x  (2026-12-24)

## Corpus Check
- 99 files · ~26,119 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 4, .example 1, .ini 1)

## Summary
- 708 nodes · 1252 edges · 43 communities (28 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 10 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `843e0926`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- env.py
- PlanX — Backend Architecture
- onboarding/page.tsx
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
- plan/page.tsx
- use-speech.ts
- web/tsconfig.json
- scripts
- types/tsconfig.json
- About PlanX
- PlanX — Engineering Rules & Context
- ui/tsconfig.json
- app/page.tsx
- ui/src/index.ts
- @planx/types@workspace:*
- clsx@^2.1.1
- postcss.config.mjs
- .claude/CLAUDE.md
- pnpm-workspace.yaml
- planx-api
- @planx/ui@workspace:*
- @radix-ui/react-dialog
- tailwind-merge@^3.2.0
- lenis
- react@^19.1.0

## God Nodes (most connected - your core abstractions)
1. `lucide-react` - 24 edges
2. `useUIStore` - 23 edges
3. `cn()` - 22 edges
4. `PlanPage()` - 20 edges
5. `next` - 19 edges
6. `DashboardPage()` - 17 edges
7. `compilerOptions` - 17 edges
8. `AssistantConsole()` - 15 edges
9. `AppShell()` - 14 edges
10. `addDays()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `UI Pages Checklist` --references--> `useSpeech()`  [INFERRED]
  docs/PROGRESS.md → apps/web/src/hooks/use-speech.ts
- `Assistant Design (Typed User-Scoped Tools)` --references--> `LLMProvider`  [INFERRED]
  docs/BACKEND_ARCHITECTURE.md → apps/api/app/providers/llm.py
- `MVP Scope` --references--> `LLMProvider`  [INFERRED]
  docs/PRD.md → apps/api/app/providers/llm.py
- `Done` --references--> `GeminiProvider`  [INFERRED]
  docs/PROGRESS.md → apps/api/app/providers/gemini.py
- `Done` --references--> `LLMProvider`  [INFERRED]
  docs/PROGRESS.md → apps/api/app/providers/llm.py

## Import Cycles
- None detected.

## Communities (43 total, 15 thin omitted)

### Community 0 - "env.py"
Cohesion: 0.05
Nodes (11): do_run_migrations(), run_async_migrations(), run_migrations_offline(), run_migrations_online(), get_health(), HealthResponse, get_settings(), Settings (+3 more)

### Community 1 - "PlanX — Backend Architecture"
Cohesion: 0.05
Nodes (35): GeminiProvider, LLMProvider, LLMResponse, LLMUsage, AI Token Budgets & Caching, Assistant Design (Typed User-Scoped Tools), Authentication Flow (OAuth 2.0 + Secure Sessions), Database Schema Draft (+27 more)

### Community 2 - "onboarding/page.tsx"
Cohesion: 0.07
Nodes (38): nextConfig, AssistantPage(), geistMono, geistSans, metadata, RootLayout(), LoginPage(), NotFound() (+30 more)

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
Nodes (18): dependencies, class-variance-authority@^0.7.1, framer-motion@^15.0.3, gsap@^3.15.1, lucide-react@^0.503.0, next@^15.5.0, @radix-ui/react-accordion@^1.3.6, @radix-ui/react-switch@^1.4.6 (+10 more)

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
Cohesion: 0.10
Nodes (35): APP_SNAPSHOT_KEY, dataClient, readSnapshot(), findBestMatchingTask(), MockAssistantResult, normalize(), accentForCategory(), buildGoalFromInput() (+27 more)

### Community 17 - "plan/page.tsx"
Cohesion: 0.11
Nodes (24): DashboardPage(), TaskRow(), GOAL_TYPES, OnboardingPage(), WEEKDAYS, PlanPage(), statusTone(), DashboardSkeleton() (+16 more)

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

### Community 25 - "app/page.tsx"
Cohesion: 0.08
Nodes (24): HomePage(), DarkFooter(), ACCENT_HEX, DraggableGallerySection(), FAQ_ITEMS, FaqSection(), FeaturedPlansSection(), TONE_MAP (+16 more)

### Community 30 - "ui/src/index.ts"
Cohesion: 0.16
Nodes (20): Badge(), BadgeProps, badgeVariants, Button(), ButtonProps, buttonVariants, Card(), CardTile() (+12 more)

### Community 31 - "@planx/types@workspace:*"
Cohesion: 0.33
Nodes (4): @planx/types@workspace:*, react-dom@^19.1.0, react-dom, @planx/types

## Knowledge Gaps
- **4 isolated node(s):** `@planx/config/tsconfig/nextjs.json`, `@planx/config/tsconfig/base.json`, `@planx/config/tsconfig/react-library.json`, `planx-api`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 325 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useSpeech()` connect `onboarding/page.tsx` to `PlanX — Backend Architecture`, `use-speech.ts`?**
  _High betweenness centrality (0.125) - this node is a cross-community bridge._
- **What connects `@planx/config/tsconfig/nextjs.json`, `@planx/config/tsconfig/base.json`, `@planx/config/tsconfig/react-library.json` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `env.py` be split into smaller, more focused modules?**
  _Cohesion score 0.054693877551020405 - nodes in this community are weakly interconnected._
- **Why does `UI Pages Checklist` connect `PlanX — Backend Architecture` to `onboarding/page.tsx`?**
  _High betweenness centrality (0.123) - this node is a cross-community bridge._
- **Should `PlanX — Backend Architecture` be split into smaller, more focused modules?**
  _Cohesion score 0.045068027210884355 - nodes in this community are weakly interconnected._
- **Should `onboarding/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07198748043818466 - nodes in this community are weakly interconnected._
- **Should `ui/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07207207207207207 - nodes in this community are weakly interconnected._