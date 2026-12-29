# PlanX — Design Theme

> **Reference status:** Derived from the design specification in the setup brief (light neutral surfaces, five-color accent system, bold tightly tracked uppercase headings, mono uppercase controls, `6px`/`13.5px` radii, and `0.64s cubic-bezier(0.36, 0.33, 0, 1)` motion). Once the verbatim RNGS reference is saved at `docs/reference/design-rngs.md`, reconcile any spacing, type scale, or surface nuance against it without modifying `docs/reference/design-rngs.md`.

## Brand & Asset Rules

- **Fonts:** Haffer is commercial and source font files must **not** be hotlinked. PlanX uses **Geist Sans** (`--font-geist-sans`) for display/body typography and **Geist Mono** (`--font-geist-mono`) for buttons, labels, metadata, and numeric readouts (loaded locally via `next/font/google`).
- **Original assets only:** Do not copy RNGS copy, images, logos, icons, or brand assets. All imagery and voice chrome belong to PlanX.

## Color Tokens

### Light Mode (Default)

| Token | Value | Usage |
| --- | --- | --- |
| `--bg-primary` | `#FFFFFF` | Page canvas background |
| `--bg-surface` | `#F4F4F4` | Cards, panels, grouped containers, assistant drawer |
| `--bg-elevated` | `#FFFFFF` | Nested cards/tiles placed inside `#F4F4F4` surfaces |
| `--fg-primary` | `#000000` | Primary headings, body copy, high-contrast buttons |
| `--fg-secondary` | `#4A4A4A` | Supporting body text |
| `--fg-muted` | `#6E6E6E` | Metadata labels, timestamps (AA contrast on `#FFFFFF`) |
| `--border-subtle` | `rgba(0, 0, 0, 0.12)` | Dividers, card hairlines |
| `--border-strong` | `#000000` | Secondary buttons, active focus/outline anchors |

### Dark Mode (`.dark`)

| Token | Value | Usage |
| --- | --- | --- |
| `--bg-primary` | `#0A0A0A` | Page canvas background |
| `--bg-surface` | `#161616` | Cards, panels, grouped containers |
| `--bg-elevated` | `#1E1E1E` | Nested cards/tiles inside surfaces |
| `--fg-primary` | `#F5F5F5` | Primary headings, body copy |
| `--fg-secondary` | `#B5B5B5` | Supporting body text |
| `--fg-muted` | `#8C8C8C` | Metadata labels, timestamps |
| `--border-subtle` | `rgba(255, 255, 255, 0.14)` | Dividers, card hairlines |
| `--border-strong` | `#F5F5F5` | Secondary buttons, active borders |

### Accent Palette

Accents are reserved for semantic emphasis, voice assistant states, active progress indicators, and category tags — never plastered across large neutral reading surfaces.

| Token | Light | Dark | Recommended Role |
| --- | --- | --- | --- |
| `--accent-blue` | `#1878FF` | `#4092FF` | Primary interactive accent, focus rings, operational status, **listening** state |
| `--accent-purple` | `#BC35FF` | `#C95EFF` | AI / **thinking** state, generated-plan badge |
| `--accent-magenta` | `#FF00FF` | `#FF47FF` | **Speaking** state pulse & high-energy highlight (use sparingly) |
| `--accent-orange` | `#FF4200` | `#FF5E26` | Overdue tasks, destructive warnings, error/unreachable states |
| `--accent-yellow` | `#FFF000` | `#FFF338` | Pending/checking badges, streak/highlight chips (always pair with `#000000` text for contrast!) |

## Typography

| Role | Font | Case & Tracking | Sizing & Line Height |
| --- | --- | --- | --- |
| Display / Hero | Geist Sans (`700`) | `UPPERCASE`, `-0.04em` | `clamp(2.75rem, 6vw, 4.75rem)` / `0.92` |
| Section Heading | Geist Sans (`700`) | `UPPERCASE`, `-0.03em` | `clamp(1.75rem, 3vw, 2.5rem)` / `0.98` |
| Card Title | Geist Sans (`600`) | Sentence case, `-0.015em` | `1.125rem` / `1.25` |
| Body | Geist Sans (`400`) | Sentence case, normal | `0.9375rem–1rem` / `1.55` |
| Buttons | Geist Mono (`500`) | `UPPERCASE`, `+0.08em` | `0.75rem` / `1` |
| Labels / Eyebrows / Badges | Geist Mono (`500`) | `UPPERCASE`, `+0.10em–0.12em` | `0.6875rem–0.75rem` / `1.2` |
| Numbers / Dates / Progress | Geist Mono (`400–500`) | `tabular-nums` | Matches context |

## Radii & Elevation

- **Small radius (`--radius-sm`):** `6px` — buttons (`sm`/`md`), inputs, task tiles, chips, badges.
- **Large radius (`--radius-lg`):** `13.5px` — outer cards, modal/drawer shells, large CTA buttons, voice assistant dock.
- **Elevation:** Flat, architectural hierarchy built from surface stepping (`#FFFFFF` ↔ `#F4F4F4` in light; `#0A0A0A` ↔ `#161616` ↔ `#1E1E1E` in dark) and hairline `1px` borders instead of heavy drop shadows.

## Spacing Scale

Base unit is `4px` (Tailwind default):

- `4px` (`1`): tight icon-to-label micro gaps
- `8px` (`2`): button internal icon gaps, badge padding
- `12px` (`3`): compact list item gaps
- `16px` (`4`): nested tile padding, form field spacing
- `24px` (`6`): card padding (mobile), header/footer vertical padding
- `32px` (`8`): card padding (desktop), section sub-grid gaps
- `40px` (`10`): page horizontal padding (desktop)
- `64px` (`16`): major vertical section spacing

