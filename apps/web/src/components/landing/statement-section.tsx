export function StatementSection() {
  return (
    <section className="mx-auto max-w-[1280px] px-5 py-24 md:px-10 md:py-36">
      <div className="max-w-5xl" data-reveal="statement">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
          Why PlanX
        </p>
        <h2 className="mt-6 text-[clamp(2rem,4.8vw,4.25rem)] font-bold uppercase leading-[0.98] tracking-[-0.035em] text-[var(--fg-primary)]">
          Most study plans break the first day you miss.{" "}
          <span className="text-[var(--accent-blue)]">PlanX</span> pairs deterministic
          calendars with a voice assistant that adapts your schedule instead of making
          you rebuild it.
        </h2>
      </div>
    </section>
  );
}
