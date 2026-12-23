import { Button, Card, Skeleton } from "@planx/ui";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import Link from "next/link";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading workspace">
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-12 w-72" />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Skeleton className="h-24 rounded-[13.5px]" />
        <Skeleton className="h-24 rounded-[13.5px]" />
        <Skeleton className="h-24 rounded-[13.5px]" />
        <Skeleton className="h-24 rounded-[13.5px]" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-20 rounded-[13.5px]" />
        <Skeleton className="h-20 rounded-[13.5px]" />
        <Skeleton className="h-20 rounded-[13.5px]" />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}) {
  return (
    <Card className="flex flex-col items-center px-6 py-12 text-center">
      <span
        aria-hidden="true"
        className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
      >
        <Inbox className="h-5 w-5 text-[var(--fg-secondary)]" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-[var(--fg-secondary)]">{description}</p>
      {actionLabel && actionHref ? (
        <Link href={actionHref} className="mt-6">
          <Button variant="primary" size="md">
            {actionLabel}
          </Button>
        </Link>
      ) : actionLabel && onAction ? (
        <Button variant="primary" size="md" onClick={onAction} className="mt-6">
          {actionLabel}
        </Button>
      ) : null}
    </Card>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card
      role="alert"
      className="flex flex-col items-center border-[var(--accent-orange)]/40 px-6 py-12 text-center"
    >
      <span
        aria-hidden="true"
        className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] bg-[var(--accent-orange)] text-white"
      >
        <AlertCircle className="h-5 w-5" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">Something went wrong</h2>
      <p className="mt-1.5 max-w-md text-sm text-[var(--fg-secondary)]">{message}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-6">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      ) : null}
    </Card>
  );
}
