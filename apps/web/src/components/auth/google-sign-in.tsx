"use client";

import { Button, Separator } from "@planx/ui";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useGoogleSignIn } from "@/hooks/use-session";
import { apiUrl } from "@/lib/api";

function CallbackError() {
  const error = useSearchParams().get("google_error");
  if (!error) return null;
  const message = error === "email_conflict"
    ? "This email already has a PlanX account. Use your original sign-in method."
    : error === "google_sign_in_cancelled"
      ? "Google sign-in was cancelled. You can try again."
      : "Google sign-in could not be completed. Please try again.";
  return <p role="alert" className="mb-3 text-sm text-[var(--accent-orange)]">{message}</p>;
}

export function GoogleSignIn({ intent, disabled }: { intent: "login" | "signup"; disabled: boolean }) {
  const provider = useGoogleSignIn();
  const available = provider.data?.google === true;

  return (
    <>
      <Suspense><CallbackError /></Suspense>
      <Button
        type="button"
        variant="secondary"
        size="lg"
        className="w-full justify-center"
        aria-describedby={available ? undefined : "google-status"}
        disabled={disabled || !available}
        onClick={() => window.location.assign(apiUrl(`/api/v1/auth/google/start?intent=${intent}`))}
      >
        Continue with Google
      </Button>
      {!available && (
        <p id="google-status" role="status" className="mt-2 text-sm text-[var(--fg-secondary)]">
          {provider.isPending ? "Checking Google sign-in availability…" : "Google sign-in is currently unavailable."}
        </p>
      )}
      <div className="my-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">Or email</span>
        <Separator className="flex-1" />
      </div>
    </>
  );
}
