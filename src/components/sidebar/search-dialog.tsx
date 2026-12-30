"use client";

import { useMemo, useState } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { formatDistanceToNow } from "date-fns";
import {
  ArrowDown,
  ArrowElbowDownLeft,
  ArrowUp,
  FilePlus,
  FileText,
  MagnifyingGlass,
  SpinnerGap,
  X,
} from "@phosphor-icons/react/dist/ssr";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface SearchPageItem {
  id: string;
  title: string;
  icon: string | null;
  parentId: string | null;
  updatedAt?: string | Date | null;
}

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: SearchPageItem[];
  currentPageId: string | null;
  canWrite: boolean;
  isCreating?: boolean;
  onSelectPage: (pageId: string) => void;
  onCreatePage?: (title: string) => void;
}

function getParentPath(
  pageById: Map<string, SearchPageItem>,
  page: SearchPageItem
): string {
  const names: string[] = [];
  const seen = new Set<string>();
  let parentId = page.parentId;
  while (parentId && !seen.has(parentId)) {
    seen.add(parentId);
    const parent = pageById.get(parentId);
    if (!parent) break;
    names.unshift(parent.title);
    parentId = parent.parentId;
  }
  return names.join(" › ");
}

function formatUpdatedShort(value?: string | Date | null): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return formatDistanceToNow(date, { addSuffix: true }).replace(/^about /, "");
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;
  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const index = lowerText.indexOf(lowerQuery);
  if (index === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded-[3px] bg-primary/18 px-0.5 text-foreground">
        {text.slice(index, index + trimmed.length)}
      </mark>
      {text.slice(index + trimmed.length)}
    </>
  );
}

function Kbd({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-border/70 bg-muted/60 px-1.5 font-sans text-[10.5px] font-medium leading-none text-muted-foreground",
        className
      )}
    >
      {children}
    </kbd>
  );
}

