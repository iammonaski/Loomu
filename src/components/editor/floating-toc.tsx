"use client";

import type { BlockNoteEditor } from "@blocknote/core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  extractOutlineHeadings,
  type OutlineBlock,
  type OutlineDepth,
  type OutlineHeading,
} from "@/domain/outline";
import { cn } from "@/lib/utils";

interface FloatingTocProps {
  editor: BlockNoteEditor | null;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}

const TICK_WIDTH_BY_DEPTH: Record<OutlineDepth, string> = {
  0: "w-4",
  1: "w-3",
  2: "w-2",
};

const ITEM_PADDING_BY_DEPTH: Record<OutlineDepth, string> = {
  0: "pl-2.5",
  1: "pl-5",
  2: "pl-7",
};

const ACTIVE_OFFSET_PX = 96;
const HOVER_CLOSE_DELAY_MS = 160;

export function FloatingToc({ editor, scrollContainerRef }: FloatingTocProps) {
  const [headingState, setHeadingState] = useState<{
    editor: BlockNoteEditor | null;
    items: OutlineHeading[];
  }>({ editor: null, items: [] });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const headings = useMemo(
    () => (editor && headingState.editor === editor ? headingState.items : []),
    [editor, headingState]
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openMenu = useCallback(() => {
    clearCloseTimer();
    setOpen(true);
  }, [clearCloseTimer]);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, HOVER_CLOSE_DELAY_MS);
  }, [clearCloseTimer]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  // Keep headings synced with the live BlockNote document.
  useEffect(() => {
    if (!editor) return;

    let cancelled = false;
    const syncHeadings = () => {
      if (cancelled) return;
      const items = extractOutlineHeadings(
        editor.document as unknown as OutlineBlock[]
      );
      setHeadingState({ editor, items });
    };

    queueMicrotask(syncHeadings);
    const unsubscribe = editor.onChange(syncHeadings);
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [editor]);

  // Track which heading is currently active in the scroll container.
  const updateActiveHeading = useCallback(() => {
    const scrollEl = scrollContainerRef.current;
    if (!scrollEl || headings.length === 0) {
      setActiveId(null);
      return;
    }

    const containerTop = scrollEl.getBoundingClientRect().top;
    const threshold = containerTop + ACTIVE_OFFSET_PX;

    let current: string | null = headings[0]?.id ?? null;

    for (const heading of headings) {
      const blockEl = scrollEl.querySelector<HTMLElement>(
        `[data-id="${CSS.escape(heading.id)}"]`
      );
      if (!blockEl) continue;
      if (blockEl.getBoundingClientRect().top <= threshold) {
        current = heading.id;
      } else {
        break;
      }
    }

    // If scrolled to the very bottom, highlight the last heading.
    const atBottom =
      scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 8;
    if (atBottom && headings.length > 0) {
      current = headings[headings.length - 1].id;
    }

    setActiveId(current);
  }, [headings, scrollContainerRef]);

  useEffect(() => {
    const scrollEl = scrollContainerRef.current;
    if (!scrollEl || headings.length < 2) return;

    let frameId: number | null = null;
    const scheduleUpdate = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = null;
        updateActiveHeading();
      });
    };

    updateActiveHeading();
    scrollEl.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      scrollEl.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [headings.length, scrollContainerRef, updateActiveHeading]);

  function scrollToHeading(id: string) {
    const scrollEl = scrollContainerRef.current;
    if (!scrollEl) return;
    const blockEl = scrollEl.querySelector<HTMLElement>(
      `[data-id="${CSS.escape(id)}"]`
    );
    if (!blockEl) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    blockEl.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
    setActiveId(id);
  }

  if (headings.length < 2) {
    return null;
  }

  const effectiveActiveId = activeId ?? headings[0]?.id ?? null;

  return (
    <div
      ref={containerRef}
      className="pointer-events-auto absolute top-1/2 right-4 z-20 hidden -translate-y-1/2 xl:block"
      onMouseEnter={openMenu}
      onMouseLeave={scheduleClose}
      onFocusCapture={openMenu}
      onBlurCapture={(event) => {
        if (!containerRef.current?.contains(event.relatedTarget as Node)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
        }
      }}
    >
      {/* Collapsed tick-mark rail */}
      <button
        type="button"
        aria-label="Table of contents"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "group flex flex-col items-end gap-2 rounded-xl px-2 py-2.5 transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          open ? "pointer-events-none opacity-0" : "opacity-100"
        )}
      >
        {headings.map((heading) => {
          const isActive = heading.id === effectiveActiveId;
          return (
            <span
              key={heading.id}
              aria-hidden="true"
              className={cn(
                "block h-[2px] rounded-full transition-colors duration-150",
                TICK_WIDTH_BY_DEPTH[heading.depth],
                isActive
                  ? "bg-foreground"
                  : "bg-muted-foreground/35 group-hover:bg-muted-foreground/55"
              )}
            />
          );
        })}
      </button>

      {/* Expanded floating outline popover */}
      {open && (
        <nav
          aria-label="Table of contents"
          className="absolute top-1/2 right-0 max-h-[60vh] w-60 -translate-y-1/2 overflow-y-auto rounded-xl border border-border bg-popover/95 p-1.5 text-popover-foreground shadow-md backdrop-blur-xs motion-safe:animate-in motion-safe:duration-150 motion-safe:fade-in-0 motion-safe:zoom-in-95"
        >
          <ul className="flex flex-col gap-0.5">
            {headings.map((heading) => {
              const isActive = heading.id === effectiveActiveId;
              return (
                <li key={heading.id}>
                  <button
                    type="button"
                    onClick={() => scrollToHeading(heading.id)}
                    aria-current={isActive ? "location" : undefined}
                    className={cn(
                      "w-full rounded-lg py-1.5 pr-2.5 text-left text-xs leading-snug break-words transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      ITEM_PADDING_BY_DEPTH[heading.depth],
                      isActive
                        ? "bg-accent font-medium text-foreground"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                    )}
                  >
                    {heading.text}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
