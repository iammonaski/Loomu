"use client";

import type { HocuspocusProvider } from "@hocuspocus/provider";
import type * as Y from "yjs";
import { pageDocumentName, workspaceDocumentName } from "@/shared/documents";

export interface CollabConnection {
  doc: Y.Doc;
  provider: HocuspocusProvider;
  destroy: () => void;
}

const WS_CLOSE_ACCESS_CHANGED = 4403;
const WS_CLOSE_PAGE_DELETED = 4404;

export function collabWebSocketUrl(): string {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/collab`;
}

/**
 * Decide whether a server close should stop the provider from reconnecting.
 * Role changes also close with 4403 "access-changed": the member still has
 * access, so the provider must reconnect and re-authenticate with the new
 * role. Removed members fail that re-authentication and are then stopped by
 * the "authenticationFailed" handler.
 */
export function isTerminalCollabClose(code: number, reason: string): boolean {
  if (code === WS_CLOSE_PAGE_DELETED) return true;
  if (code !== WS_CLOSE_ACCESS_CHANGED) return false;
  return reason !== "access-changed";
}

function closeInfo(payload: unknown): { code: number; reason: string } | null {
  if (typeof payload !== "object" || payload === null) return null;
  const record = payload as { event?: unknown; code?: unknown };
  const candidate =
    typeof record.event === "object" && record.event !== null
      ? record.event
      : payload;
  const code = (candidate as { code?: unknown }).code;
  if (typeof code !== "number") return null;
  const reasonValue = (candidate as { reason?: unknown }).reason;
  return {
    code,
    reason: typeof reasonValue === "string" ? reasonValue : "",
  };
}

/**
 * Create a provider that stops reconnecting when the server rejects auth,
 * deletes the page/workspace, or otherwise terminally revokes access. Role
 * changes reconnect and re-authenticate with the new permissions; transient
 * network closes still reconnect through the provider's normal retry logic.
 *
 * Dynamically imports `@hocuspocus/provider` so SSR never loads a second copy
 * of `yjs` in the custom server process.
 */
export async function createCollabProvider(
  documentName: string,
  doc: Y.Doc,
  options: { onTerminalClose?: () => void } = {}
): Promise<HocuspocusProvider> {
  const { HocuspocusProvider: HocuspocusProviderCtor } =
    await import("@hocuspocus/provider");
  const provider = new HocuspocusProviderCtor({
    url: collabWebSocketUrl(),
    name: documentName,
    document: doc,
  });

  provider.on("authenticationFailed", () => {
    options.onTerminalClose?.();
    provider.disconnect();
  });
  provider.on("close", (payload: unknown) => {
    const info = closeInfo(payload);
    if (info && isTerminalCollabClose(info.code, info.reason)) {
      options.onTerminalClose?.();
      provider.disconnect();
    }
  });

  return provider;
}

export async function createCollabConnection(
  documentName: string
): Promise<CollabConnection> {
  const Y = await import("yjs");
  const doc = new Y.Doc();
  const provider = await createCollabProvider(documentName, doc);

  return {
    doc,
    provider,
    destroy: () => {
      provider.destroy();
      doc.destroy();
    },
  };
}

export function createPageConnection(
  pageId: string
): Promise<CollabConnection> {
  return createCollabConnection(pageDocumentName(pageId));
}

export function createWorkspaceConnection(
  workspaceId: string
): Promise<CollabConnection> {
  return createCollabConnection(workspaceDocumentName(workspaceId));
}
