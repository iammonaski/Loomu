export type ConnectionStatus = "connecting" | "connected" | "disconnected";

export type ConnectionPillKind =
  "connected" | "saving" | "connecting" | "offline";

export type ConnectionOfflineReason = "none" | "device" | "server";

export interface ConnectionPillState {
  kind: ConnectionPillKind;
  pendingChanges: number;
  reason?: ConnectionOfflineReason;
  reconnecting?: boolean;
  localPersistenceError?: boolean;
}

export interface ConnectionPillInputs {
  online: boolean;
  status: ConnectionStatus;
  synced: boolean;
  unsyncedChanges: number;
  reconnecting?: boolean;
  localPersistenceError?: boolean;
}

export interface ConnectionStatusCopy {
  title: string;
  description: string;
  showRetry: boolean;
}

function normalizePending(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

/** Derive the top-bar pill state from browser and provider signals. */
export function deriveConnectionPill(
  input: ConnectionPillInputs
): ConnectionPillState {
  const pendingChanges = normalizePending(input.unsyncedChanges);
  const reconnecting = Boolean(input.reconnecting);
  const localPersistenceError = Boolean(input.localPersistenceError);

  if (!input.online) {
    return {
      kind: "offline",
      pendingChanges,
      reason: "device",
      reconnecting: false,
      localPersistenceError,
    };
  }
  if (input.status === "disconnected") {
    return {
      kind: "offline",
      pendingChanges,
      reason: "server",
      reconnecting: false,
      localPersistenceError,
    };
  }
  if (input.status === "connected" && input.synced) {
    if (pendingChanges > 0) {
      return {
        kind: "saving",
        pendingChanges,
        reason: "none",
        reconnecting: false,
        localPersistenceError,
      };
    }
    return {
      kind: "connected",
      pendingChanges: 0,
      reason: "none",
      reconnecting: false,
      localPersistenceError: false,
    };
  }
  return {
    kind: "connecting",
    pendingChanges,
    reason: "none",
    reconnecting,
    localPersistenceError,
  };
}

/** Visible pill copy. Never exposes raw CRDT/keystroke counters. */
export function connectionPillLabel(state: ConnectionPillState): string {
  if (state.kind === "connected") return "Connected";
  if (state.kind === "saving") return "Saving";
  if (state.kind === "connecting") {
    return state.reconnecting ? "Reconnecting" : "Connecting";
  }
  return "Offline";
}

/** Polite live-region copy announced when connection state changes. */
export function connectionStateAnnouncement(
  state: ConnectionPillState
): string {
  if (state.kind === "connected") return "Connected";
  if (state.kind === "saving") return "Saving";
  if (state.kind === "connecting") {
    return state.reconnecting ? "Reconnecting" : "Connecting";
  }
  return state.reason === "server" ? "Connection lost" : "Offline";
}

/** Plain, reassuring popover copy for the current connection state. */
export function connectionStatusCopy(
  state: ConnectionPillState
): ConnectionStatusCopy {
  const hasPending = state.pendingChanges > 0;

  if (state.kind === "connected") {
    return {
      title: "Synced",
      description: "All changes are saved and synced.",
      showRetry: false,
    };
  }
  if (state.kind === "saving") {
    return {
      title: "Saving",
      description: "Syncing your latest changes.",
      showRetry: false,
    };
  }
  if (state.kind === "connecting") {
    if (state.reconnecting) {
      return {
        title: "Reconnecting",
        description: hasPending
          ? "Syncing your changes with the workspace."
          : "Reconnecting to the collaboration server.",
        showRetry: false,
      };
    }
    return {
      title: "Connecting",
      description: "Connecting to the collaboration server.",
      showRetry: false,
    };
  }
  if (state.localPersistenceError) {
    return {
      title: "Offline · not saved locally",
      description:
        "Browser storage isn't available. Keep this tab open until you're back online.",
      showRetry: state.reason === "server",
    };
  }
  if (state.reason === "server") {
    return {
      title: "Connection lost",
      description: hasPending
        ? "Your edits are saved on this device and will sync when reconnected."
        : "Can't reach the server right now. Retrying automatically.",
      showRetry: true,
    };
  }
  if (hasPending) {
    return {
      title: "Working offline",
      description:
        "Your edits are saved on this device and will sync when you're back.",
      showRetry: false,
    };
  }
  return {
    title: "You're offline",
    description:
      "Keep reading and editing. Changes save on this device until you're back.",
    showRetry: false,
  };
}
