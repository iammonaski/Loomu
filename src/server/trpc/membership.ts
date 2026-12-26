import { TRPCError } from "@trpc/server";
import { can } from "@/domain/permissions";
import type { DbExecutor } from "@/server/db";
import { getMembership } from "@/server/db/workspaces-repository";
import type { WorkspaceRoleValue } from "@/shared/schemas";

export async function requireMembership(
  db: DbExecutor,
  workspaceId: string,
  userId: string
): Promise<WorkspaceRoleValue> {
  const membership = await getMembership(db, workspaceId, userId);
  if (!membership) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You are not a member of this workspace",
    });
  }
  return membership.role;
}

/** Require a member who is allowed to join the workspace voice call. */
export async function requireCallAccess(
  db: DbExecutor,
  workspaceId: string,
  userId: string
): Promise<WorkspaceRoleValue> {
  const role = await requireMembership(db, workspaceId, userId);
  if (!can(role, "calls:join")) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only editors and owners can join calls",
    });
  }
  return role;
}

/** Require a member who is allowed to end the call for everyone (owner). */
export async function requireCallEndAccess(
  db: DbExecutor,
  workspaceId: string,
  userId: string
): Promise<WorkspaceRoleValue> {
  const role = await requireMembership(db, workspaceId, userId);
  if (!can(role, "calls:end")) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only the workspace owner can end the call",
    });
  }
  return role;
}
