"use client";

import { Button, Card, Input, Label } from "@planx/ui";
import * as Switch from "@radix-ui/react-switch";
import { Check } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { DashboardSkeleton, ErrorState } from "@/components/state-views";
import {
  useAppSnapshot,
  useUpdateProfile,
  useUpdateVoiceSettings,
} from "@/hooks/use-planx-data";
import { GeminiSession, voices, type GeminiVoice } from "@/lib/gemini-voice";
import { useSession, useSignOut } from "@/hooks/use-session";
import { useRouter } from "next/navigation";
import { useUIStore } from "@/stores/ui-store";

const TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Singapore",
];

export default function SettingsPage() {
  const { data: session } = useSession();
  const player = useRef<GeminiSession | null>(null);
  const [previewing, setPreviewing] = useState<GeminiVoice | null>(null);
  const [previewError, setPreviewError] = useState("");
  useEffect(() => () => {
    const current = player.current;
    player.current = null;
    current?.close();
  }, [session?.user.id]);

  async function preview(voice: GeminiVoice) {
    player.current?.close();
    player.current = null;
    setPreviewError("");
    if (!session || previewing === voice) { setPreviewing(null); return; }
    const current = new GeminiSession(session.csrf_token, voice);
    player.current = current;
    setPreviewing(voice);
    try {
      await current.speak({ question: "Please play the sample greeting." });
    } catch (error) {
      if (player.current === current) setPreviewError(error instanceof Error ? error.message : "Preview unavailable.");
    } finally {
      current.close();
      if (player.current === current) { player.current = null; setPreviewing(null); }
    }
  }

  const { data, isLoading, isError, refetch } = useAppSnapshot();
  const updateProfile = useUpdateProfile();
  const updateVoice = useUpdateVoiceSettings();
  const signOut = useSignOut();
  const router = useRouter();

  const theme = useUIStore((state) => state.theme);
  const setTheme = useUIStore((state) => state.setTheme);

  const [displayName, setDisplayName] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!data) return;
    setDisplayName(data.user.displayName);
    setTimezone(data.user.timezone);
  }, [data]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    updateProfile.mutate({ displayName: displayName.trim(), timezone }, {
      onSuccess: () => setSavedBanner(true),
    });
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[820px] px-5 py-8 md:px-10 md:py-10">
        <header className="border-b border-[var(--border-subtle)] pb-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
            Preferences
          </p>
          <h1 className="mt-2 text-[clamp(2rem,4vw,3.2rem)] font-bold uppercase leading-[0.94] tracking-[-0.035em]">
            Settings
          </h1>
        </header>

        {isLoading ? (
          <div className="mt-8">
            <DashboardSkeleton />
          </div>
        ) : isError || !data ? (
          <div className="mt-8">
            <ErrorState
              message="Could not load your settings."
              onRetry={() => void refetch()}
            />
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {/* Profile & Timezone */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold">Profile & timezone</h2>
              <p className="mt-1 text-sm text-[var(--fg-secondary)]">
                All dates, Today views, and schedules resolve in this timezone.
              </p>

              <form onSubmit={(e) => void handleSaveProfile(e)} className="mt-5 space-y-4">
                <div>
                  <Label htmlFor="settings-name">Display name</Label>
                  <Input
                    id="settings-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="settings-email">Email</Label>
                  <Input
                    id="settings-email"
                    type="email"
                    value={data.user.email}
                    readOnly
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="settings-tz">Timezone</Label>
                  <select
                    id="settings-tz"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="mt-1.5 flex h-11 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 font-mono text-xs text-[var(--fg-primary)] focus-visible:border-[var(--accent-blue)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]/30"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>

                {updateProfile.error ? <p role="alert" className="text-sm text-[var(--accent-orange)]">{updateProfile.error.message}</p> : null}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button type="submit" variant="primary" size="md" disabled={updateProfile.isPending}>
                    Save profile
                  </Button>
                  {savedBanner ? (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent-blue)]"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Saved
                    </span>
                  ) : null}
                </div>
              </form>
            </Card>

            {/* Appearance */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold">Theme</h2>
              <p className="mt-1 text-sm text-[var(--fg-secondary)]">
                Switch between PlanX light and dark surfaces.
              </p>
              <div className="mt-4 flex gap-2.5">
                {(["light", "dark"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTheme(mode)}
                    aria-pressed={theme === mode}
                    className={`rounded-[6px] border px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                      theme === mode
                        ? "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </Card>

            {/* Voice Settings */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold">Voice assistant</h2>
              <p className="mt-1 text-sm text-[var(--fg-secondary)]">
                Use the floating voice button to name your assistant or manage listening.
              </p>

              <div className="mt-5 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor="tts-switch">Spoken replies (TTS)</Label>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      Speak answers to voice questions aloud.
                    </p>
                  </div>
                  <Switch.Root
                    id="tts-switch"
                    checked={data.voiceSettings.ttsEnabled}
                    onCheckedChange={(checked) =>
                      updateVoice.mutate({ ttsEnabled: checked })
                    }
                    className="relative h-6 w-11 shrink-0 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] transition-colors data-[state=checked]:bg-[var(--accent-blue)] data-[state=checked]:border-[var(--accent-blue)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] focus-visible:ring-offset-2"
                  >
                    <Switch.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-[var(--fg-primary)] transition-transform data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-white motion-reduce:transition-none" />
                  </Switch.Root>
                </div>

                <fieldset>
                  <legend className="font-medium">Gemini voice</legend>
                  <div className="mt-2 divide-y divide-[var(--border-subtle)]">
                    {(Object.keys(voices) as GeminiVoice[]).map(voice => (
                      <div key={voice} className="flex items-center justify-between gap-3 py-2">
                        <label className="flex flex-1 items-center gap-3 py-2">
                          <input type="radio" name="gemini-voice" value={voice}
                            checked={(Object.hasOwn(voices, data.voiceSettings.selectedVoiceName ?? "") ? data.voiceSettings.selectedVoiceName : "Aoede") === voice}
                            disabled={updateVoice.isPending}
                            onChange={() => updateVoice.mutate({ selectedVoiceName: voice })} />
                          <span>{voice} <span className="text-xs text-[var(--fg-muted)]">{voices[voice]}</span></span>
                        </label>
                        <Button variant="secondary" aria-label={previewing === voice ? "Stop preview" : "Preview " + voice}
                          onClick={() => void preview(voice)}>{previewing === voice ? "Stop" : "Preview"}</Button>
                      </div>
                    ))}
                  </div>
                  {previewError && <p role="alert" className="mt-2 text-sm">{previewError}</p>}
                </fieldset>
              </div>
            </Card>

            {updateVoice.error ? <p role="alert" className="text-sm text-[var(--accent-orange)]">{updateVoice.error.message}</p> : null}
            <Card className="p-6">
              <Button variant="secondary" disabled={signOut.isPending} onClick={() => signOut.mutate(undefined, { onSuccess: () => router.replace("/login") })}>
                Sign out
              </Button>
              {signOut.error ? <p role="alert" className="mt-2 text-sm text-[var(--accent-orange)]">{signOut.error.message}</p> : null}
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
