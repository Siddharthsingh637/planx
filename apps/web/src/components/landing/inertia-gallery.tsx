"use client";

import { Check, Clock } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface GalleryMockCard {
  index: string;
  title: string;
  meta: string;
  accent: string;
  inkOnAccent: string;
  eyebrow: string;
  headline: string;
  rows: Array<{ label: string; time: string; done?: boolean }>;
  progress: number;
}

const GALLERY_CARDS: GalleryMockCard[] = [
  {
    index: "01",
    title: "DSA 90 DAYS",
    meta: "ARRAYS → GRAPHS → DP · 90M/DAY",
    accent: "#1878FF",
    inkOnAccent: "#FFFFFF",
    eyebrow: "TRACK / DAY 04 OF 90",
    headline: "Sliding Window",
    rows: [
      { label: "Prefix sums & bounds", time: "45M", done: true },
      { label: "Two-pointer invariants", time: "45M", done: true },
      { label: "Variable window drill", time: "60M" },
      { label: "Dry-run edge cases", time: "30M" },
    ],
    progress: 38,
  },
  {
    index: "02",
    title: "WEB DEV SPRINT",
    meta: "TS · REACT · API · 75M/DAY",
    accent: "#BC35FF",
    inkOnAccent: "#FFFFFF",
    eyebrow: "TRACK / DAY 12 OF 45",
    headline: "Async State",
    rows: [
      { label: "Semantic grid layout", time: "40M", done: true },
      { label: "Discriminated TS unions", time: "45M", done: true },
      { label: "Query cache invalidation", time: "50M" },
      { label: "Accessible error states", time: "35M" },
    ],
    progress: 54,
  },
  {
    index: "03",
    title: "EXAM PREP",
    meta: "RECALL · MOCKS · 120M/DAY",
    accent: "#FF4200",
    inkOnAccent: "#FFFFFF",
    eyebrow: "TRACK / DAY 09 OF 30",
    headline: "Active Recall",
    rows: [
      { label: "Syllabus priority map", time: "45M", done: true },
      { label: "Blank-sheet definitions", time: "50M", done: true },
      { label: "Timed 45-min mini mock", time: "60M" },
      { label: "Mistake log synthesis", time: "30M" },
    ],
    progress: 62,
  },
  {
    index: "04",
    title: "PLACEMENT PREP",
    meta: "DSA · CORE CS · 120M/DAY",
    accent: "#FFF000",
    inkOnAccent: "#000000",
    eyebrow: "TRACK / DAY 21 OF 60",
    headline: "Core CS + DSA",
    rows: [
      { label: "OS scheduling basics", time: "40M", done: true },
      { label: "SQL indexing drills", time: "45M", done: true },
      { label: "Tree BFS/DFS review", time: "55M" },
      { label: "Verbal walkthrough", time: "25M" },
    ],
    progress: 48,
  },
  {
    index: "05",
    title: "SYSTEM DESIGN",
    meta: "CACHING · QUEUES · 60M/DAY",
    accent: "#FF00FF",
    inkOnAccent: "#FFFFFF",
    eyebrow: "TRACK / DAY 06 OF 28",
    headline: "Rate Limiters",
    rows: [
      { label: "Latency budget math", time: "30M", done: true },
      { label: "Sliding window counter", time: "45M" },
      { label: "Read-through cache notes", time: "40M" },
      { label: "Trade-off summary", time: "25M" },
    ],
    progress: 26,
  },
];

