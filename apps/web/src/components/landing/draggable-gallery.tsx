"use client";

import type { AccentTone } from "@planx/types";
import { Badge, Button } from "@planx/ui";
import { ArrowLeft, ArrowRight, GripHorizontal } from "lucide-react";
import { useRef, useState } from "react";
import { SAMPLE_PLANS } from "@/lib/mock/seed";

const ACCENT_HEX: Record<AccentTone, { bar: string; ink: string }> = {
  blue: { bar: "var(--accent-blue)", ink: "#ffffff" },
  purple: { bar: "var(--accent-purple)", ink: "#ffffff" },
  magenta: { bar: "var(--accent-magenta)", ink: "#ffffff" },
  orange: { bar: "var(--accent-orange)", ink: "#ffffff" },
  yellow: { bar: "var(--accent-yellow)", ink: "#000000" },
};

export function DraggableGallerySection() {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef({ active: false, startX: 0, startScroll: 0 });
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (e: PointerEvent) => {
    const el = scrollerRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startScroll: el.scrollLeft,
    };
    setDragging(true);
  };

  const onPointerMove = (e: PointerEvent) => {
    const el = scrollerRef.current;
    if (!el || !dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    el.scrollLeft = dragState.current.startScroll - dx;
  };

  const endDrag = () => {
    dragState.current.active = false;
    setDragging(false);
  };

  const scrollByAmount = (dir: -1 | 1) => {
    scrollerRef.current?.scrollBy({ left: dir * 360, behavior: "smooth" });
  };

  return (
    <section
      id="tracks"
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
              Sample tracks / Drag to explore
            </p>
            <h2 className="mt-3 text-[clamp(2rem,4vw,3.5rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
              Built for real study rhythms
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="mr-2 hidden items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)] sm:inline-flex">
              <GripHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Drag
            </span>
            <Button
              variant="secondary"
              size="sm"
              aria-label="Scroll tracks left"
              onClick={() => scrollByAmount(-1)}
              className="h-9 w-9 px-0"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              aria-label="Scroll tracks right"
              onClick={() => scrollByAmount(1)}
              className="h-9 w-9 px-0"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      <div
        ref={scrollerRef}
        onPointerDown={(e) => onPointerDown(e.nativeEvent)}
        onPointerMove={(e) => onPointerMove(e.nativeEvent)}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        role="region"
        aria-label="Draggable sample plan cards"
        tabIndex={0}
        className={`no-scrollbar mt-10 flex gap-5 overflow-x-auto px-5 pb-4 md:px-10 select-none ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {SAMPLE_PLANS.map((plan) => {
          const style = ACCENT_HEX[plan.accent];
          return (
            <article
              key={plan.id}
              data-reveal="card"
              className="flex w-[300px] shrink-0 flex-col justify-between rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:w-[350px]"
            >
              <div>
                <div
                  className="mb-5 h-2 w-full rounded-[6px]"
                  style={{ backgroundColor: style.bar }}
                  aria-hidden="true"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">{plan.durationLabel}</Badge>
                  <Badge tone="neutral">{plan.dailyCommitmentLabel}</Badge>
                </div>
                <h3 className="mt-4 text-2xl font-bold uppercase leading-[0.98] tracking-[-0.03em]">
                  {plan.title}
                </h3>
                <p className="mt-3 text-sm leading-[1.55] text-[var(--fg-secondary)]">
                  {plan.tagline}
                </p>
              </div>

              <div className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-4">
                {plan.sampleDays.map((d) => (
                  <div
                    key={d.day}
                    className="flex items-center justify-between gap-3 rounded-[6px] bg-[var(--bg-surface)] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                        {d.day}
                      </span>
                      <p className="truncate text-xs font-medium text-[var(--fg-primary)]">
                        {d.focus}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-[var(--fg-secondary)]">
                      {d.minutes}M
                    </span>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
