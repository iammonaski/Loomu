"use client";

import { useEffect, useRef, useState } from "react";
import { CircleNotch, CloudCheck } from "@phosphor-icons/react/dist/ssr";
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

/** Show the spinner immediately (async tick) so local fast syncs remain visible. */
const SAVING_SHOW_DELAY_MS = 0;

/** Hold the spinner smoothly so rapid typing reads as one continuous sync. */
const SAVING_MIN_DISPLAY_MS = 900;

function connectionTooltipCopy(state: ConnectionPillState): string {
  if (state.kind === "connected") {
    return "All changes are synced";
  }
  if (state.kind === "saving") {
    if (state.pendingChanges > 0) {
      const unit = state.pendingChanges === 1 ? "change" : "changes";
      return `Saving ${state.pendingChanges} ${unit}`;
    }
    return "Saving changes";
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

function useSmoothedConnectionState(
  state: ConnectionPillState
): ConnectionPillState {
  const [savingVisible, setSavingVisible] = useState(false);
  const savingShownAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (state.kind === "saving") {
      if (savingVisible) return;
      const timer = window.setTimeout(() => {
        savingShownAtRef.current = Date.now();
        setSavingVisible(true);
      }, SAVING_SHOW_DELAY_MS);
      return () => window.clearTimeout(timer);
    }

    if (state.kind === "connected" && savingVisible) {
      const elapsed =
        savingShownAtRef.current === null
          ? SAVING_MIN_DISPLAY_MS
          : Date.now() - savingShownAtRef.current;
      const remaining = Math.max(0, SAVING_MIN_DISPLAY_MS - elapsed);
      const timer = window.setTimeout(() => {
        savingShownAtRef.current = null;
        setSavingVisible(false);
      }, remaining);
      return () => window.clearTimeout(timer);
    }

    if (savingVisible) {
      const timer = window.setTimeout(() => {
        savingShownAtRef.current = null;
        setSavingVisible(false);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [state.kind, savingVisible]);

  if (state.kind === "offline" || state.kind === "connecting") {
    return state;
  }
  if (savingVisible) {
    return { kind: "saving", pendingChanges: state.pendingChanges };
  }
  return { kind: "connected", pendingChanges: 0 };
}

export function ConnectionPill({ state }: { state: ConnectionPillState }) {
  const displayState = useSmoothedConnectionState(state);
  const isConnected = displayState.kind === "connected";
  const isSaving = displayState.kind === "saving";
  const isConnecting = displayState.kind === "connecting";
  const dotClass = isConnected ? "bg-success" : "bg-warning";

  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              tabIndex={0}
              data-kind={displayState.kind}
              aria-label={connectionPillLabel(displayState)}
              className={cn(
                "inline-flex h-7 shrink-0 cursor-default items-center gap-1.5 rounded-full text-[11.5px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                isConnected &&
                  "px-1.5 text-muted-foreground hover:bg-muted/70 hover:text-foreground sm:px-2",
                isSaving && "px-2 text-muted-foreground",
                !isConnected &&
                  !isSaving &&
                  "border border-warning/25 bg-warning/10 px-2 text-warning"
              )}
            />
          }
        >
          {isSaving ? (
            <CircleNotch
              aria-hidden="true"
              className="size-3 shrink-0 animate-spin text-muted-foreground"
            />
          ) : isConnected ? (
            <CloudCheck
              aria-hidden="true"
              className="size-3.5 shrink-0 text-success"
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
          {isConnected ? (
            <span className="hidden text-muted-foreground sm:inline">
              Synced
            </span>
          ) : (
            <span>{connectionPillLabel(displayState)}</span>
          )}
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {connectionTooltipCopy(displayState)}
        </TooltipContent>
      </Tooltip>
      <span role="status" aria-live="polite" className="sr-only">
        {connectionStateAnnouncement(displayState)}
      </span>
    </>
  );
}
