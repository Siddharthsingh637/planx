"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { MagneticButton } from "@/components/ui/magnetic-button";

const FOOTER_MENU = [
  { href: "#gallery", label: "Plans" },
  { href: "#statement", label: "System" },
  { href: "#process", label: "Process" },
  { href: "#faq", label: "FAQ" },
  { href: "/dashboard", label: "Workspace" },
];

export function OversizedFooter() {
  return (
    <footer
      id="contact"
      className="relative -mt-6 overflow-clip bg-black px-[var(--nav-edge)] pt-20 pb-8 text-white md:pt-28 md:pb-10"
    >
      {/* Top CTA block */}
      <div className="grid grid-cols-1 items-end gap-12 border-b border-white/15 pb-16 lg:grid-cols-12 md:pb-24">
        <div className="lg:col-span-8">
          <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-white/55">
            [ READY WHEN YOU ARE ]
          </p>
          <h2 className="mt-5 font-sans text-[clamp(36px,6.8vw,96px)] font-bold uppercase leading-[0.88] tracking-[-0.045em] text-white">
            Ready to start your plan?
          </h2>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/signup">
              <MagneticButton className="h-12 bg-white px-6 text-black">
                Start free
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </MagneticButton>
            </Link>
            <Link href="/login">
              <MagneticButton className="h-12 border border-white/35 bg-transparent px-6 text-white hover:bg-white/10">
                Log in
              </MagneticButton>
            </Link>
          </div>
        </div>

        {/* Stacked shifting uppercase menu matching reference footer-menu */}
        <nav aria-label="Footer" className="flex flex-col items-start gap-1 lg:col-span-4 lg:items-end">
          {FOOTER_MENU.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="font-sans font-bold uppercase leading-[1.02] tracking-[-0.02em] text-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:translate-x-2 hover:text-[#1878FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-[4px] lg:hover:-translate-x-2 motion-reduce:transition-none"
              style={{ fontSize: "var(--text-footer-menu)" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Mono metadata & legal row */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.06em] text-white/55">
        <div className="flex flex-wrap gap-6">
          <span>UI PREVIEW · MOCK DATA</span>
          <span>DEFAULT TZ: ASIA/KOLKATA</span>
        </div>
        <div className="flex flex-wrap gap-6">
          <Link href="/status" className="hover:text-white">
            [ API STATUS ]
          </Link>
          <Link href="/assistant" className="hover:text-white">
            [ VOICE ASSISTANT ]
          </Link>
          <Link href="/settings" className="hover:text-white">
            [ SETTINGS ]
          </Link>
        </div>
      </div>

      {/* Oversized edge-to-edge PLANX wordmark */}
      <div
        aria-hidden="true"
        className="mt-10 select-none overflow-hidden text-center font-sans text-[23vw] font-bold uppercase leading-[0.76] tracking-[-0.065em] text-white/95 md:mt-14"
      >
        PLANX
      </div>
    </footer>
  );
}
