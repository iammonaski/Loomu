"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowCounterClockwise,
  CircleNotch,
  Clock,
  FileText,
  Info,
  Trash,
} from "@phosphor-icons/react/dist/ssr";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useTRPC } from "@/client/trpc";
import { useOnlineStatus } from "@/client/use-online-status";
import { WorkspaceSidebarTrigger } from "@/components/layout/workspace-frame";
import { ConnectionPill } from "@/components/presence/connection-pill";
import { useWorkspacePresence } from "@/components/presence/workspace-presence";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmPopover } from "@/components/ui/confirm-popover";
import { Skeleton } from "@/components/ui/skeleton";
import { deriveConnectionPill } from "@/domain/connection";
import {
  getPurgeAt,
  trashCountdown,
  trashCountdownLabel,
  trashCountdownUrgency,
  TRASH_RETENTION_DAYS,
  type TrashUrgency,
} from "@/domain/trash";
import { cn } from "@/lib/utils";

const URGENCY_BADGE: Record<TrashUrgency, string> = {
  calm: "border-border bg-muted/60 text-muted-foreground",
  warning: "border-warning/30 bg-warning/10 text-warning",
  urgent: "border-destructive/30 bg-destructive/10 text-destructive",
  due: "border-destructive/30 bg-destructive/10 text-destructive",
};

function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function CountdownBadge({ deletedAt, now }: { deletedAt: string; now: Date }) {
  const deleted = useMemo(() => new Date(deletedAt), [deletedAt]);
  const countdown = trashCountdown(deleted, now);
  const urgency = trashCountdownUrgency(deleted, now);
  const purgeAt = getPurgeAt(deleted);
  const label = trashCountdownLabel(countdown);
  const title = `Permanently deleted on ${format(purgeAt, "MMM d, yyyy 'at' h:mm a")}`;

  return (
    <Badge
      variant="outline"
      title={title}
      className={cn(
        "h-6 gap-1.5 px-2.5 text-xs font-medium tabular-nums",
        URGENCY_BADGE[urgency]
      )}
    >
      <Clock className="size-3.5" aria-hidden="true" />
      {label}
    </Badge>
  );
}

function TrashLoading() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 py-10 sm:px-10 sm:py-14">
      <div className="space-y-2">
        <Skeleton className="h-7 w-28 rounded-xl" />
        <Skeleton className="h-4 w-full max-w-md rounded-xl" />
      </div>
      <div className="space-y-2" aria-hidden="true">
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-20 rounded-2xl" />
      </div>
    </div>
  );
}

interface TrashTarget {
  id: string;
  title: string;
  descendantCount: number;
}

