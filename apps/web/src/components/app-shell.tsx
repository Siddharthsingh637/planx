"use client";

import { Badge, Button, Card } from "@planx/ui";
import {
  CalendarDays,
  CheckSquare,
  LogOut,
  Mic,
  Plus,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { FloatingAssistant } from "@/components/assistant/assistant-floating-panel";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAppSnapshot } from "@/hooks/use-planx-data";
import { DEFAULT_TIMEZONE } from "@/lib/date";
import { useUIStore } from "@/stores/ui-store";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Today", icon: CheckSquare },
  { href: "/plan", label: "Plan", icon: CalendarDays },
  { href: "/assistant", label: "Assistant", icon: Mic },
  { href: "/settings", label: "Settings", icon: Settings },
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
  const signInMock = useUIStore((state) => state.signInMock);
  const signOutMock = useUIStore((state) => state.signOutMock);
  const { data } = useAppSnapshot();

  const timezone = data?.user.timezone ?? DEFAULT_TIMEZONE;

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] px-5 py-8 md:px-10">
        <div className="mx-auto max-w-[1200px] font-mono text-xs uppercase tracking-[0.1em] text-[var(--fg-muted)]">
          Loading workspace…
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[var(--bg-primary)] px-5 py-8 md:px-10">
        <div className="flex items-center justify-between">
          <BrandMark />
          <ThemeToggle compact />
        </div>
        <main className="mx-auto my-auto max-w-md py-12">
          <Card className="p-7 text-center">
            <Badge tone="yellow">Mocked session</Badge>
            <h1 className="mt-4 text-2xl font-bold uppercase tracking-[-0.03em]">
              Sign in to view your workspace
            </h1>
            <p className="mt-2.5 text-sm leading-[1.6] text-[var(--fg-secondary)]">
              App pages sit behind a mocked login. Sign in normally or continue directly
              into the local demo dataset.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Button variant="primary" size="lg" onClick={() => signInMock()}>
                Continue as demo user
              </Button>
              <Link href="/login">
                <Button variant="secondary" size="md" className="w-full">
                  Go to login page
                </Button>
              </Link>
            </div>
          </Card>
        </main>
        <div />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-primary)] md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:flex">
        <div>
          <BrandMark href="/dashboard" />
          <nav aria-label="Workspace" className="mt-8 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-[6px] px-3 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                    active
                      ? "bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                      : "text-[var(--fg-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--fg-primary)]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <Link href="/onboarding" className="mt-6 block">
            <Button variant="secondary" size="sm" className="w-full">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New goal
            </Button>
          </Link>
        </div>

        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="px-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
              Timezone
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[var(--fg-primary)]">{timezone}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <ThemeToggle compact />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                signOutMock();
                router.push("/");
              }}
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/95 px-4 backdrop-blur-md md:hidden">
        <BrandMark href="/dashboard" />
        <div className="flex items-center gap-1.5">
          <Link href="/onboarding">
            <Button variant="secondary" size="sm" className="h-8 px-2.5">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Goal
            </Button>
          </Link>
          <ThemeToggle compact />
        </div>
      </header>

      {/* Main Content */}
      <main className="min-w-0 flex-1 pb-24 md:pb-10">{children}</main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile workspace"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--border-subtle)] bg-[var(--bg-primary)]/95 px-2 py-2 backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-[6px] py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] ${
                active ? "text-[var(--accent-blue)]" : "text-[var(--fg-muted)]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {showFloatingAssistant ? <FloatingAssistant /> : null}
    </div>
  );
}
