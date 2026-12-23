import { Badge, Button } from "@planx/ui";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--bg-primary)] px-5 py-8 md:px-10">
      <header className="mx-auto flex w-full max-w-[1280px] items-center justify-between">
        <BrandMark />
        <ThemeToggle compact />
      </header>

      <main className="mx-auto max-w-xl py-20 text-center">
        <Badge tone="orange">404 / Not found</Badge>
        <h1 className="mt-5 text-[clamp(3rem,8vw,6rem)] font-bold uppercase leading-[0.88] tracking-[-0.045em]">
          Off schedule
        </h1>
        <p className="mt-4 text-base text-[var(--fg-secondary)]">
          That page does not exist in PlanX. Head back to the home page or your Today
          view.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/">
            <Button variant="primary" size="lg">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back home
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="secondary" size="lg">
              Today view
            </Button>
          </Link>
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-[1280px] items-center justify-between border-t border-[var(--border-subtle)] pt-6 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
        <span>PlanX</span>
        <Link href="/status" className="hover:text-[var(--fg-primary)]">
          API Status
        </Link>
      </footer>
    </div>
  );
}
