import { can, type WorkspaceRole } from "./permissions";

export const WORKSPACE_CALL_ROOM_PREFIX = "call:";

/** LiveKit room name for a workspace's single open voice call. */
export function workspaceCallRoomName(workspaceId: string): string {
  return `${WORKSPACE_CALL_ROOM_PREFIX}${workspaceId}`;
}

/** Media permissions granted to a participant in the workspace call. */
export interface CallGrants {
  canPublish: boolean;
  canSubscribe: boolean;
  canPublishData: boolean;
}

/**
 * Grants for a member joining the workspace call. Returns null when the role
 * is not allowed to join (viewers), so callers cannot mint a token by mistake.
 */
export function callGrantsForRole(role: WorkspaceRole): CallGrants | null {
  if (!can(role, "calls:join")) return null;
  return {
    canPublish: true,
    canSubscribe: true,
    canPublishData: false,
  };
}
