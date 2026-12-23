"use client";

import { AppShell } from "@/components/app-shell";
import { AssistantConsole } from "@/components/assistant/assistant-console";

export default function AssistantPage() {
  return (
    <AppShell showFloatingAssistant={false}>
      <div className="mx-auto flex h-[calc(100vh-3.5rem-4.25rem)] max-w-[960px] flex-col md:h-screen md:px-6 md:py-6">
        <header className="border-b border-[var(--border-subtle)] px-5 pb-4 pt-5 md:border-none md:px-0 md:pt-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
            Text & voice assistant · Mock mode
          </p>
          <h1 className="mt-1.5 text-[clamp(1.75rem,3.5vw,2.75rem)] font-bold uppercase leading-[0.95] tracking-[-0.035em]">
            PlanX Assistant
          </h1>
        </header>

        <div className="min-h-0 flex-1 overflow-hidden border-[var(--border-subtle)] bg-[var(--bg-primary)] md:rounded-[13.5px] md:border">
          <AssistantConsole />
        </div>
      </div>
    </AppShell>
  );
}
