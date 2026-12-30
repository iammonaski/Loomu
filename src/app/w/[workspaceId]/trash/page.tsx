import { Suspense } from "react";
import { TrashClient, TrashLoading } from "./trash-client";

async function TrashRouteContent({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <TrashClient workspaceId={workspaceId} />;
}

export default function TrashPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  return (
    <Suspense fallback={<TrashLoading />}>
      <TrashRouteContent params={params} />
    </Suspense>
  );
}
