"use client";

import type { BlockNoteEditor } from "@blocknote/core";
import { CommentsExtension } from "@blocknote/core/comments";
import {
  BlockNoteContext,
  ComponentsContext,
  getReferenceText,
  Thread,
  ThreadsSidebar,
  useBlockNoteEditor,
  useExtensionState,
  useThreads,
  type ComponentProps,
} from "@blocknote/react";
import {
  components,
  ShadCNComponentsContext,
  ShadCNDefaultComponents,
} from "@blocknote/shadcn";
import "@blocknote/shadcn/style.css";
import { useTheme } from "next-themes";
import { forwardRef, useMemo, useState } from "react";
import {
  ChatCircle,
  CheckCircle,
  LinkBreak,
  SidebarSimple,
} from "@phosphor-icons/react/dist/ssr";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { pickUserColor, presenceTextColor } from "@/domain/colors";
import { initialsForName } from "@/domain/presence";
import { cn } from "@/lib/utils";

type ThreadFilter = "open" | "resolved";

const ThreadCard = forwardRef<
  HTMLDivElement,
  ComponentProps["Comments"]["Card"]
>(function ThreadCard(
  { className, children, selected, headerText, onFocus, onBlur, tabIndex },
  ref
) {
  const isOrphaned = Boolean(className?.includes("bn-thread-orphaned"));

  return (
    <div
      ref={ref}
      tabIndex={tabIndex}
      onFocus={onFocus}
      onBlur={onBlur}
      className={cn(
        className,
        "ai-rise-in flex w-full flex-col gap-3 rounded-2xl border border-border/80 bg-card p-3.5 text-card-foreground outline-none transition-[border-color,background-color] duration-150 sm:p-4",
        !selected && !isOrphaned && "hover:border-foreground/15",
        selected && "border-primary/45 ring-2 ring-primary/12",
        isOrphaned && "border-dashed border-border bg-muted/25 opacity-90"
      )}
    >
      {headerText ? (
        <div className="border-l-2 border-primary/50 pl-2.5 py-0.5 text-[12px] leading-snug text-muted-foreground">
          <span className="line-clamp-2">&ldquo;{headerText}&rdquo;</span>
        </div>
      ) : (
        isOrphaned && (
          <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <LinkBreak className="size-3.5 shrink-0" />
            <span>Anchored text was deleted</span>
          </div>
        )
      )}
      {children}
    </div>
  );
});

const ThreadCardSection = forwardRef<
  HTMLDivElement,
  ComponentProps["Comments"]["CardSection"]
>(function ThreadCardSection({ className, children }, ref) {
  const isComments = className?.includes("bn-thread-comments");
  const isComposer = className?.includes("bn-thread-composer");
  return (
    <div
      ref={ref}
      className={cn(
        className,
        isComments && "flex flex-col gap-3.5",
        isComposer &&
          [
            "ml-9 rounded-xl border border-border/75 bg-muted/30 px-3 py-2 transition-[border-color,background-color] duration-150 focus-within:border-foreground/20 focus-within:bg-background",
            "[&_.bn-editor]:min-h-[24px] [&_.bn-editor]:bg-transparent [&_.bn-editor]:p-0 [&_.bn-editor]:text-[13px] [&_.bn-editor]:leading-[1.55]",
            "[&_.bn-comment-editor]:w-full [&_.bn-comment-editor]:p-0",
            "[&_.bn-block-content]:py-0",
            "[&_.bn-comment-actions-wrapper]:mt-2 [&_.bn-comment-actions-wrapper]:flex [&_.bn-comment-actions-wrapper]:justify-end [&_.bn-comment-actions-wrapper]:pt-1",
            "[&_.bn-comment-actions]:rounded-full [&_.bn-comment-actions]:border-0 [&_.bn-comment-actions]:bg-transparent [&_.bn-comment-actions]:p-0 [&_.bn-comment-actions]:shadow-none",
            "[&_.bn-comment-actions_button]:h-7 [&_.bn-comment-actions_button]:rounded-full [&_.bn-comment-actions_button]:bg-primary [&_.bn-comment-actions_button]:px-3 [&_.bn-comment-actions_button]:text-[12px] [&_.bn-comment-actions_button]:font-medium [&_.bn-comment-actions_button]:text-primary-foreground [&_.bn-comment-actions_button]:transition-[background-color,transform] [&_.bn-comment-actions_button]:duration-150 [&_.bn-comment-actions_button]:hover:bg-primary/90 [&_.bn-comment-actions_button]:active:scale-[0.96] [&_.bn-comment-actions_button]:disabled:bg-muted [&_.bn-comment-actions_button]:disabled:text-muted-foreground [&_.bn-comment-actions_button]:disabled:opacity-100",
          ].join(" ")
      )}
    >
      {children}
    </div>
  );
});

