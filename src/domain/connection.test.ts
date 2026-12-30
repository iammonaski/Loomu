import { describe, expect, it } from "vitest";
import {
  connectionPillLabel,
  connectionStateAnnouncement,
  connectionStatusCopy,
  deriveConnectionPill,
} from "./connection";

describe("deriveConnectionPill", () => {
  it("is connected when online, connected and synced", () => {
    expect(
      deriveConnectionPill({
        online: true,
        status: "connected",
        synced: true,
        unsyncedChanges: 0,
      })
    ).toEqual({
      kind: "connected",
      pendingChanges: 0,
      reason: "none",
      reconnecting: false,
      localPersistenceError: false,
    });
  });

  it("is saving when connected and synced with pending changes", () => {
    expect(
      deriveConnectionPill({
        online: true,
        status: "connected",
        synced: true,
        unsyncedChanges: 2,
      })
    ).toEqual({
      kind: "saving",
      pendingChanges: 2,
      reason: "none",
      reconnecting: false,
      localPersistenceError: false,
    });
  });

  it("is connecting before the first sync completes", () => {
    expect(
      deriveConnectionPill({
        online: true,
        status: "connected",
        synced: false,
        unsyncedChanges: 0,
      }).kind
    ).toBe("connecting");
    expect(
      deriveConnectionPill({
        online: true,
        status: "connecting",
        synced: false,
        unsyncedChanges: 0,
      })
    ).toMatchObject({ kind: "connecting", reconnecting: false });
  });

  it("marks connecting as reconnecting after a prior connection", () => {
    expect(
      deriveConnectionPill({
        online: true,
        status: "connecting",
        synced: false,
        unsyncedChanges: 4,
        reconnecting: true,
      })
    ).toMatchObject({
      kind: "connecting",
      reconnecting: true,
      pendingChanges: 4,
    });
  });

  it("is offline with device reason when the browser is offline", () => {
    expect(
      deriveConnectionPill({
        online: false,
        status: "connected",
        synced: true,
        unsyncedChanges: 3,
      })
    ).toEqual({
      kind: "offline",
      pendingChanges: 3,
      reason: "device",
      reconnecting: false,
      localPersistenceError: false,
    });
  });

  it("is offline with server reason when online but disconnected", () => {
    expect(
      deriveConnectionPill({
        online: true,
        status: "disconnected",
        synced: false,
        unsyncedChanges: 2,
      })
    ).toEqual({
      kind: "offline",
      pendingChanges: 2,
      reason: "server",
      reconnecting: false,
      localPersistenceError: false,
    });
  });

  it("preserves localPersistenceError flag when IndexedDB fails", () => {
    expect(
      deriveConnectionPill({
        online: false,
        status: "disconnected",
        synced: false,
        unsyncedChanges: 5,
        localPersistenceError: true,
      })
    ).toMatchObject({ kind: "offline", localPersistenceError: true });
  });

  it("clamps invalid or negative pending counts", () => {
    expect(
      deriveConnectionPill({
        online: false,
        status: "disconnected",
        synced: false,
        unsyncedChanges: -4,
      }).pendingChanges
    ).toBe(0);
  });
});

describe("connection pill labels", () => {
  it("never shows raw pending change counts in the pill label", () => {
    expect(connectionPillLabel({ kind: "connected", pendingChanges: 0 })).toBe(
      "Connected"
    );
    expect(connectionPillLabel({ kind: "saving", pendingChanges: 2 })).toBe(
      "Saving"
    );
    expect(connectionPillLabel({ kind: "connecting", pendingChanges: 2 })).toBe(
      "Connecting"
    );
    expect(
      connectionPillLabel({
        kind: "connecting",
        pendingChanges: 2,
        reconnecting: true,
      })
    ).toBe("Reconnecting");
    expect(connectionPillLabel({ kind: "offline", pendingChanges: 0 })).toBe(
      "Offline"
    );
    expect(connectionPillLabel({ kind: "offline", pendingChanges: 1 })).toBe(
      "Offline"
    );
    expect(connectionPillLabel({ kind: "offline", pendingChanges: 40 })).toBe(
      "Offline"
    );
  });

  it("announces state changes without pending counts", () => {
    expect(
      connectionStateAnnouncement({ kind: "connected", pendingChanges: 0 })
    ).toBe("Connected");
    expect(
      connectionStateAnnouncement({ kind: "saving", pendingChanges: 3 })
    ).toBe("Saving");
    expect(
      connectionStateAnnouncement({ kind: "connecting", pendingChanges: 0 })
    ).toBe("Connecting");
    expect(
      connectionStateAnnouncement({
        kind: "connecting",
        pendingChanges: 0,
        reconnecting: true,
      })
    ).toBe("Reconnecting");
    expect(
      connectionStateAnnouncement({
        kind: "offline",
        pendingChanges: 1,
        reason: "device",
      })
    ).toBe("Offline");
    expect(
      connectionStateAnnouncement({
        kind: "offline",
        pendingChanges: 9,
        reason: "server",
      })
    ).toBe("Connection lost");
  });
});

describe("connectionStatusCopy", () => {
  it("explains device offline state without change counts", () => {
    expect(
      connectionStatusCopy({
        kind: "offline",
        pendingChanges: 0,
        reason: "device",
      })
    ).toEqual({
      title: "You're offline",
      description:
        "Keep reading and editing. Changes save on this device until you're back.",
      showRetry: false,
    });

    expect(
      connectionStatusCopy({
        kind: "offline",
        pendingChanges: 40,
        reason: "device",
      })
    ).toEqual({
      title: "Working offline",
      description:
        "Your edits are saved on this device and will sync when you're back.",
      showRetry: false,
    });
  });

  it("explains server unreachable state with retry action", () => {
    expect(
      connectionStatusCopy({
        kind: "offline",
        pendingChanges: 0,
        reason: "server",
      })
    ).toEqual({
      title: "Connection lost",
      description: "Can't reach the server right now. Retrying automatically.",
      showRetry: true,
    });

    expect(
      connectionStatusCopy({
        kind: "offline",
        pendingChanges: 12,
        reason: "server",
      })
    ).toEqual({
      title: "Connection lost",
      description:
        "Your edits are saved on this device and will sync when reconnected.",
      showRetry: true,
    });
  });

  it("warns honestly when local browser storage fails offline", () => {
    expect(
      connectionStatusCopy({
        kind: "offline",
        pendingChanges: 3,
        reason: "device",
        localPersistenceError: true,
      })
    ).toEqual({
      title: "Offline · not saved locally",
      description:
        "Browser storage isn't available. Keep this tab open until you're back online.",
      showRetry: false,
    });
  });

  it("covers connecting, reconnecting, saving, and connected states", () => {
    expect(
      connectionStatusCopy({ kind: "connecting", pendingChanges: 0 }).title
    ).toBe("Connecting");
    expect(
      connectionStatusCopy({
        kind: "connecting",
        pendingChanges: 5,
        reconnecting: true,
      })
    ).toEqual({
      title: "Reconnecting",
      description: "Syncing your changes with the workspace.",
      showRetry: false,
    });
    expect(
      connectionStatusCopy({ kind: "saving", pendingChanges: 2 }).title
    ).toBe("Saving");
    expect(
      connectionStatusCopy({ kind: "connected", pendingChanges: 0 })
    ).toEqual({
      title: "Synced",
      description: "All changes are saved and synced.",
      showRetry: false,
    });
  });
});
