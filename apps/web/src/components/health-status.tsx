"use client";

import { Button } from "@planx/ui";
import { useQuery } from "@tanstack/react-query";
import { Moon, RefreshCw, Sun } from "lucide-react";
import { apiJson, fetchHealth } from "@/lib/api";
import { useUIStore } from "@/stores/ui-store";

export function HealthStatus() {
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);

  const { data, error, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["health"],
    queryFn: fetchHealth,
  });

  const readiness = useQuery({
    queryKey: ["readiness"],
    queryFn: () => apiJson<{ status: "ready" }>("/ready"),
    retry: false,
  });

  const statusLabel = isLoading || readiness.isLoading
    ? "CHECKING"
    : error
      ? "UNREACHABLE"
      : readiness.isError
        ? "DATABASE UNAVAILABLE"
        : data?.status === "ok"
        ? "OPERATIONAL"
        : "UNKNOWN";

  const statusDotColor = isLoading
    ? "var(--accent-yellow)"
    : error || readiness.isError
      ? "var(--accent-orange)"
      : "var(--accent-blue)";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-between px-6 py-10 md:px-10">
      <header className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-6">
        <span className="font-mono text-xs font-medium uppercase tracking-[0.12em]">
          PLANX / SETUP
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
        >
          {theme === "light" ? (
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {theme === "light" ? "Dark" : "Light"}
        </Button>
      </header>

      <main className="py-16">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--fg-muted)]">
          System health check
        </p>
        <h1 className="mt-4 text-5xl font-bold uppercase leading-[0.92] tracking-[-0.04em] md:text-7xl">
          PlanX API
        </h1>

        <section
          aria-live="polite"
          className="mt-10 rounded-[13.5px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 md:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
            <div className="flex items-center gap-3">
              <span
                className="inline-block h-3 w-3 rounded-full"
                style={{ backgroundColor: statusDotColor }}
                aria-hidden="true"
              />
              <span className="font-mono text-sm font-medium uppercase tracking-[0.08em]">
                {statusLabel}
              </span>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => { void refetch(); void readiness.refetch(); }}
              disabled={isFetching || readiness.isFetching}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetching ? "animate-spin motion-reduce:animate-none" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </div>

          {error || readiness.error ? (
            <p className="mt-6 font-mono text-xs text-[var(--accent-orange)]">
              {error instanceof Error
                ? error.message
                : readiness.error?.message ?? "Could not reach the API server."}
            </p>
          ) : null}

          <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                Service
              </dt>
              <dd className="mt-1 font-mono text-sm">
                {data?.service ?? "—"}
              </dd>
            </div>
            <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                Version
              </dt>
              <dd className="mt-1 font-mono text-sm">
                {data?.version ?? "—"}
              </dd>
            </div>
            <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                Environment
              </dt>
              <dd className="mt-1 font-mono text-sm">
                {data?.environment ?? "—"}
              </dd>
            </div>
            <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                Timezone
              </dt>
              <dd className="mt-1 font-mono text-sm">
                {data?.timezone ?? "—"}
              </dd>
            </div>
          </dl>
        </section>
      </main>

    </div>
  );
}
