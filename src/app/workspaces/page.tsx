import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { auth } from "@/server/auth";
import { WorkspaceCardSkeleton } from "./workspace-card";
import { WorkspacesClient } from "./workspaces-client";

async function WorkspacesGate() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <WorkspacesClient
      userName={session.user.name}
      userEmail={session.user.email}
      userImage={session.user.image ?? null}
    />
  );
}

function WorkspacesSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex min-h-full flex-1 flex-col bg-background"
    >
      <div className="border-b border-border/70">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-7 rounded-full" />
            <Skeleton className="h-4 w-16 rounded-lg" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-8 w-28 rounded-full" />
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:gap-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48 rounded-xl" />
            <Skeleton className="h-4 w-64 rounded-lg" />
          </div>
          <Skeleton className="h-9 w-full rounded-full sm:w-40" />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-9 w-full rounded-xl sm:max-w-xs" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-40 rounded-xl" />
            <Skeleton className="h-9 w-18 rounded-xl" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <WorkspaceCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function WorkspacesPage() {
  return (
    <Suspense fallback={<WorkspacesSkeleton />}>
      <WorkspacesGate />
    </Suspense>
  );
}
