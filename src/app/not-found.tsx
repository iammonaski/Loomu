import type { Metadata } from "next";
import { NotFoundView } from "@/components/layout/not-found-view";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <NotFoundView
      title="Page not found"
      description="The link may be broken or the page may have moved."
      icon="compass"
      primaryAction={{ href: "/", label: "Go to home" }}
      secondaryAction={{ href: "/workspaces", label: "Open workspaces" }}
    />
  );
}
