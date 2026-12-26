"use client";

import { useState, useSyncExternalStore } from "react";
import { isTRPCClientError } from "@trpc/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowsClockwise,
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
      toast.success("Invite link copied");
    } catch {
      toast.error("Couldn't copy the link. Try again");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        // While the remove confirmation is open, Escape and outside presses
        // dismiss the confirmation, not the members dialog underneath.
        if (!nextOpen && activeRemoveTarget) {
          eventDetails.cancel();
          return;
        }
        if (!nextOpen) {
          setConfirmingRegenerate(false);
          closeRemoveConfirm();
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Members</DialogTitle>
          <DialogDescription>
            {canShareInvite
              ? workspaceFull
                ? `Workspace is full (${MAX_WORKSPACE_MEMBERS} members max)`
                : "Manage access and share the invite link"
              : "People with access to this workspace"}
          </DialogDescription>
        </DialogHeader>

        {workspaceQuery.isLoading ? (
          <div className="space-y-3" aria-hidden="true">
            <Skeleton className="h-10 rounded-2xl" />
            <Skeleton className="h-10 rounded-2xl" />
            <Skeleton className="h-10 rounded-2xl" />
          </div>
        ) : !workspace ? (
          <p className="text-sm text-muted-foreground" role="alert">
            Couldn&apos;t load members
          </p>
        ) : (
          <div className="space-y-5">
            <div className="max-h-64 divide-y divide-border/60 overflow-y-auto">
              {workspace.members.map((member) => {
                const memberIsSoleOwner = soleOwner && member.role === "owner";
                const isCurrentUser = member.userId === currentUserId;
                const displayName = isCurrentUser
                  ? `${member.name} (you)`
                  : member.name;
                return (
                  <div
                    key={member.userId}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar className="size-8">
                        {member.image && (
                          <AvatarImage src={member.image} alt="" />
                        )}
                        <AvatarFallback className="text-xs">
                          {getInitials(member.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="truncate text-sm font-medium">
                        {displayName}
                      </span>
                    </div>

                    {isOwner ? (
                      <div className="flex items-center gap-1.5">
                        <Select
                          items={roleItems}
                          value={member.role}
                          disabled={
                            memberIsSoleOwner ||
                            changeRole.isPending ||
                            removeMember.isPending
                          }
                          onValueChange={(value) => {
                            if (
                              value === "owner" ||
                              value === "editor" ||
                              value === "viewer"
                            ) {
                              if (memberIsSoleOwner) return;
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
                            className="w-[104px] rounded-full"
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
                            memberIsSoleOwner ||
                            changeRole.isPending ||
                            removeMember.isPending
                          }
                          aria-label={`Remove ${member.name}`}
                          title={
                            memberIsSoleOwner
                              ? "A workspace needs at least one owner"
                              : undefined
                          }
                          className="size-8 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          {removeMember.isPending &&
                          removeMember.variables?.userId === member.userId ? (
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
                      <span className="text-sm text-muted-foreground">
                        {roleLabel(member.role)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {canShareInvite && (
              <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-3">
                <div className="flex items-start gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground">
                    <LinkSimple className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <label
                      htmlFor="invite-link"
                      className="text-sm font-medium"
                    >
                      Invite link
                    </label>
                    <p className="text-xs text-muted-foreground">
                      {workspaceFull
                        ? "Remove a member to make room for someone new"
                        : "Anyone with the link joins as an editor"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Input
                    id="invite-link"
                    readOnly
                    value={inviteUrl}
                    onFocus={(event) => event.currentTarget.select()}
                    className="h-9 min-w-0 flex-1 rounded-xl bg-background font-mono text-xs"
                  />
                  <Button
                    onClick={handleCopyInvite}
                    disabled={workspaceFull}
                    className="h-9 shrink-0 rounded-full px-3"
                  >
                    <Copy className="size-4" />
                    <span className="hidden sm:inline">Copy</span>
                    <span className="sr-only sm:hidden">Copy invite link</span>
                  </Button>
                </div>

                {confirmingRegenerate ? (
                  <div className="space-y-2 rounded-xl border border-border bg-background p-3">
                    <p className="text-sm">Existing links will stop working</p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={() => regenerateInvite.mutate({ workspaceId })}
                        disabled={regenerateInvite.isPending}
                        className="h-8 rounded-full"
                      >
                        {regenerateInvite.isPending
                          ? "Regenerating"
                          : "Regenerate link"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirmingRegenerate(false)}
                        disabled={regenerateInvite.isPending}
                        className="h-8 rounded-full"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmingRegenerate(true)}
                    className="h-8 rounded-full px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <ArrowsClockwise className="size-3.5" />
                    Regenerate link
                  </Button>
                )}
              </div>
            )}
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
