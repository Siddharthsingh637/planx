# Reference Analysis — Visual Grammar & Motion Mapping

> **Source analyzed:** `/Users/siddharth/Downloads/rngs-co/styles.css` (98 KB), `index.html` (437 KB), `snapshot.json` (1440×812), and PDF metadata (25 MB).
> **Note:** `screens/01.jpg ... 12.jpg`, `MOTION.md`, and `sections/*.html` were not present in the attached folder; all measurements below were extracted directly from the real `styles.css` and DOM outline.
> **Originality rule:** Zero HTML markup, class names, copy, images, videos, logos, spray artwork, or fonts are copied or hotlinked. PlanX uses **Geist Sans** (`700` display, `400/500` body) and **Geist Mono**, with original CSS/SVG visuals and real rendered PlanX UI mockups.

## 1. Measured Type Scale

| Role | Reference Measured Formula | ~Value @ 1440px | PlanX Token / Usage |
| --- | --- | --- | --- |
| Hero display | `min(8.85417vw, 16svh)`, `line-height: 0.85`, `letter-spacing: -0.05em` | `127.5px`, `-6.375px` tracking | `--text-hero` — uppercase full-width hero headline |
| Statement / Chapter display | `clamp(24px, max(min(7.5vw, calc(19px + 2.27vw)), 3.854167vw), 74px)`, `lh: 1`, `ls: -0.04em` | `~55–74px` | `--text-statement` — statement, dark-scene FAQ heading, footer invitation |
| Sub-display / Step title | `clamp(32px, 3.33vw, 48px)`, `lh: 0.96`, `ls: -0.035em` | `48px` | `--text-sub` — sticky 4-step titles (`GOAL`, `PLAN`, `TALK`, `TRACK`) |
| Footer stacked menu | `clamp(24px, 1.979167vw, 38px)`, `lh: 1`, `ls: -0.01em` | `28.5px–38px` | Bold uppercase stacked links in black footer |
| Card / Project name | `clamp(15px, 1.145833vw, 22px)` | `16.5px–22px` | Featured plan row title & gallery caption |
| Body copy | `clamp(16px, 1.041667vw, 20px)` to `21px` | `18–21px` | Editorial copy & FAQ answers |
| Mono label / eyebrow | `max(12px, calc(16 * clamp(.64px, calc(.55px + .0234375vw), 1px)))` | `12–16px` | `Geist Mono`, uppercase, `-0.02em`, `[ BRACKETS ]` |

## 2. Spacing, Radii & Grid

| Token | Measured Formula | PlanX Mapping |
| --- | --- | --- |
| `--page-padding` | `clamp(20px, 1.666667vw, 32px)` | Outer hero/header inset |
| `--nav-edge` | `max(16px, 1.25vw)` | Side gutter for gallery, rows, cards |
| `--content-section-gap` | `max(160px, calc(130px + 7.5vw))` | Generous vertical breathing room between sections (`~238px` @ 1440px) |
| `--project-media-radius` | `max(6px, calc(100vw / 288))` | `6px` tiles, pills, gallery cards, buttons |
| `--service-card-radius` | `calc(18 * var(--service-unit))` | `13.5px` @ 1440px — outer service cards, FAQ cards, dashboard cards |
| Bottom dark curve | `0 0 max(18px, 1.25vw) max(18px, 1.25vw)` | Smooth transition above overlapping black footer (`margin-top: -24px`) |
| Sticky 3-col service grid | `calc(440 * u) calc(400 * u) minmax(0, 1fr)`, `gap: calc(40 * u)`, `min-h: calc(592 * u)` | Desktop pinned 4-step section; stacks vertically on `<1024px` |

## 3. Color & Scene Inversion System

Instead of static light/dark wrappers, the page drives a single numeric custom property `--scene-dark` (`0%` → `100%`) using CSS `color-mix()`:

```css
--scene-bg: color-mix(in srgb, #ffffff, #000000 var(--scene-dark));
--scene-ink: color-mix(in srgb, #000000, #ffffff var(--scene-dark));
--scene-surface: color-mix(in srgb, #f4f4f4, #141414 var(--scene-dark));
--scene-border: color-mix(in srgb, rgba(0, 0, 0, 0.14), rgba(255, 255, 255, 0.18) var(--scene-dark));
--scene-nav: color-mix(in srgb, rgba(229, 229, 229, 0.62), rgba(34, 34, 34, 0.68) var(--scene-dark));
```

Accents remain crisp semantic punctuation only: `#1878FF` (blue), `#BC35FF` (purple), `#FF00FF` (magenta), `#FF4200` (orange), `#FFF000` (yellow with `#000000` ink).

## 4. Motion Curves & Key Mechanics