Container max width: `1024px–1200px` for dashboards/today views; `896px` for focused single-column flows.

## Motion

- **Signature curve:** `--ease-planx: cubic-bezier(0.36, 0.33, 0, 1)`
- **Signature duration:** `--duration-planx: 0.64s`
- Use for panel reveals, drawer open/close, button color/transform transitions, and progress bar fills.
- Avoid bouncy spring overshoots or gratuitous loops outside active voice states.

### Reduced Motion Rule (Mandatory)

Every animation and transition must honor `@media (prefers-reduced-motion: reduce)`:
- Global reset in `apps/web/src/app/globals.css` collapses transition/animation durations to `0.01ms` and iteration counts to `1`.
- Component-level spinners/pulses must include Tailwind's `motion-reduce:animate-none` / `motion-reduce:transition-none`.
- State changes must remain unmistakable without motion (via color, border, icon, and text label changes).

## Component Rules

- **Buttons (`@planx/ui`):** Geist Mono uppercase, `+0.08em` tracking, `6px` radius (`sm`/`md`) or `13.5px` (`lg`). Focus ring: `2px` `--accent-blue` with `2px` offset.
- **Cards:** Outer card uses `--bg-surface` + `1px` `--border-subtle` + `13.5px` radius; inner rows/tiles step to `--bg-elevated` + `6px` radius.
- **Badges / Status Pills:** Geist Mono uppercase `11px`, `6px` radius. Yellow (`#FFF000`) backgrounds always use `#000000` foreground.
- **Forms:** Explicit visible labels above inputs (Geist Mono uppercase), clear inline error messages in `--accent-orange`.
- **Today View Task Rows (future feature):** Single scannable line with checkbox, title, mono estimated minutes, and quick reschedule action.

## Voice Assistant UI State Spec

The assistant surfaces a clear state indicator using **color + icon + uppercase mono label** (never color alone):

| State | Visual Indicator | Label | Reduced-Motion Behavior |
| --- | --- | --- | --- |
| `idle` | Solid `--fg-muted` ring or subtle neutral dot; mic icon ready | `READY` | Static indicator |
| `listening` | `--accent-blue` (`#1878FF`) border/ring + gentle radial pulse; active mic icon | `LISTENING` | Solid `--accent-blue` ring + `LISTENING` label, no pulse |
| `thinking` | `--accent-purple` (`#BC35FF`) subtle sweeping ring/progress indicator; spinner or ellipsis icon | `THINKING` | Static `--accent-purple` border + `THINKING` label |
| `speaking` | `--accent-magenta` (`#FF00FF`) / `--accent-blue` dual-tone waveform bars (3–5 bars) | `SPEAKING` | Static filled bars at distinct heights + `SPEAKING` label |

The floating button shows Setup required before naming and the chosen name while waiting. Show microphone status and a turn-off control in the panel. Link to the separate Chat composer for text input.

Use the saved assistant name in spoken command examples. Open the panel for a proposed edit, show each affected task and offer Confirm & Save or Dismiss. Show Awaiting confirmation while listening for a spoken decision.

## N-Day Roadmap & Dashboard Shell Patterns

- **Persistent Shell:** Collapsible left sidebar (`240px` expanded, `72px` collapsed/tablet icon rail), bottom tab bar on mobile (`390px`), and fixed top bar with plan switcher, `Asia/Kolkata` date, global **"Voice assistant"** pill, `⌘K` command palette trigger, and theme toggle.
- **Bracketed Mono Micro-Labels:** Section eyebrows, status tags, and counters use `Geist Mono` uppercase with `[ ... ]` brackets (`[ DAY 23 OF 100 ]`, `[ PHASE 02 · GRAPHS ]`, `[ ASIA/KOLKATA ]`).
- **Floating Glass Pills & Hairlines:** Top bar pills and overlays use `--scene-nav` with `backdrop-filter: blur(16px)` and `1px` `--border-subtle` hairlines. Avoid nested box shadows.
- **Phase Journey Bar:** Horizontal proportional bar spanning all $N$ days ($7 \le N \le 365$) with distinct phase widths, completion fill, and a high-contrast `CURRENT DAY` marker.
- **N-Day Calendar Heatmap:** Crisp `6px` / `4px` rounded square tiles encoding:
  - `done`: `--accent-blue` (`#1878FF` / `#4092FF`)
  - `partial`: `--accent-purple` (`#BC35FF` / `#C95EFF`)
  - `missed`: `--accent-orange` (`#FF4200` / `#FF5E26`)
  - `rest`: hairline dashed tile (`--border-subtle`)
  - `upcoming`: `--bg-elevated` with `--border-subtle`
- **Confirmation Cards (Chat):** Rendered inline with `--accent-yellow` (black text) or `--accent-purple` header badge, structured before/after diff, and explicit `CONFIRM & SAVE` / `DISMISS` mono buttons.
- **GPU-Only Motion Rule:** Animate `transform` and `opacity` (plus SVG `stroke-dashoffset` / `pathLength`) exclusively. Honor `prefers-reduced-motion: reduce` everywhere.

## Accessibility Baseline

- **Contrast:** Maintain WCAG AA (`≥ 4.5:1` for body/mono labels, `≥ 3:1` for large display headings). Avoid placing light text on `#FFF000` or pure `#FF00FF` without verified contrast.
- **Live regions:** Wrap assistant transcripts and status updates in `aria-live="polite"`.
- **Keyboard:** Every interactive control (including mic toggle, theme toggle, reschedule actions) must be keyboard reachable with visible focus rings.
- **Semantic HTML:** Proper heading hierarchy (`h1` once per page), `<button>` for actions, `<dl>`/`<section>` landmarks.
