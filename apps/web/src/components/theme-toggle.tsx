"use client";

import { Button } from "@planx/ui";
import { Moon, Sun } from "lucide-react";
import { useUIStore } from "@/stores/ui-store";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      className={compact ? "h-8 w-8 px-0" : undefined}
    >
      {theme === "light" ? (
        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {!compact ? <span>{theme === "light" ? "Dark" : "Light"}</span> : null}
    </Button>
  );
}
