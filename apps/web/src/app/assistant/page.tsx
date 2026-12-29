"use client";

import { AppShell } from "@/components/app-shell";
import { AssistantConsole } from "@/components/assistant/assistant-console";

export default function AssistantPage() {
  return (
    <AppShell>
      <div className="mx-auto flex h-[calc(100vh-15rem)] max-w-[980px] flex-col px-[var(--nav-edge)] md:h-[calc(100vh-12rem)]">
        <header className="mb-5">
          <h1 className="mt-2 font-sans text-[clamp(34px,5vw,60px)] font-bold uppercase leading-[0.9] tracking-[-0.04em]">
            Chat
          </h1>
        </header>

        <div className="min-h-0 flex-1 overflow-hidden rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
          <AssistantConsole />
        </div>
      </div>
    </AppShell>
  );
}
