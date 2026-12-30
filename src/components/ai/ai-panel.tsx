"use client";

import type { BlockNoteEditor } from "@blocknote/core";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUp,
  ArrowsCounterClockwise,
  Check,
  CheckSquare,
  Copy,
  FileText,
  NotePencil,
  Stop,
  TextAa,
  TextAlignLeft,
  X,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import {
  applyAiMarkdown,
  extractPageMarkdown,
  extractSelectedMarkdown,
  streamAiResponse,
} from "@/client/ai";
import { defaultPromptForAction, type AiAction } from "@/domain/ai";
import { AiMarkdown } from "@/components/ai/ai-markdown";
import { LoomMark } from "@/components/brand/loom-logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
  icon: typeof FileText;
  staggerClass: string;
}[] = [
  {
    action: "summarize",
    label: "Summarize page",
    description: "Concise overview and key takeaways",
    icon: FileText,
    staggerClass: "ai-stagger-2",
  },
  {
    action: "draft",
    label: "Draft a section",
    description: "Structured writing that fits this page",
    icon: NotePencil,
    staggerClass: "ai-stagger-3",
  },
  {
    action: "continue",
    label: "Continue writing",
    description: "Pick up naturally where you left off",
    icon: TextAlignLeft,
    staggerClass: "ai-stagger-4",
  },
  {
    action: "action_items",
    label: "Extract action items",
    description: "Turn notes into a task checklist",
    icon: CheckSquare,
    staggerClass: "ai-stagger-5",
  },
  {
    action: "improve",
    label: "Improve selection",
    description: "Tighten and polish highlighted text",
    icon: TextAa,
    staggerClass: "ai-stagger-6",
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
  onApplyTitle,
  onClose,
}: {
  workspaceId: string;
  pageId: string;
  pageTitle: string;
  editor: BlockNoteEditor | null;
  canEdit: boolean;
  onApplyTitle?: (title: string) => void;
  onClose?: () => void;
}) {
  const [messages, setMessages] = useState<PanelMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [waitingFirstToken, setWaitingFirstToken] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listEndRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pinnedToBottomRef = useRef(true);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (pinnedToBottomRef.current) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, waitingFirstToken]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  async function runAi(
    action: AiAction,
    promptText?: string,
    baseHistory?: PanelMessage[]
  ) {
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

    const nextHistory = [...(baseHistory ?? messages), userMessage];
    pinnedToBottomRef.current = true;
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

  function handleRetry(assistantIndex: number) {
    if (isStreaming) return;
    const prevUser = messages[assistantIndex - 1];
    if (!prevUser || prevUser.role !== "user") return;
    const historyBefore = messages.slice(0, assistantIndex - 1);
    void runAi(prevUser.action ?? "chat", prevUser.content, historyBefore);
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleReset() {
    abortRef.current?.abort();
    setMessages([]);
    setErrorText(null);
    setInput("");
    textareaRef.current?.focus();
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
      const ok = await applyAiMarkdown(editor, content, mode, {
        currentTitle: pageTitle,
        onApplyTitle,
      });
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

  const displayTitle = pageTitle.trim() || "Untitled";

  return (
    <div
      className="flex h-full min-h-0 flex-col bg-background"
      onKeyDown={(event) => {
        if (event.key === "Escape" && isStreaming) {
          event.preventDefault();
          handleStop();
        }
      }}
    >
      {/* Unified header matching PageTopBar height */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-background/90 px-4 backdrop-blur-xs sm:h-11">
        <div className="flex min-w-0 items-center gap-2">
          <LoomMark className="h-[17px] shrink-0 text-primary" />
          <h2 className="shrink-0 text-[13px] font-medium text-foreground">
            Assistant
          </h2>
          <span
            aria-hidden="true"
            className="h-3.5 w-px shrink-0 bg-border/90"
          />
          {isStreaming ? (
            <span className="truncate text-[12px] text-primary">
              {waitingFirstToken ? "Thinking…" : "Writing…"}
            </span>
          ) : (
            <span className="truncate text-[12px] text-muted-foreground">
              {displayTitle}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {messages.length > 0 && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="New chat"
                    onClick={handleReset}
                    className="ai-rise-in size-7 rounded-lg text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95"
                  />
                }
              >
                <NotePencil className="size-4" />
              </TooltipTrigger>
              <TooltipContent side="bottom">New chat</TooltipContent>
            </Tooltip>
          )}
          {onClose && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Close AI assistant"
                    onClick={onClose}
                    className="size-7 rounded-lg text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95"
                  />
                }
              >
                <X className="size-4" />
              </TooltipTrigger>
              <TooltipContent side="left">Close assistant</TooltipContent>
            </Tooltip>
          )}
        </div>
      </header>

      {/* Scrollable conversation / empty suggestions */}
      <div
        ref={scrollRef}
        onScroll={() => {
          const el = scrollRef.current;
          if (!el) return;
          const distanceFromBottom =
            el.scrollHeight - el.scrollTop - el.clientHeight;
          pinnedToBottomRef.current = distanceFromBottom < 80;
        }}
        className="min-h-0 flex-1 overflow-y-auto px-5 py-6"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col gap-6 pt-2">
            <div className="ai-rise-in ai-stagger-1 space-y-1.5 px-2">
              <h3 className="text-[17px] leading-snug font-medium tracking-[-0.015em] text-foreground">
                What would you like to do?
              </h3>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                Draft, summarize, or edit with context from this page. Changes
                are never applied automatically.
              </p>
            </div>

            <div className="space-y-1">
              <p className="ai-rise-in ai-stagger-2 px-2 pb-1 text-[11px] font-medium tracking-wider text-muted-foreground/70 uppercase">
                Quick actions
              </p>
              <div className="flex flex-col gap-0.5">
                {QUICK_ACTIONS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.action}
                      type="button"
                      disabled={isStreaming}
                      onClick={() => void runAi(item.action)}
                      className={cn(
                        "ai-rise-in group flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-[background-color,transform] duration-150 ease-out hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.985] disabled:opacity-50",
                        item.staggerClass
                      )}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground transition-colors duration-150 group-hover:bg-background group-hover:text-foreground">
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] leading-tight font-medium text-foreground">
                          {item.label}
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                          {item.description}
                        </span>
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className="size-3.5 shrink-0 -translate-x-1 text-muted-foreground opacity-0 transition-[opacity,transform] duration-150 ease-out group-hover:translate-x-0 group-hover:opacity-100"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6 pb-3">
            {messages.map((message, index) => {
              const isLast = index === messages.length - 1;
              const isPlaceholder =
                message.role === "assistant" &&
                !message.content &&
                isLast &&
                waitingFirstToken;

              if (message.role === "user") {
                return (
                  <div key={message.id} className="ai-rise-in flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md border border-border/60 bg-muted/75 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-foreground">
                      {message.content}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={message.id}
                  className="ai-rise-in flex flex-col gap-2.5 px-0.5"
                >
                  {isPlaceholder ? (
                    <div className="space-y-2.5 pt-1" aria-hidden="true">
                      <Skeleton className="h-3.5 w-11/12 rounded-full" />
                      <Skeleton className="h-3.5 w-4/5 rounded-full" />
                      <Skeleton className="h-3.5 w-2/3 rounded-full" />
                    </div>
                  ) : (
                    <AiMarkdown content={message.content} />
                  )}

                  {!isPlaceholder &&
                    message.content &&
                    !(isStreaming && isLast) && (
                      <div className="ai-rise-in mt-1 flex flex-wrap items-center gap-1">
                        {canEdit && (
                          <>
                            {message.hasSelection && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 rounded-full border-border/80 bg-background px-2.5 text-[11.5px] font-medium text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/20 hover:bg-muted/70 active:scale-[0.96]"
                                onClick={() =>
                                  void handleApply(message.content, "replace")
                                }
                              >
                                Replace selection
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 rounded-full border-border/80 bg-background px-2.5 text-[11.5px] font-medium text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/20 hover:bg-muted/70 active:scale-[0.96]"
                              onClick={() =>
                                void handleApply(message.content, "cursor")
                              }
                            >
                              Insert
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 rounded-full px-2.5 text-[11.5px] font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted/70 hover:text-foreground active:scale-[0.96]"
                              onClick={() =>
                                void handleApply(message.content, "append")
                              }
                            >
                              Append
                            </Button>
                          </>
                        )}
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label="Copy response"
                                className="h-7 gap-1 rounded-full px-2 text-[11.5px] text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted/70 hover:text-foreground active:scale-[0.96]"
                                onClick={() =>
                                  void handleCopy(message.id, message.content)
                                }
                              />
                            }
                          >
                            {copiedId === message.id ? (
                              <Check className="size-3.5 text-success" />
                            ) : (
                              <Copy className="size-3.5" />
                            )}
                            <span>
                              {copiedId === message.id ? "Copied" : "Copy"}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="bottom">
                            Copy markdown
                          </TooltipContent>
                        </Tooltip>
                        {isLast && (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  aria-label="Retry response"
                                  className="size-7 rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted/70 hover:text-foreground active:scale-[0.96]"
                                  onClick={() => handleRetry(index)}
                                />
                              }
                            >
                              <ArrowsCounterClockwise className="size-3.5" />
                            </TooltipTrigger>
                            <TooltipContent side="bottom">
                              Regenerate
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    )}
                </div>
              );
            })}

            {errorText && (
              <p
                role="alert"
                className="ai-rise-in rounded-xl border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-destructive"
              >
                {errorText}
              </p>
            )}
            <div ref={listEndRef} />
          </div>
        )}
      </div>

      {/* Pinned composer */}
      <div className="shrink-0 px-4 pt-1.5 pb-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (isStreaming) {
              handleStop();
              return;
            }
            void runAi("chat", input);
          }}
          className="flex flex-col rounded-2xl border border-border/70 bg-card transition-[border-color,box-shadow] duration-150 focus-within:border-ring/50 focus-within:ring-2 focus-within:ring-ring/12"
        >
          <textarea
            ref={textareaRef}
            rows={1}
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
            placeholder="Ask to draft, refine, or summarize…"
            className="max-h-40 min-h-[50px] w-full resize-none bg-transparent px-3.5 pt-3 pb-1.5 text-[13.5px] leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
          />

          <div className="flex items-center justify-between gap-2 px-3 pt-1 pb-2.5">
            <span className="text-[11px] text-muted-foreground/75">
              {isStreaming
                ? "Esc to stop"
                : "Enter to send · Shift+Enter newline"}
            </span>

            <Button
              type="submit"
              size="icon"
              disabled={!isStreaming && !input.trim()}
              aria-label={isStreaming ? "Stop generating" : "Send prompt"}
              className="size-8 shrink-0 rounded-full transition-[background-color,opacity,transform] duration-150 ease-out active:scale-92"
            >
              {isStreaming ? (
                <Stop className="size-3.5" weight="fill" />
              ) : (
                <ArrowUp className="size-4" weight="bold" />
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
