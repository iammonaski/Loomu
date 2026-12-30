"use client";

import { useState } from "react";
import {
  ArrowSquareOut,
  ArrowsClockwise,
  Check,
  CircleNotch,
  Copy,
  Globe,
  LinkBreak,
  Lock,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmPopover } from "@/components/ui/confirm-popover";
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

interface SharePopoverProps {
  isPublished: boolean;
  shareToken: string | null;
  pending: boolean;
  onSetPublished: (published: boolean) => void;
  onResetLink: () => Promise<void>;
}

export function SharePopover({
  isPublished,
  shareToken,
  pending,
  onSetPublished,
  onResetLink,
}: SharePopoverProps) {
  const [copied, setCopied] = useState(false);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const sharePath = shareToken ? `/share/${shareToken}` : "";
  const shareUrl = shareToken ? `${origin}${sharePath}` : "";
  const displayUrl = shareToken
    ? `${origin.replace(/^https?:\/\//, "")}${sharePath}`
    : "";

  function handleCopy() {
    if (!shareUrl) return;
    void navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        setCopied(true);
        toast.success("Public link copied");
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => toast.error("Couldn't copy the link. Try again"));
  }

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Share page"
                  className={cn(
                    "h-9 gap-1.5 rounded-lg px-2 text-[12.5px] font-medium transition-colors sm:h-7",
                    isPublished
                      ? "bg-primary/10 text-primary hover:bg-primary/15"
                      : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  )}
                />
              }
            />
          }
        >
          <Globe className="size-4" weight={isPublished ? "fill" : "regular"} />
          <span className="hidden lg:inline">
            {isPublished ? "Public" : "Share"}
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {isPublished ? "Published to the web" : "Share page publicly"}
        </TooltipContent>
      </Tooltip>

      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        className="w-[min(340px,calc(100vw-24px))] gap-0 overflow-hidden rounded-2xl p-0 shadow-xl"
      >
        {/* Header row: status icon + copy + publish toggle */}
        <div className="flex items-center gap-3 px-3 py-3.5 sm:px-4">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors",
              isPublished
                ? "bg-primary/12 text-primary"
                : "bg-muted text-muted-foreground"
            )}
          >
            {isPublished ? (
              <Globe className="size-[18px]" weight="duotone" />
            ) : (
              <Lock className="size-[18px]" weight="duotone" />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-foreground">
                {isPublished ? "Live on web" : "Publish to web"}
              </h3>
              {isPublished && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                  <span
                    className="size-1.5 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  Public
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">
              {isPublished
                ? "Anyone with the link can view live"
                : "Share a read-only link with anyone"}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isPublished}
            aria-label={isPublished ? "Unpublish page" : "Publish page to web"}
            disabled={pending}
            onClick={() => onSetPublished(!isPublished)}
            className={cn(
              "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
              isPublished
                ? "border-primary bg-primary"
                : "border-border bg-muted"
            )}
          >
            <span
              className={cn(
                "pointer-events-none flex size-3.5 items-center justify-center rounded-full bg-background shadow-sm transition-transform",
                isPublished ? "translate-x-[18px]" : "translate-x-[2px]"
              )}
            >
              {pending && (
                <CircleNotch className="size-2.5 animate-spin text-muted-foreground" />
              )}
            </span>
          </button>
        </div>

        {/* Published link & actions */}
        {isPublished && shareToken && (
          <>
            <div className="border-t border-border/60 bg-muted/25 px-3 py-3 sm:px-4">
              {/* Unified link field */}
              <div className="flex items-center gap-1 rounded-xl border border-border/80 bg-background py-1 pr-1 pl-2.5 transition-colors focus-within:border-ring/60 sm:pl-3">
                <button
                  type="button"
                  onClick={handleCopy}
                  title={shareUrl}
                  className="min-w-0 flex-1 truncate text-left font-mono text-[11.5px] text-foreground/85 outline-none hover:text-foreground"
                >
                  {displayUrl}
                </button>
                <Button
                  type="button"
                  size="sm"
                  variant={copied ? "ghost" : "secondary"}
                  onClick={handleCopy}
                  className={cn(
                    "h-8 shrink-0 gap-1 rounded-lg px-2.5 text-[11.5px] font-medium transition-colors sm:h-7",
                    copied && "bg-primary/12 text-primary hover:bg-primary/15"
                  )}
                >
                  {copied ? (
                    <>
                      <Check className="size-3.5" weight="bold" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      Copy
                    </>
                  )}
                </Button>
              </div>

              {/* Action row */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <Button
                  nativeButton={false}
                  render={
                    <a href={sharePath} target="_blank" rel="noreferrer" />
                  }
                  variant="ghost"
                  size="sm"
                  className="h-9 gap-1.5 rounded-lg px-2 text-[11.5px] font-medium text-foreground/80 hover:bg-muted hover:text-foreground sm:h-7"
                >
                  <ArrowSquareOut className="size-3.5" />
                  Open page
                </Button>

                <ConfirmPopover
                  title="Reset public link?"
                  description="Anyone using the current link will immediately lose access and be disconnected."
                  confirmLabel="Reset link"
                  icon={<LinkBreak className="size-[18px]" weight="fill" />}
                  onConfirm={onResetLink}
                  trigger={
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-9 gap-1.5 rounded-lg px-2 text-[11.5px] font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:h-7"
                    >
                      <ArrowsClockwise className="size-3.5" />
                      Reset link
                    </Button>
                  }
                />
              </div>
            </div>

            {/* Subtle footer metadata */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-t border-border/60 px-3 py-2 text-[11px] text-muted-foreground sm:px-4">
              <span>This page only · view only</span>
              <span>Edits stay private</span>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
