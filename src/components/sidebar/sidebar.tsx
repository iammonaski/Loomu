"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowsOutCardinal,
  CaretDown,
  CaretRight,
  CaretUpDown,
  Check,
  DotsThree,
  FilePlus,
  FileText,
  GearSix,
  House,
  LinkSimple,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  SidebarSimple,
  SpinnerGap,
  SquaresFour,
  Trash,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useTRPC } from "@/client/trpc";
import { getPageIdFromPathname } from "@/client/paths";
import { useIsDesktop } from "@/client/use-is-desktop";
import { cn } from "@/lib/utils";
import {
  notificationsChangedMessageSchema,
  treeChangedMessageSchema,
  workspaceChangedMessageSchema,
} from "@/shared/schemas";
import { useWorkspacePresence } from "@/components/presence/workspace-presence";
import { MembersDialog } from "@/components/members/members-dialog";
import { NotificationsBell } from "@/components/activity/notifications-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  AccountMenu,
  type SidebarUser,
} from "@/components/sidebar/account-menu";
import { Button } from "@/components/ui/button";
import { ConfirmPopover } from "@/components/ui/confirm-popover";
import { SearchDialog } from "@/components/sidebar/search-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { groupPresenceByPage } from "@/domain/presence";
import { buildTree, getDescendantIds, type TreePageNode } from "@/domain/tree";

const ROOT_DESTINATION = "__root__";
const MAX_VISIBLE_WORKSPACES = 4;
const EXPANDED_STORAGE_PREFIX = "loomu.sidebar.expanded.";
const EMPTY_EXPANDED_SNAPSHOT = "[]";
const EMPTY_PAGES: never[] = [];
const expandedListeners = new Set<() => void>();

function expandedStorageKey(workspaceId: string): string {
  return `${EXPANDED_STORAGE_PREFIX}${workspaceId}`;
}

function subscribeExpanded(listener: () => void) {
  expandedListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    expandedListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readExpandedSnapshot(workspaceId: string): string {
  try {
    return (
      window.localStorage.getItem(expandedStorageKey(workspaceId)) ??
      EMPTY_EXPANDED_SNAPSHOT
    );
  } catch {
    return EMPTY_EXPANDED_SNAPSHOT;
  }
}

function parseExpandedIds(snapshot: string): Set<string> {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter((item): item is string => typeof item === "string")
    );
  } catch {
    return new Set();
  }
}

function writeExpandedIds(workspaceId: string, ids: Set<string>) {
  try {
    window.localStorage.setItem(
      expandedStorageKey(workspaceId),
      JSON.stringify([...ids])
    );
  } catch {
    // Storage can be unavailable in private or restricted contexts.
  }
  for (const listener of expandedListeners) listener();
}

function getAncestorIds(
  pageById: Map<string, { parentId: string | null }>,
  pageId: string | null
): string[] {
  const ancestors: string[] = [];
  const seen = new Set<string>();
  let current = pageId ? (pageById.get(pageId)?.parentId ?? null) : null;
  while (current && !seen.has(current)) {
    seen.add(current);
    ancestors.push(current);
    current = pageById.get(current)?.parentId ?? null;
  }
  return ancestors;
}

const movePositionItems: Record<string, string> = {
  start: "Start of list",
  end: "End of list",
};

type MovePosition = "start" | "end";

interface DestinationOption {
  value: string;
  label: string;
}

interface MoveTarget {
  id: string;
  title: string;
}

interface DeleteTarget {
  id: string;
  title: string;
  descendantCount: number;
}

function sortByPosition<T extends { position: string }>(pages: T[]): T[] {
  return [...pages].sort((a, b) => {
    if (a.position < b.position) return -1;
    if (a.position > b.position) return 1;
    return 0;
  });
}

function flattenDestinations(
  nodes: TreePageNode[],
  excluded: Set<string>
): DestinationOption[] {
  const result: DestinationOption[] = [];
  const visit = (level: TreePageNode[]) => {
    for (const node of level) {
      if (excluded.has(node.id)) continue;
      result.push({ value: node.id, label: node.title });
      visit(node.children);
    }
  };
  visit(nodes);
  return result;
}

function collectDescendantIds(node: TreePageNode): string[] {
  const ids: string[] = [node.id];
  for (const child of node.children) {
    ids.push(...collectDescendantIds(child));
  }
  return ids;
}

