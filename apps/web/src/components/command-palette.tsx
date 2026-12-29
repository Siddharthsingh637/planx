"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  CalendarDays,
  Compass,
  FolderKanban,
  MessageCircle,
  Mic,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAppSnapshot, useSetActivePlan } from "@/hooks/use-planx-data";
import { useUIStore } from "@/stores/ui-store";

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  meta: string;
  icon: typeof CalendarDays;
  onSelect: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const open = useUIStore((s) => s.commandPaletteOpen);
  const setOpen = useUIStore((s) => s.setCommandPaletteOpen);
  const openVoiceAgent = useUIStore((s) => s.openVoiceAgent);
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);

  const { data } = useAppSnapshot();
  const setActivePlan = useSetActivePlan();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const closeAndRun = (fn: () => void) => () => {
      setOpen(false);
      fn();
    };

    const actions: PaletteItem[] = [
      {
        id: "act-voice",
        group: "ACTIONS",
        label: "Voice assistant",
        meta: "VOICE · V",
        icon: Mic,
        onSelect: closeAndRun(() => openVoiceAgent()),
      },
      {
        id: "act-studio",
        group: "ACTIONS",
        label: "New N-Day Roadmap",
        meta: "STUDIO",
        icon: Sparkles,
        onSelect: closeAndRun(() => router.push("/studio")),
      },
      {
        id: "act-theme",
        group: "ACTIONS",
        label: `Switch to ${theme === "light" ? "Dark" : "Light"} Theme`,
        meta: "APPEARANCE",
        icon: theme === "light" ? Moon : Sun,
        onSelect: closeAndRun(() => toggleTheme()),
      },
    ];

    const nav: PaletteItem[] = [
      { id: "nav-today", group: "NAVIGATE", label: "Today", meta: "/dashboard", icon: CalendarDays, onSelect: closeAndRun(() => router.push("/dashboard")) },
      { id: "nav-plans", group: "NAVIGATE", label: "My Plans", meta: "/plans", icon: FolderKanban, onSelect: closeAndRun(() => router.push("/plans")) },
      { id: "nav-roadmap", group: "NAVIGATE", label: "Active Roadmap", meta: "/plan", icon: Compass, onSelect: closeAndRun(() => router.push("/plan")) },
      { id: "nav-studio", group: "NAVIGATE", label: "Planner Studio", meta: "/studio", icon: Sparkles, onSelect: closeAndRun(() => router.push("/studio")) },
      { id: "nav-chat", group: "NAVIGATE", label: "Chat", meta: "/assistant", icon: MessageCircle, onSelect: closeAndRun(() => router.push("/assistant")) },
      { id: "nav-progress", group: "NAVIGATE", label: "Progress & Analytics", meta: "/progress", icon: BarChart3, onSelect: closeAndRun(() => router.push("/progress")) },
      { id: "nav-settings", group: "NAVIGATE", label: "Settings", meta: "/settings", icon: Settings, onSelect: closeAndRun(() => router.push("/settings")) },
    ];

    const plans: PaletteItem[] = (data?.plans ?? [])
      .filter((p) => p.status !== "archived")
      .map((plan) => ({
        id: `plan-${plan.id}`,
        group: "ROADMAPS",
        label: plan.title,
        meta: `${plan.durationDays}D · ${plan.status.toUpperCase()}`,
        icon: Compass,
        onSelect: closeAndRun(() => {
          setActivePlan.mutate(plan.id);
          router.push(`/plans/${plan.id}`);
        }),
      }));

    return [...actions, ...nav, ...plans];
  }, [data?.plans, openVoiceAgent, router, setActivePlan, setOpen, theme, toggleTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0,
      );
    } else if (e.key === "Enter" && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].onSelect();
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.18 }}
                className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[4px]"
              />
            </Dialog.Overlay>
            <Dialog.Content
              asChild
              onKeyDown={handleKeyDown}
              aria-label="Command palette"
            >
              <motion.div
                initial={reduced ? false : { opacity: 0, scale: 0.97, y: -12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, scale: 0.97, y: -10 }}
                transition={{ duration: reduced ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="fixed top-[14vh] left-1/2 z-50 w-[calc(100%-24px)] max-w-[580px] -translate-x-1/2 overflow-hidden rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-primary)]"
              >
                <Dialog.Title className="sr-only">PlanX Command Palette</Dialog.Title>
                <Dialog.Description className="sr-only">
                  Jump to routes, switch roadmaps, launch Planner Studio, or open the voice assistant.
                </Dialog.Description>

                <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
                  <Search className="h-4 w-4 shrink-0 text-[var(--fg-muted)]" aria-hidden="true" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Jump to a plan, view, or action..."
                    aria-label="Search commands"
                    className="w-full bg-transparent text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:outline-none"
                  />
                  <kbd className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
                    ESC
                  </kbd>
                </div>

                <div className="max-h-[52vh] overflow-y-auto p-2" role="listbox">
                  {filtered.length === 0 ? (
                    <p className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                      [ NO MATCHES ]
                    </p>
                  ) : (
                    filtered.map((item, idx) => {
                      const Icon = item.icon;
                      const selected = idx === activeIndex;
                      const prevGroup = idx > 0 ? filtered[idx - 1]?.group : null;
                      return (
                        <div key={item.id}>
                          {prevGroup !== item.group ? (
                            <p className="px-3 pt-3 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                              [ {item.group} ]
                            </p>
                          ) : null}
                          <button
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={item.onSelect}
                            className={`flex w-full items-center justify-between gap-3 rounded-[6px] px-3 py-2.5 text-left transition-colors ${
                              selected
                                ? "bg-[var(--fg-primary)] text-[var(--bg-primary)]"
                                : "text-[var(--fg-primary)] hover:bg-[var(--bg-surface)]"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span className="truncate text-sm font-medium">{item.label}</span>
                            </span>
                            <span
                              className={`shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] ${
                                selected ? "text-[var(--bg-primary)]/75" : "text-[var(--fg-muted)]"
                              }`}
                            >
                              {item.meta}
                            </span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                  <span>↑↓ Navigate · ↵ Run</span>
                  <span>V Voice · ⌘K Palette</span>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}
