"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CircleNotch,
  Trash,
  UsersThree,
  WarningCircle,
} from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { useTRPC } from "@/client/trpc";
import { useOnlineStatus } from "@/client/use-online-status";
import { WorkspaceSidebarTrigger } from "@/components/layout/workspace-frame";
import { MembersDialog } from "@/components/members/members-dialog";
import { ConnectionPill } from "@/components/presence/connection-pill";
import { useWorkspacePresence } from "@/components/presence/workspace-presence";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmPopover } from "@/components/ui/confirm-popover";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { deriveConnectionPill } from "@/domain/connection";
import { MAX_WORKSPACE_MEMBERS } from "@/domain/membership";
import { renameWorkspaceSchema } from "@/shared/schemas";
import type { WorkspaceRoleValue } from "@/shared/schemas";

const roleLabels: Record<WorkspaceRoleValue, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

function WorkspaceSettingsLoading() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-10 sm:px-10 sm:py-14">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40 rounded-xl" />
        <Skeleton className="h-4 w-64 rounded-xl" />
      </div>
      <Skeleton className="h-44 rounded-2xl" />
      <Skeleton className="h-36 rounded-2xl" />
    </div>
  );
}

function WorkspaceNameForm({
  workspaceId,
  currentName,
  canRename,
}: {
  workspaceId: string;
  currentName: string;
  canRename: boolean;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [name, setName] = useState(currentName);

  const renameWorkspace = useMutation(
    trpc.workspaces.rename.mutationOptions({
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: trpc.workspaces.get.queryKey({ workspaceId }),
          }),
          queryClient.invalidateQueries({
            queryKey: trpc.workspaces.list.queryKey(),
          }),
        ]);
        toast.success("Workspace renamed");
      },
      onError: () => toast.error("Couldn't rename this workspace. Try again"),
    })
  );

  const parsedName = renameWorkspaceSchema.safeParse({ workspaceId, name });
  const trimmedName = parsedName.success ? parsedName.data.name : "";
  const canSaveName =
    canRename &&
    parsedName.success &&
    trimmedName !== currentName.trim() &&
    !renameWorkspace.isPending;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSaveName) return;
    renameWorkspace.mutate({ workspaceId, name: trimmedName });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor="workspace-name" className="text-sm font-medium">
        Workspace name
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="workspace-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          readOnly={!canRename}
          disabled={!canRename || renameWorkspace.isPending}
          aria-invalid={canRename && !parsedName.success}
          className="h-9 rounded-xl"
        />
        {canRename && (
          <Button
            type="submit"
            disabled={!canSaveName}
            className="h-9 shrink-0 rounded-full"
          >
            {renameWorkspace.isPending && (
              <CircleNotch className="size-4 animate-spin" />
            )}
            Save name
          </Button>
        )}
      </div>
      {canRename && !parsedName.success && (
        <p className="text-xs text-destructive" role="alert">
          Enter a name of 80 characters or fewer
        </p>
      )}
    </form>
  );
}

export function WorkspaceSettingsClient({
  workspaceId,
}: {
  workspaceId: string;
}) {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  const online = useOnlineStatus();
  const { status, synced } = useWorkspacePresence();
  const [membersOpen, setMembersOpen] = useState(false);

  const workspaceQuery = useQuery(
    trpc.workspaces.get.queryOptions({ workspaceId })
  );
  const workspace = workspaceQuery.data;

  const pill = useMemo(
    () =>
      deriveConnectionPill({
        online,
        status,
        synced,
        unsyncedChanges: 0,
      }),
    [online, status, synced]
  );

  const deleteWorkspace = useMutation(
    trpc.workspaces.delete.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: trpc.workspaces.list.queryKey(),
        });
        toast.success("Workspace deleted");
        router.push("/workspaces");
      },
      onError: () => toast.error("Couldn't delete this workspace. Try again"),
    })
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-1.5 border-b border-border bg-background/90 px-2.5 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-4">
        <div className="flex min-w-0 items-center gap-1.5 text-sm">
          <WorkspaceSidebarTrigger className="shrink-0" />
          <span className="truncate px-1.5 font-medium text-foreground">
            Settings
          </span>
        </div>
        <div className="flex items-center justify-center">
          <ConnectionPill state={pill} />
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2" />
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {workspaceQuery.isLoading ? (
          <WorkspaceSettingsLoading />
        ) : workspaceQuery.isError || !workspace ? (
          <div className="flex min-h-full items-center justify-center p-6">
            <div
              className="flex w-full max-w-sm flex-col items-center gap-3 text-center"
              role="alert"
            >
              <span className="flex size-11 items-center justify-center rounded-2xl border border-border bg-muted/50 text-muted-foreground">
                <WarningCircle className="size-5" />
              </span>
              <div className="space-y-1">
                <h1 className="text-xl font-medium">Workspace unavailable</h1>
                <p className="text-sm text-muted-foreground">
                  You don&apos;t have access to this workspace
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-9 rounded-full"
                onClick={() => void workspaceQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-10 sm:px-10 sm:py-14">
            <div className="space-y-1">
              <h1 className="text-2xl font-medium tracking-tight">
                Workspace settings
              </h1>
              <p className="text-sm text-muted-foreground">
                Manage {workspace.name} and its members
              </p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>General</CardTitle>
                <CardDescription>
                  {workspace.role === "owner"
                    ? "Change the name shown in the sidebar and breadcrumbs"
                    : "Only the workspace owner can rename this workspace"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <WorkspaceNameForm
                  workspaceId={workspaceId}
                  currentName={workspace.name}
                  canRename={workspace.role === "owner"}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Members</CardTitle>
                <CardDescription>
                  {workspace.members.length} of {MAX_WORKSPACE_MEMBERS} members
                  {" · "}
                  You are {roleLabels[workspace.role].toLowerCase()}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="outline"
                  onClick={() => setMembersOpen(true)}
                  className="h-9 rounded-full"
                >
                  <UsersThree className="size-4" />
                  Manage members
                </Button>
              </CardContent>
            </Card>

            {workspace.role === "owner" && (
              <Card className="ring-destructive/20">
                <CardHeader>
                  <CardTitle className="text-destructive">
                    Danger zone
                  </CardTitle>
                  <CardDescription>
                    Deleting a workspace can&apos;t be undone
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center justify-between gap-3">
                  <p className="max-w-md text-sm text-muted-foreground">
                    All pages, their content and comments, and every membership
                    will be permanently removed.
                  </p>
                  <ConfirmPopover
                    title="Delete workspace?"
                    description={`“${workspace.name}” and all its pages, content, comments and memberships will be permanently deleted. Everyone will lose access. This can’t be undone.`}
                    confirmLabel="Delete workspace"
                    cancelLabel="Keep workspace"
                    side="top"
                    align="end"
                    collisionPadding={16}
                    onConfirm={async () => {
                      await deleteWorkspace.mutateAsync({ workspaceId });
                    }}
                    trigger={
                      <Button
                        variant="destructive"
                        className="h-9 shrink-0 rounded-full"
                      >
                        <Trash className="size-4" />
                        Delete workspace
                      </Button>
                    }
                  />
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      {workspace && (
        <MembersDialog
          workspaceId={workspaceId}
          open={membersOpen}
          onOpenChange={setMembersOpen}
        />
      )}
    </div>
  );
}
