import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({
  href = "/",
  inverse = false,
  className,
}: {
  href?: string;
  inverse?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 font-sans text-lg font-bold uppercase tracking-[-0.04em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] focus-visible:ring-offset-2 rounded-[4px]",
        inverse ? "text-[#f5f5f5]" : "text-[var(--fg-primary)]",
        className,
      )}
      aria-label="PlanX home"
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex h-6 w-6 items-center justify-center rounded-[6px]",
          inverse ? "bg-[#f5f5f5] text-[#0a0a0a]" : "bg-[var(--fg-primary)] text-[var(--bg-primary)]",
        )}
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
          <path
            d="M3 3h6.5a3 3 0 0 1 0 6H3V3Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M3 9v4M9.5 9 13 13"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span>PlanX</span>
    </Link>
  );
}
