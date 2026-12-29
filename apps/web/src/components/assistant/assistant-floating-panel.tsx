"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Button, Input, Label } from "@planx/ui";
import { AudioLines, MicOff, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useUpdateVoiceSettings } from "@/hooks/use-planx-data";
import { useSession, type Session } from "@/hooks/use-session";
import { useWakeVoice } from "@/hooks/use-wake-voice";
import { useUIStore } from "@/stores/ui-store";

export function FloatingAssistant() {
  const { data } = useSession();
  return data ? <VoiceDock key={data.user.id} session={data} /> : null;
}

function VoiceDock({ session }: { session: Session }) {
  const open = useUIStore((state) => state.assistantOpen);
  const setOpen = useUIStore((state) => state.setAssistantOpen);
  const save = useUpdateVoiceSettings();
  const name = session.voice_settings.wake_name;
  const [draft, setDraft] = useState(name ?? "");
  const [editing, setEditing] = useState(false);
  const voice = useWakeVoice(session);
  useEffect(() => {
    if (voice.confirmationId || voice.error) {
      setEditing(false);
      setOpen(true);
    }
  }, [voice.confirmationId, voice.error, setOpen]);
  const setup = !name || editing;
  const clean = draft.trim().replace(/\s+/g, " ");
  const valid = clean.length >= 2 && /^[a-z]+( [a-z]+){0,2}$/i.test(clean);
  const label = !name ? "Setup required" : voice.error && !voice.enabled ? "Mic off" :
    voice.status === "Waiting" ? name : voice.status === "Off" ? "Voice off" : voice.status;

  const accent = voice.status === "Thinking" ? "bg-[var(--accent-purple)]" :
    voice.status === "Speaking" ? "bg-[var(--accent-magenta)]" : "bg-[#80baff]";

  return (
    <Dialog.Root open={open} onOpenChange={(next) => {
      setOpen(next);
      if (!next) setEditing(false);
    }}>
      <Dialog.Trigger asChild>
        <button type="button" aria-label={"Voice assistant · " + label}
          className="fixed right-4 bottom-24 z-40 flex h-12 max-w-[48vw] items-center gap-2 rounded-full border border-white/20 bg-[#101010] px-4 text-sm font-medium text-white shadow-lg md:right-6 md:bottom-6">
          {voice.enabled || !name ? <AudioLines className="size-5 shrink-0 text-[#80baff]" /> : <MicOff className="size-4 shrink-0" />}
          <span className="truncate">{label}</span>
          {voice.enabled && <span className={`size-2 shrink-0 rounded-full ${accent}`} />}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed right-3 bottom-3 z-50 max-h-[90dvh] w-[calc(100%-24px)] max-w-[390px] overflow-y-auto rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-6 shadow-xl sm:right-6 sm:bottom-6">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest">
            <AudioLines className="size-5 text-[var(--accent-blue)]" /> Voice assistant
            <Dialog.Close aria-label="Close voice assistant" className="ml-auto rounded-md p-2 hover:bg-[var(--bg-surface)]"><X className="size-4" /></Dialog.Close>
          </div>
          <Dialog.Title className="mt-4 text-3xl font-bold tracking-tight break-words">
            {setup ? name ? "Rename assistant" : "Setup required" : name}
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-sm leading-relaxed text-[var(--fg-secondary)]">
            {setup ? "Choose a name to wake your assistant. It can answer questions about your profile and roadmap." :
              "Say “Hey " + name + ", complete the second task” or “Hey " + name + ", complete both tasks.” You’ll review changes before saving."}
          </Dialog.Description>
          {setup ? (
            <form className="mt-5 space-y-3" onSubmit={(event) => {
              event.preventDefault();
              if (!valid || save.isPending) return;
              save.mutate({ wakeName: clean }, { onSuccess: () => {
                setEditing(false);
                voice.toggle(true);
              } });
            }}>
              <Label htmlFor="wake-name">Assistant name</Label>
              <Input id="wake-name" placeholder="Choose a name" autoComplete="off" maxLength={32}
                value={draft} onChange={(event) => setDraft(event.target.value)} aria-describedby="name-help" />
              <p id="name-help" className="text-xs text-[var(--fg-muted)]">Use 2–32 letters, up to three words.</p>
              <p className="text-sm leading-relaxed">Allow microphone access to listen for the name while PlanX is open. Your browser may process speech online. After the wake name, Gemini receives your question and any roadmap details needed to answer it.</p>
              <Button type="submit" className="w-full" disabled={!valid || save.isPending}>
                {save.isPending ? "Saving…" : "Save and enable microphone"}
              </Button>
              {save.error && <p role="alert">{save.error.message}</p>}
            </form>
          ) : (
            <div className="mt-5 space-y-4">
              <div role="status" className="rounded-lg bg-[var(--bg-surface)] p-4 text-sm">
                <p className="font-mono text-xs uppercase tracking-wide">
                  {voice.status === "Waiting" ? "Mic on · Waiting for " + name : voice.status === "Listening" ? "Listening · Ask your question" : voice.status}
                </p>
                {voice.answer && <p className="mt-3 break-words leading-relaxed">{voice.answer}</p>}
              </div>
              {voice.confirmationId && (
                <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] p-3">
                  <p className="text-sm">Say “yes, save it” or “no, cancel,” or choose below.</p>
                  <div className="flex gap-2">
                    {(["confirmed", "dismissed"] as const).map((decision) => (
                      <Button key={decision} variant={decision === "confirmed" ? "primary" : "secondary"}
                        disabled={voice.saving} onClick={() => {
                          if (voice.confirmationId) void voice.decide(voice.confirmationId, decision);
                        }}>
                        {decision === "confirmed" ? "Confirm & Save" : "Dismiss"}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              {voice.error && <p role="alert" className="text-sm">{voice.error}</p>}
              <Button className="w-full" onClick={() => voice.toggle(!voice.enabled)}>
                {voice.enabled ? "Turn off microphone" : "Enable microphone"}
              </Button>
              <button type="button" className="w-full py-1 text-sm underline underline-offset-4"
                onClick={() => { setDraft(name); setEditing(true); }}>Rename assistant</button>
            </div>
          )}
          <Link href="/assistant" onClick={() => setOpen(false)}
            className="mt-4 block text-center text-sm text-[var(--fg-secondary)] underline underline-offset-4">
            Open text chat
          </Link>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
