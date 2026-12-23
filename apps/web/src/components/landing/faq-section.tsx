"use client";

import * as Accordion from "@radix-ui/react-accordion";
import { Plus } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "Is the voice assistant always listening?",
    a: "No. In the web app, PlanX listens only after you click or tap the microphone button. When speech recognition is unsupported or denied by your browser, you can keep using text input seamlessly.",
  },
  {
    q: "Does PlanX use paid voice services?",
    a: "No. MVP voice input and spoken replies use the browser Web Speech API directly, keeping voice free for learners.",
  },
  {
    q: "Where do the DSA topics come from?",
    a: "PlanX maintains its own curated topic catalog. We do not scrape, copy, or mirror Striver/TUF sheets or any paid or copyrighted problem list.",
  },
  {
    q: "Can I use PlanX for goals other than DSA?",
    a: "Yes. You can create plans for web development, exam preparation, certifications, or any custom study goal with your own daily time budget and rest days.",
  },
  {
    q: "How are dates and progress calculated?",
    a: "Dates, task ordering, streaks, and completion percentages are calculated deterministically in code using your chosen timezone (default Asia/Kolkata). The AI only suggests study content and phrasing.",
  },
  {
    q: "What about the desktop agent with \"Hey PlanX\"?",
    a: "The downloadable desktop wrapper is planned as a later phase built around the same web app and assistant tools. It is marked Coming soon and is not part of the MVP.",
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20 md:py-28"
    >
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-10 px-5 md:px-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
            FAQ
          </p>
          <h2 className="mt-3 text-[clamp(2rem,3.6vw,3rem)] font-bold uppercase leading-[0.95] tracking-[-0.035em]">
            Clear answers, no hype
          </h2>
          <p className="mt-4 text-sm leading-[1.6] text-[var(--fg-secondary)]">
            Straightforward details about how PlanX plans, listens, and stays scoped
            to your account.
          </p>
        </div>

        <div className="lg:col-span-8">
          <Accordion.Root type="single" collapsible className="space-y-2.5">
            {FAQ_ITEMS.map((item, idx) => (
              <Accordion.Item
                key={item.q}
                value={`item-${idx}`}
                className="overflow-hidden rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              >
                <Accordion.Header>
                  <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-[var(--fg-primary)] transition-colors hover:bg-[var(--bg-surface)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-blue)] md:px-6 md:py-5 md:text-base">
                    <span>{item.q}</span>
                    <Plus
                      className="h-4 w-4 shrink-0 text-[var(--fg-secondary)] transition-transform duration-[320ms] ease-[cubic-bezier(0.36,0.33,0,1)] group-data-[state=open]:rotate-45 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-5 pb-5 text-sm leading-[1.65] text-[var(--fg-secondary)] md:px-6 md:pb-6">
                  {item.a}
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </div>
      </div>
    </section>
  );
}
