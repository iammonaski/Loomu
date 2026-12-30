"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { BlockNoteEditor } from "@blocknote/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CommentsExtension } from "@blocknote/core/comments";
import { formatDistanceToNow } from "date-fns";
import {
  ArrowsClockwise,
  ChatCircle,
  Eye,
  FileText,
  FileX,
  Lock,
  ShieldCheck,
  SpinnerGap,
  Trash,
  WifiSlash,
  X,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { useTRPC } from "@/client/trpc";
import { usePageCollab } from "@/client/use-page-collab";
import { can, canEditPage } from "@/domain/permissions";
import { ViewerSummarizeButton } from "@/components/ai/viewer-summarize-button";
import { LoomMark } from "@/components/brand/loom-logo";
import { CommentInlineHints } from "@/components/editor/comment-inline-hints";
import { PageIconPicker } from "@/components/editor/emoji-picker";
import { FloatingToc } from "@/components/editor/floating-toc";
import { AccessLostDialog } from "@/components/layout/access-lost-dialog";
import { WorkspaceSidebarTrigger } from "@/components/layout/workspace-frame";
import { PageTopBar } from "@/components/presence/page-top-bar";
import { useWorkspacePresence } from "@/components/presence/workspace-presence";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const WIDE_DESKTOP_QUERY = "(min-width: 1024px)";

function subscribeWideDesktop(onStoreChange: () => void): () => void {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {};
  }
  const media = window.matchMedia(WIDE_DESKTOP_QUERY);
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function getWideDesktopSnapshot(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return true;
  }
  return window.matchMedia(WIDE_DESKTOP_QUERY).matches;
}

function useIsWideDesktop(): boolean {
  return useSyncExternalStore(
    subscribeWideDesktop,
    getWideDesktopSnapshot,
    () => true
  );
}

function EditorLinesSkeleton() {
  return (
    <div className="space-y-3 pt-1" aria-hidden="true">
      <Skeleton className="h-4 w-full rounded-lg" />
      <Skeleton className="h-4 w-11/12 rounded-lg" />
      <Skeleton className="h-4 w-4/5 rounded-lg" />
    </div>
  );
}

const CollabEditor = dynamic(
  () =>
    import("@/components/editor/collab-editor").then((mod) => mod.CollabEditor),
  {
    ssr: false,
    loading: () => <EditorLinesSkeleton />,
  }
);

const CommentsPanel = dynamic(
  () =>
    import("@/components/comments/comments-panel").then(
      (mod) => mod.CommentsPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-2 p-4">
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-20 rounded-2xl" />
      </div>
    ),
  }
);

const AiPanel = dynamic(
  () => import("@/components/ai/ai-panel").then((mod) => mod.AiPanel),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-2 p-4">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-14 rounded-2xl" />
        <Skeleton className="h-14 rounded-2xl" />
      </div>
    ),
  }
);

interface PageData {
  id: string;
  workspaceId: string;
  title: string;
  icon: string | null;
  updatedAt: string;
  lockedAt: string | null;
  publishedAt: string | null;
  shareToken: string | null;
  role: "owner" | "editor" | "viewer";
  breadcrumbs: { id: string; title: string; icon: string | null }[];
}

