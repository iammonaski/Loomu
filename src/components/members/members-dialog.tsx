"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isTRPCClientError } from "@trpc/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowsClockwise,
  Check,
  CircleNotch,
  Copy,
  LinkSimple,
  UserMinus,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { useTRPC } from "@/client/trpc";
import { useWorkspacePresence } from "@/components/presence/workspace-presence";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmPopover } from "@/components/ui/confirm-popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { pickUserColor, presenceTextColor } from "@/domain/colors";
import { MAX_WORKSPACE_MEMBERS } from "@/domain/membership";
import type { WorkspaceRoleValue } from "@/shared/schemas";

const roleItems: Record<WorkspaceRoleValue, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

function roleLabel(role: string): string {
  return role === "owner" || role === "editor" || role === "viewer"
    ? roleItems[role]
    : role;
}

function isLastOwnerError(error: unknown): boolean {
  if (!isTRPCClientError(error)) return false;
  return (
    error.data?.code === "BAD_REQUEST" &&
    error.message.toLowerCase().includes("at least one owner")
  );
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

interface RemoveTarget {
  userId: string;
  name: string;
  isCurrentUser: boolean;
}

/** Members, roles and the invite link. Owners can manage; others read only. */
export function MembersDialog({
  workspaceId,
  open,
  onOpenChange,
}: {
  workspaceId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { currentUserId } = useWorkspacePresence();
  const origin = useSyncExternalStore(
    () => () => undefined,
    () => window.location.origin,
    () => ""
  );
  const [confirmingRegenerate, setConfirmingRegenerate] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<RemoveTarget | null>(null);
  const [removeAnchor, setRemoveAnchor] = useState<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const workspaceQuery = useQuery({
    ...trpc.workspaces.get.queryOptions({ workspaceId }),
    enabled: open,
  });

  const invalidateWorkspace = () =>
    queryClient.invalidateQueries({
      queryKey: trpc.workspaces.get.queryKey({ workspaceId }),
    });

  const changeRole = useMutation(
    trpc.workspaces.changeMemberRole.mutationOptions({
      onSuccess: async () => {
        await invalidateWorkspace();
        toast.success("Role updated");
      },
      onError: (error) =>
        toast.error(
          isLastOwnerError(error)
            ? "A workspace needs at least one owner"
            : "Couldn't update that role. Try again"
        ),
    })
  );

  const removeMember = useMutation(
    trpc.workspaces.removeMember.mutationOptions({
      onSuccess: async () => {
        closeRemoveConfirm();
        await invalidateWorkspace();
        toast.success("Member removed");
      },
      onError: (error) =>
        toast.error(
          isLastOwnerError(error)
            ? "A workspace needs at least one owner"
            : "Couldn't remove that member. Try again"
        ),
    })
  );

  const regenerateInvite = useMutation(
    trpc.workspaces.regenerateInvite.mutationOptions({
      onSuccess: async () => {
        await invalidateWorkspace();
        setConfirmingRegenerate(false);
        setCopied(false);
        toast.success("Invite link regenerated");
      },
      onError: () => toast.error("Couldn't regenerate the link. Try again"),
    })
  );

  const workspace = workspaceQuery.data;
  const inviteCode = workspace?.inviteCode ?? null;
  const isOwner = workspace?.role === "owner";
  const canShareInvite = isOwner && inviteCode !== null;
  const workspaceFull =
    (workspace?.members.length ?? 0) >= MAX_WORKSPACE_MEMBERS;
  const soleOwner =
    (workspace?.members ?? []).filter((member) => member.role === "owner")
      .length <= 1;
  const inviteUrl =
    inviteCode === null
      ? ""
      : origin
        ? `${origin}/join/${inviteCode}`
        : `/join/${inviteCode}`;

  // Close the confirmation if the member leaves the list, the owner role is
  // lost, or the dialog closes, without an effect-driven state update.
  const activeRemoveTarget =
    open &&
    removeTarget &&
    isOwner &&
    workspace?.members.some((member) => member.userId === removeTarget.userId)
      ? removeTarget
      : null;

  function openRemoveConfirm(member: RemoveTarget, anchor: HTMLElement | null) {
    setRemoveAnchor(anchor);
    setRemoveTarget(member);
  }

  function closeRemoveConfirm() {
    setRemoveTarget(null);
    setRemoveAnchor(null);
  }

  async function handleCopyInvite() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1800);
      toast.success("Invite link copied");
    } catch {
      toast.error("Couldn't copy the link. Try again");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        // While a confirmation popover is open, Escape and outside presses
        // dismiss the confirmation, not the members dialog underneath.
        if (!nextOpen && (activeRemoveTarget || confirmingRegenerate)) {
          eventDetails.cancel();
          return;
        }
        if (!nextOpen) {
          setConfirmingRegenerate(false);
          closeRemoveConfirm();
          setCopied(false);
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        initialFocus={titleRef}
        className="gap-0 overflow-hidden p-0 sm:max-w-[460px]"
      >
        <div className="p-5 pb-4 sm:p-6 sm:pb-5">
          <DialogHeader className="gap-1">
            <DialogTitle
              ref={titleRef}
              tabIndex={-1}
              className="text-lg font-medium tracking-tight outline-none"
            >
              Members
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {canShareInvite
                ? workspaceFull
                  ? `Workspace is full (${MAX_WORKSPACE_MEMBERS} members max)`
                  : "Manage access and share the invite link"
                : "People with access to this workspace"}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5">
            {workspaceQuery.isLoading ? (
              <div className="space-y-2" aria-hidden="true">
                <div className="flex items-center justify-between py-1.5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-full" />
                    <Skeleton className="h-4 w-32 rounded-md" />
                  </div>
                  <Skeleton className="h-6 w-14 rounded-full" />
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-full" />
                    <Skeleton className="h-4 w-28 rounded-md" />
                  </div>
                  <Skeleton className="h-8 w-24 rounded-lg" />
                </div>
              </div>
            ) : !workspace ? (
              <p className="py-4 text-sm text-muted-foreground" role="alert">
                Couldn&apos;t load members
              </p>
            ) : (
              <>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    People with access
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {workspace.members.length} of {MAX_WORKSPACE_MEMBERS}
                  </span>
                </div>

                <div className="-mx-2 max-h-60 space-y-0.5 overflow-y-auto">
                  {workspace.members.map((member) => {
                    const memberIsSoleOwner =
                      soleOwner && member.role === "owner";
                    const isCurrentUser = member.userId === currentUserId;
                    const color = pickUserColor(member.userId);
                    return (
                      <div
                        key={member.userId}
                        className="group flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar className="size-8 shrink-0">
                            {member.image && (
                              <AvatarImage src={member.image} alt="" />
                            )}
                            <AvatarFallback
                              className="text-xs font-medium"
                              style={{
                                backgroundColor: color,
                                color: presenceTextColor(color),
                              }}
                            >
                              {getInitials(member.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-foreground">
                              {member.name}
                            </span>
                            {isCurrentUser && (
                              <span className="shrink-0 text-xs text-muted-foreground">
                                you
                              </span>
                            )}
                          </div>
                        </div>

                        {isOwner && !memberIsSoleOwner ? (
                          <div className="flex shrink-0 items-center gap-1">
                            <Select
                              items={roleItems}
                              value={member.role}
                              disabled={
                                changeRole.isPending || removeMember.isPending
                              }
                              onValueChange={(value) => {
                                if (
                                  value === "owner" ||
                                  value === "editor" ||
                                  value === "viewer"
                                ) {
                                  changeRole.mutate({
                                    workspaceId,
                                    userId: member.userId,
                                    role: value,
                                  });
                                }
                              }}
                            >
                              <SelectTrigger
                                size="sm"
                                aria-label={`Role for ${member.name}`}
                                className="h-8 w-[96px] rounded-lg border-transparent bg-transparent text-xs font-medium text-muted-foreground shadow-none transition-colors hover:bg-muted hover:text-foreground focus-visible:border-ring"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="owner">Owner</SelectItem>
                                <SelectItem value="editor">Editor</SelectItem>
                                <SelectItem value="viewer">Viewer</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(event) =>
                                openRemoveConfirm(
                                  {
                                    userId: member.userId,
                                    name: member.name,
                                    isCurrentUser,
                                  },
                                  event.currentTarget
                                )
                              }
                              disabled={
                                changeRole.isPending || removeMember.isPending
                              }
                              aria-label={`Remove ${member.name}`}
                              className="size-8 rounded-lg text-muted-foreground/70 transition-colors hover:bg-destructive/10 hover:text-destructive"
                            >
                              {removeMember.isPending &&
                              removeMember.variables?.userId ===
                                member.userId ? (
                                <CircleNotch
                                  className="size-4 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <UserMinus className="size-4" />
                              )}
                            </Button>
                          </div>
                        ) : (
                          <span className="shrink-0 pr-2 text-xs font-medium text-muted-foreground">
                            {roleLabel(member.role)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {workspace && canShareInvite && (
          <div className="space-y-2.5 border-t border-border/70 bg-muted/30 px-5 py-4 sm:px-6">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="invite-link"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground"
              >
                <LinkSimple className="size-3.5 text-muted-foreground" />
                Invite link
              </label>
              <ConfirmPopover
                open={confirmingRegenerate}
                onOpenChange={setConfirmingRegenerate}
                side="top"
                align="end"
                collisionPadding={16}
                title="Regenerate invite link?"
                description="Anyone using the current link won't be able to join anymore."
                confirmLabel="Regenerate"
                cancelLabel="Keep link"
                onConfirm={async () => {
                  await regenerateInvite.mutateAsync({ workspaceId });
                }}
                trigger={
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={regenerateInvite.isPending}
                    className="h-7 gap-1 rounded-full px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <ArrowsClockwise className="size-3.5" />
                    Regenerate
                  </Button>
                }
              />
            </div>

            <div className="flex items-center gap-2">
              <Input
                id="invite-link"
                readOnly
                value={inviteUrl}
                onFocus={(event) => event.currentTarget.select()}
                className="h-9 min-w-0 flex-1 rounded-xl bg-background font-mono text-xs text-muted-foreground"
              />
              <Button
                onClick={handleCopyInvite}
                disabled={workspaceFull}
                className="h-9 shrink-0 rounded-full px-3.5"
              >
                {copied ? (
                  <Check className="size-4" />
                ) : (
                  <Copy className="size-4" />
                )}
                <span>{copied ? "Copied" : "Copy"}</span>
              </Button>
            </div>

            <p className="text-[11px] text-muted-foreground">
              {workspaceFull
                ? "Remove a member to make room for someone new"
                : "Anyone with this link joins as an editor"}
            </p>
          </div>
        )}

        <ConfirmPopover
          open={activeRemoveTarget !== null}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) closeRemoveConfirm();
          }}
          anchor={removeAnchor}
          side="bottom"
          align="end"
          collisionPadding={16}
          title="Remove member?"
          description={
            activeRemoveTarget
              ? activeRemoveTarget.isCurrentUser
                ? "You'll lose access to this workspace and its pages."
                : `“${activeRemoveTarget.name}” will lose access to this workspace and its pages.`
              : undefined
          }
          confirmLabel="Remove member"
          cancelLabel="Keep member"
          onConfirm={async () => {
            if (!activeRemoveTarget) return;
            await removeMember.mutateAsync({
              workspaceId,
              userId: activeRemoveTarget.userId,
            });
            closeRemoveConfirm();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
