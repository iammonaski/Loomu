"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleNotch, Phone, PhoneCall } from "@phosphor-icons/react/dist/ssr";
import { useTRPC } from "@/client/trpc";
import { useCall } from "@/components/call/call-provider";
import { useWorkspacePresence } from "@/components/presence/workspace-presence";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { callParticipants } from "@/domain/presence";
import { cn } from "@/lib/utils";

/**
 * Starts or joins the workspace voice call. Hidden for roles that cannot join;
 * while connected it becomes a status chip because the call dock has controls.
 */
export function CallButton({
  workspaceId,
  canJoin,
  compact = false,
}: {
  workspaceId: string;
  canJoin: boolean;
  /** When true, render as an icon-only button while idle (expands when a call is active). */
  compact?: boolean;
}) {
  const trpc = useTRPC();
  const { status, requestJoin } = useCall();
  const { users, currentUserId } = useWorkspacePresence();
  const presenceCallers = callParticipants(users, {
    excludeUserId: currentUserId,
  });
  const activeQuery = useQuery(
    trpc.calls.active.queryOptions(
      { workspaceId },
      {
        enabled: canJoin && (status === "idle" || status === "ended"),
        refetchInterval: 20_000,
        staleTime: 10_000,
        retry: false,
      }
    )
  );

  if (!canJoin) return null;

  const callerIds = new Set(
    presenceCallers.map((participant) => participant.userId)
  );
  for (const participant of activeQuery.data?.participants ?? []) {
    if (participant.userId !== currentUserId) {
      callerIds.add(participant.userId);
    }
  }
  const otherCount = callerIds.size;

  if (status === "connected" || status === "reconnecting") {
    const reconnecting = status === "reconnecting";
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2 text-xs font-medium text-foreground"
      >
        <span
          aria-hidden="true"
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            reconnecting ? "bg-warning motion-safe:animate-pulse" : "bg-success"
          )}
        />
        <PhoneCall className="size-3.5" />
        <span>{reconnecting ? "Reconnecting" : "In call"}</span>
      </span>
    );
  }

  const joining = status === "joining";
  const label = otherCount > 0 ? `Join call (${otherCount})` : "Start call";
  const ariaLabel =
    otherCount > 0
      ? `Join call, ${otherCount} ${otherCount === 1 ? "person" : "people"} in call`
      : "Start call";

  const showText = otherCount > 0 || joining || !compact;

  const button = (
    <Button
      variant="ghost"
      size={showText ? "sm" : "icon"}
      aria-label={ariaLabel}
      disabled={joining}
      onClick={() => requestJoin(otherCount)}
      className={cn(
        "h-7 shrink-0 gap-1.5 rounded-lg text-[12.5px] font-medium hover:bg-muted/80 hover:text-foreground",
        showText ? "px-2" : "w-7",
        otherCount > 0 ? "text-success" : "text-muted-foreground"
      )}
    >
      {joining ? (
        <CircleNotch className="size-4 animate-spin" />
      ) : (
        <Phone className="size-4" />
      )}
      {showText && (
        <span
          className={cn(
            otherCount > 0 || joining ? "inline" : "hidden xl:inline"
          )}
        >
          {joining ? "Joining" : label}
        </span>
      )}
    </Button>
  );

  if (showText) {
    return button;
  }

  return (
    <Tooltip>
      <TooltipTrigger render={button} />
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
