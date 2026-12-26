import { TrashClient } from "./trash-client";

export default async function TrashPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  return <TrashClient workspaceId={workspaceId} />;
}
