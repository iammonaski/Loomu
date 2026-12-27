"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowCounterClockwise,
  ArrowsDownUp,
  CaretDown,
  FolderOpen,
  GearSix,
  List,
  MagnifyingGlass,
  Plus,
  SignOut,
  SquaresFour,
  WarningCircle,
  X,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { authClient } from "@/client/auth";
import { useTRPC } from "@/client/trpc";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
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
import { cn } from "@/lib/utils";
import { CreateWorkspaceDialog } from "./create-workspace-dialog";
import {
  WorkspaceCard,
  WorkspaceCardSkeleton,
  WorkspaceRow,
  WorkspaceRowSkeleton,
} from "./workspace-card";
import {
  filterAndSortWorkspaces,
  getInitials,
  SORT_OPTIONS,
  type WorkspaceSortOption,
  type WorkspaceViewMode,
} from "./workspace-hub";

interface WorkspacesClientProps {
  userName: string;
  userEmail: string;
  userImage: string | null;
}

const sortLabelByValue = new Map<WorkspaceSortOption, string>(
  SORT_OPTIONS.map((option) => [option.value, option.label])
);

export function WorkspacesClient({
  userName,
  userEmail,
  userImage,
}: WorkspacesClientProps) {
  const router = useRouter();
  const trpc = useTRPC();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<WorkspaceSortOption>("recent");
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>("grid");
  const [signingOut, setSigningOut] = useState(false);

  const workspacesQuery = useQuery(trpc.workspaces.list.queryOptions());
  const allWorkspaces = useMemo(
    () => workspacesQuery.data ?? [],
    [workspacesQuery.data]
  );

  const visibleWorkspaces = useMemo(
    () => filterAndSortWorkspaces(allWorkspaces, searchQuery, sortOption),
    [allWorkspaces, searchQuery, sortOption]
  );

  const trimmedQuery = searchQuery.trim();
  const hasWorkspaces = allWorkspaces.length > 0;
  const showToolbar =
    workspacesQuery.isLoading || (workspacesQuery.isSuccess && hasWorkspaces);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const result = await authClient.signOut();
      if (result && "error" in result && result.error) {
        toast.error("Couldn't sign out. Try again");
        setSigningOut(false);
        return;
      }
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Couldn't sign out. Try again");
      setSigningOut(false);
    }
  }

  function handleClearSearch() {
    setSearchQuery("");
    searchInputRef.current?.focus();
  }

  return (
    <div className="flex min-h-full flex-1 flex-col overflow-x-clip bg-background">
      {/* Slim top navigation bar */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-full py-1 pr-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
              S
            </span>
            <span className="text-[15px] font-medium tracking-tight text-foreground">
              Syncora
            </span>
          </Link>

          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle className="size-9 sm:size-8" />

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label={`Account menu for ${userName}`}
                    className="flex h-9 max-w-[190px] items-center gap-2 rounded-full border border-transparent py-1 pr-2.5 pl-1 text-sm transition-colors outline-none hover:border-border hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-[popup-open]:border-border data-[popup-open]:bg-muted/60 sm:h-8"
                  />
                }
              >
                <Avatar size="sm" className="size-6 shrink-0">
                  {userImage && <AvatarImage src={userImage} alt="" />}
                  <AvatarFallback className="text-[10px] font-medium">
                    {getInitials(userName)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden min-w-0 truncate font-medium text-foreground sm:inline">
                  {userName}
                </span>
                <CaretDown
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={6} className="w-60">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="space-y-0.5 py-2">
                    <span className="block truncate text-xs font-medium text-foreground">
                      {userName}
                    </span>
                    <span className="block truncate text-[11px] font-normal text-muted-foreground">
                      {userEmail}
                    </span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/settings")}>
                  <GearSix className="size-4" aria-hidden="true" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                >
                  <SignOut className="size-4" aria-hidden="true" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main workspace hub */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:gap-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Page heading & primary action */}
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
                My workspaces
              </h1>
              {workspacesQuery.isSuccess && allWorkspaces.length > 0 && (
                <span className="inline-flex h-6 items-center rounded-full border border-border bg-secondary/70 px-2.5 text-xs font-medium text-muted-foreground tabular-nums">
                  {allWorkspaces.length}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Open a workspace or create one for your team
            </p>
          </div>

          <Button
            onClick={() => setCreateOpen(true)}
            className="h-9 w-full shrink-0 rounded-full px-4 sm:w-auto"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Create workspace</span>
          </Button>
        </section>

        {/* Discovery toolbar */}
        {showToolbar && (
          <section
            aria-label="Workspace filters"
            className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="relative w-full sm:max-w-xs md:max-w-sm">
              <MagnifyingGlass
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search workspaces"
                aria-label="Search workspaces"
                className="h-10 rounded-xl pr-9 pl-9 sm:h-9 [&::-webkit-search-cancel-button]:hidden"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <Select
                value={sortOption}
                onValueChange={(value) => {
                  if (value) setSortOption(value as WorkspaceSortOption);
                }}
              >
                <SelectTrigger
                  aria-label="Sort workspaces"
                  size="sm"
                  className="h-9 min-w-[164px] flex-1 rounded-xl border-border bg-card px-3 text-xs sm:flex-initial"
                >
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <ArrowsDownUp
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <SelectValue>
                      {(value: WorkspaceSortOption | null) =>
                        value ? (sortLabelByValue.get(value) ?? "Sort") : "Sort"
                      }
                    </SelectValue>
                  </span>
                </SelectTrigger>
                <SelectContent align="end" alignItemWithTrigger={false}>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div
                role="group"
                aria-label="View mode"
                className="inline-flex h-9 shrink-0 items-center rounded-xl border border-border bg-card p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Grid view"
                  aria-pressed={viewMode === "grid"}
                  className={cn(
                    "inline-flex size-7.5 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    viewMode === "grid"
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <SquaresFour className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-label="List view"
                  aria-pressed={viewMode === "list"}
                  className={cn(
                    "inline-flex size-7.5 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    viewMode === "list"
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <List className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Workspace content area */}
        <section
          aria-live="polite"
          aria-label="Workspace list"
          className="flex flex-1 flex-col"
        >
          {workspacesQuery.isLoading ? (
            viewMode === "grid" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <WorkspaceCardSkeleton key={index} />
                ))}
              </div>
            ) : (
              <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-card">
                {Array.from({ length: 4 }).map((_, index) => (
                  <WorkspaceRowSkeleton key={index} />
                ))}
              </div>
            )
          ) : workspacesQuery.isError ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card px-6 py-14 text-center"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/10 text-destructive">
                <WarningCircle className="size-5" aria-hidden="true" />
              </span>
              <div className="max-w-sm space-y-1">
                <h2 className="text-base font-medium text-foreground">
                  Couldn&apos;t load your workspaces
                </h2>
                <p className="text-sm text-muted-foreground">
                  Something went wrong while fetching your workspaces. Try
                  again.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => void workspacesQuery.refetch()}
                className="h-9 rounded-full px-4"
              >
                <ArrowCounterClockwise className="size-4" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </div>
          ) : !hasWorkspaces ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl border border-border bg-secondary text-muted-foreground">
                <FolderOpen className="size-5" aria-hidden="true" />
              </span>
              <div className="max-w-sm space-y-1">
                <h2 className="text-base font-medium text-foreground">
                  No workspaces yet
                </h2>
                <p className="text-sm text-muted-foreground">
                  Create your first workspace to write docs and invite your
                  team.
                </p>
              </div>
              <Button
                onClick={() => setCreateOpen(true)}
                className="mt-1 h-9 rounded-full px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Create workspace</span>
              </Button>
            </div>
          ) : visibleWorkspaces.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card/40 px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl border border-border bg-secondary text-muted-foreground">
                <MagnifyingGlass className="size-5" aria-hidden="true" />
              </span>
              <div className="max-w-sm space-y-1">
                <h2 className="text-base font-medium text-foreground">
                  No matching workspaces
                </h2>
                <p className="text-sm text-muted-foreground">
                  No workspaces match{" "}
                  <span className="font-medium text-foreground">
                    &ldquo;{trimmedQuery}&rdquo;
                  </span>
                  . Try a different name or clear the search.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={handleClearSearch}
                className="h-9 rounded-full px-4"
              >
                <X className="size-4" aria-hidden="true" />
                <span>Clear search</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {trimmedQuery && (
                <p className="text-xs text-muted-foreground tabular-nums">
                  Showing {visibleWorkspaces.length} of {allWorkspaces.length}{" "}
                  {allWorkspaces.length === 1 ? "workspace" : "workspaces"}
                </p>
              )}

              {viewMode === "grid" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleWorkspaces.map((workspace) => (
                    <WorkspaceCard key={workspace.id} workspace={workspace} />
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-card">
                  {visibleWorkspaces.map((workspace) => (
                    <WorkspaceRow key={workspace.id} workspace={workspace} />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <CreateWorkspaceDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        currentUser={{ name: userName, image: userImage }}
      />
    </div>
  );
}
