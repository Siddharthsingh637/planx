"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Button, VoiceIndicator } from "@planx/ui";
import { Maximize2, X } from "lucide-react";
import Link from "next/link";
import { AssistantConsole } from "@/components/assistant/assistant-console";
import { useUIStore } from "@/stores/ui-store";

export function FloatingAssistant() {
  const open = useUIStore((state) => state.assistantOpen);
  const setOpen = useUIStore((state) => state.setAssistantOpen);
  const voiceState = useUIStore((state) => state.voiceState);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed right-0 bottom-0 z-50 flex h-[86vh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] sm:right-5 sm:bottom-5 sm:h-[660px] sm:max-h-[calc(100vh-40px)] sm:rounded-[13.5px]">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Dialog.Title className="font-mono text-xs font-medium uppercase tracking-[0.1em]">
                Voice Agent
              </Dialog.Title>
              <VoiceIndicator state={voiceState} compact />
            </div>
            <div className="flex items-center gap-1">
              <Link href="/assistant" onClick={() => setOpen(false)}>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Open full-screen voice agent"
                  className="h-8 w-8 px-0"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Link>
              <Dialog.Close asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Close voice agent"
                  className="h-8 w-8 px-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Dialog.Close>
            </div>
          </div>
          <Dialog.Description className="sr-only">
            Invoke voice or text commands scoped strictly to your plans. Edits require confirmation.
          </Dialog.Description>

          <div className="min-h-0 flex-1">
            <AssistantConsole compact />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
