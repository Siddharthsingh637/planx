import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-[6px] bg-[var(--border-subtle)] motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export function Separator({
  className,
  orientation = "horizontal",
  ...props
}: HTMLAttributes<HTMLDivElement> & { orientation?: "horizontal" | "vertical" }) {
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={cn(
        "shrink-0 bg-[var(--border-subtle)]",
        orientation === "horizontal" ? "h-px w-full" : "h-full w-px",
        className,
      )}
      {...props}
    />
  );
}

export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number;
  label?: string;
  barClassName?: string;
}

export function Progress({
  value,
  label,
  className,
  barClassName,
  ...props
}: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progress"}
      className={cn(
        "h-2 w-full overflow-hidden rounded-[6px] bg-[var(--border-subtle)]",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "h-full rounded-[6px] bg-[var(--accent-blue)] transition-[width] duration-[640ms] ease-[cubic-bezier(0.36,0.33,0,1)] motion-reduce:transition-none",
          barClassName,
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
