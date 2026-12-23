"use client";

import type { GoalCategory, SkillLevel } from "@planx/types";
import { Badge, Button, Card, Input, Label, Progress, Textarea } from "@planx/ui";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { useCreateGoal } from "@/hooks/use-planx-data";
import { addDays, DEFAULT_TIMEZONE, formatDisplayDate, getTodayDateString } from "@/lib/date";
import { useUIStore } from "@/stores/ui-store";

const GOAL_TYPES: Array<{
  id: GoalCategory;
  title: string;
  desc: string;
  defaultTitle: string;
  accent: string;
}> = [
  {
    id: "dsa",
    title: "DSA Track",
    desc: "Original topic progression from arrays to graphs and DP.",
    defaultTitle: "DSA 60-Day Track",
    accent: "var(--accent-blue)",
  },
  {
    id: "web-dev",
    title: "Web Dev",
    desc: "HTML, CSS Grid, strict TypeScript, React, and async data.",
    defaultTitle: "Web Dev Sprint",
    accent: "var(--accent-purple)",
  },
  {
    id: "exam-prep",
    title: "Exam Prep",
    desc: "Active recall, worked examples, and timed revision blocks.",
    defaultTitle: "Semester Exam Prep",
    accent: "var(--accent-orange)",
  },
  {
    id: "custom",
    title: "Custom Goal",
    desc: "Any technical or non-technical study roadmap.",
    defaultTitle: "Custom Study Goal",
    accent: "var(--accent-yellow)",
  },
];

