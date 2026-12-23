import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[6px] border px-2.5 py-1 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.1em]",
  {
    variants: {
      tone: {
        neutral:
          "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-secondary)]",
        ink: "border-[var(--fg-primary)] bg-[var(--fg-primary)] text-[var(--bg-primary)]",
        blue: "border-transparent bg-[var(--accent-blue)] text-white",
        purple: "border-transparent bg-[var(--accent-purple)] text-white",
        magenta:
          "border-[var(--accent-magenta)] bg-[var(--accent-magenta)]/12 text-[var(--fg-primary)]",
        orange: "border-transparent bg-[var(--accent-orange)] text-white",
        yellow: "border-transparent bg-[var(--accent-yellow)] text-black",
        outline:
          "border-[var(--border-strong)] bg-transparent text-[var(--fg-primary)]",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
