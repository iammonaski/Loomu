import { TRPCError } from "@trpc/server";
import { auth } from "@/server/auth";
import {
  deleteOtherSessionsForUser,
  deleteSessionForUser,
  listActiveSessionsForUser,
} from "@/server/db/account-repository";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { revokeSessionSchema, updateProfileSchema } from "@/shared/schemas";

export const accountRouter = createTRPCRouter({
  updateProfile: protectedProcedure
    .input(updateProfileSchema)
    .mutation(async ({ ctx, input }) => {
      const result = await auth.api.updateUser({
        headers: ctx.headers,
        body: { name: input.name },
      });
      if (!result) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Couldn't update your profile. Try again",
        });
      }
      return { name: input.name };
    }),

  listSessions: protectedProcedure.query(async ({ ctx }) => {
    const rows = await listActiveSessionsForUser(
      ctx.db,
      ctx.user.id,
      new Date()
    );
    const currentSessionId = ctx.session.session.id;
    return rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      isCurrent: row.id === currentSessionId,
    }));
  }),

  revokeSession: protectedProcedure
    .input(revokeSessionSchema)
    .mutation(async ({ ctx, input }) => {
      if (input.sessionId === ctx.session.session.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Use sign out to end this session",
        });
      }
      const revoked = await deleteSessionForUser(
        ctx.db,
        ctx.user.id,
        input.sessionId
      );
      return { revoked };
    }),

  revokeOtherSessions: protectedProcedure.mutation(async ({ ctx }) => {
    const revoked = await deleteOtherSessionsForUser(
      ctx.db,
      ctx.user.id,
      ctx.session.session.id
    );
    return { revoked };
  }),
});
