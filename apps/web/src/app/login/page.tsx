"use client";

import { Button, Input, Label, Separator } from "@planx/ui";
import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { useUIStore } from "@/stores/ui-store";

export default function LoginPage() {
  const router = useRouter();
  const signInMock = useUIStore((state) => state.signInMock);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const handleOAuth = () => {
    setSubmitting(true);
    setTimeout(() => {
      signInMock();
      router.push("/dashboard");
    }, 320);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim() || !email.includes("@")) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setTimeout(() => {
      signInMock();
      router.push("/dashboard");
    }, 380);
  };

  return (
    <AuthShell
      eyebrow="Account / Log in"
      title="Welcome back"
      subtitle="Continue your study plan, review today's tasks, or talk to PlanX."
    >
      <div className="space-y-3">
        <Button
          variant="secondary"
          size="lg"
          className="w-full justify-center"
          onClick={handleOAuth}
          disabled={submitting}
        >
          Continue with Google (Mock)
        </Button>
      </div>

      <div className="my-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
          Or email
        </span>
        <Separator className="flex-1" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            className="mt-1.5"
          />
          {errors.email ? (
            <p
              id="login-email-error"
              role="alert"
              className="mt-1.5 font-mono text-[11px] text-[var(--accent-orange)]"
            >
              {errors.email}
            </p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="login-password">Password</Label>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "login-password-error" : undefined}
            className="mt-1.5"
          />
          {errors.password ? (
            <p
              id="login-password-error"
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
          Log in
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      <p className="mt-6 text-sm text-[var(--fg-secondary)]">
        New to PlanX?{" "}
        <Link
          href="/signup"
          className="font-medium text-[var(--fg-primary)] underline underline-offset-4 hover:text-[var(--accent-blue)]"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
