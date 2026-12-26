import {
  AccessToken,
  RoomServiceClient,
  ServerError,
} from "livekit-server-sdk";
import { callGrantsForRole, workspaceCallRoomName } from "@/domain/call";
import { getEnv } from "@/env";
import type { WorkspaceRoleValue } from "@/shared/schemas";

export interface LiveKitConfig {
  url: string;
  apiKey: string;
  apiSecret: string;
}

export function getLiveKitConfig(): LiveKitConfig {
  const env = getEnv();
  return {
    url: env.LIVEKIT_URL,
    apiKey: env.LIVEKIT_API_KEY,
    apiSecret: env.LIVEKIT_API_SECRET,
  };
}

/** LiveKit checks the token when a participant connects, not during a call. */
export const CALL_TOKEN_TTL = "1h";

export interface CallTokenOptions extends LiveKitConfig {
  identity: string;
  name: string;
  workspaceId: string;
  role: WorkspaceRoleValue;
}

/**
 * Sign a LiveKit access token for the workspace call. Returns null when the
 * role is not allowed to join (viewers), so no token can be minted by mistake.
 */
export async function createCallToken(
  options: CallTokenOptions
): Promise<string | null> {
  const grants = callGrantsForRole(options.role);
  if (!grants) return null;

  const token = new AccessToken(options.apiKey, options.apiSecret, {
    identity: options.identity,
    name: options.name,
    ttl: CALL_TOKEN_TTL,
  });
  token.addGrant({
    roomJoin: true,
    room: workspaceCallRoomName(options.workspaceId),
    canPublish: grants.canPublish,
    canSubscribe: grants.canSubscribe,
    canPublishData: grants.canPublishData,
  });
  return token.toJwt();
}

function isNotFound(error: unknown): boolean {
  return (
    error instanceof ServerError &&
    (error.status === 404 || error.code === "not_found")
  );
}

function createRoomService(
  config: LiveKitConfig = getLiveKitConfig()
): RoomServiceClient {
  return new RoomServiceClient(config.url, config.apiKey, config.apiSecret);
}

export interface CallParticipantInfo {
  userId: string;
  name: string;
}

/** List participants currently connected to the workspace call room. */
export async function listCallParticipants(
  workspaceId: string,
  config: LiveKitConfig = getLiveKitConfig()
): Promise<CallParticipantInfo[]> {
  try {
    const participants = await createRoomService(config).listParticipants(
      workspaceCallRoomName(workspaceId)
    );
    return participants.map((participant) => ({
      userId: participant.identity,
      name: participant.name || participant.identity,
    }));
  } catch (error) {
    if (isNotFound(error)) return [];
    console.error("[calls] failed to list call participants", {
      workspaceId,
      error,
    });
    throw error;
  }
}

/** Remove a member from the workspace call, e.g. when access is revoked. */
export async function revokeCallAccess(
  workspaceId: string,
  userId: string,
  config: LiveKitConfig = getLiveKitConfig()
): Promise<void> {
  try {
    await createRoomService(config).removeParticipant(
      workspaceCallRoomName(workspaceId),
      userId
    );
  } catch (error) {
    if (isNotFound(error)) return;
    console.error("[calls] failed to remove participant from call", {
      workspaceId,
      userId,
      error,
    });
  }
}

/** End the workspace call when the workspace is deleted. */
export async function endWorkspaceCall(
  workspaceId: string,
  config: LiveKitConfig = getLiveKitConfig()
): Promise<void> {
  try {
    await createRoomService(config).deleteRoom(
      workspaceCallRoomName(workspaceId)
    );
  } catch (error) {
    if (isNotFound(error)) return;
    throw error;
  }
}
