import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-mono text-xs font-medium uppercase tracking-[0.08em] transition-[background-color,color,border-color,opacity,transform] duration-[640ms] ease-[cubic-bezier(0.36,0.33,0,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--fg-primary)] text-[var(--bg-primary)] hover:opacity-85",
        secondary:
          "border border-[var(--border-strong)] bg-transparent text-[var(--fg-primary)] hover:bg-[var(--bg-surface)]",
        accent:
          "bg-[var(--accent-blue)] text-white hover:opacity-90",
        ghost:
          "bg-transparent text-[var(--fg-primary)] hover:bg-[var(--bg-surface)]",
      },
      size: {
        sm: "h-8 rounded-[6px] px-3",
        md: "h-10 rounded-[6px] px-4",
        lg: "h-12 rounded-[13.5px] px-6",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
