"use client";

import { CircleNotch } from "@phosphor-icons/react/dist/ssr";
import {
  connectionPillLabel,
  connectionStateAnnouncement,
  type ConnectionPillState,
} from "@/domain/connection";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

function connectionTooltipCopy(state: ConnectionPillState): string {
  if (state.kind === "connected") {
    return "All changes are synced";
  }
  if (state.kind === "saving") {
    const unit = state.pendingChanges === 1 ? "change" : "changes";
    return `Saving ${state.pendingChanges} ${unit}`;
  }
  if (state.kind === "connecting") {
    return "Connecting to collaboration server";
  }
  if (state.pendingChanges > 0) {
    const unit = state.pendingChanges === 1 ? "change" : "changes";
    return `Offline · ${state.pendingChanges} ${unit} saved locally`;
  }
  return "Offline · changes will sync when back online";
}

export function ConnectionPill({ state }: { state: ConnectionPillState }) {
  const isConnected = state.kind === "connected";
  const isSaving = state.kind === "saving";
  const isConnecting = state.kind === "connecting";
  const dotClass = isConnected ? "bg-success" : "bg-warning";

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              tabIndex={0}
              data-kind={state.kind}
              aria-label={connectionPillLabel(state)}
              className={cn(
                "inline-flex h-7 shrink-0 cursor-default items-center gap-1.5 rounded-full px-2 text-[11.5px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                isConnected &&
                  "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                isSaving && "text-muted-foreground",
                !isConnected &&
                  !isSaving &&
                  "border border-warning/25 bg-warning/10 text-warning"
              )}
            />
          }
        >
          {isSaving ? (
            <CircleNotch
              aria-hidden="true"
              className="size-3 shrink-0 animate-spin text-muted-foreground"
            />
          ) : (
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                dotClass,
                isConnecting && "motion-safe:animate-pulse"
              )}
            />
          )}
          <span className={cn(isConnected ? "hidden lg:inline" : "inline")}>
            {connectionPillLabel(state)}
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {connectionTooltipCopy(state)}
        </TooltipContent>
      </Tooltip>
      <span role="status" aria-live="polite" className="sr-only">
        {connectionStateAnnouncement(state)}
      </span>
    </>
  );
}