export function TrashClient({ workspaceId }: { workspaceId: string }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const now = useNow();
  const online = useOnlineStatus();
  const { status, synced } = useWorkspacePresence();
  const [deleteTarget, setDeleteTarget] = useState<TrashTarget | null>(null);
  const [deleteAnchor, setDeleteAnchor] = useState<HTMLElement | null>(null);
  const [restoringIds, setRestoringIds] = useState<Set<string>>(new Set());

  const trashQuery = useQuery({
    ...trpc.pages.listTrash.queryOptions({ workspaceId }),
    refetchInterval: 60_000,
  });

  const pill = useMemo(
    () =>
      deriveConnectionPill({
        online,
        status,
        synced,
        unsyncedChanges: 0,
      }),
    [online, status, synced]
  );

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: trpc.pages.listTrash.queryKey({ workspaceId }),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.pages.list.queryKey({ workspaceId }),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.pages.get.queryKey(),
      }),
    ]);
  };

  const restorePage = useMutation(trpc.pages.restore.mutationOptions({}));
  const deletePermanently = useMutation(
    trpc.pages.deletePermanently.mutationOptions({
      onSuccess: async () => {
        setDeleteTarget(null);
        setDeleteAnchor(null);
        await invalidateAll();
        toast.success("Page permanently deleted");
      },
      onError: () => toast.error("Couldn't delete that page. Try again"),
    })
  );

  const items = trashQuery.data?.items ?? [];
  const role = trashQuery.data?.role;
  const canWrite = role === "owner" || role === "editor";

  // Close the confirmation if the target leaves the trash mid-interaction.
  const activeDeleteTarget =
    deleteTarget &&
    canWrite &&
    items.some((item) => item.id === deleteTarget.id)
      ? deleteTarget
      : null;

  function openDeleteConfirm(target: TrashTarget, anchor: HTMLElement | null) {
    setDeleteAnchor(anchor);
    setDeleteTarget(target);
  }

  function closeDeleteConfirm() {
    setDeleteTarget(null);
    setDeleteAnchor(null);
  }

  async function handleRestore(restoreIds: string[]) {
    const key = restoreIds[0]!;
    setRestoringIds((prev) => new Set(prev).add(key));
    try {
      // IDs arrive root first; restore in order so each parent exists before
      // its subpages are restored.
      for (const id of restoreIds) {
        await restorePage.mutateAsync({ pageId: id });
      }
      await invalidateAll();
      toast.success(
        restoreIds.length === 1 ? "Page restored" : "Pages restored"
      );
    } catch {
      await invalidateAll().catch(() => undefined);
      toast.error("Couldn't restore that page. Try again");
    } finally {
      setRestoringIds((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-1.5 border-b border-border bg-background/90 px-2.5 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-4">
        <div className="flex min-w-0 items-center gap-1.5 text-sm">
          <WorkspaceSidebarTrigger className="shrink-0" />
          <span className="truncate px-1.5 font-medium text-foreground">
            Trash
          </span>
        </div>
        <div className="flex items-center justify-center">
          <ConnectionPill state={pill} />
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2">
          {items.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {items.length} {items.length === 1 ? "page" : "pages"}
            </span>
          )}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {trashQuery.isLoading ? (
          <TrashLoading />
        ) : trashQuery.isError ? (
          <div className="flex min-h-full items-center justify-center p-6">
            <div
              className="flex w-full max-w-sm flex-col items-center gap-4 text-center"
              role="alert"
            >
              <span className="flex size-11 items-center justify-center rounded-2xl border border-border bg-muted/50 text-muted-foreground">
                <Trash className="size-5" />
              </span>
              <div className="space-y-1">
                <h1 className="text-xl font-medium">Trash unavailable</h1>
                <p className="text-sm text-muted-foreground">
                  Couldn&apos;t load the trash. Try again.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-9 rounded-full"
                onClick={() => void trashQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 py-10 sm:px-10 sm:py-14">
            <section>
              <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">
                Trash
              </h1>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
                Deleted pages stay here for {TRASH_RETENTION_DAYS} days, then
                they are permanently deleted. Restore a page to move it back to
                the workspace.
              </p>
            </section>

            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
                <span className="flex size-11 items-center justify-center rounded-2xl border border-border bg-muted/50 text-muted-foreground">
                  <Trash className="size-5" />
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Trash is empty</p>
                  <p className="text-sm text-muted-foreground">
                    Deleted pages will appear here until they are permanently
                    deleted.
                  </p>
                </div>
              </div>
            ) : (
              <ul aria-label="Pages in trash" className="space-y-2">
                {items.map((item) => {
                  const deleting =
                    deletePermanently.isPending &&
                    deletePermanently.variables?.pageId === item.id;
                  const restoring = restoringIds.has(item.id);
                  const busy = deleting || restoring;
                  const deletedLabel = `Deleted ${formatDistanceToNow(
                    new Date(item.deletedAt),
                    { addSuffix: true }
                  )}`;
                  const detail = [
                    deletedLabel,
                    item.parentTitle ? `in ${item.parentTitle}` : null,
                    item.descendantCount > 0
                      ? `${item.descendantCount} ${
                          item.descendantCount === 1 ? "subpage" : "subpages"
                        }`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <li
                      key={item.id}
                      className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-background px-3.5 py-3 transition-colors sm:flex-row sm:items-center sm:gap-4"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-background text-base">
                          {item.icon ?? (
                            <FileText className="size-4 text-muted-foreground" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">
                            {item.title}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {detail}
                          </span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pl-12 sm:shrink-0 sm:justify-end sm:pl-0">
                        <CountdownBadge deletedAt={item.deletedAt} now={now} />
                        {canWrite && (
                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              aria-label={`Restore ${item.title}`}
                              onClick={() =>
                                void handleRestore(item.restoreIds)
                              }
                              className="h-8 gap-1.5 rounded-full px-2.5"
                            >
                              {restoring ? (
                                <CircleNotch
                                  className="size-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ArrowCounterClockwise
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              )}
                              Restore
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={busy}
                              aria-label={`Delete ${item.title} permanently`}
                              onClick={(event) =>
                                openDeleteConfirm(
                                  {
                                    id: item.id,
                                    title: item.title,
                                    descendantCount: item.descendantCount,
                                  },
                                  event.currentTarget
                                )
                              }
                              className="h-8 gap-1.5 rounded-full px-2.5"
                            >
                              <Trash className="size-3.5" aria-hidden="true" />
                              Delete
                            </Button>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {items.length > 0 && (
              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                Deleting a page permanently removes it and its subpages. This
                can&apos;t be undone.
              </p>
            )}
          </div>
        )}
      </div>

      <ConfirmPopover
        open={activeDeleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeDeleteConfirm();
        }}
        anchor={deleteAnchor}
        side="bottom"
        align="end"
        title="Delete permanently?"
        description={
          activeDeleteTarget
            ? activeDeleteTarget.descendantCount > 0
              ? `“${activeDeleteTarget.title}” and its ${activeDeleteTarget.descendantCount} ${
                  activeDeleteTarget.descendantCount === 1
                    ? "subpage"
                    : "subpages"
                } will be permanently deleted. This can’t be undone.`
              : `“${activeDeleteTarget.title}” will be permanently deleted. This can’t be undone.`
            : undefined
        }
        confirmLabel="Delete permanently"
        cancelLabel="Keep page"
        onConfirm={async () => {
          if (!activeDeleteTarget) return;
          await deletePermanently.mutateAsync({
            pageId: activeDeleteTarget.id,
          });
        }}
      />
    </div>
  );
}
