import { NotFoundView } from "@/components/layout/not-found-view";

export default function ShareNotFound() {
  return (
    <NotFoundView
      title="This shared page isn't available"
      description="The owner may have unpublished it, reset the share link, or moved it to trash."
      icon="file-x"
      primaryAction={{ href: "/", label: "Go to home" }}
      secondaryAction={{ href: "/workspaces", label: "Open workspaces" }}
    />
  );
}
