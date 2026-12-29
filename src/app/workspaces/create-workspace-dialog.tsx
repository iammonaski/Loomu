"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { CircleNotch, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { useTRPC } from "@/client/trpc";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getWorkspaceInitial, type WorkspaceSummary } from "./workspace-hub";

const MAX_NAME_LENGTH = 80;

interface CreateWorkspaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUser: {
    name: string;
    image: string | null;
  };
}

function getSafeErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === "object" &&
    "data" in error &&
    error.data &&
    typeof error.data === "object" &&
    "code" in error.data
  ) {
    const code = error.data.code;
    if (
      code === "BAD_REQUEST" &&
      "message" in error &&
      typeof error.message === "string"
    ) {
      return error.message;
    }
  }
  return "Couldn't create that workspace. Try again.";
}

export function CreateWorkspaceDialog({
  open,
  onOpenChange,
  currentUser,
}: CreateWorkspaceDialogProps) {
  const router = useRouter();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createWorkspace = useMutation(
    trpc.workspaces.create.mutationOptions({
      onSuccess: async (created) => {
        const listKey = trpc.workspaces.list.queryKey();
        queryClient.setQueryData<WorkspaceSummary[]>(listKey, (existing) => {
          const nextEntry: WorkspaceSummary = {
            id: created.id,
            name: created.name,
            role: "owner",
            createdAt: created.createdAt,
            memberCount: 1,
            membersPreview: [
              {
                userId: created.id,
                name: currentUser.name,
                image: currentUser.image,
              },
            ],
            pageCount: 0,
            lastActivityAt: null,
          };
          if (!existing) return [nextEntry];
          if (existing.some((item) => item.id === created.id)) return existing;
          return [nextEntry, ...existing];
        });
        await queryClient.invalidateQueries({ queryKey: listKey });
        setName("");
        setErrorMessage(null);
        onOpenChange(false);
        toast.success("Workspace created");
        router.push(`/w/${created.id}`);
      },
      onError: (error) => {
        setErrorMessage(getSafeErrorMessage(error));
      },
    })
  );

  const trimmed = name.trim();

  function handleOpenChange(nextOpen: boolean) {
    if (createWorkspace.isPending) return;
    if (!nextOpen) {
      setErrorMessage(null);
    }
    onOpenChange(nextOpen);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createWorkspace.isPending) return;

    if (!trimmed) {
      setErrorMessage("Workspace name is required");
      return;
    }

    if (trimmed.length > MAX_NAME_LENGTH) {
      setErrorMessage(
        `Workspace name must be ${MAX_NAME_LENGTH} characters or fewer`
      );
      return;
    }

    setErrorMessage(null);
    createWorkspace.mutate({ name: trimmed });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[440px]">
        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-5 p-5 sm:p-6">
            <DialogHeader className="gap-1.5">
              <DialogTitle className="text-lg font-medium tracking-tight">
                Create workspace
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                A dedicated space for your docs, pages, and teammates
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="workspace-name-input"
                  className="text-xs font-medium text-foreground"
                >
                  Workspace name
                </label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {name.length}/{MAX_NAME_LENGTH}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-medium ring-1 ring-inset transition-colors ${
                    trimmed
                      ? "bg-primary/15 text-primary ring-primary/25"
                      : "bg-muted text-muted-foreground ring-border/70"
                  }`}
                >
                  {getWorkspaceInitial(name)}
                </div>
                <Input
                  id="workspace-name-input"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Product engineering"
                  className="h-10 rounded-xl"
                  maxLength={MAX_NAME_LENGTH}
                  disabled={createWorkspace.isPending}
                  aria-invalid={errorMessage ? true : undefined}
                  aria-describedby={
                    errorMessage ? "workspace-name-error" : undefined
                  }
                  autoFocus
                />
              </div>

              {errorMessage && (
                <div
                  id="workspace-name-error"
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  <WarningCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="m-0 rounded-none border-t border-border/70 bg-muted/30 px-5 py-3.5 sm:px-6">
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              disabled={createWorkspace.isPending}
              className="h-9 rounded-full px-4"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createWorkspace.isPending || !trimmed}
              className="h-9 rounded-full px-4"
            >
              {createWorkspace.isPending && (
                <CircleNotch
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              <span>Create workspace</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
