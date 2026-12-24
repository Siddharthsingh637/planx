"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

const FAQ_CARDS = [
  {
    index: "01",
    tag: "VOICE PRIVACY",
    question: "Is the assistant always listening in the background?",
    answer:
      "Never. On the web, PlanX listens only after you explicitly tap the microphone button. If your browser blocks or does not support Web Speech API, you can type seamlessly instead.",
  },
  {
    index: "02",
    tag: "COST MODEL",
    question: "Does PlanX rely on paid voice APIs in MVP?",
    answer:
      "No. Speech-to-text and text-to-speech run through the browser's built-in Web Speech API. The LLM stays backend-only behind a swappable Gemini adapter.",
  },
  {
    index: "03",
    tag: "CURRICULUM",
    question: "Where do the DSA topics come from?",
    answer:
      "PlanX uses its own curated topic catalog. We never scrape, copy, or mirror Striver/TUF sheets or any paid or copyrighted problem lists.",
  },
  {
    index: "04",
    tag: "RELIABILITY",
    question: "How are calendar dates and streaks computed?",
    answer:
      "Dates, task order, streaks, and completion percentages are calculated deterministically in code using your timezone (default Asia/Kolkata). AI only suggests content and phrasing.",
  },
  {
    index: "05",
    tag: "ROADMAP",
    question: "What about the \"Hey PlanX\" desktop agent?",
    answer:
      "Planned as Phase 2: a downloadable Electron wrapper around the same web app and assistant tools, adding optional local wake-word detection. It is not part of MVP.",
  },
];

export function DarkFaqSection({
  onDarkChange,
}: {
  onDarkChange: (dark: boolean) => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!sectionRef.current) return;

    const trigger = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: "top 62%",
      end: "bottom 10%",
      onEnter: () => onDarkChange(true),
      onEnterBack: () => onDarkChange(true),
      onLeaveBack: () => onDarkChange(false),
    });

    return () => {
      trigger.kill();
      onDarkChange(false);
    };
  }, [onDarkChange]);

  return (
    <section
      ref={sectionRef}
      id="faq"
      aria-labelledby="faq-title"
      className="relative z-10 rounded-b-[var(--radius-curve)] px-[var(--nav-edge)] pt-[var(--content-section-gap)] pb-24 md:pb-32"
      style={{
        backgroundColor: "var(--scene-bg)",
        color: "var(--scene-ink)",
        transition:
          "background-color 0.64s cubic-bezier(0.36, 0.33, 0, 1), color 0.64s cubic-bezier(0.36, 0.33, 0, 1)",
      }}
    >
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-[var(--scene-muted)]">
            [ FAQ · HONEST ANSWERS ]
          </p>
          <h2
            id="faq-title"
            className="mt-4 max-w-4xl font-sans font-bold uppercase leading-[0.94] tracking-[-0.04em]"
            style={{ fontSize: "var(--text-statement)" }}
          >
            Built transparently. No hype, no fake stats.
          </h2>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--scene-muted)]">
          [ SCROLL CARDS → ]
        </span>
      </div>

      {/* Big-type oversized cards mirroring reference .testimonial-card rhythm */}
      <div className="no-scrollbar flex gap-4 overflow-x-auto pb-4 md:gap-5">
        {FAQ_CARDS.map((card) => (
          <article
            key={card.index}
            className="flex min-h-[340px] w-[84vw] max-w-[520px] shrink-0 flex-col justify-between rounded-[13.5px] border border-[var(--scene-border)] bg-[var(--scene-surface)] p-7 sm:w-[440px] md:min-h-[420px] md:p-10"
          >
            <div>
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--scene-muted)]">
                <span>[ {card.index} ]</span>
                <span>{card.tag}</span>
              </div>
              <h3 className="mt-8 font-sans text-[clamp(22px,2.1vw,32px)] font-bold leading-[1.08] tracking-[-0.03em] text-[var(--scene-ink)]">
                {card.question}
              </h3>
            </div>

            <p className="mt-10 border-t border-[var(--scene-border)] pt-6 text-[15px] leading-[1.6] text-[var(--scene-muted)] md:text-[16px]">
              {card.answer}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