| Motion | Measured Timing / Ease | Trigger | PlanX Usage |
| --- | --- | --- | --- |
| Button hover | `360ms cubic-bezier(.22, 1, .36, 1)`, scale `1.055` | Hover / focus | Magnetic pill/CTA buttons (`[ START FREE ]`, `VIEW PLAN`, `EXPLORE MORE`) |
| Scene inversion | `0.64s cubic-bezier(0.36, 0.33, 0, 1)` | ScrollTrigger entering FAQ dark section | Smooth light → dark background/ink/nav transition |
| Hero char reveal | JS-only `gsap.from()` stagger | Load | Character-by-character rise + original SVG brush `stroke-dashoffset` draw-in |
| Scroll cue sheen | `@keyframes scroll-cue-sheen` (`background-position`) | Idle loop | Subtle sheen cue at bottom of hero |
| Inertia drag gallery | Pointer drag + velocity coasting | Drag / arrow keys | Sample PlanX mockup cards + desktop `DRAG` custom cursor |
| Statement word fade | Scroll-scrubbed opacity per word + underline draw | ScrollTrigger | Centered manifesto + animated underline stroke |
| Stats count-up | Numeric tween on enter | ScrollTrigger | Only truthful product capabilities (no invented user counts/revenue) |
| Infinite marquee | CSS linear transform loop, pause on hover | Continuous | Bordered topic tiles (`ARRAYS`, `GRAPHS`, `DP`, `SYSTEM DESIGN`, `REACT`, `SQL`) |
| Featured horizontal strips | Scroll-scrubbed `translateX` | ScrollTrigger | Horizontal rows of real PlanX UI mockup tiles |
| Pinned 4-step section | Desktop stacked/sticky 3-column swap | ScrollTrigger | `01 GOAL`, `02 PLAN`, `03 TALK` (voice orb), `04 TRACK` |
| Nav hide/show | `translateY` on scroll direction | Scroll delta | Floating glass pill hides down, reveals up |
| Reduced motion | `prefers-reduced-motion: reduce` | OS preference | Instant finished state, zero animation loops |

## 5. Section-by-Section Mapping to PlanX

| # | Reference Section | Layout | PlanX Original Section |
| --- | --- | --- | --- |
| 1 | `hero-header` + `dev-nav` | Fixed wordmark top-left, blurred floating pill nav center (`46px`, `6px` radius), action CTA top-right | `PlanX` wordmark, floating glass pill nav (`WORK`→`PLANS`, `PROCESS`, `VOICE`, `FAQ`), `START FREE` button |
| 2 | `hero` | Full-viewport `100svh`, giant centered `127.5px` uppercase headline, accent artwork word, bottom-left mono intro, bottom-right visual | Giant headline with SVG brush-stroke word `"DAILY"` drawing itself in, mono intro bottom-left, scroll cue sheen, gently drifting live PlanX Today-card preview bottom-right |
| 3 | `drag-gallery` | Full-bleed horizontal inertia gallery, tall cards, mono captions, `DRAG` cursor | Real rendered PlanX mockup cards (`DSA 90 DAYS`, `WEB DEV`, `EXAM PREP`, `PLACEMENT`) with velocity drag + keyboard arrows |
| 4 | `studio-section` + `proof-section` | Huge centered statement + 3–4 column minimal facts row + logo tile strip | Scroll-scrubbed word-fade statement with animated underline, true product facts row (`90-DAY`, `4 TOOLS`, `0 PAID VOICE`, `IST`), infinite marquee of bordered topic tiles |
| 5 | `chapter-section` + `featured-work` | Bold chapter title + `[ FEATURED PLANS ]` rows with title/tagline/`VIEW PLAN` + horizontal strip | 3 featured plan rows (`DSA 90 DAYS`, `WEB DEV SPRINT`, `EXAM PREP`) with scroll-scrubbed horizontal mockup tile strips |
| 6 | `services-section` | Sticky/stacked 3-col cards (`440 / 400 / 1fr`) with dark rounded media panel on right | `01 GOAL`, `02 PLAN`, `03 TALK` (animated voice orb answering *"What is my plan for today?"*), `04 TRACK` |
| 7 | `testimonials-section` (dark) | `--scene-dark: 100%` inversion, huge title, large horizontal dark cards (`13.5px` radius) | Honest **FAQ** section in the exact oversized dark-card layout (zero fake testimonials) |
| 8 | `site-footer` | Full-bleed black overlapping (`-24px`), giant CTA, stacked uppercase shifting links, mono legal row, oversized wordmark | `"READY TO START YOUR PLAN?"`, shifting nav links, mono metadata (`ASIA/KOLKATA`, `MOCK DATA`), oversized `PLANX` wordmark |
