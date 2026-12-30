"use client";

import type { BlockNoteEditor } from "@blocknote/core";
import { useEffect, useRef, useState } from "react";
import {
  ArrowsCounterClockwise,
  Check,
  Copy,
  Stop,
  X,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { extractPageMarkdown, streamAiResponse } from "@/client/ai";
import { LoomMark } from "@/components/brand/loom-logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Compact rounded button shown below the page for read-only members (viewers
 * or non-owners on a locked page) to summarize the current page.
 */
export function ViewerSummarizeButton({
  workspaceId,
  pageId,
  pageTitle,
  editor,
}: {
  workspaceId: string;
  pageId: string;
  pageTitle: string;
  editor: BlockNoteEditor | null;
}) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [waitingFirstToken, setWaitingFirstToken] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function handleSummarize() {
    if (isStreaming) return;
    setOpen(true);
    setSummary("");
    setErrorText(null);
    setIsStreaming(true);
    setWaitingFirstToken(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const pageContext = await extractPageMarkdown(editor);
      await streamAiResponse({
        workspaceId,
        pageId,
        action: "summarize",
        pageTitle,
        pageContext,
        messages: [],
        signal: controller.signal,
        onChunk: (fullText) => {
          if (fullText.length > 0) setWaitingFirstToken(false);
          setSummary(fullText);
        },
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        const message =
          error instanceof Error
            ? error.message
            : "Couldn't summarize this page. Try again.";
        setErrorText(message);
        toast.error(message);
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
      setWaitingFirstToken(false);
    }
  }

  function handleClose() {
    abortRef.current?.abort();
    setOpen(false);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy summary");
    }
  }

  return (
    <div className="mt-10 flex flex-col items-start gap-3">
      {!open ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleSummarize()}
          className="h-9 gap-2 rounded-full border-border/90 bg-background px-4 text-[13px] font-medium shadow-xs transition-colors hover:bg-accent"
        >
          <LoomMark className="h-3.5 text-primary" />
          Summarize this page
        </Button>
      ) : (
        <section
          aria-label="Page summary"
          className="w-full rounded-2xl border border-border/80 bg-card p-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                <LoomMark className="h-3.5" />
              </span>
              <h2 className="text-[13px] font-medium text-foreground">
                Summary
              </h2>
            </div>
            <div className="flex items-center gap-1">
              {isStreaming ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => abortRef.current?.abort()}
                  className="h-7 gap-1 rounded-full px-2.5 text-xs text-muted-foreground"
                >
                  <Stop className="size-3" weight="fill" />
                  Stop
                </Button>
              ) : (
                <>
                  {summary && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleCopy()}
                      className="h-7 gap-1 rounded-full px-2.5 text-xs text-muted-foreground"
                    >
                      {copied ? (
                        <Check className="size-3.5 text-success" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleSummarize()}
                    className="h-7 gap-1 rounded-full px-2.5 text-xs text-muted-foreground"
                  >
                    <ArrowsCounterClockwise className="size-3.5" />
                    Retry
                  </Button>
                </>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close summary"
                onClick={handleClose}
                className="size-7 rounded-full text-muted-foreground"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          </div>

          {waitingFirstToken ? (
            <div className="space-y-2 py-1" aria-hidden="true">
              <Skeleton className="h-3.5 w-full rounded-md" />
              <Skeleton className="h-3.5 w-5/6 rounded-md" />
              <Skeleton className="h-3.5 w-2/3 rounded-md" />
            </div>
          ) : errorText ? (
            <p role="alert" className="text-xs text-destructive">
              {errorText}
            </p>
          ) : (
            <div className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-card-foreground">
              {summary}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
