import type {
  InputHTMLAttributes,
  LabelHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "./cn";

export function Label({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "block font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--fg-secondary)]",
        className,
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  type = "text",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] transition-[border-color,background-color] duration-[320ms] ease-[cubic-bezier(0.36,0.33,0,1)] focus-visible:border-[var(--accent-blue)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]/30 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[var(--accent-orange)] motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "flex min-h-[96px] w-full resize-y rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] transition-[border-color,background-color] duration-[320ms] ease-[cubic-bezier(0.36,0.33,0,1)] focus-visible:border-[var(--accent-blue)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]/30 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[var(--accent-orange)] motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}
