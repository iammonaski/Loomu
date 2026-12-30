"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowsClockwise,
  CheckCircle,
  CircleNotch,
  CloudCheck,
  CloudSlash,
  Warning,
} from "@phosphor-icons/react/dist/ssr";
import {
  connectionPillLabel,
  connectionStateAnnouncement,
  connectionStatusCopy,
  type ConnectionPillState,
} from "@/domain/connection";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
    return {
      kind: "saving",
      pendingChanges: state.pendingChanges,
      reason: "none",
      reconnecting: false,
      localPersistenceError: state.localPersistenceError,
    };
  }
  return {
    kind: "connected",
    pendingChanges: 0,
    reason: "none",
    reconnecting: false,
    localPersistenceError: false,
  };
}

export function ConnectionPill({
  state,
  onRetry,
  surface = "workspace",
}: {
  state: ConnectionPillState;
  onRetry?: () => void;
  surface?: "page" | "workspace";
}) {
  const displayState = useSmoothedConnectionState(state);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const isConnected = displayState.kind === "connected";
  const isSaving = displayState.kind === "saving";
  const isConnecting = displayState.kind === "connecting";
  const isOffline = displayState.kind === "offline";
  const isStorageError =
    isOffline && Boolean(displayState.localPersistenceError);
  const copy = connectionStatusCopy(displayState);

  const pillClasses = cn(
    "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full text-[11.5px] font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    isConnected &&
      "cursor-default px-1.5 text-muted-foreground hover:bg-muted/70 hover:text-foreground sm:px-2",
    isSaving && "cursor-default px-2 text-muted-foreground",
    isConnecting &&
      "cursor-pointer border border-border/80 bg-muted/60 px-2.5 text-foreground hover:bg-muted",
    isOffline &&
      !isStorageError &&
      "cursor-pointer border border-warning/25 bg-warning/10 px-2.5 text-warning hover:bg-warning/15",
    isStorageError &&
      "cursor-pointer border border-destructive/30 bg-destructive/10 px-2.5 text-destructive hover:bg-destructive/15"
  );

  const pillContent = (
    <>
      {isSaving || isConnecting ? (
        <CircleNotch
          aria-hidden="true"
          className={cn(
            "size-3 shrink-0 animate-spin",
            isConnecting ? "text-warning" : "text-muted-foreground"
          )}
        />
      ) : isConnected ? (
        <CloudCheck
          aria-hidden="true"
          className="size-3.5 shrink-0 text-success"
        />
      ) : isStorageError ? (
        <Warning aria-hidden="true" className="size-3.5 shrink-0" />
      ) : (
        <CloudSlash aria-hidden="true" className="size-3.5 shrink-0" />
      )}
      {isConnected ? (
        <span className="hidden text-muted-foreground sm:inline">Synced</span>
      ) : (
        <span>{connectionPillLabel(displayState)}</span>
      )}
    </>
  );

  return (
    <>
      {isConnected || isSaving ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                tabIndex={0}
                data-kind={displayState.kind}
                aria-label={connectionPillLabel(displayState)}
                className={pillClasses}
              />
            }
          >
            {pillContent}
          </TooltipTrigger>
          <TooltipContent side="bottom">{copy.description}</TooltipContent>
        </Tooltip>
      ) : (
        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
          <PopoverTrigger
            render={
              <button
                type="button"
                data-kind={displayState.kind}
                aria-label={connectionPillLabel(displayState)}
                className={pillClasses}
              />
            }
          >
            {pillContent}
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={6}
            className="w-72 gap-3 p-3.5"
          >
            <div className="flex items-start gap-2.5">
              <span
                className={cn(
                  "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
                  isStorageError
                    ? "bg-destructive/10 text-destructive"
                    : "bg-warning/10 text-warning"
                )}
              >
                {isConnecting ? (
                  <CircleNotch
                    aria-hidden="true"
                    className="size-3.5 animate-spin"
                  />
                ) : isStorageError ? (
                  <Warning aria-hidden="true" className="size-3.5" />
                ) : (
                  <CloudSlash aria-hidden="true" className="size-3.5" />
                )}
              </span>
              <div className="min-w-0 space-y-1">
                <p className="text-[13px] leading-snug font-medium text-foreground">
                  {copy.title}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {copy.description}
                </p>
              </div>
            </div>

            {isOffline && surface === "page" && (
              <div className="space-y-1.5 rounded-lg bg-muted/50 px-2.5 py-2 text-[11.5px] leading-snug">
                {isStorageError ? (
                  <p className="flex items-center gap-1.5 text-destructive">
                    <Warning aria-hidden="true" className="size-3.5 shrink-0" />
                    <span>Edits aren&apos;t saved to this device</span>
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 text-foreground/90">
                    <CheckCircle
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-success"
                      weight="fill"
                    />
                    <span>Saved on this device</span>
                  </p>
                )}
                <p className="text-muted-foreground">
                  Page titles and sidebar changes need a connection.
                </p>
              </div>
            )}

            {copy.showRetry && onRetry && (
              <div className="flex justify-end border-t border-border/70 pt-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onRetry();
                    setPopoverOpen(false);
                  }}
                  className="h-8 gap-1.5 rounded-full px-3 text-xs"
                >
                  <ArrowsClockwise className="size-3.5" />
                  Retry now
                </Button>
              </div>
            )}
          </PopoverContent>
        </Popover>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {connectionStateAnnouncement(displayState)}
      </span>
    </>
  );
}
