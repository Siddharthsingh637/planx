"use client";

import { Card } from "@planx/ui";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  Command,
  Compass,
  FolderKanban,
  LogOut,
  Mic,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { FloatingAssistant } from "@/components/assistant/assistant-floating-panel";
import { CommandPalette } from "@/components/command-palette";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { useAppSnapshot, useSetActivePlan } from "@/hooks/use-planx-data";
import { useSession, useSignOut } from "@/hooks/use-session";
import { DEFAULT_TIMEZONE, formatDisplayDate, getTodayDateString } from "@/lib/date";
import { useUIStore } from "@/stores/ui-store";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: typeof CalendarDays;
  matchPrefix?: string;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Today", shortLabel: "Today", icon: CalendarDays },
  { href: "/plans", label: "My Plans", shortLabel: "Plans", icon: FolderKanban, matchPrefix: "/plans" },
  { href: "/studio", label: "Planner Studio", shortLabel: "Studio", icon: Sparkles },
  { href: "/assistant", label: "Voice Agent", shortLabel: "Voice", icon: Mic },
  { href: "/progress", label: "Progress", shortLabel: "Progress", icon: BarChart3 },
  { href: "/settings", label: "Settings", shortLabel: "Settings", icon: Settings },
];

const MOBILE_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Today", shortLabel: "Today", icon: CalendarDays },
  { href: "/plans", label: "My Plans", shortLabel: "Plans", icon: FolderKanban, matchPrefix: "/plans" },
  { href: "/studio", label: "Planner Studio", shortLabel: "Studio", icon: Sparkles },
  { href: "/assistant", label: "Voice Agent", shortLabel: "Voice", icon: Mic },
  { href: "/progress", label: "Progress", shortLabel: "Stats", icon: BarChart3 },
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function AppShell({
  children,
  showFloatingAssistant = true,
  fullBleed = false,
}: {
  children: ReactNode;
  showFloatingAssistant?: boolean;
  fullBleed?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useUIStore((state) => state.hydrated);
  const session = useSession();
  const isAuthenticated = Boolean(session.data);
  const signOut = useSignOut();
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);
  const sidebarCollapsed = useUIStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUIStore((state) => state.toggleSidebar);
  const setCommandPaletteOpen = useUIStore((state) => state.setCommandPaletteOpen);
  const toggleCommandPalette = useUIStore((state) => state.toggleCommandPalette);
  const openVoiceAgent = useUIStore((state) => state.openVoiceAgent);

  const { data, isLoading: snapshotLoading } = useAppSnapshot();
  const setActivePlan = useSetActivePlan();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  const timezone = data?.user.timezone ?? DEFAULT_TIMEZONE;
  const today = getTodayDateString(timezone);
  const activePlan =
    data?.plans.find((p) => p.id === data.activePlanId) ??
    null;

  // Global keyboard shortcuts: Cmd/Ctrl+K, V, Cmd/Ctrl+Shift+Space
  useEffect(() => {
    if (!isAuthenticated) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleCommandPalette();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.code === "Space") {
        e.preventDefault();
        openVoiceAgent(true);
        return;
      }
      if (
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        e.key.toLowerCase() === "v" &&
        !isTypingTarget(e.target)
      ) {
        e.preventDefault();
        openVoiceAgent(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAuthenticated, openVoiceAgent, toggleCommandPalette]);

  // Close plan switcher on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (!hydrated || session.isPending) {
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
            <h1 className="font-sans text-3xl font-bold uppercase leading-[0.94] tracking-[-0.04em]">
              {session.isError ? "Workspace unavailable" : "Open workspace"}
            </h1>
            <p className="mt-3 text-sm text-[var(--fg-secondary)]">
              {session.isError ? session.error.message : "Sign in to access your study plans."}
            </p>
            <div className="mt-7 flex flex-col gap-2.5">
              {session.isError ? (
                <MagneticButton onClick={() => void session.refetch()} className="h-11 w-full">Retry</MagneticButton>
              ) : (
                <>
                  <Link href="/login" className="rounded-md bg-[var(--fg-primary)] p-3 text-[var(--bg-primary)]">Sign in</Link>
                  <Link href="/signup" className="rounded-md border p-3">Create account</Link>
                </>
              )}
            </div>
          </Card>
        </main>
        <div />
      </div>
    );
  }

  const isNavActive = (item: NavItem) => {
    if (item.href === "/dashboard") return pathname === "/dashboard";
    if (item.matchPrefix === "/plans") {
      return pathname === "/plans" || pathname.startsWith("/plans/") || pathname === "/plan";
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <div className="px-scene flex min-h-screen bg-[var(--bg-primary)] text-[var(--fg-primary)]">
      {/* Persistent Left Sidebar (tablet icon rail, desktop collapsible) */}
      <aside
        aria-label="Primary navigation"
        className={`sticky top-0 hidden h-screen shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 transition-[width] duration-300 ease-[cubic-bezier(0.36,0.33,0,1)] md:flex md:w-[72px] ${
          sidebarCollapsed ? "lg:w-[72px]" : "lg:w-[244px]"
        }`}
      >
        <div className="flex flex-col">
          {/* Brand row */}
          <div className="flex h-[64px] items-center justify-between border-b border-[var(--border-subtle)] px-4">
            <Link
              href="/dashboard"
              aria-label="PlanX dashboard"
              className="inline-flex items-center gap-2.5 rounded-[6px] font-sans text-[18px] font-bold uppercase tracking-[-0.045em] text-[var(--fg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] bg-[var(--fg-primary)] text-[var(--bg-primary)]"
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                  <path
                    d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className={sidebarCollapsed ? "hidden" : "hidden lg:inline"}>PlanX</span>
            </Link>

            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden h-8 w-8 items-center justify-center rounded-[6px] border border-transparent text-[var(--fg-muted)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:text-[var(--fg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] lg:inline-flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Nav Links */}
          <nav className="flex flex-col gap-1 p-3" aria-label="Workspace routes">
            {SIDEBAR_ITEMS.map((item) => {
              const active = isNavActive(item);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  title={item.label}
                  className={`flex items-center gap-3 rounded-[6px] px-3 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] ${
                    active
                      ? "bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                      : "text-[var(--fg-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--fg-primary)]"
                  } justify-center ${sidebarCollapsed ? "lg:justify-center" : "lg:justify-start"}`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className={sidebarCollapsed ? "hidden" : "hidden lg:inline truncate"}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Active Roadmap Quick Link */}
          {activePlan ? (
            <div className={`px-3 pt-2 ${sidebarCollapsed ? "hidden" : "hidden lg:block"}`}>
              <Link
                href={`/plans/${activePlan.id}`}
                className="block rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 transition-colors hover:border-[var(--border-strong)]"
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                  [ ACTIVE ROADMAP ]
                </p>
                <p className="mt-1 truncate text-xs font-semibold">{activePlan.title}</p>
                <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-[var(--accent-blue)]">
                  <Compass className="h-3 w-3" aria-hidden="true" />
                  {activePlan.durationDays} days
                </p>
              </Link>
            </div>
          ) : null}
        </div>

        {/* Footer controls */}
        <div className="border-t border-[var(--border-subtle)] p-3">
          <button
            type="button"
            onClick={() => signOut.mutate(undefined, { onSuccess: () => router.replace("/login") })}
            disabled={signOut.isPending}
            aria-label="Sign out"
            title="Sign out"
            className={`flex w-full items-center gap-3 rounded-[6px] px-3 py-2.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--fg-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--fg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] justify-center ${
              sidebarCollapsed ? "lg:justify-center" : "lg:justify-start"
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className={sidebarCollapsed ? "hidden" : "hidden lg:inline"}>Sign out</span>
          </button>
          {signOut.error ? <p role="alert" className="px-3 text-xs text-[var(--accent-orange)]">{signOut.error.message}</p> : null}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--scene-nav)] px-4 backdrop-blur-[16px] md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Mobile brand mark */}
            <Link
              href="/dashboard"
              aria-label="PlanX home"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] bg-[var(--fg-primary)] text-[var(--bg-primary)] md:hidden"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                <path
                  d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </Link>

            {/* Active Plan Switcher Dropdown */}
            <div ref={switcherRef} className="relative min-w-0">
              <button
                type="button"
                aria-expanded={switcherOpen}
                aria-haspopup="listbox"
                onClick={() => setSwitcherOpen((o) => !o)}
                className="inline-flex h-9 max-w-[190px] items-center gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-left font-mono text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--fg-primary)] hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] sm:max-w-[260px]"
              >
                <span className="truncate">
                  {snapshotLoading ? "Loading…" : (activePlan?.title ?? "No Active Plan")}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />
              </button>

              {switcherOpen ? (
                <div
                  role="listbox"
                  aria-label="Switch active roadmap"
                  className="absolute left-0 mt-2 w-[264px] rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-1.5"
                >
                  <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                    [ SWITCH ROADMAP ]
                  </p>
                  {(data?.plans ?? [])
                    .filter((p) => p.status !== "archived")
                    .map((plan) => {
                      const selected = plan.id === activePlan?.id;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setActivePlan.mutate(plan.id);
                            setSwitcherOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left text-xs transition-colors ${
                            selected
                              ? "bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                              : "hover:bg-[var(--bg-surface)]"
                          }`}
                        >
                          <span className="truncate font-medium">{plan.title}</span>
                          <span className="shrink-0 font-mono text-[10px] opacity-75">
                            {plan.durationDays}D
                          </span>
                        </button>
                      );
                    })}
                  <div className="mt-1 border-t border-[var(--border-subtle)] pt-1">
                    <Link
                      href="/studio"
                      onClick={() => setSwitcherOpen(false)}
                      className="flex items-center gap-2 rounded-[6px] px-2.5 py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-blue)] hover:bg-[var(--bg-surface)]"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Create new roadmap
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Asia/Kolkata date chip */}
            <span className="hidden items-center gap-1.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)] xl:inline-flex">
              {formatDisplayDate(today, { weekday: "short", day: "numeric", month: "short" }, timezone)} · IST
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Command Palette trigger */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open command palette (Cmd+K)"
              className="hidden h-9 items-center gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] sm:inline-flex"
            >
              <Command className="h-3 w-3" aria-hidden="true" />
              <span>K</span>
            </button>

            {/* Global Talk to PlanX trigger pill */}
            <MagneticButton
              onClick={() => openVoiceAgent(true)}
              aria-label="Talk to PlanX voice agent (Shortcut V)"
              className="h-9 rounded-full bg-[var(--fg-primary)] px-3.5 text-[11px] text-[var(--bg-primary)]"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[var(--accent-blue)]"
              />
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Talk to PlanX</span>
            </MagneticButton>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="px-btn inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className={`min-w-0 flex-1 ${fullBleed ? "" : "py-8 pb-28 md:py-10 md:pb-16"}`}>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (390px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--border-subtle)] bg-[var(--bg-primary)]/95 px-1.5 py-1.5 backdrop-blur-[16px] md:hidden"
      >
        {MOBILE_ITEMS.map((item) => {
          const active = isNavActive(item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 rounded-[6px] py-2 font-mono text-[9px] font-medium uppercase tracking-[0.06em] ${
                active
                  ? "bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                  : "text-[var(--fg-muted)]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>

      <CommandPalette />
      {showFloatingAssistant ? <FloatingAssistant /> : null}
    </div>
  );
}
