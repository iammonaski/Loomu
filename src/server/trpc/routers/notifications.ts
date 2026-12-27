import {
  countUnreadNotifications,
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/server/db/notifications-repository";
import {
  listNotificationsSchema,
  markAllNotificationsReadSchema,
  markNotificationReadSchema,
  unreadNotificationsCountSchema,
} from "@/shared/schemas";
import { requireMembership } from "../membership";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const notificationsRouter = createTRPCRouter({
  list: protectedProcedure
    .input(listNotificationsSchema)
    .query(async ({ ctx, input }) => {
      await requireMembership(ctx.db, input.workspaceId, ctx.user.id);
      const rows = await listNotificationsForUser(ctx.db, {
        workspaceId: input.workspaceId,
        recipientId: ctx.user.id,
        unreadOnly: input.unreadOnly,
        limit: input.limit,
      });
      return rows.map((row) => ({
        id: row.id,
        workspaceId: row.workspaceId,
        type: row.type,
        pageId: row.pageId,
        metadata: row.metadata,
        readAt: row.readAt ? row.readAt.toISOString() : null,
        createdAt: row.createdAt.toISOString(),
        actorId: row.actorId,
        actorName: row.actorName ?? null,
        actorImage: row.actorImage ?? null,
      }));
    }),

  unreadCount: protectedProcedure
    .input(unreadNotificationsCountSchema)
    .query(async ({ ctx, input }) => {
      await requireMembership(ctx.db, input.workspaceId, ctx.user.id);
      const count = await countUnreadNotifications(
        ctx.db,
        input.workspaceId,
        ctx.user.id
      );
      return { count };
    }),

  markRead: protectedProcedure
    .input(markNotificationReadSchema)
    .mutation(async ({ ctx, input }) => {
      await requireMembership(ctx.db, input.workspaceId, ctx.user.id);
      const updated = await markNotificationRead(ctx.db, {
        workspaceId: input.workspaceId,
        recipientId: ctx.user.id,
        notificationId: input.notificationId,
      });
      return { updated: Boolean(updated) };
    }),

  markAllRead: protectedProcedure
    .input(markAllNotificationsReadSchema)
    .mutation(async ({ ctx, input }) => {
      await requireMembership(ctx.db, input.workspaceId, ctx.user.id);
      const count = await markAllNotificationsRead(
        ctx.db,
        input.workspaceId,
        ctx.user.id
      );
      return { count };
    }),
});
