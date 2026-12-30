"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import type { HocuspocusProvider } from "@hocuspocus/provider";
import type * as Y from "yjs";
import { createCollabProvider } from "@/client/collab";
import { useOnlineStatus } from "@/client/use-online-status";
import {
  deriveConnectionPill,
  type ConnectionPillState,
  type ConnectionStatus,
} from "@/domain/connection";
import { pageDocumentName } from "@/shared/documents";

export interface PageCollabConnection {
  id: number;
  doc: Y.Doc;
  provider: HocuspocusProvider;
}

export interface PageCollabState {
  connection: PageCollabConnection | null;
  pill: ConnectionPillState;
  accessLost: boolean;
  retry: () => void;
}

interface PageCollabSnapshot {
  connection: PageCollabConnection | null;
  status: ConnectionStatus;
  synced: boolean;
  unsyncedChanges: number;
  hasConnectedOnce: boolean;
  localPersistenceError: boolean;
  accessLost: boolean;
}

interface PageCollabStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => PageCollabSnapshot;
  getServerSnapshot: () => PageCollabSnapshot;
  retry: () => void;
}

const serverSnapshot: PageCollabSnapshot = {
  connection: null,
  status: "connecting",
  synced: false,
  unsyncedChanges: 0,
  hasConnectedOnce: false,
  localPersistenceError: false,
  accessLost: false,
};

function parseStatus(value: unknown): ConnectionStatus | null {
  if (
    value === "connecting" ||
    value === "connected" ||
    value === "disconnected"
  ) {
    return value;
  }
  return null;
}

function parsePendingChanges(payload: unknown): number | null {
  if (typeof payload !== "object" || payload === null) return null;
  const number = (payload as { number?: unknown }).number;
  return typeof number === "number" && Number.isFinite(number) ? number : null;
}

/**
 * External store owning the page's Y.Doc, Hocuspocus provider and y-indexeddb
 * persistence. Connected while at least one component subscribes; offline
 * edits stay in IndexedDB and merge through normal Yjs sync on reconnect.
 */
