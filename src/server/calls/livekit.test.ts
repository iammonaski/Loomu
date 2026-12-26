import { describe, expect, it } from "vitest";
import { CALL_TOKEN_TTL, createCallToken } from "./livekit";

const config = {
  url: "wss://test.livekit.cloud",
  apiKey: "test-api-key",
  apiSecret: "test-api-secret",
};

const workspaceId = "11111111-1111-4111-8111-111111111111";

function decodePayload(token: string): Record<string, unknown> {
  const segment = token.split(".")[1];
  if (!segment) throw new Error("token has no payload");
  return JSON.parse(
    Buffer.from(segment, "base64url").toString("utf8")
  ) as Record<string, unknown>;
}

describe("createCallToken", () => {
  it("mints a room-scoped token for an editor", async () => {
    const token = await createCallToken({
      ...config,
      identity: "user-editor",
      name: "Editor",
      workspaceId,
      role: "editor",
    });
    expect(token).not.toBeNull();

    const payload = decodePayload(token!);
    expect(payload.sub).toBe("user-editor");
    expect(payload.name).toBe("Editor");
    expect(payload.iss).toBe(config.apiKey);
    expect(payload.video).toMatchObject({
      roomJoin: true,
      room: `call:${workspaceId}`,
      canPublish: true,
      canSubscribe: true,
      canPublishData: false,
    });
    expect(typeof payload.exp).toBe("number");
    expect(CALL_TOKEN_TTL).toBe("1h");
  });

  it("mints the same grants for an owner", async () => {
    const token = await createCallToken({
      ...config,
      identity: "user-owner",
      name: "Owner",
      workspaceId,
      role: "owner",
    });
    const payload = decodePayload(token!);
    expect(payload.video).toMatchObject({
      roomJoin: true,
      room: `call:${workspaceId}`,
      canPublish: true,
      canSubscribe: true,
    });
  });

  it("refuses to mint a token for a viewer", async () => {
    await expect(
      createCallToken({
        ...config,
        identity: "user-viewer",
        name: "Viewer",
        workspaceId,
        role: "viewer",
      })
    ).resolves.toBeNull();
  });

  it("scopes tokens to the requested workspace only", async () => {
    const otherWorkspace = "22222222-2222-4222-8222-222222222222";
    const token = await createCallToken({
      ...config,
      identity: "user-editor",
      name: "Editor",
      workspaceId: otherWorkspace,
      role: "editor",
    });
    const payload = decodePayload(token!);
    expect((payload.video as { room: string }).room).toBe(
      `call:${otherWorkspace}`
    );
  });
});
