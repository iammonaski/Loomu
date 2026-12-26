import { describe, expect, it } from "vitest";
import {
  callGrantsForRole,
  workspaceCallRoomName,
  WORKSPACE_CALL_ROOM_PREFIX,
} from "./call";
import type { WorkspaceRole } from "./permissions";

describe("workspaceCallRoomName", () => {
  it("namespaces the room by workspace id", () => {
    const workspaceId = "11111111-1111-4111-8111-111111111111";
    expect(workspaceCallRoomName(workspaceId)).toBe(
      `${WORKSPACE_CALL_ROOM_PREFIX}${workspaceId}`
    );
  });

  it("gives each workspace a distinct room", () => {
    expect(workspaceCallRoomName("workspace-a")).not.toBe(
      workspaceCallRoomName("workspace-b")
    );
  });
});

describe("callGrantsForRole", () => {
  it("lets owners and editors publish and subscribe", () => {
    for (const role of ["owner", "editor"] as const) {
      expect(callGrantsForRole(role)).toEqual({
        canPublish: true,
        canSubscribe: true,
        canPublishData: false,
      });
    }
  });

  it("denies viewers", () => {
    expect(callGrantsForRole("viewer")).toBeNull();
  });

  it("denies unknown roles", () => {
    expect(callGrantsForRole("member" as WorkspaceRole)).toBeNull();
  });
});
