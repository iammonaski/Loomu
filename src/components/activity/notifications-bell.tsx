"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowCounterClockwise,
  Bell,
  Checks,
  CircleNotch,
  ShieldCheck,
  Trash,
  UserPlus,
} from "@phosphor-icons/react/dist/ssr";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useTRPC } from "@/client/trpc";
import { useIsDesktop } from "@/client/use-is-desktop";
import {
  buildNotificationMessage,
  formatUnreadBadge,
  getNotificationHref,
  type NotificationType,
} from "@/domain/notifications";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type FilterMode = "all" | "unread";

function NotificationIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case "member_joined":
      return <UserPlus className="size-4 text-primary" />;
    case "role_changed":
      return <ShieldCheck className="size-4 text-primary" />;
    case "page_deleted":
      return <Trash className="size-4 text-destructive" />;
    case "page_restored":
      return <ArrowCounterClockwise className="size-4 text-success" />;
  }
}

function NotificationRowsSkeleton() {
  return (
    <div className="space-y-1 p-2" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="flex items-start gap-2.5 rounded-xl p-2">
          <Skeleton className="mt-0.5 size-8 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
            <Skeleton className="h-3.5 w-4/5 rounded-md" />
            <Skeleton className="h-3 w-20 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

function NotificationsPanelBody({
  workspaceId,
  filter,
  onFilterChange,
  onNavigate,
}: {
  workspaceId: string;
  filter: FilterMode;
  onFilterChange: (next: FilterMode) => void;
  onNavigate: () => void;
}) {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();

  const unreadQuery = useQuery(
    trpc.notifications.unreadCount.queryOptions({ workspaceId })
  );
  const listQuery = useQuery(
    trpc.notifications.list.queryOptions({
      workspaceId,
      unreadOnly: filter === "unread",
      limit: 25,
    })
  );

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: trpc.notifications.list.queryKey(),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.notifications.unreadCount.queryKey({ workspaceId }),
      }),
    ]);
  };

  const markRead = useMutation(
    trpc.notifications.markRead.mutationOptions({
      onSuccess: () => void invalidate(),
      onError: () => toast.error("Couldn't mark that notification as read"),
    })
  );

  const markAllRead = useMutation(
    trpc.notifications.markAllRead.mutationOptions({
      onSuccess: () => void invalidate(),
      onError: () => toast.error("Couldn't mark notifications as read"),
    })
  );

  const unreadCount = unreadQuery.data?.count ?? 0;
  const items = listQuery.data ?? [];

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
        <div
          className="flex items-center gap-1"
          role="tablist"
          aria-label="Filter notifications"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === "all"}
            onClick={() => onFilterChange("all")}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              filter === "all"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            All
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "unread"}
            onClick={() => onFilterChange("unread")}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              filter === "unread"
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Unread{unreadCount > 0 ? ` (${unreadCount})` : ""}
          </button>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={unreadCount === 0 || markAllRead.isPending}
          onClick={() => markAllRead.mutate({ workspaceId })}
          className="h-7 gap-1 rounded-full px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          {markAllRead.isPending ? (
            <CircleNotch className="size-3.5 animate-spin" />
          ) : (
            <Checks className="size-3.5" />
          )}
          Mark all read
        </Button>
      </div>

      <ScrollArea className="max-h-[360px]">
        {listQuery.isLoading ? (
          <NotificationRowsSkeleton />
        ) : listQuery.isError ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            Couldn&apos;t load notifications. Try again.
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-1.5 px-4 py-10 text-center">
            <span className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Bell className="size-4" />
            </span>
            <p className="text-sm font-medium text-foreground">
              {filter === "unread"
                ? "You're all caught up"
                : "No notifications yet"}
            </p>
            <p className="text-xs text-muted-foreground">
              {filter === "unread"
                ? "Unread workspace updates will appear here"
                : "Updates from members and pages will appear here"}
            </p>
          </div>
        ) : (
          <ul className="space-y-0.5 p-1.5">
            {items.map((item) => {
              const isUnread = item.readAt === null;
              const message = buildNotificationMessage({
                type: item.type,
                actorName: item.actorName,
                pageTitle: item.metadata?.pageTitle ?? null,
                role: item.metadata?.role ?? null,
                descendantCount: item.metadata?.descendantCount ?? 0,
              });
              const href = getNotificationHref({
                workspaceId: item.workspaceId,
                type: item.type,
                pageId: item.pageId,
              });

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (isUnread) {
                        markRead.mutate({
                          workspaceId: item.workspaceId,
                          notificationId: item.id,
                        });
                      }
                      onNavigate();
                      router.push(href);
                    }}
                    className={cn(
                      "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      isUnread && "bg-primary/5"
                    )}
                  >
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background">
                      <NotificationIcon type={item.type} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] leading-snug text-foreground">
                        {message}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(item.createdAt), {
                          addSuffix: true,
                        })}
                      </span>
                    </span>
                    {isUnread && (
                      <span
                        aria-label="Unread"
                        className="mt-2 size-2 shrink-0 rounded-full bg-primary"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </ScrollArea>
    </div>
  );
}

/**
 * Notification bell trigger with unread badge. Renders a Popover on desktop
 * and a bottom Sheet on mobile.
 */
export function NotificationsBell({
  workspaceId,
  className,
  side = "bottom",
  align = "end",
  onNavigate,
}: {
  workspaceId: string;
  className?: string;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  onNavigate?: () => void;
}) {
  const trpc = useTRPC();
  const isDesktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<FilterMode>("all");

  const unreadQuery = useQuery(
    trpc.notifications.unreadCount.queryOptions({ workspaceId })
  );
  const badge = formatUnreadBadge(unreadQuery.data?.count ?? 0);
  const ariaLabel = badge ? `Notifications, ${badge} unread` : "Notifications";

  const triggerButton = (
    <Button
      variant="ghost"
      size="icon"
      aria-label={ariaLabel}
      className={cn(
        "relative size-9 rounded-lg text-muted-foreground hover:bg-muted/80 hover:text-foreground data-[popup-open]:bg-muted data-[popup-open]:text-foreground sm:size-8",
        className
      )}
    >
      <Bell className="size-[18px]" weight={badge ? "fill" : "regular"} />
      {badge && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium tabular-nums text-primary-foreground ring-2 ring-background"
        >
          {badge}
        </span>
      )}
    </Button>
  );

  const handleClose = () => {
    setOpen(false);
    onNavigate?.();
  };

  if (isDesktop) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger render={<PopoverTrigger render={triggerButton} />} />
          <TooltipContent side="bottom">Notifications</TooltipContent>
        </Tooltip>
        <PopoverContent
          side={side}
          align={align}
          className="w-[340px] gap-0 overflow-hidden p-0"
        >
          <NotificationsPanelBody
            workspaceId={workspaceId}
            filter={filter}
            onFilterChange={setFilter}
            onNavigate={handleClose}
          />
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={triggerButton} />
      <SheetContent
        side="bottom"
        className="max-h-[80svh] gap-0 rounded-t-2xl p-0 pb-[env(safe-area-inset-bottom)]"
      >
        <SheetHeader className="border-b border-border px-4 py-3 text-left">
          <SheetTitle className="text-base font-medium">
            Notifications
          </SheetTitle>
          <SheetDescription className="sr-only">
            Recent updates from this workspace
          </SheetDescription>
        </SheetHeader>
        <NotificationsPanelBody
          workspaceId={workspaceId}
          filter={filter}
          onFilterChange={setFilter}
          onNavigate={handleClose}
        />
      </SheetContent>
    </Sheet>
  );
}
