import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export function Card({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-primary)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardTile({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--fg-primary)]",
        className,
      )}
      {...props}
    />
  );
}