function PageBody({
  workspaceId,
  pageId,
  page,
  userId,
  userName,
}: {
  workspaceId: string;
  pageId: string;
  page: PageData;
  userId: string;
  userName: string;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const isWideDesktop = useIsWideDesktop();
  const [editor, setEditor] = useState<BlockNoteEditor | null>(null);
  const [rightPanel, setRightPanel] = useState<"comments" | "ai" | null>(null);
  const [lockDialogOpen, setLockDialogOpen] = useState(false);
  const [openCommentCount, setOpenCommentCount] = useState(0);
  const commentsOpen = rightPanel === "comments";
  const [titleDraft, setTitleDraft] = useState({
    base: page.title,
    value: page.title,
  });
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const editorContentWrapperRef = useRef<HTMLDivElement>(null);
  const title = titleDraft.base === page.title ? titleDraft.value : page.title;
  const isLocked = page.lockedAt !== null;
  const canLock = can(page.role, "pages:lock");
  const isPublished = page.publishedAt !== null;
  const canPublish = can(page.role, "pages:publish");
  const canEdit = canEditPage(page.role, isLocked);
  const canUseAi = can(page.role, "ai:use") && canEdit;
  const activeRightPanel = rightPanel === "ai" && !canUseAi ? null : rightPanel;
  const handleEditorReady = useCallback(
    (nextEditor: BlockNoteEditor | null) => {
      setEditor(nextEditor);
    },
    []
  );

  // Track the real open comment thread count from BlockNote's thread store.
  useEffect(() => {
    if (!editor) {
      queueMicrotask(() => setOpenCommentCount(0));
      return;
    }
    const commentsExtension = editor.getExtension(CommentsExtension);
    const threadStore = commentsExtension?.threadStore;
    if (!threadStore) return;

    const updateCount = () => {
      let count = 0;
      for (const thread of threadStore.getThreads().values()) {
        if (!thread.resolved) count += 1;
      }
      setOpenCommentCount(count);
    };

    queueMicrotask(updateCount);
    return threadStore.subscribe(updateCount);
  }, [editor]);

  function setTitle(value: string) {
    setTitleDraft({ base: page.title, value });
  }

  useEffect(() => {
    const element = titleRef.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${element.scrollHeight}px`;
  }, [title]);

  const refreshAccess = useCallback(() => {
    void Promise.all([
      queryClient.invalidateQueries({
        queryKey: trpc.pages.get.queryKey({ pageId }),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.workspaces.get.queryKey({ workspaceId }),
      }),
    ]);
  }, [queryClient, trpc, pageId, workspaceId]);

  const { connection, pill, accessLost } = usePageCollab(pageId, {
    onAuthenticated: refreshAccess,
  });

  const setPageIcon = useMutation(
    trpc.pages.setIcon.mutationOptions({
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: trpc.pages.list.queryKey({ workspaceId }),
          }),
          queryClient.invalidateQueries({
            queryKey: trpc.pages.get.queryKey({ pageId }),
          }),
        ]);
      },
      onError: () => toast.error("Couldn't save that change. Try again"),
    })
  );

  const renamePage = useMutation(
    trpc.pages.rename.mutationOptions({
      onSuccess: async (updated) => {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: trpc.pages.list.queryKey({ workspaceId }),
          }),
          queryClient.invalidateQueries({
            queryKey: trpc.pages.get.queryKey({ pageId }),
          }),
        ]);
        setTitleDraft({ base: updated.title, value: updated.title });
      },
      onError: () => toast.error("Couldn't save that change. Try again"),
    })
  );

  const setPageLocked = useMutation(
    trpc.pages.setLocked.mutationOptions({
      onSuccess: async (updated) => {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: trpc.pages.list.queryKey({ workspaceId }),
          }),
          queryClient.invalidateQueries({
            queryKey: trpc.pages.get.queryKey({ pageId }),
          }),
        ]);
        setLockDialogOpen(false);
        toast.success(updated.lockedAt ? "Page locked" : "Page unlocked");
      },
      onError: () => toast.error("Couldn't save that change. Try again"),
    })
  );

  const setPagePublished = useMutation(
    trpc.pages.setPublished.mutationOptions({
      onSuccess: async (updated) => {
        await queryClient.invalidateQueries({
          queryKey: trpc.pages.get.queryKey({ pageId }),
        });
        toast.success(
          updated.publishedAt ? "Page published to the web" : "Page unpublished"
        );
      },
      onError: () => toast.error("Couldn't save that change. Try again"),
    })
  );

  const regenerateShareToken = useMutation(
    trpc.pages.regenerateShareToken.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: trpc.pages.get.queryKey({ pageId }),
        });
        toast.success("Public link reset");
      },
      onError: () => toast.error("Couldn't reset the link. Try again"),
    })
  );

  async function handleResetShareLink() {
    await regenerateShareToken.mutateAsync({ pageId });
  }

  function handleToggleLock() {
    if (isLocked) {
      setPageLocked.mutate({ pageId, locked: false });
      return;
    }
    setLockDialogOpen(true);
  }

  function handleApplyAiTitle(nextTitle: string) {
    const trimmed = nextTitle.trim();
    if (!trimmed || !canEdit) return;
    setTitle(trimmed);
    renamePage.mutate({ pageId, title: trimmed });
  }

  function commitTitle() {
    if (!canEdit) return;
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(page.title);
      return;
    }
    if (trimmed !== page.title) {
      renamePage.mutate({ pageId, title: trimmed });
    } else if (trimmed !== title) {
      setTitle(trimmed);
    }
  }

  function focusEditorAt(placement: "start" | "end") {
    if (!canEdit || !editor) return;
    const blocks = editor.document;
    const target =
      placement === "start" ? blocks[0] : blocks[blocks.length - 1];
    if (!target) return;
    editor.focus();
    editor.setTextCursorPosition(target, placement);
  }

  function handleArticleClick(event: React.MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    if (
      target.closest(
        "button, a, input, textarea, select, [contenteditable='true'], [role='option'], [role='menu']"
      )
    ) {
      return;
    }
    focusEditorAt("end");
  }

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <PageTopBar
          workspaceId={workspaceId}
          pageId={pageId}
          breadcrumbs={page.breadcrumbs}
          pill={pill}
          commentsOpen={commentsOpen}
          onToggleComments={() =>
            setRightPanel((current) =>
              current === "comments" ? null : "comments"
            )
          }
          openCommentCount={openCommentCount}
          aiOpen={activeRightPanel === "ai"}
          onToggleAi={() =>
            setRightPanel((current) => (current === "ai" ? null : "ai"))
          }
          canUseAi={canUseAi}
          editor={editor}
          pageTitle={title}
          isLocked={isLocked}
          canLock={canLock}
          lockPending={setPageLocked.isPending}
          onToggleLock={handleToggleLock}
          isPublished={isPublished}
          shareToken={page.shareToken}
          canPublish={canPublish}
          publishPending={setPagePublished.isPending}
          onSetPublished={(published) =>
            setPagePublished.mutate({ pageId, published })
          }
          onResetShareLink={handleResetShareLink}
        />

        {(pill.kind === "offline" || !canEdit) && (
          <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-border/80 bg-muted/25 px-4 py-1.5 sm:px-5">
            {pill.kind === "offline" && (
              <p
                role="status"
                className="flex items-center gap-2 text-xs text-warning"
              >
                <WifiSlash className="size-3.5 shrink-0" />
                You&apos;re offline. Changes will sync when you&apos;re back.
              </p>
            )}
            {!canEdit && (
              <p
                role="status"
                className="flex items-center gap-2 text-xs text-muted-foreground"
              >
                {isLocked ? (
                  <>
                    <Lock className="size-3.5 shrink-0" />
                    This page is locked by the owner
                  </>
                ) : (
                  <>
                    <Eye className="size-3.5 shrink-0" />
                    You have view-only access
                  </>
                )}
              </p>
            )}
          </div>
        )}

        <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
          <div
            ref={scrollContainerRef}
            className="h-full overflow-x-hidden overflow-y-auto"
          >
            <div ref={editorContentWrapperRef} className="relative min-h-full">
              <article
                className="mx-auto flex min-h-full w-full max-w-[760px] cursor-text flex-col px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-10 sm:pt-12 sm:pb-20 lg:px-12"
                onClick={handleArticleClick}
              >
                <div className="flex flex-col">
                  <div className="mb-1.5 flex min-h-7 items-center">
                    <PageIconPicker
                      icon={page.icon}
                      canEdit={canEdit}
                      pending={setPageIcon.isPending}
                      onSelect={(icon) => setPageIcon.mutate({ pageId, icon })}
                    />
                  </div>
                  <textarea
                    ref={titleRef}
                    rows={1}
                    aria-label="Page title"
                    placeholder="Untitled"
                    readOnly={!canEdit}
                    maxLength={200}
                    className="w-full resize-none overflow-hidden rounded-md bg-transparent p-0 text-[28px] font-semibold leading-[1.18] tracking-[-0.025em] text-foreground outline-none placeholder:text-muted-foreground/35 focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:ring-offset-4 focus-visible:ring-offset-background sm:text-[38px] sm:leading-[1.15] lg:text-[42px]"
                    value={title}
                    onChange={(event) =>
                      setTitle(event.target.value.replace(/\n/g, " "))
                    }
                    onBlur={commitTitle}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        event.currentTarget.blur();
                        focusEditorAt("start");
                      }
                      if (event.key === "Escape") {
                        event.preventDefault();
                        setTitle(page.title);
                      }
                    }}
                  />
                  {page.updatedAt && (
                    <p className="mt-2.5 text-xs text-muted-foreground/70">
                      Edited{" "}
                      {formatDistanceToNow(new Date(page.updatedAt), {
                        addSuffix: true,
                      })}
                    </p>
                  )}
                </div>

                <div className="mt-6">
                  {connection ? (
                    <CollabEditor
                      key={connection.id}
                      doc={connection.doc}
                      provider={connection.provider}
                      userId={userId}
                      userName={userName}
                      workspaceId={workspaceId}
                      role={page.role}
                      editable={canEdit}
                      onEditorReady={handleEditorReady}
                    />
                  ) : (
                    <EditorLinesSkeleton />
                  )}
                </div>

                {!canEdit && connection && (
                  <ViewerSummarizeButton
                    key={pageId}
                    workspaceId={workspaceId}
                    pageId={pageId}
                    pageTitle={title}
                    editor={editor}
                  />
                )}
              </article>
              <CommentInlineHints
                editor={editor}
                workspaceId={workspaceId}
                containerRef={editorContentWrapperRef}
              />
            </div>
          </div>
          <FloatingToc
            editor={editor}
            scrollContainerRef={scrollContainerRef}
          />
        </div>
      </div>

      {activeRightPanel && isWideDesktop && (
        <aside
          aria-label={activeRightPanel === "comments" ? "Comments" : "Koda"}
          className={cn(
            "hidden shrink-0 flex-col border-l border-border/80 lg:flex lg:w-[320px] xl:w-[364px] 2xl:w-[392px]",
            activeRightPanel === "ai"
              ? "ai-panel-enter bg-background"
              : "animate-in bg-muted/15 duration-200 ease-out fade-in-0 slide-in-from-right-2"
          )}
        >
          {activeRightPanel === "comments" ? (
            <>
              <div className="flex h-12 shrink-0 items-center justify-between border-b border-border/80 bg-background/90 px-4 backdrop-blur-xs sm:h-11">
                <div className="flex items-center gap-2">
                  <ChatCircle className="size-4 text-muted-foreground" />
                  <h2 className="text-[13px] font-medium">Comments</h2>
                  {openCommentCount > 0 && (
                    <span className="rounded-full bg-muted px-1.5 py-px text-[11px] font-medium tabular-nums text-muted-foreground">
                      {openCommentCount}
                    </span>
                  )}
                </div>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Close comments"
                        onClick={() => setRightPanel(null)}
                        className="size-7 rounded-lg text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95"
                      />
                    }
                  >
                    <X className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent side="left">Close comments</TooltipContent>
                </Tooltip>
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                <CommentsPanel editor={editor} canComment={canEdit} />
              </div>
            </>
          ) : (
            <div className="min-h-0 flex-1 overflow-hidden">
              <AiPanel
                key={pageId}
                workspaceId={workspaceId}
                pageId={pageId}
                pageTitle={title}
                editor={editor}
                canEdit={canEdit}
                onApplyTitle={handleApplyAiTitle}
                onClose={() => setRightPanel(null)}
              />
            </div>
          )}
        </aside>
      )}

      <AccessLostDialog
        open={accessLost}
        title="This page is no longer available"
        description="It may have been deleted, or your access may have been removed."
        actionLabel="Go to workspace home"
        actionHref={`/w/${workspaceId}`}
      />

      {canUseAi && activeRightPanel !== "ai" && (
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                aria-label="Open Koda"
                aria-expanded={false}
                onClick={() => setRightPanel("ai")}
                className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-popover text-foreground shadow-lg ring-1 ring-foreground/10 transition-[transform,box-shadow,background-color,border-color] duration-150 hover:scale-105 hover:bg-accent hover:shadow-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none active:scale-95 dark:border-foreground/25 dark:bg-secondary dark:ring-foreground/15 sm:right-6 sm:bottom-6 sm:size-12"
              />
            }
          >
            <LoomMark className="h-[22px] sm:h-6" />
          </TooltipTrigger>
          <TooltipContent side="left">Ask Koda</TooltipContent>
        </Tooltip>
      )}

      <Dialog
        open={lockDialogOpen}
        onOpenChange={(open) => {
          if (!setPageLocked.isPending) setLockDialogOpen(open);
        }}
      >
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[440px]">
          <div className="space-y-5 p-6">
            <div className="flex items-start gap-3.5 pr-8">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                <Lock className="size-5" weight="duotone" />
              </span>
              <DialogHeader className="gap-1 p-0 pr-0">
                <DialogTitle className="text-[17px] leading-snug font-medium tracking-[-0.015em] text-foreground">
                  Lock this page?
                </DialogTitle>
                <DialogDescription className="text-[13px] leading-relaxed text-muted-foreground">
                  Restrict editing and comments to workspace owners until
                  unlocked.
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-muted/40 px-3 py-2.5">
              <span
                aria-hidden="true"
                className="flex size-6 shrink-0 items-center justify-center rounded-md bg-background text-sm ring-1 ring-border/70"
              >
                {page.icon ?? (
                  <FileText className="size-3.5 text-muted-foreground" />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">
                {title || "Untitled"}
              </span>
              <span className="shrink-0 rounded-full border border-border/70 bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                Page
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                What will happen
              </p>
              <ul className="divide-y divide-border/70 rounded-xl border border-border/80 bg-background">
                <li className="flex items-start gap-3 px-3.5 py-2.5">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-warning/10 text-warning">
                    <Eye className="size-3.5" weight="bold" />
                  </span>
                  <span className="min-w-0 text-[13px]">
                    <span className="font-medium text-foreground">
                      Members become read-only
                    </span>
                    <span className="block text-[12.5px] leading-snug text-muted-foreground">
                      Editors and viewers can read, but not edit, comment,
                      rename, move, or delete.
                    </span>
                  </span>
                </li>
                <li className="flex items-start gap-3 px-3.5 py-2.5">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <ArrowsClockwise className="size-3.5" weight="bold" />
                  </span>
                  <span className="min-w-0 text-[13px]">
                    <span className="font-medium text-foreground">
                      Active connections refresh
                    </span>
                    <span className="block text-[12.5px] leading-snug text-muted-foreground">
                      Anyone currently editing will reconnect in read-only mode.
                    </span>
                  </span>
                </li>
                <li className="flex items-start gap-3 px-3.5 py-2.5">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
                    <ShieldCheck className="size-3.5" weight="bold" />
                  </span>
                  <span className="min-w-0 text-[13px]">
                    <span className="font-medium text-foreground">
                      Owners keep full control
                    </span>
                    <span className="block text-[12.5px] leading-snug text-muted-foreground">
                      You can still edit freely and unlock this page anytime.
                    </span>
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <DialogFooter className="m-0 border-t border-border/80 bg-muted/35 px-6 py-3.5">
            <Button
              variant="outline"
              disabled={setPageLocked.isPending}
              onClick={() => setLockDialogOpen(false)}
              className="h-9 rounded-full px-4"
            >
              Cancel
            </Button>
            <Button
              disabled={setPageLocked.isPending}
              onClick={() => setPageLocked.mutate({ pageId, locked: true })}
              className="h-9 rounded-full px-4"
            >
              {setPageLocked.isPending ? (
                <SpinnerGap className="size-4 animate-spin" />
              ) : (
                <Lock className="size-4" />
              )}
              Lock page
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {activeRightPanel && !isWideDesktop && (
        <Sheet
          open={Boolean(activeRightPanel)}
          onOpenChange={(open) => {
            if (!open) setRightPanel(null);
          }}
        >
          <SheetContent
            side="right"
            showCloseButton={activeRightPanel === "comments"}
            className={cn(
              "inset-x-0! w-full! max-w-none! gap-0 border-l-0! p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] md:left-auto! md:max-w-[420px]! md:border-l!",
              activeRightPanel === "ai" ? "bg-background" : "bg-muted/15"
            )}
          >
            {activeRightPanel === "comments" ? (
              <>
                <SheetHeader className="border-b border-border/70 bg-background px-4 py-3 pr-12">
                  <SheetTitle className="flex items-center gap-2 text-[13px] font-medium">
                    <ChatCircle className="size-4 text-muted-foreground" />
                    Comments
                    {openCommentCount > 0 && (
                      <span className="rounded-full bg-muted px-1.5 py-px text-[11px] font-medium tabular-nums text-muted-foreground">
                        {openCommentCount}
                      </span>
                    )}
                  </SheetTitle>
                  <SheetDescription className="sr-only">
                    Comment threads for this page
                  </SheetDescription>
                </SheetHeader>
                <div className="min-h-0 flex-1 overflow-hidden">
                  <CommentsPanel editor={editor} canComment={canEdit} />
                </div>
              </>
            ) : (
              <>
                <SheetTitle className="sr-only">Koda</SheetTitle>
                <SheetDescription className="sr-only">
                  Koda writing assistant for this page
                </SheetDescription>
                <div className="min-h-0 flex-1 overflow-hidden">
                  <AiPanel
                    key={pageId}
                    workspaceId={workspaceId}
                    pageId={pageId}
                    pageTitle={title}
                    editor={editor}
                    canEdit={canEdit}
                    onApplyTitle={handleApplyAiTitle}
                    onClose={() => setRightPanel(null)}
                  />
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

export function PageLoadingSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-border/80 px-4">
        <Skeleton className="h-4 w-40 rounded-lg" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="size-7 rounded-lg" />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col px-5 pt-9 sm:px-10 sm:pt-12 lg:px-12">
        <Skeleton className="mb-3 h-7 w-20 rounded-lg" />
        <Skeleton className="h-11 w-2/3 rounded-lg" />
        <Skeleton className="mt-3 h-3 w-28 rounded-full" />
        <div className="mt-8">
          <EditorLinesSkeleton />
        </div>
      </div>
    </div>
  );
}

export function PageClient({
  workspaceId,
  pageId,
}: {
  workspaceId: string;
  pageId: string;
}) {
  const trpc = useTRPC();
  const { currentUserId, currentUserName } = useWorkspacePresence();
  const pageQuery = useQuery(trpc.pages.get.queryOptions({ pageId }));

  if (pageQuery.isLoading) {
    return <PageLoadingSkeleton />;
  }

  if (pageQuery.isError || !pageQuery.data) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center border-b border-border/80 px-2 pt-[env(safe-area-inset-top)] sm:h-11 sm:px-3">
          <WorkspaceSidebarTrigger />
        </header>
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl border border-border/80 bg-muted/45 text-muted-foreground">
              <FileX className="size-5" />
            </span>
            <div className="space-y-1.5">
              <h1 className="text-[20px] font-medium tracking-[-0.015em] text-foreground">
                This page is unavailable
              </h1>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                It may have been moved to Trash or you may no longer have access
                to it.
              </p>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <Button
                render={
                  <Link href={`/w/${workspaceId}`}>Go to workspace home</Link>
                }
                nativeButton={false}
                className="h-9 rounded-full px-4 text-[13px]"
              />
              <Button
                variant="outline"
                render={
                  <Link href={`/w/${workspaceId}/trash`}>
                    <Trash className="size-4" />
                    Open Trash
                  </Link>
                }
                nativeButton={false}
                className="h-9 rounded-full px-4 text-[13px]"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <PageBody
      key={pageQuery.data.id}
      workspaceId={workspaceId}
      pageId={pageId}
      page={pageQuery.data}
      userId={currentUserId}
      userName={currentUserName}
    />
  );
}
