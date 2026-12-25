"use client";

import { Button, Input, Label, Separator } from "@planx/ui";
import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { useGoogleSignIn, useSignIn } from "@/hooks/use-session";
import { apiUrl } from "@/lib/api";

export default function SignupPage() {
  const router = useRouter();
  const signIn = useSignIn();
  const google = useGoogleSignIn();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const submitting = signIn.isPending;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; email?: string; password?: string } = {};
    if (name.trim().length < 2) {
      nextErrors.name = "Enter your name (at least 2 characters).";
    }
    if (!email.trim() || !email.includes("@")) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (password.length < 6) {
      nextErrors.password = "Use at least 6 characters.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      await signIn.mutateAsync({ email: email.trim(), password, display_name: name.trim() });
      router.replace("/studio");
    } catch {
      // The form renders the API error.
    }
  };

  return (
    <AuthShell
      eyebrow="Account / Start free"
      title="Create your account"
      subtitle="Set up your first goal and generate a structured day-wise plan in under a minute."
    >
      {google.data?.google ? (
        <>
          <Button
            variant="secondary"
            size="lg"
            className="w-full justify-center"
            onClick={() => window.location.assign(apiUrl("/api/v1/auth/google/start?intent=signup"))}
            disabled={submitting}
          >
            Continue with Google
          </Button>
          <div className="my-6 flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
              Or email
            </span>
            <Separator className="flex-1" />
          </div>
        </>
      ) : null}

      {signIn.error ? (
        <p role="alert" className="mb-4 text-sm text-[var(--accent-orange)]">{signIn.error.message}</p>
      ) : null}
      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <div>
          <Label htmlFor="signup-name">Name</Label>
          <Input
            id="signup-name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "signup-name-error" : undefined}
            className="mt-1.5"
          />
          {errors.name ? (
            <p
              id="signup-name-error"
              role="alert"
              className="mt-1.5 font-mono text-[11px] text-[var(--accent-orange)]"
            >
              {errors.name}
            </p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="signup-email">Email</Label>
          <Input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "signup-email-error" : undefined}
            className="mt-1.5"
          />
          {errors.email ? (
            <p
              id="signup-email-error"
              role="alert"
              className="mt-1.5 font-mono text-[11px] text-[var(--accent-orange)]"
            >
              {errors.email}
            </p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="signup-password">Password</Label>
          <Input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "signup-password-error" : undefined}
            className="mt-1.5"
          />
          {errors.password ? (
            <p
              id="signup-password-error"
              role="alert"
              className="mt-1.5 font-mono text-[11px] text-[var(--accent-orange)]"
            >
              {errors.password}
            </p>
          ) : null}
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : null}
          Create account
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      <p className="mt-6 text-sm text-[var(--fg-secondary)]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-[var(--fg-primary)] underline underline-offset-4 hover:text-[var(--accent-blue)]"
        >
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
