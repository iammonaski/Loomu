import { NotFoundView } from "@/components/layout/not-found-view";

export default function WorkspaceNotFound() {
  return (
    <NotFoundView
      variant="embedded"
      title="Page not found"
      description="This page may have been deleted, moved, or you may not have access."
      icon="file-x"
      primaryAction={{ href: "/workspaces", label: "Open workspaces" }}
      secondaryAction={{ href: "/", label: "Go to home" }}
    />
  );
}
