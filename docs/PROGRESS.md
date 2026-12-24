# PlanX — Progress Log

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