const ThreadComment = forwardRef<
  HTMLDivElement,
  ComponentProps["Comments"]["Comment"]
>(function ThreadComment(
  {
    className,
    showActions,
    authorInfo,
    timeString,
    actions,
    edited,
    emojiPickerOpen,
    children,
  },
  ref
) {
  const showToolbar = Boolean(
    actions && (showActions !== false || emojiPickerOpen)
  );
  const avatarColor =
    authorInfo !== "loading" ? pickUserColor(authorInfo.id) : null;
  const avatarTextColor = avatarColor ? presenceTextColor(avatarColor) : null;

  return (
    <div
      ref={ref}
      className={cn(
        className,
        "group relative flex flex-col gap-1 pl-9 text-[13.5px] leading-[1.55]",
        "not-last:before:absolute not-last:before:top-8 not-last:before:-bottom-2.5 not-last:before:left-[13.5px] not-last:before:w-px not-last:before:bg-border/80",
        "[&_.bn-editor]:min-h-0 [&_.bn-editor]:bg-transparent [&_.bn-editor]:p-0 [&_.bn-editor]:font-sans [&_.bn-editor]:text-[13.5px] [&_.bn-editor]:leading-[1.55]",
        "[&_.bn-comment-editor]:w-full [&_.bn-comment-editor]:p-0",
        "[&_.bn-block-content]:py-0",
        "[&_.bn-resolved-text]:mt-0.5 [&_.bn-resolved-text]:inline-flex [&_.bn-resolved-text]:items-center [&_.bn-resolved-text]:gap-1 [&_.bn-resolved-text]:rounded-full [&_.bn-resolved-text]:bg-success/10 [&_.bn-resolved-text]:px-2.5 [&_.bn-resolved-text]:py-0.5 [&_.bn-resolved-text]:text-[11.5px] [&_.bn-resolved-text]:font-medium [&_.bn-resolved-text]:not-italic [&_.bn-resolved-text]:text-success",
        "[&_.bn-comment-reactions]:mt-2 [&_.bn-comment-reactions]:flex [&_.bn-comment-reactions]:flex-wrap [&_.bn-comment-reactions]:gap-1.5",
        "[&_.bn-comment-reaction]:inline-flex [&_.bn-comment-reaction]:h-6 [&_.bn-comment-reaction]:items-center [&_.bn-comment-reaction]:rounded-full [&_.bn-comment-reaction]:border [&_.bn-comment-reaction]:border-border/80 [&_.bn-comment-reaction]:bg-muted/40 [&_.bn-comment-reaction]:px-2 [&_.bn-comment-reaction]:text-[12px] [&_.bn-comment-reaction]:tabular-nums [&_.bn-comment-reaction]:transition-colors [&_.bn-comment-reaction]:hover:border-foreground/15 [&_.bn-comment-reaction]:hover:bg-muted/80 [&_.bn-comment-reaction[data-selected=true]]:border-primary/40 [&_.bn-comment-reaction[data-selected=true]]:bg-primary/10 [&_.bn-comment-reaction[data-selected=true]]:text-primary [&_.bn-comment-reaction[aria-pressed=true]]:border-primary/40 [&_.bn-comment-reaction[aria-pressed=true]]:bg-primary/10 [&_.bn-comment-reaction[aria-pressed=true]]:text-primary",
        "[&_.bn-comment-actions-wrapper]:mt-2 [&_.bn-comment-actions-wrapper]:flex [&_.bn-comment-actions-wrapper]:justify-end [&_.bn-comment-actions-wrapper]:gap-1.5"
      )}
    >
      {showToolbar && (
        <div
          className={cn(
            "bn-comment-toolbar absolute -top-1.5 right-0 z-10 flex items-center gap-0.5 rounded-full border border-border/90 bg-popover/95 p-0.5 shadow-sm backdrop-blur-xs transition-opacity duration-150",
            "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
            (showActions === true || emojiPickerOpen) && "opacity-100",
            "[&_.bn-action-toolbar]:border-0 [&_.bn-action-toolbar]:bg-transparent [&_.bn-action-toolbar]:p-0 [&_.bn-action-toolbar]:shadow-none",
            "[&_button]:size-7 [&_button]:rounded-full [&_button]:text-muted-foreground [&_button]:transition-colors [&_button]:hover:bg-muted [&_button]:hover:text-foreground sm:[&_button]:size-6"
          )}
          data-show={emojiPickerOpen ? true : (showActions ?? true)}
        >
          {actions}
        </div>
      )}

      {authorInfo === "loading" ? (
        <>
          <Skeleton className="absolute top-0 left-0 size-7 rounded-full" />
          <Skeleton className="mt-1 h-3.5 w-24 rounded-full" />
        </>
      ) : (
        <>
          <Avatar className="absolute top-0 left-0 size-7 ring-1 ring-border/40">
            <AvatarImage src={authorInfo.avatarUrl} alt={authorInfo.username} />
            <AvatarFallback
              className="text-[10.5px] font-medium"
              style={
                avatarColor && avatarTextColor
                  ? { backgroundColor: avatarColor, color: avatarTextColor }
                  : undefined
              }
            >
              {initialsForName(authorInfo.username)}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 items-baseline gap-1.5 pr-16">
            <span className="truncate text-[13px] font-medium text-foreground">
              {authorInfo.username}
            </span>
            <span className="shrink-0 text-[11.5px] tabular-nums text-muted-foreground">
              {timeString}
              {edited ? " · edited" : ""}
            </span>
          </div>
        </>
      )}

      <div className="min-w-0 text-foreground/90">{children}</div>
    </div>
  );
});

