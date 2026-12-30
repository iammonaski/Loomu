"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type { HocuspocusProvider } from "@hocuspocus/provider";
import { createCollabProvider } from "@/client/collab";
import { getPageIdFromPathname } from "@/client/paths";
import { pickUserColor } from "@/domain/colors";
import type { ConnectionStatus } from "@/domain/connection";
import type { PresenceUser } from "@/domain/presence";
import { workspaceDocumentName } from "@/shared/documents";
import { workspacePresenceSchema } from "@/shared/schemas";

export interface WorkspacePresenceValue {
  currentUserId: string;
  currentUserName: string;
  users: PresenceUser[];
  provider: HocuspocusProvider | null;
  status: ConnectionStatus;
  synced: boolean;
  accessLost: boolean;
  setInCall: (inCall: boolean) => void;
  retry: () => void;
}

interface WorkspacePresenceSnapshot {
  provider: HocuspocusProvider | null;
  users: PresenceUser[];
  status: ConnectionStatus;
  synced: boolean;
  accessLost: boolean;
}

interface WorkspacePresenceStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => WorkspacePresenceSnapshot;
  getServerSnapshot: () => WorkspacePresenceSnapshot;
  setLocalPresence: (presence: PresenceUser) => void;
  retry: () => void;
}

const WorkspacePresenceContext = createContext<WorkspacePresenceValue | null>(
  null
);

export function useWorkspacePresence(): WorkspacePresenceValue {
  const value = useContext(WorkspacePresenceContext);
  if (!value) {
    throw new Error(
      "useWorkspacePresence must be used inside WorkspacePresenceProvider"
    );
  }
  return value;
}

function readPresence(provider: HocuspocusProvider): PresenceUser[] {
  const awareness = provider.awareness;
  if (!awareness) return [];
  const users: PresenceUser[] = [];
  for (const rawState of awareness.getStates().values()) {
    const parsed = workspacePresenceSchema.safeParse(rawState as unknown);
    if (!parsed.success) continue;
    users.push(parsed.data);
  }
  return users;
}

/**
 * External store for the single ephemeral workspace connection, shared by the
 * sidebar and page header. Awareness carries who is online and which page they
 * are on; tree:changed stateless messages travel over the same document.
 */