function createPageCollabStore(pageId: string): PageCollabStore {
  let snapshot: PageCollabSnapshot = serverSnapshot;
  const listeners = new Set<() => void>();
  let connection: PageCollabConnection | null = null;
  let cleanup: (() => void) | null = null;
  let starting = false;
  let startGeneration = 0;
  let teardownTimer: ReturnType<typeof setTimeout> | null = null;
  let nextId = 0;
  let hasConnectedOnce = false;
  let terminated = false;

  const emit = (patch: Partial<PageCollabSnapshot>) => {
    snapshot = { ...snapshot, ...patch };
    for (const listener of listeners) listener();
  };

  const retry = () => {
    if (terminated || !connection) return;
    if (connection.provider.synced === false) {
      emit({ status: "connecting" });
      void connection.provider.connect();
    }
  };

  const start = () => {
    starting = true;
    terminated = false;
    hasConnectedOnce = false;
    const generation = (startGeneration += 1);
    const documentName = pageDocumentName(pageId);

    void (async () => {
      const [Y, { IndexeddbPersistence }] = await Promise.all([
        import("yjs"),
        import("y-indexeddb"),
      ]);
      if (generation !== startGeneration) return;

      const doc = new Y.Doc();
      let persistence: InstanceType<typeof IndexeddbPersistence> | null = null;
      try {
        persistence = new IndexeddbPersistence(documentName, doc);
        void persistence.whenSynced.catch((error: unknown) => {
          console.error("[collab] failed to load offline document", {
            pageId,
            error,
          });
          if (generation === startGeneration) {
            emit({ localPersistenceError: true });
          }
        });
      } catch (error: unknown) {
        console.error("[collab] failed to initialize offline storage", {
          pageId,
          error,
        });
        emit({ localPersistenceError: true });
      }

      const activePersistence = persistence;
      const provider = await createCollabProvider(documentName, doc, {
        onTerminalClose: () => {
          terminated = true;
          emit({ accessLost: true });
        },
      });
      if (generation !== startGeneration) {
        provider.destroy();
        if (activePersistence) {
          void activePersistence.destroy().catch((error: unknown) => {
            console.error("[collab] failed to close offline persistence", {
              pageId,
              error,
            });
          });
        }
        doc.destroy();
        return;
      }

      starting = false;

      const onStatus = (payload: unknown) => {
        if (typeof payload !== "object" || payload === null) return;
        const status = parseStatus((payload as { status?: unknown }).status);
        if (!status) return;
        if (status === "connected") {
          hasConnectedOnce = true;
        }
        emit({
          status,
          hasConnectedOnce,
          synced: status === "connected" ? provider.synced : false,
        });
      };
      const onSynced = () => {
        if (provider.synced) {
          hasConnectedOnce = true;
        }
        emit({ synced: provider.synced, hasConnectedOnce });
      };
      const onUnsyncedChanges = (payload: unknown) => {
        const pending = parsePendingChanges(payload);
        if (pending !== null) emit({ unsyncedChanges: pending });
      };
      const onOnline = () => {
        // Reconnect immediately when the network returns instead of waiting for
        // the provider's backoff timer. Never revive a terminally revoked page.
        if (!terminated && provider.synced === false) {
          emit({ status: "connecting" });
          void provider.connect();
        }
      };

      provider.on("status", onStatus);
      provider.on("synced", onSynced);
      provider.on("unsyncedChanges", onUnsyncedChanges);
      window.addEventListener("online", onOnline);

      nextId += 1;
      connection = { id: nextId, doc, provider };
      emit({
        connection,
        status: "connecting",
        synced: false,
        unsyncedChanges: provider.unsyncedChanges,
        hasConnectedOnce,
        accessLost: false,
      });

      cleanup = () => {
        window.removeEventListener("online", onOnline);
        provider.off("status", onStatus);
        provider.off("synced", onSynced);
        provider.off("unsyncedChanges", onUnsyncedChanges);
        provider.destroy();
        if (activePersistence) {
          void activePersistence.destroy().catch((error: unknown) => {
            console.error("[collab] failed to close offline persistence", {
              pageId,
              error,
            });
          });
        }
        doc.destroy();
      };
    })();
  };

  const stop = () => {
    startGeneration += 1;
    starting = false;
    hasConnectedOnce = false;
    terminated = false;
    if (!cleanup) return;
    const runCleanup = cleanup;
    cleanup = null;
    connection = null;
    runCleanup();
    snapshot = serverSnapshot;
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    if (teardownTimer !== null) {
      clearTimeout(teardownTimer);
      teardownTimer = null;
    }
    if (!connection && !starting) start();
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        // Defer teardown so Strict Mode's subscribe -> unsubscribe -> subscribe
        // cycle keeps the document and provider alive.
        teardownTimer = setTimeout(() => {
          teardownTimer = null;
          if (listeners.size === 0) stop();
        }, 0);
      }
    };
  };

  return {
    subscribe,
    getSnapshot: () => snapshot,
    getServerSnapshot: () => serverSnapshot,
    retry,
  };
}

export function usePageCollab(
  pageId: string,
  options: { onAuthenticated?: () => void } = {}
): PageCollabState {
  const online = useOnlineStatus();
  const store = useMemo(() => createPageCollabStore(pageId), [pageId]);
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );
  const onAuthenticatedRef = useRef(options.onAuthenticated);
  const provider = snapshot.connection?.provider ?? null;

  useEffect(() => {
    onAuthenticatedRef.current = options.onAuthenticated;
  }, [options.onAuthenticated]);

  useEffect(() => {
    if (!provider) return;
    const onAuthenticated = () => {
      onAuthenticatedRef.current?.();
    };
    provider.on("authenticated", onAuthenticated);
    if (provider.isAuthenticated) {
      onAuthenticatedRef.current?.();
    }
    return () => {
      provider.off("authenticated", onAuthenticated);
    };
  }, [provider]);

  // Only warn before leaving if browser storage failed and edits would be lost.
  useEffect(() => {
    if (!snapshot.localPersistenceError || snapshot.unsyncedChanges <= 0) {
      return;
    }
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [snapshot.localPersistenceError, snapshot.unsyncedChanges]);

  const retry = useCallback(() => {
    store.retry();
  }, [store]);

  const pill = deriveConnectionPill({
    online,
    status: snapshot.status,
    synced: snapshot.synced,
    unsyncedChanges: snapshot.unsyncedChanges,
    reconnecting: snapshot.hasConnectedOnce,
    localPersistenceError: snapshot.localPersistenceError,
  });

  return {
    connection: snapshot.connection,
    pill,
    accessLost: snapshot.accessLost,
    retry,
  };
}