const ExpandRepliesButton = forwardRef<
  HTMLButtonElement,
  ComponentProps["Comments"]["ExpandSectionsPrompt"]
>(function ExpandRepliesButton({ className, children }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        className,
        "ml-9 w-fit cursor-pointer rounded-full border border-border/75 bg-muted/35 px-2.5 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:border-foreground/15 hover:bg-muted/75 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      )}
    >
      {children}
    </button>
  );
});

const commentComponents = {
  ...components,
  Comments: {
    ...components.Comments,
    Card: ThreadCard,
    CardSection: ThreadCardSection,
    Comment: ThreadComment,
    ExpandSectionsPrompt: ExpandRepliesButton,
  },
};

function EmptyComments({
  canComment,
  filter,
  hasAnyThreads,
  onSwitchFilter,
}: {
  canComment: boolean;
  filter: ThreadFilter;
  hasAnyThreads: boolean;
  onSwitchFilter: (next: ThreadFilter) => void;
}) {
  if (hasAnyThreads && filter === "open") {
    return (
      <div className="ai-rise-in flex flex-col items-center gap-3 px-6 py-16 text-center">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-success/10 text-success">
          <CheckCircle className="size-5" />
        </span>
        <div className="space-y-1">
          <p className="text-[14px] font-medium text-foreground">
            All caught up
          </p>
          <p className="max-w-[230px] text-[13px] leading-relaxed text-muted-foreground">
            Every comment thread on this page has been resolved.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onSwitchFilter("resolved")}
          className="mt-1 h-8 rounded-full px-3.5 text-[12px] font-medium"
        >
          View resolved
        </Button>
      </div>
    );
  }

  if (hasAnyThreads && filter === "resolved") {
    return (
      <div className="ai-rise-in flex flex-col items-center gap-3 px-6 py-16 text-center">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-muted/75 text-muted-foreground">
          <ChatCircle className="size-5" />
        </span>
        <div className="space-y-1">
          <p className="text-[14px] font-medium text-foreground">
            No resolved comments
          </p>
          <p className="max-w-[230px] text-[13px] leading-relaxed text-muted-foreground">
            Resolved threads will appear here for reference.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="ai-rise-in flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span className="flex size-11 items-center justify-center rounded-2xl bg-muted/75 text-muted-foreground">
        <ChatCircle className="size-5" />
      </span>
      <div className="space-y-1">
        <p className="text-[14px] font-medium text-foreground">
          No comments yet
        </p>
        <p className="max-w-[235px] text-[13px] leading-relaxed text-muted-foreground">
          {canComment
            ? "Select text in the page and choose Comment to start a thread."
            : "Comments on this page will appear here."}
        </p>
      </div>
    </div>
  );
}

