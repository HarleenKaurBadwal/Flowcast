import type { PlaidStatus } from "../api/client";

function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const then = new Date(iso).getTime();
  const diffMs = Date.now() - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString();
}

interface SyncStatusBadgeProps {
  status: PlaidStatus | null;
  compact?: boolean;
}

export function SyncStatusBadge({ status, compact }: SyncStatusBadgeProps) {
  if (!status?.linked) {
    return <span className="sync-badge sync-badge--idle">Not connected</span>;
  }

  const syncStatus = status.last_sync_status ?? "idle";
  const label =
    syncStatus === "syncing"
      ? "Syncing…"
      : syncStatus === "error"
        ? "Sync failed"
        : syncStatus === "success"
          ? `Synced ${formatRelativeTime(status.last_synced_at)}`
          : "Ready to sync";

  return (
    <span
      className={`sync-badge sync-badge--${syncStatus}`}
      title={status.last_sync_error ?? undefined}
    >
      {compact ? syncStatus : label}
    </span>
  );
}
