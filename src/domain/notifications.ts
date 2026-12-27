export const notificationTypes = [
  "member_joined",
  "role_changed",
  "page_deleted",
  "page_restored",
] as const;

export type NotificationType = (typeof notificationTypes)[number];

export interface NotificationSummary {
  type: NotificationType;
  actorName: string | null;
  pageTitle: string | null;
  role: string | null;
  descendantCount?: number;
}

/** Deduplicate recipient IDs and drop the actor who triggered the event. */
export function selectRecipientIds(
  memberIds: readonly string[],
  actorId: string | null
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of memberIds) {
    if (actorId !== null && id === actorId) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}

/** Format an unread count for compact bell badges. */
export function formatUnreadBadge(count: number): string | null {
  if (count <= 0) return null;
  if (count > 99) return "99+";
  return String(count);
}

/** Format human-readable copy for a notification row. */
export function buildNotificationMessage(summary: NotificationSummary): string {
  const actor = summary.actorName?.trim() || "Someone";
  const title = summary.pageTitle?.trim() || "a page";

  switch (summary.type) {
    case "member_joined":
      return `${actor} joined the workspace`;
    case "role_changed":
      return summary.role
        ? `${actor} changed your role to ${summary.role}`
        : `${actor} updated your role`;
    case "page_deleted": {
      const titleLabel = summary.pageTitle?.trim() ? `“${title}”` : title;
      const count = summary.descendantCount ?? 0;
      if (count > 0) {
        return `${actor} moved ${titleLabel} and ${count} ${
          count === 1 ? "subpage" : "subpages"
        } to trash`;
      }
      return `${actor} moved ${titleLabel} to trash`;
    }
    case "page_restored": {
      const titleLabel = summary.pageTitle?.trim() ? `“${title}”` : title;
      return `${actor} restored ${titleLabel}`;
    }
  }
}

/** Target route when clicking a notification item. */
export function getNotificationHref(opts: {
  workspaceId: string;
  type: NotificationType;
  pageId: string | null;
}): string {
  if (opts.type === "page_deleted") {
    return `/w/${opts.workspaceId}/trash`;
  }
  if (opts.type === "page_restored" && opts.pageId) {
    return `/w/${opts.workspaceId}/p/${opts.pageId}`;
  }
  return `/w/${opts.workspaceId}`;
}
