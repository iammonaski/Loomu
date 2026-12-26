import type { Hocuspocus } from "@hocuspocus/server";
import { describe, expect, it, vi } from "vitest";
import type { CollabContext } from "./auth";

function fakeHocuspocus(): Hocuspocus<CollabContext> {
  return {
    documents: new Map(),
    debouncer: { cancel: () => undefined },
  } as unknown as Hocuspocus<CollabContext>;
}

describe("revocation registry sharing", () => {
  it("shares revocation markers across separately loaded module instances", async () => {
    vi.resetModules();
    const first = await import("./connections");
    vi.resetModules();
    const second = await import("./connections");

    const instance = fakeHocuspocus();
    const startSequence = second.getRevocationSequence(instance);

    first.closeUserConnections("workspace-1", "user-1", instance);

    expect(second.getRevocationSequence(instance)).toBe(startSequence + 1);
    expect(
      second.getRevocationForContextSince(
        instance,
        {
          userId: "user-1",
          name: "Editor",
          role: "editor",
          workspaceId: "workspace-1",
        },
        startSequence
      )
    ).toEqual({ code: 4403, reason: "access-changed" });
  });
});
