"use client";

import type { BlockNoteEditor } from "@blocknote/core";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowsCounterClockwise,
  Check,
  CheckSquare,
  Copy,
  FileText,
  MagicWand,
  NotePencil,
  Sparkle,
  Stop,
  TextAlignLeft,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import {
  applyAiMarkdown,
  extractPageMarkdown,
  extractSelectedMarkdown,
  streamAiResponse,
} from "@/client/ai";
import { defaultPromptForAction, type AiAction } from "@/domain/ai";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface PanelMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  action?: AiAction;
  hasSelection?: boolean;
}

const QUICK_ACTIONS: {
  action: AiAction;
  label: string;
  description: string;
  icon: typeof Sparkle;
}[] = [
  {
    action: "summarize",
    label: "Summarize page",
    description: "Get a concise overview and key points",
    icon: FileText,
  },
  {
    action: "draft",
    label: "Draft a section",
    description: "Write a structured draft matching this page",
    icon: NotePencil,
  },
  {
    action: "continue",
    label: "Continue writing",
    description: "Pick up naturally where the page leaves off",
    icon: TextAlignLeft,
  },
  {
    action: "action_items",
    label: "Extract action items",
    description: "Turn notes into a checkbox task list",
    icon: CheckSquare,
  },
];

function createMessageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AiPanel({
  workspaceId,
  pageId,
  pageTitle,
  editor,
  canEdit,
}: {
  workspaceId: string;
  pageId: string;
  pageTitle: string;
  editor: BlockNoteEditor | null;
  canEdit: boolean;
}) {
  const [messages, setMessages] = useState<PanelMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [waitingFirstToken, setWaitingFirstToken] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, waitingFirstToken]);

  async function runAi(action: AiAction, promptText?: string) {
    if (isStreaming) return;
    const trimmed = (promptText ?? defaultPromptForAction(action)).trim();
    if (!trimmed) return;

    setErrorText(null);
    const [pageContext, selection] = await Promise.all([
      extractPageMarkdown(editor),
      extractSelectedMarkdown(editor),
    ]);
    const hasSelection = selection.trim().length > 0;

    const userMessage: PanelMessage = {
      id: createMessageId(),
      role: "user",
      content: trimmed,
      action,
      hasSelection,
    };
    const assistantId = createMessageId();
    const assistantPlaceholder: PanelMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      action,
      hasSelection,
    };

    const nextHistory = [...messages, userMessage];
    setMessages([...nextHistory, assistantPlaceholder]);
    setInput("");
    setIsStreaming(true);
    setWaitingFirstToken(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamAiResponse({
        workspaceId,
        pageId,
        action,
        pageTitle,
        pageContext,
        selection: hasSelection ? selection : undefined,
        messages: nextHistory.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        signal: controller.signal,
        onChunk: (fullText) => {
          if (fullText.length > 0) {
            setWaitingFirstToken(false);
          }
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: fullText } : m
            )
          );
        },
      });
    } catch (error) {
      if (controller.signal.aborted) {
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantId && !m.content.trim()))
        );
      } else {
        const msg =
          error instanceof Error
            ? error.message
            : "Couldn't generate a response. Try again.";
        setErrorText(msg);
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        toast.error(msg);
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
      setWaitingFirstToken(false);
    }
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleReset() {
    abortRef.current?.abort();
    setMessages([]);
    setErrorText(null);
    setInput("");
  }

  async function handleCopy(id: string, content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(
        () => setCopiedId((curr) => (curr === id ? null : curr)),
        1500
      );
    } catch {
      toast.error("Couldn't copy text");
    }
  }

  async function handleApply(
    content: string,
    mode: "append" | "cursor" | "replace"
  ) {
    if (!editor || !canEdit) return;
    try {
      const ok = await applyAiMarkdown(editor, content, mode);
      if (ok) {
        toast.success(
          mode === "replace"
            ? "Selection replaced"
            : mode === "cursor"
              ? "Inserted into page"
              : "Appended to page"
        );
      } else {
        toast.error("Nothing to insert");
      }
    } catch {
      toast.error("Couldn't insert content into the page");
    }
  }

  return (
    <div
      className="flex h-full min-h-0 flex-col"
      onKeyDown={(event) => {
        if (event.key === "Escape" && isStreaming) {
          event.preventDefault();
          handleStop();
        }
      }}
    >
      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-4">
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-border/80 bg-card p-3.5">
              <div className="flex items-center gap-2 text-foreground">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Sparkle className="size-4" weight="fill" />
                </span>
                <p className="text-[13px] font-medium">Draft &amp; summarize</p>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Ask for a draft, summary, or rewrite. Nothing changes in the
                page until you click Insert or Append.
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="px-1 text-[10.5px] font-medium tracking-wide text-muted-foreground/85 uppercase">
                Quick actions
              </p>
              <div className="grid gap-1.5">
                {QUICK_ACTIONS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.action}
                      type="button"
                      disabled={isStreaming}
                      onClick={() => void runAi(item.action)}
                      className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl border border-border/75 bg-background px-3 py-2.5 text-left transition-colors hover:border-foreground/20 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
                    >
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        <Icon className="size-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium text-foreground">
                          {item.label}
                        </span>
                        <span className="block text-[11.5px] text-muted-foreground">
                          {item.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={isStreaming}
                  onClick={() => void runAi("improve")}
                  className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl border border-border/75 bg-background px-3 py-2.5 text-left transition-colors hover:border-foreground/20 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <MagicWand className="size-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium text-foreground">
                      Improve selection
                    </span>
                    <span className="block text-[11.5px] text-muted-foreground">
                      Tighten and polish highlighted text
                    </span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((message, index) => {
              const isLast = index === messages.length - 1;
              const isPlaceholder =
                message.role === "assistant" &&
                !message.content &&
                isLast &&
                waitingFirstToken;

              if (message.role === "user") {
                return (
                  <div key={message.id} className="flex justify-end">
                    <div className="max-w-[88%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-[13px] leading-relaxed text-primary-foreground">
                      {message.content}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={message.id}
                  className="rounded-xl border border-border/80 bg-card p-3"
                >
                  {isPlaceholder ? (
                    <div className="space-y-2" aria-hidden="true">
                      <Skeleton className="h-3.5 w-11/12 rounded-md" />
                      <Skeleton className="h-3.5 w-4/5 rounded-md" />
                      <Skeleton className="h-3.5 w-2/3 rounded-md" />
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-card-foreground">
                      {message.content}
                    </div>
                  )}

                  {!isPlaceholder &&
                    message.content &&
                    !(isStreaming && isLast) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2">
                        {canEdit && (
                          <>
                            {message.hasSelection && (
                              <Button
                                size="sm"
                                className="h-7 rounded-full px-2.5 text-[11.5px]"
                                onClick={() =>
                                  void handleApply(message.content, "replace")
                                }
                              >
                                Replace selection
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant={
                                message.hasSelection ? "outline" : "default"
                              }
                              className="h-7 rounded-full px-2.5 text-[11.5px]"
                              onClick={() =>
                                void handleApply(message.content, "cursor")
                              }
                            >
                              Insert
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 rounded-full px-2.5 text-[11.5px]"
                              onClick={() =>
                                void handleApply(message.content, "append")
                              }
                            >
                              Append
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 gap-1 rounded-full px-2 text-[11.5px] text-muted-foreground"
                          onClick={() =>
                            void handleCopy(message.id, message.content)
                          }
                        >
                          {copiedId === message.id ? (
                            <Check className="size-3.5 text-success" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                          {copiedId === message.id ? "Copied" : "Copy"}
                        </Button>
                      </div>
                    )}
                </div>
              );
            })}

            {errorText && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {errorText}
              </p>
            )}
            <div ref={listEndRef} />
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-border/80 bg-background p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground">
            <FileText className="size-3" />
            <span className="max-w-[180px] truncate">
              {pageTitle || "Untitled"}
            </span>
          </span>
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 gap-1 rounded-full px-2 text-[11px] text-muted-foreground"
              onClick={handleReset}
            >
              <ArrowsCounterClockwise className="size-3" />
              New chat
            </Button>
          )}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (isStreaming) {
              handleStop();
              return;
            }
            void runAi("chat", input);
          }}
          className={cn(
            "flex flex-col gap-2 rounded-xl border border-border/90 bg-muted/25 p-2 transition-[border-color,background-color,box-shadow] focus-within:border-ring/60 focus-within:bg-background focus-within:ring-2 focus-within:ring-ring/15"
          )}
        >
          <Textarea
            rows={2}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (!isStreaming && input.trim()) {
                  void runAi("chat", input);
                }
              }
            }}
            placeholder="Ask AI to draft, refine, or summarize…"
            className="min-h-[44px] resize-none border-0 bg-transparent p-1 text-[13px] shadow-none focus-visible:ring-0"
          />
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground/80">
              {isStreaming ? "Generating… Esc to stop" : "Enter to send"}
            </span>
            <Button
              type="submit"
              size="icon"
              disabled={!isStreaming && !input.trim()}
              aria-label={isStreaming ? "Stop generating" : "Send prompt"}
              className="size-7 rounded-full"
            >
              {isStreaming ? (
                <Stop className="size-3.5" weight="fill" />
              ) : (
                <ArrowUp className="size-3.5" weight="bold" />
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
