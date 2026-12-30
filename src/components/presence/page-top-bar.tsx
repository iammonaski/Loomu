"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { BlockNoteEditor } from "@blocknote/core";
import { useQuery } from "@tanstack/react-query";
import {
  CaretRight,
  ChatCircle,
  DotsThree,
  FileText,
  Globe,
  House,
  LinkSimple,
  Lock,
  LockOpen,
  Phone,
  PhoneCall,
  Sparkle,
  UserPlus,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { useTRPC } from "@/client/trpc";
import { NotificationsBell } from "@/components/activity/notifications-bell";
import { CallButton } from "@/components/call/call-button";
import { useCall } from "@/components/call/call-provider";
import { MembersDialog } from "@/components/members/members-dialog";
import type { ConnectionPillState } from "@/domain/connection";
import { can } from "@/domain/permissions";
import { presenceTextColor } from "@/domain/colors";
import { initialsForName, presenceForPage } from "@/domain/presence";
import { useWorkspacePresence } from "@/components/presence/workspace-presence";
import { ConnectionPill } from "@/components/presence/connection-pill";
import { ExportSubMenu } from "@/components/presence/export-menu";
import { SharePopover } from "@/components/presence/share-popover";
import { WorkspaceSidebarTrigger } from "@/components/layout/workspace-frame";
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const MAX_AVATARS = 5;

interface Breadcrumb {
  id: string;
  title: string;
  icon: string | null;
}

interface CrumbItem {
  id: string;
  title: string;
  icon: string | null;
  href: string;
}

export function PageTopBar({
  workspaceId,
  pageId,
  breadcrumbs,
  pill,
  commentsOpen,
  onToggleComments,
  openCommentCount = 0,
  aiOpen = false,
  onToggleAi,
  canUseAi = false,
  editor,
  pageTitle,
  isLocked = false,
  canLock = false,
  lockPending = false,
  onToggleLock,
  isPublished = false,
  shareToken = null,
  canPublish = false,
  publishPending = false,
  onSetPublished,
  onResetShareLink,
}: {
  workspaceId: string;
  pageId: string;
  breadcrumbs: Breadcrumb[];
  pill: ConnectionPillState;
  commentsOpen: boolean;
  onToggleComments: () => void;
  openCommentCount?: number;
  aiOpen?: boolean;
  onToggleAi?: () => void;
  canUseAi?: boolean;
  editor: BlockNoteEditor | null;
  pageTitle: string;
  isLocked?: boolean;
  canLock?: boolean;
  lockPending?: boolean;
  onToggleLock?: () => void;
  isPublished?: boolean;
  shareToken?: string | null;
  canPublish?: boolean;
  publishPending?: boolean;
  onSetPublished?: (published: boolean) => void;
  onResetShareLink?: () => Promise<void>;
}) {
  const trpc = useTRPC();
  const router = useRouter();
  const [membersOpen, setMembersOpen] = useState(false);
  const workspaceQuery = useQuery(
    trpc.workspaces.get.queryOptions({ workspaceId })
  );
  const isOwner = workspaceQuery.data?.role === "owner";
  const canShare = isOwner && workspaceQuery.data?.inviteCode != null;
  const canJoinCall = workspaceQuery.data
    ? can(workspaceQuery.data.role, "calls:join")
    : false;
  const workspaceName = workspaceQuery.data?.name ?? "Workspace";
  const { users, currentUserId } = useWorkspacePresence();
  const { status: callStatus, requestJoin } = useCall();
  const viewers = presenceForPage(users, pageId);
  const visible = viewers.slice(0, MAX_AVATARS);
  const extra = viewers.length - visible.length;
  const otherNames = viewers
    .filter((viewer) => viewer.userId !== currentUserId)
    .map((viewer) => viewer.name);
  const presenceAnnouncement =
    otherNames.length > 0
      ? `Others on this page: ${otherNames.join(", ")}`
      : "No one else is on this page";

  const crumbs: CrumbItem[] = [
    {
      id: `workspace-${workspaceId}`,
      title: workspaceName,
      icon: null,
      href: `/w/${workspaceId}`,
    },
    ...breadcrumbs.map((crumb) => ({
      ...crumb,
      href: `/w/${workspaceId}/p/${crumb.id}`,
    })),
  ];

  function handleCopyLink() {
    const url = `${window.location.origin}/w/${workspaceId}/p/${pageId}`;
    void navigator.clipboard
      .writeText(url)
      .then(() => toast.success("Link copied"))
      .catch(() => toast.error("Couldn't copy the link. Try again"));
  }

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-background/92 px-2 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:h-11 sm:px-3">
      {/* Left: sidebar trigger + breadcrumb navigation */}
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <WorkspaceSidebarTrigger className="shrink-0" />

        <nav
          aria-label="Breadcrumbs"
          className="flex min-w-0 flex-1 items-center gap-0.5 text-[13px]"
        >
          {crumbs.map((crumb, index) => {
            const isCurrent = index === crumbs.length - 1;
            return (
              <span
                key={crumb.id}
                className={cn(
                  "min-w-0 items-center gap-0.5",
                  isCurrent ? "flex" : "hidden md:flex"
                )}
              >
                {index > 0 && (
                  <CaretRight className="hidden size-3 shrink-0 text-muted-foreground/45 md:block" />
                )}
                {isCurrent ? (
                  <span
                    aria-current="page"
                    className="flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-foreground"
                  >
                    {crumb.icon && (
                      <span
                        aria-hidden="true"
                        className="flex size-4 shrink-0 items-center justify-center text-[15px] leading-none"
                      >
                        {crumb.icon}
                      </span>
                    )}
                    <span className="truncate font-medium">{crumb.title}</span>
                    {isLocked && (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <span
                              aria-label="Page is locked"
                              className="inline-flex shrink-0 items-center text-muted-foreground"
                            />
                          }
                        >
                          <Lock className="size-3.5" />
                        </TooltipTrigger>
                        <TooltipContent side="bottom">
                          Locked by owner
                        </TooltipContent>
                      </Tooltip>
                    )}
                    {isPublished && !canPublish && (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <span
                              aria-label="Page is public"
                              className="inline-flex shrink-0 items-center text-primary"
                            />
                          }
                        >
                          <Globe className="size-3.5" weight="fill" />
                        </TooltipTrigger>
                        <TooltipContent side="bottom">
                          Published to the web
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="flex min-w-0 max-w-[160px] items-center gap-1.5 rounded-md px-1.5 py-1 text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {index > 0 && (
                      <span
                        aria-hidden="true"
                        className="flex size-4 shrink-0 items-center justify-center text-[15px] leading-none"
                      >
                        {crumb.icon ?? (
                          <FileText className="size-3.5 text-muted-foreground/80" />
                        )}
                      </span>
                    )}
                    <span className="truncate">{crumb.title}</span>
                  </Link>
                )}
              </span>
            );
          })}
        </nav>
      </div>

      {/* Right: grouped status, presence, collaboration & document actions */}
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        {/* Sync status */}
        <ConnectionPill state={pill} />

        {/* Collaborator presence */}
        {viewers.length > 0 && (
          <Popover>
            <PopoverTrigger
              render={
                <button
                  type="button"
                  aria-label={`${viewers.length} ${viewers.length === 1 ? "person" : "people"} on this page`}
                  className="hidden items-center rounded-full p-0.5 transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:flex"
                />
              }
            >
              <AvatarGroup aria-hidden="true" className="-space-x-1.5">
                {visible.map((viewer) => (
                  <Avatar
                    key={viewer.userId}
                    className={cn(
                      "size-6 ring-2 ring-background",
                      viewer.idle && "opacity-65"
                    )}
                  >
                    <AvatarFallback
                      className="text-[10px] font-medium"
                      style={{
                        backgroundColor: viewer.color,
                        color: presenceTextColor(viewer.color),
                      }}
                    >
                      {initialsForName(viewer.name)}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {extra > 0 && (
                  <AvatarGroupCount className="size-6 text-[10px] ring-2 ring-background">
                    +{extra}
                  </AvatarGroupCount>
                )}
              </AvatarGroup>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-2">
              <div className="mb-1.5 flex items-center justify-between px-2 pt-0.5">
                <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  On this page
                </span>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {viewers.length}
                </span>
              </div>
              <ul className="space-y-0.5">
                {viewers.map((viewer) => {
                  const isYou = viewer.userId === currentUserId;
                  return (
                    <li
                      key={viewer.userId}
                      className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px]"
                    >
                      <span className="relative shrink-0">
                        <Avatar
                          className={cn("size-7", viewer.idle && "opacity-70")}
                        >
                          <AvatarFallback
                            className="text-[10.5px] font-medium"
                            style={{
                              backgroundColor: viewer.color,
                              color: presenceTextColor(viewer.color),
                            }}
                          >
                            {initialsForName(viewer.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute right-0 bottom-0 size-2 rounded-full ring-2 ring-popover",
                            viewer.idle ? "bg-warning" : "bg-success"
                          )}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-foreground">
                          {viewer.name}
                          {isYou && (
                            <span className="ml-1 text-xs font-normal text-muted-foreground">
                              (you)
                            </span>
                          )}
                        </span>
                        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span>{viewer.idle ? "Idle" : "Active"}</span>
                          {viewer.inCall && (
                            <span className="inline-flex items-center gap-0.5 text-success">
                              · <PhoneCall className="size-3" /> In call
                            </span>
                          )}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </PopoverContent>
          </Popover>
        )}

        {/* Public share popover (owner only) */}
        {canPublish && onSetPublished && onResetShareLink && (
          <SharePopover
            isPublished={isPublished}
            shareToken={shareToken}
            pending={publishPending}
            onSetPublished={onSetPublished}
            onResetLink={onResetShareLink}
          />
        )}

        {/* Invite primary CTA (desktop/tablet; moved to overflow menu on phone) */}
        {canShare && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Invite members"
                  onClick={() => setMembersOpen(true)}
                  className="hidden h-7 gap-1.5 rounded-lg px-2 text-[12.5px] font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground sm:inline-flex"
                />
              }
            >
              <UserPlus className="size-4" />
              <span className="hidden lg:inline">Invite</span>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              Invite teammates and manage members
            </TooltipContent>
          </Tooltip>
        )}

        <div
          aria-hidden="true"
          className="mx-1 hidden h-4 w-px bg-border/80 sm:block"
        />

        {/* Utility icon cluster */}
        <div className="hidden items-center sm:flex">
          <CallButton workspaceId={workspaceId} canJoin={canJoinCall} compact />
        </div>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                aria-label={commentsOpen ? "Hide comments" : "Show comments"}
                aria-expanded={commentsOpen}
                onClick={onToggleComments}
                className={cn(
                  "h-9 gap-1 rounded-lg px-2 text-[12.5px] transition-colors sm:h-7 sm:px-1.5",
                  commentsOpen
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                )}
              />
            }
          >
            <ChatCircle
              className="size-4"
              weight={commentsOpen ? "fill" : "regular"}
            />
            {openCommentCount > 0 && (
              <span className="rounded-full bg-primary/15 px-1.5 py-px text-[10.5px] font-medium tabular-nums text-primary">
                {openCommentCount}
              </span>
            )}
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {commentsOpen ? "Hide comments" : "Show comments"}
          </TooltipContent>
        </Tooltip>

        {canUseAi && onToggleAi && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={
                    aiOpen ? "Hide AI assistant" : "Open AI assistant"
                  }
                  aria-expanded={aiOpen}
                  onClick={onToggleAi}
                  className={cn(
                    "h-9 gap-1 rounded-lg px-2 text-[12.5px] transition-colors sm:h-7 sm:px-1.5",
                    aiOpen
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  )}
                />
              }
            >
              <Sparkle
                className="size-4"
                weight={aiOpen ? "fill" : "regular"}
              />
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {aiOpen ? "Hide AI assistant" : "Ask AI"}
            </TooltipContent>
          </Tooltip>
        )}

        <NotificationsBell workspaceId={workspaceId} className="sm:size-7" />

        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger
              render={
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="More document actions"
                      className="size-9 rounded-lg text-muted-foreground hover:bg-muted/80 hover:text-foreground data-[popup-open]:bg-muted data-[popup-open]:text-foreground sm:size-7"
                    />
                  }
                >
                  <DotsThree className="size-4" weight="bold" />
                </DropdownMenuTrigger>
              }
            />
            <TooltipContent side="bottom">More actions</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" className="w-52">
            {canShare && (
              <DropdownMenuItem
                className="sm:hidden"
                onClick={() => setMembersOpen(true)}
              >
                <UserPlus className="size-4" />
                Invite members
              </DropdownMenuItem>
            )}
            {canJoinCall &&
              (callStatus === "idle" || callStatus === "ended") && (
                <DropdownMenuItem
                  className="sm:hidden"
                  onClick={() => requestJoin(0)}
                >
                  <Phone className="size-4" />
                  Start call
                </DropdownMenuItem>
              )}
            <DropdownMenuItem onClick={handleCopyLink}>
              <LinkSimple className="size-4" />
              Copy page link
            </DropdownMenuItem>
            <ExportSubMenu editor={editor} title={pageTitle} />
            <DropdownMenuItem onClick={onToggleComments}>
              <ChatCircle className="size-4" />
              {commentsOpen ? "Hide comments" : "Show comments"}
            </DropdownMenuItem>
            {canUseAi && onToggleAi && (
              <DropdownMenuItem onClick={onToggleAi}>
                <Sparkle className="size-4" />
                {aiOpen ? "Hide AI assistant" : "Ask AI"}
              </DropdownMenuItem>
            )}
            {canLock && onToggleLock && (
              <DropdownMenuItem disabled={lockPending} onClick={onToggleLock}>
                {isLocked ? (
                  <>
                    <LockOpen className="size-4" />
                    Unlock page
                  </>
                ) : (
                  <>
                    <Lock className="size-4" />
                    Lock page
                  </>
                )}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push(`/w/${workspaceId}`)}>
              <House className="size-4" />
              Workspace home
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {presenceAnnouncement}
      </span>

      {isOwner && (
        <MembersDialog
          workspaceId={workspaceId}
          open={membersOpen}
          onOpenChange={setMembersOpen}
        />
      )}
    </header>
  );
}
