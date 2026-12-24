"use client";

import gsap from "gsap";
import { ArrowDownRight, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { MagneticButton } from "@/components/ui/magnetic-button";

function SplitWord({ word }: { word: string }) {
  return (
    <span className="inline-block overflow-hidden align-top py-[0.04em]">
      {word.split("").map((char, idx) => (
        <span
          key={`${word}-${idx}`}
          data-hero-char
          className="inline-block"
        >
          {char}
        </span>
      ))}
    </span>
  );
}

export function HeroCanvas() {
  const rootRef = useRef<HTMLElement | null>(null);
  const brushRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      // Starting states set from JS only — visible if JS fails or reduced motion is on.
      gsap.from("[data-hero-char]", {
        yPercent: 108,
        duration: 0.72,
        stagger: 0.022,
        ease: "power4.out",
        clearProps: "transform",
      });

      gsap.from("[data-hero-meta]", {
        y: 18,
        opacity: 0,
        duration: 0.64,
        stagger: 0.08,
        delay: 0.25,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });

      if (brushRef.current) {
        const len = brushRef.current.getTotalLength();
        gsap.set(brushRef.current, {
          strokeDasharray: len,
          strokeDashoffset: len,
        });
        gsap.to(brushRef.current, {
          strokeDashoffset: 0,
          duration: 0.85,
          delay: 0.42,
          ease: "power3.inOut",
        });
      }
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={rootRef}
      id="top"
      aria-labelledby="hero-title"
      className="relative flex min-h-[100svh] flex-col justify-between px-[var(--page-padding)] pt-28 pb-7 md:pt-32 md:pb-8"
    >
      {/* Top mono marker row */}
      <div
        data-hero-meta
        className="flex flex-wrap items-center justify-between gap-3 pt-4 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--scene-muted)] md:text-[12px]"
      >
        <span>[ AI STUDY &amp; GOAL PLANNER ]</span>
        <span className="hidden sm:inline">[ DEFAULT · ASIA/KOLKATA ]</span>
      </div>

      {/* Giant centered uppercase display headline (exact 127.5px / -0.05em proportion) */}
      <div className="my-auto py-8 md:py-10">
        <h1
          id="hero-title"
          className="isolate mx-auto max-w-[1380px] text-center font-sans text-[clamp(44px,11.8vw,68px)] font-bold uppercase leading-[0.88] tracking-[-0.05em] text-[var(--scene-ink)] sm:text-[min(8.85417vw,15.5svh)] sm:leading-[0.85]"
        >
          <span className="block">
            <SplitWord word="TURN" />{" "}
            <SplitWord word="GOALS" />
          </span>
          <span className="block">
            <SplitWord word="INTO" />{" "}
            <span className="relative inline-block px-[0.06em]">
              <span className="relative z-10">
                <SplitWord word="DAILY" />
              </span>
              {/* Original hand-drawn PlanX SVG brush-stroke marker highlight */}
              <svg
                aria-hidden="true"
                viewBox="0 0 420 52"
                fill="none"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -bottom-[0.06em] left-0 z-0 h-[0.22em] w-full overflow-visible"
              >
                <path
                  ref={brushRef}
                  d="M6 34C74 17 168 10 256 15C318 19 370 13 414 23"
                  stroke="var(--accent-blue)"
                  strokeWidth="22"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </span>
          <span className="block">
            <SplitWord word="PROGRESS" />
          </span>
        </h1>
      </div>

      {/* Bottom band: mono intro left, scroll sheen center, floating drifting plan preview right */}
      <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-12">
        <div data-hero-meta className="md:col-span-4">
          <p className="max-w-[36ch] font-mono text-[12px] uppercase leading-[1.45] tracking-[-0.01em] text-[var(--scene-muted)]">
            Day-wise study plans built by AI, dated in code, updated by voice when you
            tap the mic.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link href="/signup">
              <MagneticButton className="h-10 bg-[var(--scene-ink)] px-4 text-[var(--scene-bg)]">
                Start free
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              </MagneticButton>
            </Link>
            <Link
              href="/dashboard"
              className="px-link-sweep font-mono text-[12px] font-medium uppercase tracking-[0.02em] text-[var(--scene-ink)]"
            >
              Preview app
            </Link>
          </div>
        </div>

        <div
          data-hero-meta
          className="hidden justify-center pb-1 md:col-span-4 md:flex"
        >
          <a
            href="#gallery"
            className="px-scroll-cue font-mono text-[11px] uppercase tracking-[0.12em]"
          >
            [ SCROLL TO EXPLORE ↓ ]
          </a>
        </div>

        <div
          data-hero-meta
          className="md:col-span-4 md:flex md:justify-end"
        >
          <div
            className="w-full max-w-[320px] rounded-[13.5px] border border-[var(--scene-border)] bg-[var(--scene-surface)] p-4 motion-reduce:animate-none"
            style={{ animation: "planx-float 6s ease-in-out infinite" }}
            aria-label="Live preview of a PlanX Today card"
          >
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--scene-muted)]">
              <span>[ TODAY · DAY 04 ]</span>
              <span className="tabular-nums text-[var(--scene-ink)]">1/3 DONE</span>
            </div>
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2.5 rounded-[6px] border border-[var(--scene-border)] bg-[var(--scene-elevated)] px-3 py-2">
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] bg-[var(--accent-blue)] text-white">
                  <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                </span>
                <span className="truncate text-xs text-[var(--scene-muted)] line-through">
                  Sliding window patterns
                </span>
                <span className="ml-auto font-mono text-[10px] tabular-nums text-[var(--scene-muted)]">
                  45m
                </span>
              </div>
              <div className="flex items-center gap-2.5 rounded-[6px] border border-[var(--scene-border)] bg-[var(--scene-elevated)] px-3 py-2">
                <span className="inline-block h-4 w-4 shrink-0 rounded-[4px] border border-[var(--scene-ink)]" />
                <span className="truncate text-xs font-medium text-[var(--scene-ink)]">
                  Binary search answers
                </span>
                <span className="ml-auto font-mono text-[10px] tabular-nums text-[var(--scene-muted)]">
                  45m
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
