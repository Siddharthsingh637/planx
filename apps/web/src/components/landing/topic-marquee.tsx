const TOPICS = [
  "ARRAYS",
  "TWO POINTERS",
  "SLIDING WINDOW",
  "BINARY SEARCH",
  "RECURSION",
  "TREES",
  "GRAPHS",
  "DYNAMIC PROGRAMMING",
  "SYSTEM DESIGN",
  "REACT",
  "TYPESCRIPT",
  "SQL INDEXING",
  "OPERATING SYSTEMS",
  "NETWORKING",
];

export function TopicMarquee() {
  const repeated = [...TOPICS, ...TOPICS];
  return (
    <section
      aria-label="Study topics covered"
      className="px-marquee-shell overflow-hidden border-y border-[var(--scene-border)] py-5"
    >
      <div className="px-marquee-track gap-3">
        {repeated.map((topic, idx) => (
          <span
            key={`${topic}-${idx}`}
            aria-hidden={idx >= TOPICS.length}
            className="inline-flex h-12 shrink-0 items-center rounded-[6px] border border-[var(--scene-border)] bg-[var(--scene-surface)] px-5 font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-[var(--scene-ink)]"
          >
            {topic}
          </span>
        ))}
      </div>
    </section>
  );
}