const WEEKDAYS = [
  { iso: 1, label: "Mon" },
  { iso: 2, label: "Tue" },
  { iso: 3, label: "Wed" },
  { iso: 4, label: "Thu" },
  { iso: 5, label: "Fri" },
  { iso: 6, label: "Sat" },
  { iso: 7, label: "Sun" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const signInMock = useUIStore((state) => state.signInMock);
  const createGoal = useCreateGoal();

  const [step, setStep] = useState(0);
  const [category, setCategory] = useState<GoalCategory>("dsa");
  const [title, setTitle] = useState("DSA 60-Day Track");
  const [description, setDescription] = useState("");
  const [skillLevel, setSkillLevel] = useState<SkillLevel>("intermediate");
  const [targetDays, setTargetDays] = useState(30);
  const [dailyMinutes, setDailyMinutes] = useState(90);
  const [restWeekdays, setRestWeekdays] = useState<number[]>([7]);
  const [error, setError] = useState<string | null>(null);

  const today = getTodayDateString(DEFAULT_TIMEZONE);
  const estimatedEnd = addDays(today, targetDays);

  const toggleRestDay = (iso: number) => {
    setRestWeekdays((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort(),
    );
  };

  const handleSelectCategory = (item: (typeof GOAL_TYPES)[number]) => {
    setCategory(item.id);
    setTitle(item.defaultTitle);
  };

  const handleNext = () => {
    if (step === 1 && title.trim().length < 3) {
      setError("Give your goal a short title (at least 3 characters).");
      return;
    }
    setError(null);
    setStep((s) => Math.min(3, s + 1));
  };

  const handleGenerate = async () => {
    setError(null);
    try {
      await createGoal.mutateAsync({
        title: title.trim(),
        category,
        description,
        skillLevel,
        targetDays,
        dailyMinutes,
        restWeekdays,
      });
      signInMock();
      router.push("/dashboard");
    } catch {
      setError("Could not generate your mock plan. Please try again.");
    }
  };

  const progress = ((step + 1) / 4) * 100;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <header className="border-b border-[var(--border-subtle)] px-5 py-4 md:px-10">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <BrandMark />
          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)] sm:inline">
              Step {step + 1} of 4
            </span>
            <ThemeToggle compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-12 md:px-10 md:py-16">
        <div className="mb-8">
          <Progress value={progress} label="Onboarding progress" />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.36, 0.33, 0, 1] }}
          >
            {step === 0 ? (
              <section>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  01 / Goal type
                </p>
                <h1 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
                  What are you working toward?
                </h1>
                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {GOAL_TYPES.map((item) => {
                    const selected = category === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectCategory(item)}
                        className={`flex flex-col items-start rounded-[13.5px] border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                          selected
                            ? "border-[var(--border-strong)] bg-[var(--bg-surface)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)]/60"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span
                            aria-hidden="true"
                            className="h-3 w-8 rounded-[4px]"
                            style={{ backgroundColor: item.accent }}
                          />
                          {selected ? (
                            <Check className="h-4 w-4 text-[var(--fg-primary)]" aria-hidden="true" />
                          ) : null}
                        </div>
                        <span className="mt-4 text-lg font-semibold tracking-[-0.015em]">
                          {item.title}
                        </span>
                        <span className="mt-1.5 text-sm leading-[1.55] text-[var(--fg-secondary)]">
                          {item.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {step === 1 ? (
              <section>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  02 / Details & level
                </p>
                <h1 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
                  Name your plan
                </h1>
                <div className="mt-8 space-y-5">
                  <div>
                    <Label htmlFor="goal-title">Goal title</Label>
                    <Input
                      id="goal-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., DSA 90 Days"
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="goal-desc">Short context (optional)</Label>
                    <Textarea
                      id="goal-desc"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Topics you want to emphasize or exams coming up."
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label>Current level</Label>
                    <div className="mt-2 grid grid-cols-3 gap-2.5">
                      {(["beginner", "intermediate", "advanced"] as SkillLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setSkillLevel(lvl)}
                          className={`rounded-[6px] border px-3 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                            skillLevel === lvl
                              ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {step === 2 ? (
              <section>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  03 / Pace & deadline
                </p>
                <h1 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
                  Set a sustainable pace
                </h1>
                <div className="mt-8 space-y-6">
                  <div>
                    <Label>Target duration</Label>
                    <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {[14, 30, 60, 90].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setTargetDays(d)}
                          className={`rounded-[6px] border px-4 py-3 font-mono text-xs font-medium uppercase tracking-[0.08em] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                            targetDays === d
                              ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          {d} days
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label>Hours per day</Label>
                    <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {[
                        { m: 45, l: "45 min" },
                        { m: 60, l: "1 hr" },
                        { m: 90, l: "1.5 hrs" },
                        { m: 120, l: "2 hrs" },
                      ].map((opt) => (
                        <button
                          key={opt.m}
                          type="button"
                          onClick={() => setDailyMinutes(opt.m)}
                          className={`rounded-[6px] border px-4 py-3 font-mono text-xs font-medium uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                            dailyMinutes === opt.m
                              ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          {opt.l}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Card className="p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                      Computed target window ({DEFAULT_TIMEZONE})
                    </p>
                    <p className="mt-1.5 font-mono text-sm">
                      {formatDisplayDate(today, { day: "numeric", month: "short" })} →{" "}
                      {formatDisplayDate(estimatedEnd, { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </Card>
                </div>
              </section>
            ) : null}

            {step === 3 ? (
              <section>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                  04 / Rest days & review
                </p>
                <h1 className="mt-3 text-[clamp(2rem,4vw,3.2rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
                  Ready to generate
                </h1>
                <div className="mt-8 space-y-6">
                  <div>
                    <Label>Rest days (no tasks scheduled)</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {WEEKDAYS.map((day) => {
                        const isRest = restWeekdays.includes(day.iso);
                        return (
                          <button
                            key={day.iso}
                            type="button"
                            onClick={() => toggleRestDay(day.iso)}
                            aria-pressed={isRest}
                            className={`rounded-[6px] border px-3.5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                              isRest
                                ? "border-[var(--accent-yellow)] bg-[var(--accent-yellow)] text-black"
                                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]"
                            }`}
                          >
                            {day.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Card className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-xl font-bold uppercase tracking-[-0.025em]">
                        {title || "Untitled goal"}
                      </h2>
                      <Badge tone="blue">{category}</Badge>
                    </div>
                    <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                          Duration
                        </dt>
                        <dd className="mt-1 font-mono text-sm tabular-nums">{targetDays} days</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                          Daily budget
                        </dt>
                        <dd className="mt-1 font-mono text-sm tabular-nums">{dailyMinutes} min</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                          Level
                        </dt>
                        <dd className="mt-1 font-mono text-sm uppercase">{skillLevel}</dd>
                      </div>
                    </dl>
                    <p className="mt-5 border-t border-[var(--border-subtle)] pt-4 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                      Uses deterministic mock plan generator · Calendar dates assigned in code
                    </p>
                  </Card>
                </div>
              </section>
            ) : null}
          </motion.div>
        </AnimatePresence>

        {error ? (
          <p
            role="alert"
            className="mt-5 font-mono text-xs text-[var(--accent-orange)]"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-10 flex items-center justify-between border-t border-[var(--border-subtle)] pt-6">
          <Button
            variant="ghost"
            size="md"
            onClick={() => (step === 0 ? router.push("/") : setStep((s) => s - 1))}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {step === 0 ? "Cancel" : "Back"}
          </Button>

          {step < 3 ? (
            <Button variant="primary" size="md" onClick={handleNext}>
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              variant="accent"
              size="lg"
              onClick={() => void handleGenerate()}
              disabled={createGoal.isPending}
            >
              {createGoal.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              Generate my plan
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
