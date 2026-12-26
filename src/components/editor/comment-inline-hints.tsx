"use client";

import type { BlockNoteEditor, User } from "@blocknote/core";
import { BlockNoteContext, useThreads } from "@blocknote/react";
import { ChatCircle } from "@phosphor-icons/react/dist/ssr";
import { formatDistanceToNowStrict } from "date-fns";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createCommentUserResolver } from "@/client/comments";
import { useTRPCClient } from "@/client/trpc";

interface CommentInlineHintsProps {
  editor: BlockNoteEditor | null;
  workspaceId: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

interface HoveredHint {
  threadId: string;
  top: number;
  left: number;
  placeBelow: boolean;
  author: string;
  time: string;
}

const TOOLTIP_OFFSET_PX = 6;
const EDGE_PADDING_PX = 12;

function formatShortTime(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return "just now";
  return formatDistanceToNowStrict(date, { addSuffix: true });
}

function getHintPositionForMark(
  markEl: HTMLElement,
  containerRect: DOMRect
): { top: number; left: number; placeBelow: boolean } | null {
  const rect = markEl.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;

  const rawLeft = rect.left - containerRect.left + rect.width / 2;
  const minLeft = EDGE_PADDING_PX + 72;
  const maxLeft = Math.max(minLeft, containerRect.width - EDGE_PADDING_PX - 72);
  const left = Math.min(Math.max(rawLeft, minLeft), maxLeft);

  const spaceAbove = rect.top - containerRect.top;
  const placeBelow = spaceAbove < 36;
  const top = placeBelow
    ? rect.bottom - containerRect.top + TOOLTIP_OFFSET_PX
    : rect.top - containerRect.top - TOOLTIP_OFFSET_PX;

  return { top, left, placeBelow };
}

function CommentInlineHintsInner({
  editor,
  workspaceId,
  containerRef,
}: {
  editor: BlockNoteEditor;
  workspaceId: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const trpcClient = useTRPCClient();
  const threads = useThreads();
  const [usersById, setUsersById] = useState<Map<string, User>>(
    () => new Map()
  );
  const [hovered, setHovered] = useState<{
    threadId: string;
    markEl: HTMLElement;
  } | null>(null);
  const [hint, setHint] = useState<HoveredHint | null>(null);
  const pendingIdsRef = useRef<Set<string>>(new Set());

  const resolveUsers = useMemo(
    () =>
      createCommentUserResolver({
        workspaceId,
        resolveMembers: (input) =>
          trpcClient.workspaces.resolveMembers.query(input),
      }),
    [trpcClient, workspaceId]
  );

  const openThreadsById = useMemo(() => {
    const map = new Map<
      string,
      typeof threads extends Map<string, infer T> ? T : never
    >();
    for (const thread of threads.values()) {
      if (!thread.resolved && thread.comments.length > 0) {
        map.set(thread.id, thread);
      }
    }
    return map;
  }, [threads]);

  // Resolve comment author names for any open threads we haven't fetched yet.
  useEffect(() => {
    const missingIds = new Set<string>();
    for (const thread of openThreadsById.values()) {
      const authorId = thread.comments[0]?.userId;
      if (
        authorId &&
        !usersById.has(authorId) &&
        !pendingIdsRef.current.has(authorId)
      ) {
        missingIds.add(authorId);
      }
    }

    if (missingIds.size === 0) return;

    const ids = Array.from(missingIds);
    for (const id of ids) pendingIdsRef.current.add(id);

    let cancelled = false;
    void resolveUsers(ids).then((resolved) => {
      for (const id of ids) pendingIdsRef.current.delete(id);
      if (cancelled) return;
      setUsersById((prev) => {
        const next = new Map(prev);
        for (const user of resolved) {
          next.set(user.id, user);
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [openThreadsById, resolveUsers, usersById]);

  const updateHintPosition = useCallback(() => {
    const container = containerRef.current;
    if (!container || !hovered || !hovered.markEl.isConnected) {
      setHint(null);
      return;
    }

    const thread = openThreadsById.get(hovered.threadId);
    const firstComment = thread?.comments[0];
    if (!thread || !firstComment) {
      setHint(null);
      return;
    }

    const pos = getHintPositionForMark(
      hovered.markEl,
      container.getBoundingClientRect()
    );
    if (!pos) {
      setHint(null);
      return;
    }

    const author = usersById.get(firstComment.userId)?.username ?? "Someone";
    const time = formatShortTime(firstComment.createdAt);

    setHint({
      threadId: thread.id,
      top: pos.top,
      left: pos.left,
      placeBelow: pos.placeBelow,
      author,
      time,
    });
  }, [containerRef, hovered, openThreadsById, usersById]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handlePointerOver = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const markEl = target.closest<HTMLElement>(
        ".bn-thread-mark[data-bn-thread-id]"
      );
      if (!markEl || !container.contains(markEl)) return;
      const threadId = markEl.getAttribute("data-bn-thread-id");
      if (!threadId || !openThreadsById.has(threadId)) return;
      setHovered({ threadId, markEl });
    };

    const handlePointerOut = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const fromMark = target.closest<HTMLElement>(
        ".bn-thread-mark[data-bn-thread-id]"
      );
      if (!fromMark) return;

      const related = event.relatedTarget;
      if (related instanceof Element) {
        const toMark = related.closest<HTMLElement>(
          ".bn-thread-mark[data-bn-thread-id]"
        );
        if (toMark === fromMark) return;
      }

      setHovered(null);
    };

    container.addEventListener("pointerover", handlePointerOver);
    container.addEventListener("pointerout", handlePointerOut);
    return () => {
      container.removeEventListener("pointerover", handlePointerOver);
      container.removeEventListener("pointerout", handlePointerOut);
    };
  }, [containerRef, openThreadsById]);

  useEffect(() => {
    let frameId: number | null = null;
    const schedule = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = null;
        updateHintPosition();
      });
    };

    schedule();
    if (!hovered) return;

    const unsubscribe = editor.onChange(schedule);
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      unsubscribe?.();
      window.removeEventListener("resize", schedule);
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [editor, hovered, updateHintPosition]);

  if (!hint) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden select-none"
    >
      <div
        style={{
          top: `${hint.top}px`,
          left: `${hint.left}px`,
        }}
        className={
          hint.placeBelow
            ? "absolute flex -translate-x-1/2 items-center gap-1.5 rounded-md border border-border bg-popover px-2 py-1 text-xs whitespace-nowrap text-popover-foreground shadow-sm"
            : "absolute flex -translate-x-1/2 -translate-y-full items-center gap-1.5 rounded-md border border-border bg-popover px-2 py-1 text-xs whitespace-nowrap text-popover-foreground shadow-sm"
        }
      >
        <ChatCircle className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="font-medium">{hint.author}</span>
        <span className="text-muted-foreground">{hint.time}</span>
      </div>
    </div>
  );
}

export function CommentInlineHints({
  editor,
  workspaceId,
  containerRef,
}: CommentInlineHintsProps) {
  const { resolvedTheme } = useTheme();
  const colorScheme: "light" | "dark" =
    resolvedTheme === "dark" ? "dark" : "light";

  const contextValue = useMemo(
    () => (editor ? { editor, colorSchemePreference: colorScheme } : null),
    [editor, colorScheme]
  );

  if (!editor || !contextValue) return null;

  return (
    <BlockNoteContext.Provider value={contextValue}>
      <CommentInlineHintsInner
        editor={editor}
        workspaceId={workspaceId}
        containerRef={containerRef}
      />
    </BlockNoteContext.Provider>
  );
}