export function InertiaGallery() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);

  const physics = useRef({
    dragging: false,
    startX: 0,
    x: 0,
    lastX: 0,
    velocity: 0,
    rafId: 0,
  });

  const [cursorVisible, setCursorVisible] = useState(false);

  const clampX = (val: number): number => {
    const vp = viewportRef.current;
    const tr = trackRef.current;
    if (!vp || !tr) return val;
    const maxOffset = Math.min(0, vp.clientWidth - tr.scrollWidth - 20);
    return Math.max(maxOffset, Math.min(0, val));
  };

  const applyTransform = () => {
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${physics.current.x}px, 0, 0)`;
    }
  };

  const startCoast = () => {
    cancelAnimationFrame(physics.current.rafId);
    const step = () => {
      if (physics.current.dragging) return;
      physics.current.velocity *= 0.92;
      if (Math.abs(physics.current.velocity) < 0.15) {
        physics.current.velocity = 0;
        return;
      }
      const next = clampX(physics.current.x + physics.current.velocity);
      if (next !== physics.current.x + physics.current.velocity) {
        physics.current.velocity *= -0.25;
      }
      physics.current.x = next;
      applyTransform();
      physics.current.rafId = requestAnimationFrame(step);
    };
    physics.current.rafId = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => cancelAnimationFrame(physics.current.rafId);
  }, []);

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    cancelAnimationFrame(physics.current.rafId);
    physics.current.dragging = true;
    physics.current.startX = e.clientX - physics.current.x;
    physics.current.lastX = e.clientX;
    physics.current.velocity = 0;
    viewportRef.current?.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (cursorRef.current) {
      cursorRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
    }
    if (!physics.current.dragging) return;
    const dx = e.clientX - physics.current.lastX;
    physics.current.lastX = e.clientX;
    physics.current.velocity = dx * 0.95;
    physics.current.x = clampX(e.clientX - physics.current.startX);
    applyTransform();
  };

  const onPointerUp = () => {
    if (!physics.current.dragging) return;
    physics.current.dragging = false;
    startCoast();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      physics.current.x = clampX(physics.current.x - 360);
      applyTransform();
    } else if (e.key === "ArrowLeft") {
      physics.current.x = clampX(physics.current.x + 360);
      applyTransform();
    }
  };

  return (
    <section
      id="gallery"
      aria-label="Selected study plans. Drag to explore or use arrow keys."
      className="relative overflow-hidden py-10 md:py-16"
    >
      {/* Desktop custom DRAG cursor */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-50 hidden h-20 w-20 items-center justify-center rounded-full bg-[var(--scene-ink)] font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--scene-bg)] transition-opacity duration-200 md:flex ${
          cursorVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        DRAG
      </div>

      <div
        ref={viewportRef}
        tabIndex={0}
        onPointerEnter={() => setCursorVisible(true)}
        onPointerLeave={() => {
          setCursorVisible(false);
          onPointerUp();
        }}
        onPointerDown={(e) => onPointerDown(e.nativeEvent)}
        onPointerMove={(e) => onPointerMove(e.nativeEvent)}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(e) => onKeyDown(e.nativeEvent)}
        className="w-full cursor-grab select-none touch-pan-y px-[var(--nav-edge)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] active:cursor-grabbing md:cursor-none"
      >
        <div
          ref={trackRef}
          className="flex gap-4 will-change-transform md:gap-5"
        >
          {GALLERY_CARDS.map((card) => (
            <figure
              key={card.index}
              className="w-[82vw] shrink-0 sm:w-[440px] lg:w-[500px]"
            >
              <div
                className="flex aspect-[4/4.3] flex-col justify-between overflow-hidden rounded-[var(--radius-media)] border border-[var(--scene-border)] bg-[var(--scene-surface)] p-6 md:p-8"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--scene-muted)]">
                      [ {card.eyebrow} ]
                    </p>
                    <h3 className="mt-3 font-sans text-3xl font-bold uppercase leading-[0.92] tracking-[-0.04em] text-[var(--scene-ink)] md:text-4xl">
                      {card.headline}
                    </h3>
                  </div>
                  <span
                    className="rounded-[6px] px-2.5 py-1 font-mono text-[11px] font-medium uppercase tabular-nums"
                    style={{ backgroundColor: card.accent, color: card.inkOnAccent }}
                  >
                    {card.progress}%
                  </span>
                </div>

                {/* Real rendered PlanX UI mockup rows */}
                <div className="space-y-2">
                  {card.rows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 rounded-[6px] border border-[var(--scene-border)] bg-[var(--scene-elevated)] px-3.5 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border"
                          style={{
                            backgroundColor: row.done ? card.accent : "transparent",
                            borderColor: row.done ? card.accent : "var(--scene-border)",
                            color: card.inkOnAccent,
                          }}
                        >
                          {row.done ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : null}
                        </span>
                        <span
                          className={`truncate text-sm ${
                            row.done
                              ? "text-[var(--scene-muted)] line-through"
                              : "font-medium text-[var(--scene-ink)]"
                          }`}
                        >
                          {row.label}
                        </span>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums text-[var(--scene-muted)]">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {row.time}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--scene-border)]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${card.progress}%`, backgroundColor: card.accent }}
                  />
                </div>
              </div>

              <figcaption className="mt-3 flex items-baseline justify-between gap-3 px-0.5 font-mono text-[12px] uppercase tracking-[-0.01em]">
                <span className="font-medium text-[var(--scene-ink)]">
                  [ {card.index} ] {card.title}
                </span>
                <span className="truncate text-[var(--scene-muted)]">{card.meta}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