function FilterTabs({
  filter,
  onChange,
  openCount,
  resolvedCount,
}: {
  filter: ThreadFilter;
  onChange: (next: ThreadFilter) => void;
  openCount: number;
  resolvedCount: number;
}) {
  return (
    <div
      role="tablist"
      aria-label="Filter comments"
      className="flex shrink-0 items-center gap-5 border-b border-border/80 px-4"
    >
      {(
        [
          { id: "open", label: "Open", count: openCount },
          { id: "resolved", label: "Resolved", count: resolvedCount },
        ] as const
      ).map((tab) => {
        const active = filter === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative inline-flex h-10 cursor-pointer items-center gap-1.5 text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:h-9",
              active
                ? "font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span>{tab.label}</span>
            <span
              className={cn(
                "rounded-full px-1.5 py-px text-[11px] font-medium tabular-nums transition-colors",
                active
                  ? "bg-muted text-foreground"
                  : "bg-transparent text-muted-foreground/75"
              )}
            >
              {tab.count}
            </span>
            {active && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-primary"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

function CommentsHeader({
  openCount,
  onClose,
}: {
  openCount: number;
  onClose?: () => void;
}) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-background/90 px-4 backdrop-blur-xs sm:h-11">
      <div className="flex min-w-0 items-center gap-2">
        <ChatCircle className="size-4 shrink-0 text-muted-foreground" />
        <h2 className="shrink-0 text-[13px] font-medium text-foreground">
          Comments
        </h2>
        {openCount > 0 && (
          <span className="rounded-full bg-muted px-1.5 py-px text-[11px] font-medium tabular-nums text-muted-foreground">
            {openCount}
          </span>
        )}
      </div>

      {onClose && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close comments"
                onClick={onClose}
                className="size-8 rounded-lg text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95 sm:size-7"
              />
            }
          >
            <SidebarSimple className="size-4 -scale-x-100" />
          </TooltipTrigger>
          <TooltipContent side="left">Close comments</TooltipContent>
        </Tooltip>
      )}
    </header>
  );
}

function ThreadListContent({
  canComment,
  filter,
  setFilter,
  onClose,
}: {
  canComment: boolean;
  filter: ThreadFilter;
  setFilter: (next: ThreadFilter) => void;
  onClose?: () => void;
}) {
  const editor = useBlockNoteEditor();
  const threads = useThreads();
  const threadPositions = useExtensionState(CommentsExtension, {
    selector: (state) => state.threadPositions,
  });

  const { openCount, resolvedCount, filteredThreads } = useMemo(() => {
    let open = 0;
    let resolved = 0;
    const items = Array.from(threads.values()).sort((a, b) => {
      const aFrom = threadPositions.get(a.id)?.from ?? Number.MAX_VALUE;
      const bFrom = threadPositions.get(b.id)?.from ?? Number.MAX_VALUE;
      if (aFrom !== bFrom) return aFrom - bFrom;
      return a.createdAt.getTime() - b.createdAt.getTime();
    });

    for (const thread of items) {
      if (thread.resolved) resolved += 1;
      else open += 1;
    }

    const filtered = items.filter((thread) =>
      filter === "resolved" ? thread.resolved : !thread.resolved
    );
    return {
      openCount: open,
      resolvedCount: resolved,
      filteredThreads: filtered,
    };
  }, [threads, threadPositions, filter]);

  const hasAnyThreads = openCount + resolvedCount > 0;

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <CommentsHeader openCount={openCount} onClose={onClose} />

      {hasAnyThreads && (
        <FilterTabs
          filter={filter}
          onChange={setFilter}
          openCount={openCount}
          resolvedCount={resolvedCount}
        />
      )}

      <div className="min-h-0 flex-1 overflow-y-auto [&_.bn-threads-sidebar]:gap-3 [&_.bn-threads-sidebar]:rounded-none [&_.bn-threads-sidebar]:p-3.5 sm:[&_.bn-threads-sidebar]:p-4">
        {filteredThreads.length === 0 ? (
          <EmptyComments
            canComment={canComment}
            filter={filter}
            hasAnyThreads={hasAnyThreads}
            onSwitchFilter={setFilter}
          />
        ) : canComment ? (
          <ThreadsSidebar filter={filter} sort="position" />
        ) : (
          <div className="flex flex-col gap-3 p-3.5 sm:p-4">
            {filteredThreads.map((thread) => {
              const position = threadPositions.get(thread.id);
              return (
                <Thread
                  key={thread.id}
                  thread={thread}
                  selected={false}
                  orphaned={position === undefined}
                  referenceText={getReferenceText(editor, position)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function CommentsPanel({
  editor,
  canComment,
  onClose,
}: {
  editor: BlockNoteEditor | null;
  canComment: boolean;
  onClose?: () => void;
}) {
  const { resolvedTheme } = useTheme();
  const [filter, setFilter] = useState<ThreadFilter>("open");
  const colorScheme: "light" | "dark" =
    resolvedTheme === "dark" ? "dark" : "light";
  const contextValue = useMemo(
    () => (editor ? { editor, colorSchemePreference: colorScheme } : null),
    [editor, colorScheme]
  );

  if (!editor || !contextValue) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-background">
        <CommentsHeader openCount={0} onClose={onClose} />
        <div className="space-y-3 p-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="bn-shadcn flex h-full min-h-0 flex-col bg-background"
      data-color-scheme={colorScheme}
    >
      <ShadCNComponentsContext.Provider value={ShadCNDefaultComponents}>
        <ComponentsContext.Provider value={commentComponents}>
          <BlockNoteContext.Provider value={contextValue}>
            <ThreadListContent
              canComment={canComment}
              filter={filter}
              setFilter={setFilter}
              onClose={onClose}
            />
          </BlockNoteContext.Provider>
        </ComponentsContext.Provider>
      </ShadCNComponentsContext.Provider>
    </div>
  );
}
