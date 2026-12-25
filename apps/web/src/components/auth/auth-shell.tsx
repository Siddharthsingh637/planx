"use client";

import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      <div className="flex flex-col px-5 py-6 md:px-10 md:py-8 lg:col-span-7">
        <div className="flex items-center justify-between">
          <BrandMark />
          <ThemeToggle compact />
        </div>
        <main className="mx-auto my-auto w-full max-w-[440px] py-12">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
            {eyebrow}
          </p>
          <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-[1.6] text-[var(--fg-secondary)]">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </main>
      </div>
      <aside className="hidden items-center border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 lg:col-span-5 lg:flex">
        <div className="w-full max-w-md">
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--fg-muted)]">Your study workspace</p>
          <p className="mt-4 text-4xl font-bold uppercase leading-none tracking-tight">
            Plan what to study. See what you finish.
          </p>
          <div aria-hidden="true" className="mt-8 flex gap-2">
            {["blue", "purple", "magenta", "orange", "yellow"].map((color) => (
              <span key={color} className="h-2 flex-1 rounded-full" style={{ background: `var(--accent-${color})` }} />
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
