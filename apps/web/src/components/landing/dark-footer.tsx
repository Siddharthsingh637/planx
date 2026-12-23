import { Button } from "@planx/ui";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export function DarkFooter() {
  return (
    <footer className="bg-[var(--bg-footer)] text-[var(--fg-inverse)]">
      <div className="mx-auto max-w-[1280px] px-5 pt-20 pb-12 md:px-10 md:pt-28 md:pb-14">
        <div className="border-b border-white/15 pb-16 md:pb-20">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/60">
            Ready when you are
          </p>
          <h2 className="mt-4 max-w-4xl text-[clamp(2.4rem,6vw,5.25rem)] font-bold uppercase leading-[0.9] tracking-[-0.045em] text-white">
            Ready to start your plan?
          </h2>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/signup">
              <Button
                size="lg"
                className="bg-white text-black hover:bg-white/90"
              >
                Start free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/login">
              <Button
                variant="secondary"
                size="lg"
                className="border-white/40 text-white hover:bg-white/10"
              >
                Log in
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <BrandMark inverse />
            <p className="mt-4 max-w-[26ch] text-xs leading-[1.6] text-white/60">
              AI-powered study and goal planner with deterministic scheduling and
              manual-trigger Web Speech voice.
            </p>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50">
              Product
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li><a href="#tracks" className="hover:text-white">Tracks</a></li>
              <li><a href="#how-it-works" className="hover:text-white">How it works</a></li>
              <li><a href="#voice" className="hover:text-white">Voice demo</a></li>
              <li><a href="#features" className="hover:text-white">Features</a></li>
            </ul>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50">
              Workspace
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li><Link href="/dashboard" className="hover:text-white">Today view</Link></li>
              <li><Link href="/plan" className="hover:text-white">Plan calendar</Link></li>
              <li><Link href="/assistant" className="hover:text-white">Assistant</Link></li>
              <li><Link href="/settings" className="hover:text-white">Settings</Link></li>
            </ul>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50">
              System
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li><Link href="/status" className="hover:text-white">API health status</Link></li>
              <li><a href="#faq" className="hover:text-white">FAQ</a></li>
              <li><Link href="/login" className="hover:text-white">Log in</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 font-mono text-[10px] uppercase tracking-[0.1em] text-white/50">
          <span>PlanX · UI Preview (Mock Data)</span>
          <span>Default timezone: Asia/Kolkata</span>
        </div>
      </div>
    </footer>
  );
}
