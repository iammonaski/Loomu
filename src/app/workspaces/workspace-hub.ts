import { formatDistanceToNow } from "date-fns";
import type { WorkspaceRoleValue } from "@/shared/schemas";

export interface WorkspaceMemberPreview {
  userId: string;
  name: string;
  image: string | null;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  role: WorkspaceRoleValue;
  createdAt: string;
  memberCount: number;
  membersPreview: WorkspaceMemberPreview[];
  pageCount: number;
  lastActivityAt: string | null;
}

export type WorkspaceSortOption = "recent" | "newest" | "az" | "za";
export type WorkspaceViewMode = "grid" | "list";

export const SORT_OPTIONS: ReadonlyArray<{
  value: WorkspaceSortOption;
  label: string;
}> = [
  { value: "recent", label: "Recent activity" },
  { value: "newest", label: "Newest created" },
  { value: "az", label: "Name: A–Z" },
  { value: "za", label: "Name: Z–A" },
];

export const roleLabels: Record<WorkspaceRoleValue, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

export function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

export function getWorkspaceInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed.charAt(0).toUpperCase() || "W";
}

export function formatMemberCount(count: number): string {
  return `${count} ${count === 1 ? "member" : "members"}`;
}

export function formatPageCount(count: number): string {
  if (count === 0) return "No pages yet";
  return `${count} ${count === 1 ? "page" : "pages"}`;
}

export function formatWorkspaceTimestamp(workspace: {
  createdAt: string;
  lastActivityAt: string | null;
}): string {
  if (workspace.lastActivityAt) {
    return `Active ${formatDistanceToNow(new Date(workspace.lastActivityAt), { addSuffix: true })}`;
  }
  return `Created ${formatDistanceToNow(new Date(workspace.createdAt), { addSuffix: true })}`;
}

function getActivityTimestamp(workspace: WorkspaceSummary): number {
  const source = workspace.lastActivityAt ?? workspace.createdAt;
  const time = new Date(source).getTime();
  return Number.isFinite(time) ? time : 0;
}

function getCreatedTimestamp(workspace: WorkspaceSummary): number {
  const time = new Date(workspace.createdAt).getTime();
  return Number.isFinite(time) ? time : 0;
}

/**
 * Filter and sort workspaces without mutating the source array.
 * Search is case-insensitive and ignores leading/trailing whitespace.
 */
export function filterAndSortWorkspaces(
  workspaces: readonly WorkspaceSummary[],
  query: string,
  sort: WorkspaceSortOption
): WorkspaceSummary[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = normalizedQuery
    ? workspaces.filter((workspace) =>
        workspace.name.toLowerCase().includes(normalizedQuery)
      )
    : [...workspaces];

  return filtered.sort((a, b) => {
    switch (sort) {
      case "recent": {
        const diff = getActivityTimestamp(b) - getActivityTimestamp(a);
        if (diff !== 0) return diff;
        return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
      }
      case "newest": {
        const diff = getCreatedTimestamp(b) - getCreatedTimestamp(a);
        if (diff !== 0) return diff;
        return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
      }
      case "az":
        return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
      case "za":
        return b.name.localeCompare(a.name, undefined, { sensitivity: "base" });
    }
  });
}