export function SearchDialog({
  open,
  onOpenChange,
  pages,
  currentPageId,
  canWrite,
  isCreating = false,
  onSelectPage,
  onCreatePage,
}: SearchDialogProps) {
  const [query, setQuery] = useState("");

  const trimmedQuery = query.trim();

  const pageById = useMemo(
    () => new Map(pages.map((page) => [page.id, page])),
    [pages]
  );

  const enrichedPages = useMemo(
    () =>
      pages.map((page) => ({
        page,
        path: getParentPath(pageById, page),
        updatedMs: page.updatedAt ? new Date(page.updatedAt).getTime() : 0,
        updatedLabel: formatUpdatedShort(page.updatedAt),
      })),
    [pages, pageById]
  );

  const results = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    if (!q) {
      return [...enrichedPages].sort((a, b) => {
        if (b.updatedMs !== a.updatedMs) return b.updatedMs - a.updatedMs;
        return a.page.title.localeCompare(b.page.title);
      });
    }

    return enrichedPages
      .map((item) => {
        const titleLower = item.page.title.toLowerCase();
        const pathLower = item.path.toLowerCase();
        let score = 0;

        if (titleLower === q) score = 100;
        else if (titleLower.startsWith(q)) score = 80;
        else if (titleLower.includes(q)) score = 50;
        else if (pathLower.includes(q)) score = 20;

        return { item, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return b.item.updatedMs - a.item.updatedMs;
      })
      .map((entry) => entry.item);
  }, [enrichedPages, trimmedQuery]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setQuery("");
    }
    onOpenChange(nextOpen);
  };

  const canCreate = canWrite && Boolean(onCreatePage);
  const showCreateAction = canCreate && trimmedQuery.length > 0;
  const heading = trimmedQuery ? "Best matches" : "Pages";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[14vh] translate-y-0 gap-0 overflow-hidden rounded-2xl! border border-border/80 bg-popover/98 p-0 shadow-2xl ring-0 backdrop-blur-md sm:top-[16vh] sm:max-w-[560px]"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Find a page</DialogTitle>
          <DialogDescription>Search pages by title or path</DialogDescription>
        </DialogHeader>

        <CommandPrimitive
          shouldFilter={false}
          className="flex size-full flex-col overflow-hidden bg-transparent text-popover-foreground"
        >
          {/* Search input header */}
          <div className="flex items-center gap-3 border-b border-border/70 px-4">
            <MagnifyingGlass
              className="size-[18px] shrink-0 text-muted-foreground/80"
              weight="regular"
            />
            <CommandPrimitive.Input
              value={query}
              onValueChange={setQuery}
              placeholder={
                canCreate
                  ? "Search pages or create a new one…"
                  : "Search pages…"
              }
              className="h-[52px] w-full bg-transparent text-[14.5px] text-foreground placeholder:text-muted-foreground/65 outline-hidden"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-92"
              >
                <X className="size-3.5" />
              </button>
            ) : (
              <Kbd className="hidden shrink-0 sm:inline-flex">Esc</Kbd>
            )}
          </div>

          {/* Results list */}
          <CommandPrimitive.List className="no-scrollbar max-h-[min(400px,54vh)] scroll-py-2 overflow-x-hidden overflow-y-auto p-2 outline-none">
            {results.length === 0 && !showCreateAction && (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <div className="mb-3 flex size-11 items-center justify-center rounded-2xl border border-border/70 bg-muted/50 text-muted-foreground">
                  <MagnifyingGlass className="size-5" />
                </div>
                <p className="text-[14px] font-medium text-foreground">
                  No pages found
                </p>
                <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
                  {trimmedQuery
                    ? `No results for “${trimmedQuery}”. Try another title.`
                    : "Pages you create in this workspace will appear here."}
                </p>
              </div>
            )}

            {results.length > 0 && (
              <CommandPrimitive.Group
                heading={heading}
                className="overflow-hidden p-0 text-foreground **:[[cmdk-group-heading]]:px-2.5 **:[[cmdk-group-heading]]:pt-2 **:[[cmdk-group-heading]]:pb-1.5 **:[[cmdk-group-heading]]:text-[11px] **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:tracking-wider **:[[cmdk-group-heading]]:text-muted-foreground/75 **:[[cmdk-group-heading]]:uppercase"
              >
                {results.map(({ page, path, updatedLabel }) => {
                  const isCurrent = page.id === currentPageId;
                  return (
                    <CommandPrimitive.Item
                      key={page.id}
                      value={page.id}
                      onSelect={() => {
                        handleOpenChange(false);
                        onSelectPage(page.id);
                      }}
                      className="group/item relative flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-sm outline-hidden select-none transition-[background-color,transform] duration-150 ease-out active:scale-[0.99] data-selected:bg-muted/75 data-selected:text-foreground"
                    >
                      <span
                        aria-hidden="true"
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted/60 text-[15px] leading-none transition-colors duration-150 group-data-selected/item:bg-background"
                      >
                        {page.icon ?? (
                          <FileText className="size-4 text-muted-foreground" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13.5px] font-medium text-foreground">
                            <HighlightMatch
                              text={page.title}
                              query={trimmedQuery}
                            />
                          </span>
                          {isCurrent && (
                            <span className="shrink-0 rounded-full bg-primary/12 px-2 py-0.5 text-[10.5px] font-medium leading-none text-primary">
                              Current
                            </span>
                          )}
                        </div>
                        {path && (
                          <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                            {path}
                          </p>
                        )}
                      </div>

                      <div className="ml-2 flex shrink-0 items-center gap-2">
                        {updatedLabel && (
                          <span className="hidden text-[11.5px] text-muted-foreground/70 tabular-nums group-data-selected/item:hidden sm:inline">
                            {updatedLabel}
                          </span>
                        )}
                        <span
                          aria-hidden="true"
                          className="hidden size-6 items-center justify-center rounded-md border border-border/70 bg-background text-muted-foreground group-data-selected/item:inline-flex"
                        >
                          <ArrowElbowDownLeft className="size-3.5" />
                        </span>
                      </div>
                    </CommandPrimitive.Item>
                  );
                })}
              </CommandPrimitive.Group>
            )}

            {showCreateAction && (
              <>
                {results.length > 0 && (
                  <div
                    aria-hidden="true"
                    className="mx-2.5 my-1.5 h-px bg-border/60"
                  />
                )}
                <CommandPrimitive.Group
                  heading="Actions"
                  className="overflow-hidden p-0 text-foreground **:[[cmdk-group-heading]]:px-2.5 **:[[cmdk-group-heading]]:pt-2 **:[[cmdk-group-heading]]:pb-1.5 **:[[cmdk-group-heading]]:text-[11px] **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:tracking-wider **:[[cmdk-group-heading]]:text-muted-foreground/75 **:[[cmdk-group-heading]]:uppercase"
                >
                  <CommandPrimitive.Item
                    value={`__create__:${trimmedQuery}`}
                    disabled={isCreating}
                    onSelect={() => {
                      if (isCreating) return;
                      handleOpenChange(false);
                      onCreatePage?.(trimmedQuery);
                    }}
                    className="group/item relative flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-sm outline-hidden select-none transition-[background-color,transform] duration-150 ease-out active:scale-[0.99] data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-selected:bg-muted/75 data-selected:text-foreground"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors duration-150 group-data-selected/item:bg-primary/15">
                      {isCreating ? (
                        <SpinnerGap className="size-4 animate-spin" />
                      ) : (
                        <FilePlus className="size-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13.5px] text-foreground">
                      Create page{" "}
                      <span className="font-medium">“{trimmedQuery}”</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="hidden size-6 shrink-0 items-center justify-center rounded-md border border-border/70 bg-background text-muted-foreground group-data-selected/item:inline-flex"
                    >
                      <ArrowElbowDownLeft className="size-3.5" />
                    </span>
                  </CommandPrimitive.Item>
                </CommandPrimitive.Group>
              </>
            )}
          </CommandPrimitive.List>

          {/* Footer keyboard hints */}
          <div className="flex items-center justify-between border-t border-border/60 bg-muted/20 px-4 py-2.5 text-[11.5px] text-muted-foreground/85">
            <div className="flex items-center gap-3.5">
              <span className="flex items-center gap-1.5">
                <Kbd>
                  <ArrowUp className="size-3" />
                </Kbd>
                <Kbd>
                  <ArrowDown className="size-3" />
                </Kbd>
                <span className="hidden sm:inline">Navigate</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>
                  <ArrowElbowDownLeft className="size-3" />
                </Kbd>
                <span>Open</span>
              </span>
              <span className="hidden items-center gap-1.5 sm:flex">
                <Kbd>Esc</Kbd>
                <span>Close</span>
              </span>
            </div>
            <span className="tabular-nums text-muted-foreground/70">
              {results.length} {results.length === 1 ? "page" : "pages"}
            </span>
          </div>
        </CommandPrimitive>
      </DialogContent>
    </Dialog>
  );
}
