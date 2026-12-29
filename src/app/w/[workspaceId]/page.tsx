import { Suspense } from "react";
import { WorkspaceClient, WorkspaceLoading } from "./workspace-client";

async function WorkspaceRouteContent({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <WorkspaceClient workspaceId={workspaceId} />;
}

export default function WorkspacePage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <WorkspaceRouteContent params={params} />
    </Suspense>
  );
}
