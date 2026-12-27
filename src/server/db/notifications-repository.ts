import { and, count, desc, eq, isNull } from "drizzle-orm";
import type { DbExecutor } from "./index";
import { notifications, user } from "./schema";
import type { NotificationType } from "@/domain/notifications";
import type { NotificationMetadata } from "@/shared/schemas";

export interface CreateNotificationInput {
  workspaceId: string;
  recipientIds: readonly string[];
  actorId: string | null;
  type: NotificationType;
  pageId?: string | null;
  metadata?: NotificationMetadata;
}

export async function createNotifications(
  db: DbExecutor,
  input: CreateNotificationInput
): Promise<number> {
  if (input.recipientIds.length === 0) return 0;
  const rows = input.recipientIds.map((recipientId) => ({
    workspaceId: input.workspaceId,
    recipientId,
    actorId: input.actorId,
    type: input.type,
    pageId: input.pageId ?? null,
    metadata: input.metadata ?? {},
  }));
  await db.insert(notifications).values(rows);
  return rows.length;
}

export async function listNotificationsForUser(
  db: DbExecutor,
  opts: {
    workspaceId: string;
    recipientId: string;
    unreadOnly: boolean;
    limit: number;
  }
) {
  const conditions = [
    eq(notifications.workspaceId, opts.workspaceId),
    eq(notifications.recipientId, opts.recipientId),
  ];
  if (opts.unreadOnly) {
    conditions.push(isNull(notifications.readAt));
  }

  return db
    .select({
      id: notifications.id,
      workspaceId: notifications.workspaceId,
      type: notifications.type,
      pageId: notifications.pageId,
      metadata: notifications.metadata,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
      actorId: notifications.actorId,
      actorName: user.name,
      actorImage: user.image,
    })
    .from(notifications)
    .leftJoin(user, eq(notifications.actorId, user.id))
    .where(and(...conditions))
    .orderBy(desc(notifications.createdAt))
    .limit(opts.limit);
}

export async function countUnreadNotifications(
  db: DbExecutor,
  workspaceId: string,
  recipientId: string
): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(notifications)
    .where(
      and(
        eq(notifications.workspaceId, workspaceId),
        eq(notifications.recipientId, recipientId),
        isNull(notifications.readAt)
      )
    );
  return row?.total ?? 0;
}

export async function markNotificationRead(
  db: DbExecutor,
  opts: {
    workspaceId: string;
    recipientId: string;
    notificationId: string;
  }
) {
  const [updated] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.id, opts.notificationId),
        eq(notifications.workspaceId, opts.workspaceId),
        eq(notifications.recipientId, opts.recipientId),
        isNull(notifications.readAt)
      )
    )
    .returning({ id: notifications.id, readAt: notifications.readAt });
  return updated ?? null;
}

export async function markAllNotificationsRead(
  db: DbExecutor,
  workspaceId: string,
  recipientId: string
) {
  const updated = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.workspaceId, workspaceId),
        eq(notifications.recipientId, recipientId),
        isNull(notifications.readAt)
      )
    )
    .returning({ id: notifications.id });
  return updated.length;
}
