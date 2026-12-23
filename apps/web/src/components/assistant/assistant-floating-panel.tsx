"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Button, VoiceIndicator } from "@planx/ui";
import { Maximize2, Mic, X } from "lucide-react";
import Link from "next/link";
import { AssistantConsole } from "@/components/assistant/assistant-console";
import { useUIStore } from "@/stores/ui-store";

export function FloatingAssistant() {
  const open = useUIStore((state) => state.assistantOpen);
  const setOpen = useUIStore((state) => state.setAssistantOpen);
  const voiceState = useUIStore((state) => state.voiceState);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open PlanX voice assistant"
          className="fixed right-4 bottom-20 z-40 inline-flex h-12 items-center gap-2.5 rounded-[13.5px] border border-[var(--border-strong)] bg-[var(--fg-primary)] px-4 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--bg-primary)] transition-transform duration-[320ms] ease-[cubic-bezier(0.36,0.33,0,1)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] focus-visible:ring-offset-2 motion-reduce:transition-none md:right-7 md:bottom-7"
        >
          <Mic className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Assistant</span>
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed right-0 bottom-0 z-50 flex h-[86vh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] sm:right-5 sm:bottom-5 sm:h-[640px] sm:max-h-[calc(100vh-40px)] sm:rounded-[13.5px]">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Dialog.Title className="font-mono text-xs font-medium uppercase tracking-[0.1em]">
                PlanX Assistant
              </Dialog.Title>
              <VoiceIndicator state={voiceState} compact />
            </div>
            <div className="flex items-center gap-1">
              <Link href="/assistant" onClick={() => setOpen(false)}>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Open full-screen assistant"
                  className="h-8 w-8 px-0"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Link>
              <Dialog.Close asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Close assistant panel"
                  className="h-8 w-8 px-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Dialog.Close>
            </div>
          </div>
          <Dialog.Description className="sr-only">
            Talk or type to view today&apos;s plan, mark tasks complete, or reschedule.
          </Dialog.Description>

          <div className="min-h-0 flex-1">
            <AssistantConsole compact />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