export function Sidebar({
  workspaceId,
  user,
  className,
  onCollapse,
  onNavigate,
}: {
  workspaceId: string;
  user: SidebarUser;
  className?: string;
  onCollapse?: () => void;
  onNavigate?: () => void;
}) {
  const trpc = useTRPC();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const expandedSnapshot = useSyncExternalStore(
    subscribeExpanded,
    () => readExpandedSnapshot(workspaceId),
    () => EMPTY_EXPANDED_SNAPSHOT
  );
  const expanded = useMemo(
    () => parseExpandedIds(expandedSnapshot),
    [expandedSnapshot]
  );
  const autoExpandedForRef = useRef<string | null>(null);
  const [findOpen, setFindOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [workspaceSearch, setWorkspaceSearch] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [moveTarget, setMoveTarget] = useState<MoveTarget | null>(null);
  const [moveParentValue, setMoveParentValue] = useState(ROOT_DESTINATION);
  const [movePosition, setMovePosition] = useState<MovePosition>("end");
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleteAnchor, setDeleteAnchor] = useState<HTMLElement | null>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const isDesktop = useIsDesktop();

  const workspaceQuery = useQuery(
    trpc.workspaces.get.queryOptions({ workspaceId })
  );
  const workspacesQuery = useQuery(trpc.workspaces.list.queryOptions());
  const pagesQuery = useQuery(trpc.pages.list.queryOptions({ workspaceId }));
  const pages = pagesQuery.data ?? EMPTY_PAGES;
  const { provider, users, currentUserId } = useWorkspacePresence();

  const currentPageId = getPageIdFromPathname(pathname, workspaceId);
  const isHome = pathname === `/w/${workspaceId}`;
  const isTrash = pathname === `/w/${workspaceId}/trash`;
  const workspaceName = workspaceQuery.data?.name ?? "Workspace";
  const workspaceInitial = workspaceName.trim().charAt(0).toUpperCase() || "W";
  const allWorkspaces = useMemo(() => {
    const list = workspacesQuery.data ?? [];
    const current = list.filter((ws) => ws.id === workspaceId);
    const others = list.filter((ws) => ws.id !== workspaceId);
    return [...current, ...others];
  }, [workspacesQuery.data, workspaceId]);
  const showWorkspaceSearch = allWorkspaces.length > MAX_VISIBLE_WORKSPACES;
  const trimmedWorkspaceSearch = workspaceSearch.trim().toLowerCase();
  const filteredWorkspaces = useMemo(() => {
    if (!trimmedWorkspaceSearch) return allWorkspaces;
    return allWorkspaces.filter((ws) =>
      ws.name.toLowerCase().includes(trimmedWorkspaceSearch)
    );
  }, [allWorkspaces, trimmedWorkspaceSearch]);
  const visibleWorkspaces = filteredWorkspaces.slice(0, MAX_VISIBLE_WORKSPACES);
  const hiddenWorkspaceCount =
    filteredWorkspaces.length - visibleWorkspaces.length;
  const canWrite =
    workspaceQuery.data?.role === "owner" ||
    workspaceQuery.data?.role === "editor";

  const invalidateTree = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: trpc.pages.list.queryKey({ workspaceId }),
      }),
      // Invalidate whichever page is open so its title and breadcrumbs refresh.
      queryClient.invalidateQueries({
        queryKey: trpc.pages.get.queryKey(),
      }),
    ]);
  }, [queryClient, trpc, workspaceId]);

  const refreshAccess = useCallback(() => {
    void Promise.all([
      queryClient.invalidateQueries({
        queryKey: trpc.workspaces.get.queryKey({ workspaceId }),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.pages.get.queryKey(),
      }),
    ]);
  }, [queryClient, trpc, workspaceId]);

  const refreshWorkspace = useCallback(() => {
    void Promise.all([
      queryClient.invalidateQueries({
        queryKey: trpc.workspaces.get.queryKey({ workspaceId }),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.workspaces.list.queryKey(),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.pages.get.queryKey(),
      }),
    ]);
  }, [queryClient, trpc, workspaceId]);

  const refreshNotifications = useCallback(() => {
    return Promise.all([
      queryClient.invalidateQueries({
        queryKey: trpc.notifications.list.queryKey(),
      }),
      queryClient.invalidateQueries({
        queryKey: trpc.notifications.unreadCount.queryKey({ workspaceId }),
      }),
    ]);
  }, [queryClient, trpc, workspaceId]);

  useEffect(() => {
    if (!provider) return;
    const onStateless = ({ payload }: { payload: string }) => {
      try {
        const raw: unknown = JSON.parse(payload);
        const treeMessage = treeChangedMessageSchema.safeParse(raw);
        if (
          treeMessage.success &&
          treeMessage.data.workspaceId === workspaceId
        ) {
          void invalidateTree();
          return;
        }
        const workspaceMessage = workspaceChangedMessageSchema.safeParse(raw);
        if (
          workspaceMessage.success &&
          workspaceMessage.data.workspaceId === workspaceId
        ) {
          void refreshWorkspace();
          return;
        }
        const notificationsMessage =
          notificationsChangedMessageSchema.safeParse(raw);
        if (
          notificationsMessage.success &&
          notificationsMessage.data.workspaceId === workspaceId
        ) {
          void refreshNotifications();
        }
      } catch {
        // Ignore malformed stateless payloads.
      }
    };
    const onSynced = () => {
      void invalidateTree();
      void refreshNotifications();
    };
    const onAuthenticated = () => {
      void refreshAccess();
    };
    provider.on("stateless", onStateless);
    provider.on("synced", onSynced);
    provider.on("authenticated", onAuthenticated);
    return () => {
      provider.off("stateless", onStateless);
      provider.off("synced", onSynced);
      provider.off("authenticated", onAuthenticated);
    };
  }, [
    provider,
    workspaceId,
    invalidateTree,
    refreshAccess,
    refreshWorkspace,
    refreshNotifications,
  ]);

  const createPage = useMutation(
    trpc.pages.create.mutationOptions({
      onSuccess: async (created) => {
        await invalidateTree();
        if (created.parentId) {
          const next = new Set(
            parseExpandedIds(readExpandedSnapshot(workspaceId))
          );
          next.add(created.parentId);
          writeExpandedIds(workspaceId, next);
        }
        onNavigate?.();
        router.push(`/w/${workspaceId}/p/${created.id}`);
      },
      onError: () => toast.error("Couldn't create that page. Try again"),
    })
  );

  const renamePage = useMutation(
    trpc.pages.rename.mutationOptions({
      onSuccess: async () => {
        await invalidateTree();
        setRenamingId(null);
      },
      onError: () => toast.error("Couldn't save that change. Try again"),
    })
  );

  const deletePage = useMutation(
    trpc.pages.delete.mutationOptions({
      onSuccess: async (result) => {
        closeDeleteConfirm();
        const deletedSet = new Set(result.deletedIds);
        const deletingCurrent = Boolean(
          currentPageId && deletedSet.has(currentPageId)
        );
        const restoreToPageId = deletingCurrent ? currentPageId : null;

        for (const id of result.deletedIds) {
          void queryClient.cancelQueries({
            queryKey: trpc.pages.get.queryKey({ pageId: id }),
          });
          queryClient.removeQueries({
            queryKey: trpc.pages.get.queryKey({ pageId: id }),
          });
        }

        if (deletingCurrent) {
          const currentIndex = pages.findIndex((p) => p.id === currentPageId);
          const remaining = pages.filter((p) => !deletedSet.has(p.id));
          let nextPageId: string | null = null;
          if (currentIndex !== -1 && remaining.length > 0) {
            const after = pages
              .slice(currentIndex + 1)
              .find((p) => !deletedSet.has(p.id));
            const before = pages
              .slice(0, currentIndex)
              .reverse()
              .find((p) => !deletedSet.has(p.id));
            nextPageId = after?.id ?? before?.id ?? remaining[0]?.id ?? null;
          }
          onNavigate?.();
          router.replace(
            nextPageId
              ? `/w/${workspaceId}/p/${nextPageId}`
              : `/w/${workspaceId}`
          );
        }

        void invalidateTree();
        toast.success(
          result.deletedIds.length === 1
            ? "Page moved to Trash"
            : "Pages moved to Trash",
          {
            action: {
              label: "Undo",
              onClick: () => {
                void restorePages(result.deletedIds, restoreToPageId);
              },
            },
          }
        );
      },
      onError: () => toast.error("Couldn't delete that page. Try again"),
    })
  );

  const restorePage = useMutation(trpc.pages.restore.mutationOptions({}));

  async function restorePages(ids: string[], navigateToId?: string | null) {
    try {
      // Pages are returned root first; restore sequentially so each parent
      // exists before its children are restored.
      for (const id of ids) {
        await restorePage.mutateAsync({ pageId: id });
      }
      await invalidateTree();
      toast.success(ids.length === 1 ? "Page restored" : "Pages restored");
      if (navigateToId) {
        router.push(`/w/${workspaceId}/p/${navigateToId}`);
      }
    } catch {
      await invalidateTree().catch(() => undefined);
      toast.error("Couldn't restore that page. Try again");
    }
  }

  const movePage = useMutation(
    trpc.pages.move.mutationOptions({
      onSuccess: async () => {
        setMoveTarget(null);
        await invalidateTree();
      },
      onError: () => toast.error("Couldn't move that page. Try again"),
    })
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setFindOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const tree = useMemo(() => buildTree(pages), [pages]);
  const pageById = useMemo(
    () => new Map(pages.map((page) => [page.id, page])),
    [pages]
  );

  // Close the confirmation if the target disappears or editing is lost
  // without waiting for an effect-driven render.
  const activeDeleteTarget =
    deleteTarget && canWrite && pageById.has(deleteTarget.id)
      ? deleteTarget
      : null;

  function openDeleteConfirm(node: TreePageNode) {
    setDeleteAnchor(rowRefs.current.get(node.id) ?? null);
    setDeleteTarget({
      id: node.id,
      title: node.title,
      descendantCount: getDescendantIds(pages, node.id).length,
    });
  }

  function closeDeleteConfirm() {
    setDeleteTarget(null);
    setDeleteAnchor(null);
  }

  useEffect(() => {
    if (!currentPageId || pageById.size === 0) return;
    if (!pageById.has(currentPageId)) return;
    const key = `${workspaceId}:${currentPageId}`;
    if (autoExpandedForRef.current === key) return;
    autoExpandedForRef.current = key;

    const ancestors = getAncestorIds(pageById, currentPageId);
    if (ancestors.length === 0) return;
    const current = parseExpandedIds(readExpandedSnapshot(workspaceId));
    let changed = false;
    for (const id of ancestors) {
      if (!current.has(id)) {
        current.add(id);
        changed = true;
      }
    }
    if (changed) writeExpandedIds(workspaceId, current);
  }, [workspaceId, currentPageId, pageById]);
  const pagePresence = useMemo(
    () => groupPresenceByPage(users, { excludeUserId: currentUserId }),
    [users, currentUserId]
  );

  const moveDestinations = useMemo<DestinationOption[]>(() => {
    if (!moveTarget) return [];
    const excluded = new Set([
      moveTarget.id,
      ...getDescendantIds(pages, moveTarget.id),
    ]);
    return [
      { value: ROOT_DESTINATION, label: "Top level" },
      ...flattenDestinations(tree, excluded),
    ];
  }, [moveTarget, pages, tree]);

  const moveDestinationItems = useMemo(() => {
    const items: Record<string, string> = {};
    for (const destination of moveDestinations) {
      items[destination.value] = destination.label;
    }
    return items;
  }, [moveDestinations]);

  function toggleExpanded(pageId: string) {
    const next = new Set(parseExpandedIds(readExpandedSnapshot(workspaceId)));
    if (next.has(pageId)) next.delete(pageId);
    else next.add(pageId);
    writeExpandedIds(workspaceId, next);
  }

  function startRename(id: string, title: string) {
    if (!canWrite) return;
    setRenamingId(id);
    setRenameValue(title);
  }

  function commitRename(pageId: string) {
    const title = renameValue.trim();
    setRenamingId(null);
    if (!canWrite || !title) return;
    renamePage.mutate({ pageId, title });
  }

  function movePageTo(node: TreePageNode, parentId: string | null) {
    const siblings = sortByPosition(
      pages.filter((page) => page.parentId === parentId && page.id !== node.id)
    );
    const afterId = siblings[siblings.length - 1]?.id ?? null;
    movePage.mutate({ pageId: node.id, parentId, afterId });
  }

  function openMoveDialog(node: TreePageNode) {
    setMoveTarget({ id: node.id, title: node.title });
    setMoveParentValue(node.parentId ?? ROOT_DESTINATION);
    setMovePosition("end");
  }

  function handleMoveSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!moveTarget) return;
    const parentId =
      moveParentValue === ROOT_DESTINATION ? null : moveParentValue;
    const siblings = sortByPosition(
      pages.filter(
        (page) => page.parentId === parentId && page.id !== moveTarget.id
      )
    );
    const afterId =
      movePosition === "end"
        ? (siblings[siblings.length - 1]?.id ?? null)
        : null;
    movePage.mutate({ pageId: moveTarget.id, parentId, afterId });
  }

  function handleTreeKeyDown(event: React.KeyboardEvent<HTMLUListElement>) {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (!target.closest("[data-tree-label], [data-tree-toggle]")) return;
    const item = target.closest<HTMLElement>("li[role='treeitem']");
    if (!item) return;
    const treeElement = event.currentTarget;
    const labels = Array.from(
      treeElement.querySelectorAll<HTMLElement>("[data-tree-label]")
    );
    const currentLabel = item.querySelector<HTMLElement>("[data-tree-label]");
    const currentIndex = currentLabel ? labels.indexOf(currentLabel) : -1;
    if (currentIndex === -1) return;

    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        labels[Math.min(currentIndex + 1, labels.length - 1)]?.focus();
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        labels[Math.max(currentIndex - 1, 0)]?.focus();
        break;
      }
      case "Home": {
        event.preventDefault();
        labels[0]?.focus();
        break;
      }
      case "End": {
        event.preventDefault();
        labels[labels.length - 1]?.focus();
        break;
      }
      case "ArrowRight": {
        if (item.getAttribute("aria-expanded") === "false") {
          event.preventDefault();
          const itemId = item.dataset.treeItemId;
          if (itemId) toggleExpanded(itemId);
        } else if (item.getAttribute("aria-expanded") === "true") {
          event.preventDefault();
          labels[currentIndex + 1]?.focus();
        }
        break;
      }
      case "ArrowLeft": {
        if (item.getAttribute("aria-expanded") === "true") {
          event.preventDefault();
          const itemId = item.dataset.treeItemId;
          if (itemId) toggleExpanded(itemId);
        } else {
          const parentItem = item.parentElement?.closest<HTMLElement>(
            "li[role='treeitem']"
          );
          if (parentItem) {
            event.preventDefault();
            parentItem.querySelector<HTMLElement>("[data-tree-label]")?.focus();
          }
        }
        break;
      }
      default:
        break;
    }
  }

  function renderNode(node: TreePageNode, depth: number) {
    const isExpanded = expanded.has(node.id);
    const hasChildren = node.children.length > 0;
    const isRenaming = canWrite && renamingId === node.id;
    const isCurrent = currentPageId === node.id;
    const viewers = pagePresence.get(node.id) ?? [];
    const viewerNames = viewers.map((viewer) => viewer.name).join(", ");

    return (
      <li
        key={node.id}
        role="treeitem"
        aria-level={depth + 1}
        aria-expanded={hasChildren ? isExpanded : undefined}
        aria-selected={isCurrent}
        data-tree-item-id={node.id}
      >
        <div
          ref={(element) => {
            if (element) rowRefs.current.set(node.id, element);
            else rowRefs.current.delete(node.id);
          }}
          className={cn(
            "group relative flex h-9 items-center rounded-lg pr-1 transition-colors md:h-8",
            isCurrent
              ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground before:absolute before:top-1.5 before:bottom-1.5 before:left-0 before:w-[2.5px] before:rounded-full before:bg-primary"
              : "text-sidebar-foreground/80 hover:bg-sidebar-accent/65 hover:text-sidebar-foreground"
          )}
          style={{ paddingLeft: depth === 0 ? "4px" : "2px" }}
        >
          <span className="flex size-5 shrink-0 items-center justify-center">
            {hasChildren && (
              <button
                type="button"
                data-tree-toggle="true"
                aria-label={
                  isExpanded ? `Collapse ${node.title}` : `Expand ${node.title}`
                }
                aria-expanded={isExpanded}
                className="flex size-5 items-center justify-center rounded-md text-muted-foreground/80 transition-colors hover:bg-background/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
                onClick={() => toggleExpanded(node.id)}
              >
                {isExpanded ? (
                  <CaretDown className="size-3" weight="bold" />
                ) : (
                  <CaretRight className="size-3" weight="bold" />
                )}
              </button>
            )}
          </span>

          {isRenaming ? (
            <Input
              autoFocus
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              onBlur={() => commitRename(node.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
                if (event.key === "Escape") setRenamingId(null);
              }}
              className="h-7 min-w-0 flex-1 rounded-md border-sidebar-border bg-background px-1.5 text-[13px]"
              aria-label="Page title"
            />
          ) : (
            <button
              type="button"
              data-tree-label="true"
              aria-current={isCurrent ? "page" : undefined}
              className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-md px-1 text-left text-[13px] focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
              onClick={() => {
                onNavigate?.();
                router.push(`/w/${workspaceId}/p/${node.id}`);
              }}
              onDoubleClick={() => {
                if (canWrite) startRename(node.id, node.title);
              }}
            >
              <span
                aria-hidden="true"
                className="flex size-4 shrink-0 items-center justify-center text-[15px] leading-none"
              >
                {node.icon ?? (
                  <FileText
                    className={cn(
                      "size-4 transition-colors",
                      isCurrent
                        ? "text-foreground/85"
                        : "text-muted-foreground/75 group-hover:text-muted-foreground"
                    )}
                  />
                )}
              </span>
              <span className="truncate">{node.title}</span>
            </button>
          )}

          {!isRenaming && viewers.length > 0 && (
            <span
              role="img"
              aria-label={`Viewing: ${viewerNames}`}
              title={`Viewing: ${viewerNames}`}
              className="mr-1 flex shrink-0 items-center -space-x-0.5"
            >
              {viewers.slice(0, 3).map((viewer) => (
                <span
                  key={viewer.userId}
                  aria-hidden="true"
                  className="size-2 rounded-full ring-1 ring-sidebar"
                  style={{ backgroundColor: viewer.color }}
                />
              ))}
            </span>
          )}

          {canWrite && !isRenaming && (
            <>
              <button
                type="button"
                aria-label={`Add child page to ${node.title}`}
                title="Add subpage"
                className="hidden size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-[color,background-color,opacity] hover:bg-background/70 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none group-hover:opacity-100 group-focus-within:opacity-100 md:inline-flex"
                onClick={() =>
                  createPage.mutate({
                    workspaceId,
                    parentId: node.id,
                    title: "Untitled",
                  })
                }
              >
                {createPage.isPending ? (
                  <SpinnerGap className="size-3.5 animate-spin" />
                ) : (
                  <Plus className="size-3.5" />
                )}
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      aria-label={`Actions for ${node.title}`}
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-[color,background-color,opacity] hover:bg-background/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none data-[popup-open]:opacity-100 md:size-6 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
                    />
                  }
                >
                  <DotsThree className="size-4" weight="bold" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="truncate">
                      {node.title}
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => startRename(node.id, node.title)}
                  >
                    <PencilSimple className="size-4" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      createPage.mutate({
                        workspaceId,
                        parentId: node.id,
                        title: "Untitled",
                      })
                    }
                  >
                    <FilePlus className="size-4" />
                    New subpage
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      const url = `${window.location.origin}/w/${workspaceId}/p/${node.id}`;
                      void navigator.clipboard
                        .writeText(url)
                        .then(() => toast.success("Link copied"))
                        .catch(() =>
                          toast.error("Couldn't copy the link. Try again")
                        );
                    }}
                  >
                    <LinkSimple className="size-4" />
                    Copy link
                  </DropdownMenuItem>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <ArrowsOutCardinal className="size-4" />
                      Move to
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="w-48">
                      <DropdownMenuItem onClick={() => movePageTo(node, null)}>
                        Top level
                      </DropdownMenuItem>
                      {flattenDestinations(
                        tree,
                        new Set([node.id, ...getDescendantIds(pages, node.id)])
                      ).map((destination) => (
                        <DropdownMenuItem
                          key={destination.value}
                          onClick={() => movePageTo(node, destination.value)}
                        >
                          <span className="truncate">{destination.label}</span>
                        </DropdownMenuItem>
                      ))}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => openMoveDialog(node)}>
                        More options…
                      </DropdownMenuItem>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => openDeleteConfirm(node)}
                  >
                    <Trash className="size-4" />
                    Move to Trash
                  </DropdownMenuItem>
                  {pageById.get(node.id)?.updatedAt && (
                    <>
                      <DropdownMenuSeparator />
                      <div className="space-y-0.5 px-2.5 py-1.5">
                        <p className="text-[11px] text-muted-foreground">
                          Last edited
                        </p>
                        <p className="text-xs tabular-nums text-foreground/85">
                          {formatDistanceToNow(
                            new Date(pageById.get(node.id)!.updatedAt),
                            { addSuffix: true }
                          )}
                        </p>
                      </div>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>

        {hasChildren && isExpanded && (
          <ul
            role="group"
            className="ml-[13px] mt-0.5 space-y-0.5 border-l border-sidebar-border/80 pl-1.5 animate-in fade-in-0 slide-in-from-top-1 duration-150 ease-out"
          >
            {node.children.map((child) => renderNode(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  }

  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        "flex h-full min-h-0 w-full max-w-[260px] flex-col bg-sidebar text-sidebar-foreground",
        className
      )}
    >
      <div className="flex h-12 shrink-0 items-center gap-1 px-2.5">
        <DropdownMenu
          onOpenChange={(open) => {
            if (!open) setWorkspaceSearch("");
          }}
        >
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label={`Workspace menu for ${workspaceName}`}
                className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 text-left text-[13px] font-medium transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none data-[popup-open]:bg-sidebar-accent"
              />
            }
          >
            <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-primary/15 text-[10px] font-semibold text-primary ring-1 ring-inset ring-primary/25">
              {workspaceInitial}
            </span>
            <span className="min-w-0 flex-1 truncate">{workspaceName}</span>
            <CaretUpDown className="size-3.5 shrink-0 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-60">
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() => {
                  onNavigate?.();
                  router.push(`/w/${workspaceId}`);
                }}
              >
                <House className="size-4" />
                Workspace home
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setMembersOpen(true)}>
                <UsersThree className="size-4" />
                Members
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  onNavigate?.();
                  router.push(`/w/${workspaceId}/settings`);
                }}
              >
                <GearSix className="size-4" />
                Workspace settings
              </DropdownMenuItem>
            </DropdownMenuGroup>
            {allWorkspaces.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Switch workspace</DropdownMenuLabel>
                  {showWorkspaceSearch && (
                    <div className="px-1 pb-1.5">
                      <div className="relative">
                        <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          value={workspaceSearch}
                          onChange={(e) => setWorkspaceSearch(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key !== "Escape") {
                              e.stopPropagation();
                            }
                          }}
                          placeholder="Filter workspaces"
                          aria-label="Filter workspaces"
                          className="h-8 rounded-lg pl-8 text-xs"
                        />
                      </div>
                    </div>
                  )}
                  <div className="space-y-0.5">
                    {visibleWorkspaces.length === 0 ? (
                      <p className="px-2.5 py-2 text-xs text-muted-foreground">
                        No matching workspaces
                      </p>
                    ) : (
                      visibleWorkspaces.map((ws) => {
                        const initial =
                          ws.name.trim().charAt(0).toUpperCase() || "W";
                        const isCurrent = ws.id === workspaceId;
                        return (
                          <DropdownMenuItem
                            key={ws.id}
                            onClick={() => {
                              onNavigate?.();
                              if (!isCurrent) router.push(`/w/${ws.id}`);
                            }}
                          >
                            <span
                              className={cn(
                                "flex size-5 shrink-0 items-center justify-center rounded-md text-[10px] font-semibold ring-1 ring-inset",
                                isCurrent
                                  ? "bg-primary/15 text-primary ring-primary/25"
                                  : "bg-muted text-foreground ring-border/70"
                              )}
                            >
                              {initial}
                            </span>
                            <span className="min-w-0 flex-1 truncate">
                              {ws.name}
                            </span>
                            {isCurrent && (
                              <Check className="size-4 shrink-0 text-primary" />
                            )}
                          </DropdownMenuItem>
                        );
                      })
                    )}
                    {hiddenWorkspaceCount > 0 && (
                      <p className="px-2.5 pt-1 text-[11px] text-muted-foreground">
                        +{hiddenWorkspaceCount} more —{" "}
                        {trimmedWorkspaceSearch
                          ? "refine filter"
                          : "filter or view all"}
                      </p>
                    )}
                  </div>
                </DropdownMenuGroup>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                onNavigate?.();
                router.push("/workspaces");
              }}
            >
              <SquaresFour className="size-4" />
              <span className="min-w-0 flex-1">All workspaces</span>
              {allWorkspaces.length > MAX_VISIBLE_WORKSPACES && (
                <span className="text-xs tabular-nums text-muted-foreground">
                  {allWorkspaces.length}
                </span>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {onCollapse && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Collapse sidebar"
                  onClick={onCollapse}
                  className="hidden size-7 rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground md:inline-flex"
                />
              }
            >
              <SidebarSimple className="size-4" />
            </TooltipTrigger>
            <TooltipContent side="right">Collapse sidebar</TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="px-2.5 pb-2.5">
        <button
          type="button"
          onClick={() => setFindOpen(true)}
          className="flex h-8 w-full items-center gap-2 rounded-lg border border-sidebar-border/80 bg-background/35 px-2.5 text-[13px] text-muted-foreground transition-colors hover:border-sidebar-border hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
        >
          <MagnifyingGlass className="size-3.5 shrink-0" />
          <span className="flex-1 truncate text-left">Search</span>
          <kbd className="rounded border border-sidebar-border bg-background/70 px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground/90">
            ⌘K
          </kbd>
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-2">
        <nav aria-label="Workspace" className="space-y-0.5">
          <Link
            href={`/w/${workspaceId}`}
            onClick={onNavigate}
            aria-current={isHome ? "page" : undefined}
            className={cn(
              "relative flex h-9 items-center gap-2.5 rounded-lg px-2 text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none md:h-8",
              isHome
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground before:absolute before:top-1.5 before:bottom-1.5 before:left-0 before:w-[2.5px] before:rounded-full before:bg-primary"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/65 hover:text-sidebar-foreground"
            )}
          >
            <House className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">Home</span>
          </Link>
        </nav>

        <div className="mt-5 flex h-6 items-center justify-between px-2">
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground/80">
            Pages
          </span>
          {canWrite && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    aria-label="New page"
                    onClick={() =>
                      createPage.mutate({
                        workspaceId,
                        parentId: null,
                        title: "Untitled",
                      })
                    }
                    disabled={createPage.isPending}
                    className="flex size-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none disabled:opacity-50"
                  />
                }
              >
                {createPage.isPending ? (
                  <SpinnerGap className="size-3.5 animate-spin" />
                ) : (
                  <Plus className="size-3.5" />
                )}
              </TooltipTrigger>
              <TooltipContent side="right">New page</TooltipContent>
            </Tooltip>
          )}
        </div>

        {pagesQuery.isLoading ? (
          <div className="space-y-1.5 px-1 pt-1" aria-hidden="true">
            <Skeleton className="h-8 rounded-lg" />
            <Skeleton className="h-8 rounded-lg" />
            <Skeleton className="h-8 rounded-lg" />
          </div>
        ) : pagesQuery.isError ? (
          <div className="space-y-2 px-2 py-1" role="alert">
            <p className="text-xs text-muted-foreground">
              Couldn&apos;t load pages
            </p>
            <Button
              variant="outline"
              size="sm"
              className="h-8 rounded-full"
              onClick={() => void pagesQuery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : tree.length === 0 ? (
          <div className="mx-0.5 mt-1 rounded-xl border border-dashed border-sidebar-border px-3 py-4">
            <p className="text-xs font-medium">
              {canWrite ? "No pages yet" : "No pages"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {canWrite
                ? "Create a page to start writing."
                : "Pages shared in this workspace will appear here."}
            </p>
            {canWrite && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  createPage.mutate({
                    workspaceId,
                    parentId: null,
                    title: "Untitled",
                  })
                }
                disabled={createPage.isPending}
                className="mt-3 h-7 rounded-full text-xs"
              >
                {createPage.isPending ? (
                  <SpinnerGap className="size-3.5 animate-spin" />
                ) : (
                  <Plus className="size-3.5" />
                )}
                Create page
              </Button>
            )}
          </div>
        ) : (
          <>
            <ul
              role="tree"
              aria-label="Pages"
              className="mt-0.5 space-y-0.5"
              onKeyDown={handleTreeKeyDown}
            >
              {tree.map((node) => renderNode(node, 0))}
            </ul>
            {canWrite && (
              <button
                type="button"
                onClick={() =>
                  createPage.mutate({
                    workspaceId,
                    parentId: null,
                    title: "Untitled",
                  })
                }
                disabled={createPage.isPending}
                className="mt-1 flex h-8 w-full items-center gap-2 rounded-lg px-2 text-[13px] text-muted-foreground transition-colors hover:bg-sidebar-accent/65 hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none disabled:opacity-50"
              >
                {createPage.isPending ? (
                  <SpinnerGap className="size-3.5 shrink-0 animate-spin" />
                ) : (
                  <Plus className="size-3.5 shrink-0" />
                )}
                <span className="truncate">New page</span>
              </button>
            )}
          </>
        )}
      </div>

      <nav
        aria-label="Workspace tools"
        className="shrink-0 border-t border-sidebar-border/60 px-2.5 py-1.5"
      >
        <Link
          href={`/w/${workspaceId}/trash`}
          onClick={onNavigate}
          aria-current={isTrash ? "page" : undefined}
          className={cn(
            "relative flex h-9 items-center gap-2.5 rounded-lg px-2 text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none md:h-8",
            isTrash
              ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground before:absolute before:top-1.5 before:bottom-1.5 before:left-0 before:w-[2.5px] before:rounded-full before:bg-primary"
              : "text-sidebar-foreground/80 hover:bg-sidebar-accent/65 hover:text-sidebar-foreground"
          )}
        >
          <Trash className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">Trash</span>
        </Link>
      </nav>

      <div className="flex shrink-0 items-center gap-1 border-t border-sidebar-border p-2.5">
        <AccountMenu user={user} onNavigate={onNavigate} />
        {!canWrite && (
          <span className="shrink-0 rounded-full border border-sidebar-border bg-background/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            View only
          </span>
        )}
        <NotificationsBell
          workspaceId={workspaceId}
          side="top"
          align="start"
          onNavigate={onNavigate}
          className="shrink-0 rounded-lg"
        />
        <ThemeToggle className="shrink-0 rounded-lg" />
      </div>

      <Dialog
        open={moveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setMoveTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleMoveSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Move page</DialogTitle>
              <DialogDescription>
                Move &ldquo;{moveTarget?.title}&rdquo; to a new place in the
                page tree
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="text-sm font-medium">Destination</span>
                <Select
                  items={moveDestinationItems}
                  value={moveParentValue}
                  onValueChange={(value) => {
                    if (typeof value === "string") setMoveParentValue(value);
                  }}
                >
                  <SelectTrigger
                    aria-label="Move destination"
                    className="h-9 w-full rounded-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {moveDestinations.map((destination) => (
                      <SelectItem
                        key={destination.value}
                        value={destination.value}
                      >
                        {destination.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <span className="text-sm font-medium">Position</span>
                <Select
                  items={movePositionItems}
                  value={movePosition}
                  onValueChange={(value) => {
                    if (value === "start" || value === "end") {
                      setMovePosition(value);
                    }
                  }}
                >
                  <SelectTrigger
                    aria-label="Move position"
                    className="h-9 w-full rounded-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="start">Start of list</SelectItem>
                    <SelectItem value="end">End of list</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-full"
                onClick={() => setMoveTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-9 rounded-full"
                disabled={movePage.isPending || moveTarget === null}
              >
                Move page
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmPopover
        open={activeDeleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeDeleteConfirm();
        }}
        anchor={deleteAnchor}
        side={isDesktop ? "right" : "bottom"}
        align="center"
        sideOffset={isDesktop ? 12 : 8}
        collisionPadding={16}
        title="Move to Trash?"
        description={
          activeDeleteTarget
            ? activeDeleteTarget.descendantCount > 0
              ? `“${activeDeleteTarget.title}” and its ${activeDeleteTarget.descendantCount} ${
                  activeDeleteTarget.descendantCount === 1
                    ? "subpage"
                    : "subpages"
                } will be moved to Trash. You can restore them within 14 days.`
              : `“${activeDeleteTarget.title}” will be moved to Trash. You can restore it within 14 days.`
            : undefined
        }
        confirmLabel="Move to Trash"
        cancelLabel="Keep page"
        onConfirm={async () => {
          if (!activeDeleteTarget) return;
          await deletePage.mutateAsync({ pageId: activeDeleteTarget.id });
        }}
      />

      <SearchDialog
        open={findOpen}
        onOpenChange={setFindOpen}
        pages={pages}
        currentPageId={currentPageId}
        canWrite={canWrite}
        isCreating={createPage.isPending}
        onSelectPage={(pageId) => {
          onNavigate?.();
          router.push(`/w/${workspaceId}/p/${pageId}`);
        }}
        onCreatePage={(title) => {
          onNavigate?.();
          createPage.mutate({
            workspaceId,
            parentId: null,
            title,
          });
        }}
      />

      <MembersDialog
        workspaceId={workspaceId}
        open={membersOpen}
        onOpenChange={setMembersOpen}
      />
    </aside>
  );
}

export function collectPageAndDescendants(nodes: TreePageNode[]): string[] {
  return nodes.flatMap((node) => collectDescendantIds(node));
}