function createWorkspacePresenceStore(
  workspaceId: string
): WorkspacePresenceStore {
  const serverSnapshot: WorkspacePresenceSnapshot = {
    provider: null,
    users: [],
    status: "connecting",
    synced: false,
    accessLost: false,
  };
  let snapshot = serverSnapshot;
  const listeners = new Set<() => void>();
  let provider: HocuspocusProvider | null = null;
  let localPresence: PresenceUser | null = null;
  let cleanup: (() => void) | null = null;
  let starting = false;
  let startGeneration = 0;
  let teardownTimer: ReturnType<typeof setTimeout> | null = null;
  let status: ConnectionStatus = "connecting";
  let synced = false;
  let terminated = false;

  const emit = (next: WorkspacePresenceSnapshot) => {
    snapshot = next;
    for (const listener of listeners) listener();
  };

  const start = () => {
    starting = true;
    const generation = (startGeneration += 1);
    terminated = false;
    status = "connecting";
    synced = false;

    void (async () => {
      const Y = await import("yjs");
      if (generation !== startGeneration) return;

      const doc = new Y.Doc();
      const nextProvider = await createCollabProvider(
        workspaceDocumentName(workspaceId),
        doc,
        {
          onTerminalClose: () => {
            terminated = true;
            status = "disconnected";
            synced = false;
            emit({
              provider: nextProvider,
              users: [],
              status,
              synced,
              accessLost: true,
            });
          },
        }
      );
      if (generation !== startGeneration) {
        nextProvider.destroy();
        doc.destroy();
        return;
      }

      starting = false;

      const onAwarenessChange = () => {
        emit({
          provider: nextProvider,
          users: readPresence(nextProvider),
          status,
          synced,
          accessLost: terminated,
        });
      };
      const onStatus = ({
        status: nextStatus,
      }: {
        status: ConnectionStatus;
      }) => {
        status = nextStatus;
        if (nextStatus !== "connected") synced = false;
        emit({
          provider: nextProvider,
          users: readPresence(nextProvider),
          status,
          synced,
          accessLost: terminated,
        });
      };
      const onSynced = ({ state }: { state: boolean }) => {
        synced = state;
        emit({
          provider: nextProvider,
          users: readPresence(nextProvider),
          status,
          synced,
          accessLost: terminated,
        });
      };
      const onOnline = () => {
        if (!terminated && nextProvider.synced === false) {
          void nextProvider.connect();
        }
      };
      nextProvider.on("awarenessChange", onAwarenessChange);
      nextProvider.on("status", onStatus);
      nextProvider.on("synced", onSynced);
      window.addEventListener("online", onOnline);

      provider = nextProvider;
      emit({
        provider: nextProvider,
        users: readPresence(nextProvider),
        status,
        synced,
        accessLost: terminated,
      });
      if (localPresence) {
        nextProvider.awareness?.setLocalState(localPresence);
        emit({
          provider: nextProvider,
          users: readPresence(nextProvider),
          status,
          synced,
          accessLost: terminated,
        });
      }

      cleanup = () => {
        window.removeEventListener("online", onOnline);
        nextProvider.off("awarenessChange", onAwarenessChange);
        nextProvider.off("status", onStatus);
        nextProvider.off("synced", onSynced);
        nextProvider.destroy();
        doc.destroy();
        provider = null;
      };
    })();
  };

  const stop = () => {
    startGeneration += 1;
    starting = false;
    if (!cleanup) return;
    const runCleanup = cleanup;
    cleanup = null;
    runCleanup();
    snapshot = serverSnapshot;
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    if (teardownTimer !== null) {
      clearTimeout(teardownTimer);
      teardownTimer = null;
    }
    if (!provider && !starting) start();
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        // Defer teardown across Strict Mode's subscribe -> unsubscribe cycle.
        teardownTimer = setTimeout(() => {
          teardownTimer = null;
          if (listeners.size === 0) stop();
        }, 0);
      }
    };
  };

  const setLocalPresence = (next: PresenceUser) => {
    const previous = localPresence;
    if (
      previous &&
      previous.userId === next.userId &&
      previous.name === next.name &&
      previous.color === next.color &&
      previous.pageId === next.pageId &&
      previous.inCall === next.inCall &&
      previous.idle === next.idle
    ) {
      return;
    }
    localPresence = next;
    const currentProvider = provider;
    if (!currentProvider) return;
    currentProvider.awareness?.setLocalState(next);
    emit({
      provider: currentProvider,
      users: readPresence(currentProvider),
      status,
      synced,
      accessLost: terminated,
    });
  };

  const retry = () => {
    const currentProvider = provider;
    if (terminated || !currentProvider) return;
    if (currentProvider.synced === false) {
      status = "connecting";
      emit({
        provider: currentProvider,
        users: readPresence(currentProvider),
        status,
        synced,
        accessLost: terminated,
      });
      void currentProvider.connect();
    }
  };

  return {
    subscribe,
    getSnapshot: () => snapshot,
    getServerSnapshot: () => serverSnapshot,
    setLocalPresence,
    retry,
  };
}

const IDLE_TIMEOUT_MS = 2 * 60 * 1000;

export function WorkspacePresenceProvider({
  workspaceId,
  userId,
  userName,
  children,
}: {
  workspaceId: string;
  userId: string;
  userName: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const currentPageId = getPageIdFromPathname(pathname, workspaceId);
  const [inCall, setInCall] = useState(false);
  const [idle, setIdle] = useState(false);
  const store = useMemo(
    () => createWorkspacePresenceStore(workspaceId),
    [workspaceId]
  );
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const resetTimer = () => {
      if (timer !== null) clearTimeout(timer);
      setIdle((prev) => (prev ? false : prev));
      timer = setTimeout(() => setIdle(true), IDLE_TIMEOUT_MS);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (timer !== null) clearTimeout(timer);
        timer = setTimeout(() => setIdle(true), 15_000);
      } else {
        resetTimer();
      }
    };

    resetTimer();
    window.addEventListener("pointerdown", resetTimer, { passive: true });
    window.addEventListener("keydown", resetTimer, { passive: true });
    window.addEventListener("focus", resetTimer);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      if (timer !== null) clearTimeout(timer);
      window.removeEventListener("pointerdown", resetTimer);
      window.removeEventListener("keydown", resetTimer);
      window.removeEventListener("focus", resetTimer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    store.setLocalPresence({
      userId,
      name: userName,
      color: pickUserColor(userId),
      pageId: currentPageId,
      inCall,
      idle,
    });
  }, [store, userId, userName, currentPageId, inCall, idle]);

  const value = useMemo<WorkspacePresenceValue>(
    () => ({
      currentUserId: userId,
      currentUserName: userName,
      users: snapshot.users,
      provider: snapshot.provider,
      status: snapshot.status,
      synced: snapshot.synced,
      accessLost: snapshot.accessLost,
      setInCall,
      retry: store.retry,
    }),
    [
      userId,
      userName,
      snapshot.users,
      snapshot.provider,
      snapshot.status,
      snapshot.synced,
      snapshot.accessLost,
      setInCall,
      store,
    ]
  );

  return (
    <WorkspacePresenceContext.Provider value={value}>
      {children}
    </WorkspacePresenceContext.Provider>
  );
}
