import { TRPCError } from "@trpc/server";
import { workspaceCallRoomName } from "@/domain/call";
import {
  createCallToken,
  endWorkspaceCall,
  getLiveKitConfig,
  listCallParticipants,
} from "@/server/calls";
import { callTokenSchema, getWorkspaceSchema } from "@/shared/schemas";
import { requireCallAccess, requireCallEndAccess } from "../membership";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const callsRouter = createTRPCRouter({
  token: protectedProcedure
    .input(callTokenSchema)
    .mutation(async ({ ctx, input }) => {
      const role = await requireCallAccess(
        ctx.db,
        input.workspaceId,
        ctx.user.id
      );
      const config = getLiveKitConfig();
      const token = await createCallToken({
        ...config,
        identity: ctx.user.id,
        name: ctx.user.name,
        workspaceId: input.workspaceId,
        role,
      });
      if (!token) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only editors and owners can join calls",
        });
      }
      return {
        token,
        url: config.url,
        room: workspaceCallRoomName(input.workspaceId),
      };
    }),

  active: protectedProcedure
    .input(getWorkspaceSchema)
    .query(async ({ ctx, input }) => {
      await requireCallAccess(ctx.db, input.workspaceId, ctx.user.id);
      const participants = await listCallParticipants(input.workspaceId);
      return { participants };
    }),

  end: protectedProcedure
    .input(callTokenSchema)
    .mutation(async ({ ctx, input }) => {
      await requireCallEndAccess(ctx.db, input.workspaceId, ctx.user.id);
      try {
        await endWorkspaceCall(input.workspaceId);
      } catch (error) {
        console.error("[calls] failed to end call", {
          workspaceId: input.workspaceId,
          error,
        });
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Couldn't end the call. Try again",
        });
      }
      return { ended: true };
    }),
});
