"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

const STATEMENT_PARTS: Array<{ text: string; underline?: boolean }> = [
  { text: "Most" },
  { text: "study" },
  { text: "plans" },
  { text: "collapse" },
  { text: "the" },
  { text: "first" },
  { text: "day" },
  { text: "you" },
  { text: "fall" },
  { text: "behind." },
  { text: "PlanX" },
  { text: "builds" },
  { text: "a" },
  { text: "schedule" },
  { text: "that" },
  { text: "adapts with you.", underline: true },
];

const PRODUCT_FACTS = [
  { target: 4, suffix: "", label: "USER-SCOPED ASSISTANT TOOLS" },
  { target: 0, prefix: "₹", suffix: "", label: "PAID VOICE SERVICES IN MVP" },
  { target: 90, suffix: "D", label: "ORIGINAL DSA TRACK LENGTH" },
  { target: 100, suffix: "%", label: "CODE-ASSIGNED DATES & STREAKS" },
];

export function StatementAndFacts() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const underlineRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      const words = gsap.utils.toArray<HTMLElement>("[data-statement-word]");
      gsap.fromTo(
        words,
        { opacity: 0.2 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-statement-block]",
            start: "top 82%",
            end: "bottom 55%",
            scrub: 0.5,
          },
        },
      );

      if (underlineRef.current) {
        const len = underlineRef.current.getTotalLength();
        gsap.set(underlineRef.current, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(underlineRef.current, {
          strokeDashoffset: 0,
          ease: "power2.out",
          duration: 0.7,
          scrollTrigger: {
            trigger: underlineRef.current,
            start: "top 82%",
            once: true,
          },
        });
      }

      gsap.utils.toArray<HTMLElement>("[data-fact-num]").forEach((el) => {
        const target = Number(el.dataset.target ?? "0");
        const prefix = el.dataset.prefix ?? "";
        const suffix = el.dataset.suffix ?? "";
        if (target === 0) {
          el.textContent = `${prefix}0${suffix}`;
          return;
        }
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration: 1.1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${prefix}${Math.round(obj.val)}${suffix}`;
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="statement"
      className="px-[var(--page-padding)] py-[var(--content-section-gap)]"
    >
      <div className="mx-auto max-w-[1280px]">
        <p className="text-center font-mono text-[12px] uppercase tracking-[0.06em] text-[var(--scene-muted)]">
          [ THE SYSTEM ]
        </p>

        <h2
          data-statement-block
          className="mx-auto mt-7 max-w-[20ch] text-center font-sans font-bold uppercase leading-[0.96] tracking-[-0.04em] text-[var(--scene-ink)] md:max-w-[21ch]"
          style={{ fontSize: "var(--text-statement)" }}
        >
          {STATEMENT_PARTS.map((part, idx) =>
            part.underline ? (
              <span
                key={idx}
                data-statement-word
                className="relative inline-block whitespace-nowrap"
              >
                {part.text}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 360 16"
                  fill="none"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute -bottom-[0.08em] left-0 h-[0.14em] w-full overflow-visible"
                >
                  <path
                    ref={underlineRef}
                    d="M2 10C90 3 230 3 358 10"
                    stroke="var(--accent-blue)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </span>
            ) : (
              <span key={idx} data-statement-word className="inline-block mr-[0.24em]">
                {part.text}
              </span>
            ),
          )}
        </h2>

        {/* Minimal truthful product facts row (no invented stats) */}
        <div className="mx-auto mt-16 grid max-w-[1040px] grid-cols-2 gap-y-10 border-t border-[var(--scene-border)] pt-12 md:mt-24 md:grid-cols-4 md:gap-x-6">
          {PRODUCT_FACTS.map((fact) => (
            <div key={fact.label} className="flex flex-col items-center text-center">
              <span
                data-fact-num
                data-target={fact.target}
                data-prefix={fact.prefix ?? ""}
                data-suffix={fact.suffix}
                className="font-sans text-[clamp(38px,4.5vw,64px)] font-bold leading-none tracking-[-0.04em] tabular-nums text-[var(--scene-ink)]"
              >
                {fact.prefix ?? ""}
                {fact.target}
                {fact.suffix}
              </span>
              <span className="mt-3 max-w-[18ch] font-mono text-[11px] uppercase leading-[1.35] tracking-[0.04em] text-[var(--scene-muted)]">
                {fact.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
