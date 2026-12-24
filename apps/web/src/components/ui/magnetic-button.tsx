"use client";

import { type ButtonHTMLAttributes, useRef } from "react";
import { cn } from "@/lib/utils";

export interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
}

export function MagneticButton({
  className,
  strength = 0.16,
  onPointerMove,
  onPointerLeave,
  children,
  ...props
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);

  const handleMove: MagneticButtonProps["onPointerMove"] = (e) => {
    onPointerMove?.(e);
    if (
      !ref.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !window.matchMedia("(pointer: fine)").matches
    ) {
      return;
    }
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    ref.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(1.055)`;
  };

  const handleLeave: MagneticButtonProps["onPointerLeave"] = (e) => {
    onPointerLeave?.(e);
    if (ref.current) {
      ref.current.style.transform = "";
    }
  };

  return (
    <button
      ref={ref}
      type={props.type ?? "button"}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn(
        "px-btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[6px] font-mono text-[12px] font-medium uppercase leading-none tracking-[0.02em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
