"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { MagneticButton } from "@/components/ui/magnetic-button";

gsap.registerPlugin(ScrollTrigger);

interface FeaturedRow {
  id: string;
  name: string;
  tagline: string;
  href: string;
  accent: string;
  inkOnAccent: string;
  tiles: Array<{ label: string; title: string; mins: string }>;
}

const FEATURED_ROWS: FeaturedRow[] = [
  {
    id: "dsa-90",
    name: "DSA 90 DAYS",
    tagline: "Original curated sequence from linear scans to graphs and DP.",
    href: "/onboarding",
    accent: "#1878FF",
    inkOnAccent: "#FFFFFF",
    tiles: [
      { label: "WEEK 01", title: "Prefix sums & bounds", mins: "45M" },
      { label: "WEEK 02", title: "Two-pointer invariants", mins: "45M" },
      { label: "WEEK 03", title: "Sliding window drills", mins: "60M" },
      { label: "WEEK 04", title: "Binary search predicates", mins: "50M" },
      { label: "WEEK 05", title: "Trees & BFS traversals", mins: "55M" },
    ],
  },
  {
    id: "web-dev",
    name: "WEB DEV SPRINT",
    tagline: "Semantic UI, strict TypeScript, React state, and async APIs.",
    href: "/onboarding",
    accent: "#BC35FF",
    inkOnAccent: "#FFFFFF",
    tiles: [
      { label: "DAY 01", title: "Semantic landmarks", mins: "40M" },
      { label: "DAY 04", title: "Fluid CSS Grid scale", mins: "50M" },
      { label: "DAY 08", title: "Discriminated TS types", mins: "45M" },
      { label: "DAY 14", title: "TanStack Query caching", mins: "55M" },
      { label: "DAY 20", title: "Accessible forms & ARIA", mins: "45M" },
    ],
  },
  {
    id: "exam-prep",
    name: "EXAM PREP",
    tagline: "Active recall passes, worked examples, and timed mock blocks.",
    href: "/onboarding",
    accent: "#FF4200",
    inkOnAccent: "#FFFFFF",
    tiles: [
      { label: "PHASE 01", title: "Syllabus priority map", mins: "45M" },
      { label: "PHASE 02", title: "Blank-sheet recall", mins: "50M" },
      { label: "PHASE 03", title: "Worked proof drills", mins: "60M" },
      { label: "PHASE 04", title: "Timed mini-mock paper", mins: "60M" },
      { label: "PHASE 05", title: "Mistake log review", mins: "40M" },
    ],
  },
];

export function FeaturedPlanStrips() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-strip-track]").forEach((track, idx) => {
        const direction = idx % 2 === 0 ? -1 : 1;
        gsap.fromTo(
          track,
          { x: direction === -1 ? 24 : -120 },
          {
            x: direction === -1 ? -140 : 24,
            ease: "none",
            scrollTrigger: {
              trigger: track,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7,
            },
          },
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="featured-plans-title"
      className="py-[var(--content-section-gap)]"
    >
      <div className="px-[var(--nav-edge)]">
        <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-[var(--scene-muted)]">
          [ FEATURED PLANS ]
        </p>
        <h2
          id="featured-plans-title"
          className="mt-4 max-w-4xl font-sans font-bold uppercase leading-[0.95] tracking-[-0.04em] text-[var(--scene-ink)]"
          style={{ fontSize: "var(--text-statement)" }}
        >
          Blueprints engineered for daily execution.
        </h2>
      </div>

      <div className="mt-14 divide-y divide-[var(--scene-border)] border-y border-[var(--scene-border)] md:mt-20">
        {FEATURED_ROWS.map((row) => (
          <article key={row.id} className="overflow-hidden py-8 md:py-10">
            <div className="flex flex-wrap items-end justify-between gap-4 px-[var(--nav-edge)]">
              <div>
                <h3 className="font-sans text-[clamp(22px,2.2vw,32px)] font-bold uppercase leading-none tracking-[-0.03em] text-[var(--scene-ink)]">
                  {row.name}
                </h3>
                <p className="mt-2 max-w-[48ch] text-sm text-[var(--scene-muted)] md:text-base">
                  {row.tagline}
                </p>
              </div>
              <Link href={row.href}>
                <MagneticButton className="h-10 border border-[var(--scene-ink)] bg-transparent px-4 text-[var(--scene-ink)] hover:bg-[var(--scene-ink)] hover:text-[var(--scene-bg)]">
                  View plan
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </MagneticButton>
              </Link>
            </div>

            <div className="mt-6 overflow-hidden px-[var(--nav-edge)]">
              <div
                data-strip-track
                className="flex gap-3 will-change-transform md:gap-4"
              >
                {row.tiles.map((tile) => (
                  <div
                    key={tile.label}
                    className="flex min-h-[150px] w-[260px] shrink-0 flex-col justify-between rounded-[var(--radius-media)] border border-[var(--scene-border)] bg-[var(--scene-surface)] p-5 sm:w-[310px] md:min-h-[175px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--scene-muted)]">
                        {tile.label}
                      </span>
                      <span
                        className="rounded-[4px] px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums"
                        style={{ backgroundColor: row.accent, color: row.inkOnAccent }}
                      >
                        {tile.mins}
                      </span>
                    </div>
                    <p className="font-sans text-lg font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--scene-ink)]">
                      {tile.title}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
