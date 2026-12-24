"use client";

import { Menu, Moon, Sun, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { useUIStore } from "@/stores/ui-store";

const NAV_LINKS = [
  { href: "#gallery", label: "Plans" },
  { href: "#statement", label: "System" },
  { href: "#process", label: "Process" },
  { href: "#faq", label: "FAQ" },
];

export function FloatingPillNav() {
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);

  const [hidden, setHidden] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y > 140 && y > lastY + 8) {
          setHidden(true);
        } else if (y < lastY - 8 || y < 80) {
          setHidden(false);
        }
        lastY = y;
        ticking = false;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Top edge wordmark (left) and CTA (right) */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between transition-transform duration-[420ms] ease-[cubic-bezier(0.36,0.33,0,1)] motion-reduce:transition-none"
        style={{
          padding: "var(--page-padding)",
          transform: hidden && !mobileOpen ? "translateY(-120%)" : "translateY(0)",
        }}
      >
        <Link
          href="/"
          className="pointer-events-auto inline-flex h-[46px] items-center gap-2.5 rounded-[6px] px-2 font-sans text-[19px] font-bold uppercase tracking-[-0.045em] text-[var(--scene-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
          aria-label="PlanX home"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-[5px] bg-[var(--scene-ink)] text-[var(--scene-bg)]"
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
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="px-btn inline-flex h-[46px] w-[46px] items-center justify-center rounded-[6px] border border-[var(--scene-border)] bg-[var(--scene-nav)] text-[var(--scene-ink)] backdrop-blur-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <Link href="/signup" className="hidden sm:inline-flex">
            <MagneticButton className="h-[46px] bg-[var(--scene-ink)] px-5 text-[var(--scene-bg)]">
              Start free
            </MagneticButton>
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-[46px] w-[46px] items-center justify-center rounded-[6px] border border-[var(--scene-border)] bg-[var(--scene-nav)] text-[var(--scene-ink)] backdrop-blur-[16px] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Reference-exact centered floating glass pill nav (desktop) */}
      <nav
        aria-label="Primary"
        className="fixed top-[var(--page-padding)] left-1/2 z-40 hidden h-[46px] -translate-x-1/2 items-center gap-8 rounded-[6px] border border-[var(--scene-border)] bg-[var(--scene-nav)] px-6 backdrop-blur-[16px] transition-[transform,background-color,color] duration-[420ms] ease-[cubic-bezier(0.36,0.33,0,1)] md:flex motion-reduce:transition-none"
        style={{
          transform: hidden
            ? "translate(-50%, -160%)"
            : "translate(-50%, 0)",
        }}
      >
        {NAV_LINKS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="px-link-sweep whitespace-nowrap font-mono text-[12px] font-medium uppercase leading-none tracking-[-0.01em] text-[var(--scene-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] rounded-[3px]"
          >
            {item.label}
          </a>
        ))}
        <Link
          href="/login"
          className="px-link-sweep whitespace-nowrap font-mono text-[12px] font-medium uppercase leading-none tracking-[-0.01em] text-[var(--scene-muted)] hover:text-[var(--scene-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] rounded-[3px]"
        >
          Log in
        </Link>
      </nav>

      {/* Mobile full-width glass sheet */}
      {mobileOpen ? (
        <div className="fixed inset-x-4 top-[84px] z-40 rounded-[13.5px] border border-[var(--scene-border)] bg-[var(--scene-elevated)] p-5 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="border-b border-[var(--scene-border)] pb-3 font-mono text-[13px] font-medium uppercase tracking-[0.04em] text-[var(--scene-ink)]"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="pb-2 font-mono text-[13px] font-medium uppercase tracking-[0.04em] text-[var(--scene-muted)]"
            >
              Log in
            </Link>
          </nav>
          <Link
            href="/signup"
            onClick={() => setMobileOpen(false)}
            className="mt-4 block"
          >
            <MagneticButton className="h-12 w-full bg-[var(--scene-ink)] text-[var(--scene-bg)]">
              Start free
            </MagneticButton>
          </Link>
        </div>
      ) : null}
    </>
  );
}
