import { Suspense } from "react";
import {
  WorkspaceSettingsClient,
  WorkspaceSettingsLoading,
} from "./settings-client";

async function WorkspaceSettingsRouteContent({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <WorkspaceSettingsClient workspaceId={workspaceId} />;
}

export default function WorkspaceSettingsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  return (
    <Suspense fallback={<WorkspaceSettingsLoading />}>
      <WorkspaceSettingsRouteContent params={params} />
    </Suspense>
  );
}
