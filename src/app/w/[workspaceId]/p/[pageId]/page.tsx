import { Suspense } from "react";
import { PageClient, PageLoadingSkeleton } from "./page-client";

async function PageRouteContent({
  params,
}: {
  params: Promise<{ workspaceId: string; pageId: string }>;
}) {
  const { workspaceId, pageId } = await params;
  return <PageClient workspaceId={workspaceId} pageId={pageId} />;
}

export default function PageRoute({
  params,
}: {
  params: Promise<{ workspaceId: string; pageId: string }>;
}) {
  return (
    <Suspense fallback={<PageLoadingSkeleton />}>
      <PageRouteContent params={params} />
    </Suspense>
  );
}
