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

  it("closes only public connections when revoking a public page", async () => {
    const { closePublicPageConnections } = await import("./connections");
    const publicClose = vi.fn();
    const memberClose = vi.fn();
    const publicSocketClose = vi.fn();
    const memberSocketClose = vi.fn();

    const makeConn = (
      context: CollabContext,
      close: () => void,
      socketClose: () => void
    ) => ({
      socketId: context.userId,
      context,
      readOnly: false,
      close,
      webSocket: { readyState: 1, close: socketClose },
    });

    const instance = {
      documents: new Map([
        [
          "page:p1",
          {
            getConnections: () => [
              makeConn(
                {
                  userId: "public:s1",
                  name: "Guest",
                  role: "viewer",
                  workspaceId: "w1",
                  pageId: "p1",
                  isPublic: true,
                },
                publicClose,
                publicSocketClose
              ),
              makeConn(
                {
                  userId: "member-1",
                  name: "Owner",
                  role: "owner",
                  workspaceId: "w1",
                  pageId: "p1",
                },
                memberClose,
                memberSocketClose
              ),
            ],
          },
        ],
      ]),
      debouncer: { cancel: () => undefined },
    } as unknown as Hocuspocus<CollabContext>;

    closePublicPageConnections("p1", instance);

    expect(publicClose).toHaveBeenCalledWith({
      code: 4404,
      reason: "page-deleted",
    });
    expect(publicSocketClose).toHaveBeenCalledWith(4404, "page-deleted");
    expect(memberClose).not.toHaveBeenCalled();
    expect(memberSocketClose).not.toHaveBeenCalled();
  });
});
