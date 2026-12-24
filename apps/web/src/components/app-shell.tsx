"use client";

import { Badge, Card } from "@planx/ui";
import { LogOut, Moon, Plus, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { FloatingAssistant } from "@/components/assistant/assistant-floating-panel";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { useUIStore } from "@/stores/ui-store";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Today" },
  { href: "/plan", label: "Plan" },
  { href: "/assistant", label: "Assistant" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({
  children,
  showFloatingAssistant = true,
}: {
  children: ReactNode;
  showFloatingAssistant?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useUIStore((state) => state.hydrated);
  const isAuthenticated = useUIStore((state) => state.isAuthenticated);
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);
  const signInMock = useUIStore((state) => state.signInMock);
  const signOutMock = useUIStore((state) => state.signOutMock);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] px-[var(--page-padding)] py-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
          [ LOADING WORKSPACE ]
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[var(--bg-primary)] px-[var(--page-padding)] py-8">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="font-sans text-[19px] font-bold uppercase tracking-[-0.045em]"
          >
            PlanX
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="px-btn inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>

        <main className="mx-auto my-auto w-full max-w-md py-12">
          <Card className="p-8 text-center">
            <Badge tone="yellow">MOCKED SESSION</Badge>
            <h1 className="mt-5 font-sans text-3xl font-bold uppercase leading-[0.94] tracking-[-0.04em]">
              Open workspace
            </h1>
            <p className="mt-3 text-sm leading-[1.6] text-[var(--fg-secondary)]">
              App pages sit behind a mocked login. Jump directly into the local demo
              workspace or sign in on the login page.
            </p>
            <div className="mt-7 flex flex-col gap-2.5">
              <MagneticButton
                onClick={() => signInMock()}
                className="h-12 w-full bg-[var(--fg-primary)] text-[var(--bg-primary)]"
              >
                Continue as demo user
              </MagneticButton>
              <Link href="/login">
                <MagneticButton className="h-11 w-full border border-[var(--border-strong)] bg-transparent text-[var(--fg-primary)]">
                  Go to login
                </MagneticButton>
              </Link>
            </div>
          </Card>
        </main>
        <div />
      </div>
    );
  }

  return (
    <div className="px-scene min-h-screen bg-[var(--bg-primary)] text-[var(--fg-primary)]">
      {/* Top edge wordmark (left) and actions (right) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[var(--page-padding)] py-4 md:py-5">
        <Link
          href="/dashboard"
          className="pointer-events-auto inline-flex h-[46px] items-center gap-2.5 rounded-[6px] px-1 font-sans text-[19px] font-bold uppercase tracking-[-0.045em] text-[var(--fg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-[5px] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
              <path
                d="M3 3h6.5a3 3 0 0 1 0 6H3V3Z"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <path
                d="M3 9v4M9.5 9 13 13"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span>PlanX</span>
        </Link>

        <div className="pointer-events-auto flex items-center gap-2">
          <Link href="/onboarding" className="hidden sm:inline-flex">
            <MagneticButton className="h-[42px] border border-[var(--border-subtle)] bg-[var(--scene-nav)] px-3.5 text-[var(--fg-primary)] backdrop-blur-[16px]">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Goal
            </MagneticButton>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="px-btn inline-flex h-[42px] w-[42px] items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--scene-nav)] text-[var(--fg-primary)] backdrop-blur-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              signOutMock();
              router.push("/");
            }}
            aria-label="Sign out"
            className="px-btn inline-flex h-[42px] w-[42px] items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--scene-nav)] text-[var(--fg-primary)] backdrop-blur-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Matching centered floating glass pill nav (desktop) */}
      <nav
        aria-label="Workspace"
        className="fixed top-5 left-1/2 z-40 hidden h-[46px] -translate-x-1/2 items-center gap-7 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--scene-nav)] px-6 backdrop-blur-[16px] md:flex"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`px-link-sweep whitespace-nowrap font-mono text-[12px] font-medium uppercase leading-none tracking-[-0.01em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] rounded-[3px] ${
                active
                  ? "text-[var(--fg-primary)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              {active ? `[ ${item.label} ]` : item.label}
            </Link>
          );
        })}
      </nav>

      {/* Main content */}
      <main className="min-h-screen pt-20 pb-28 md:pt-28 md:pb-16">{children}</main>

      {/* Mobile bottom floating glass nav */}
      <nav
        aria-label="Mobile workspace"
        className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-4 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--scene-nav)] p-1.5 backdrop-blur-[16px] md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center justify-center rounded-[6px] py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] ${
                active
                  ? "bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                  : "text-[var(--fg-muted)]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {showFloatingAssistant ? <FloatingAssistant /> : null}
    </div>
  );
}
