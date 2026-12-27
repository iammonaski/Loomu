import type { Hocuspocus } from "@hocuspocus/server";
import { workspaceDocumentName } from "@/shared/documents";
import {
  notificationsChangedMessageSchema,
  treeChangedMessageSchema,
  workspaceChangedMessageSchema,
} from "@/shared/schemas";
import type { CollabContext } from "./auth";

/** Broadcast `tree:changed` to the ephemeral workspace document, if open. */
export function notifyTreeChanged(
  workspaceId: string,
  instance: Hocuspocus<CollabContext>
): void {
  const message = treeChangedMessageSchema.parse({
    type: "tree:changed",
    workspaceId,
  });
  const document = instance.documents.get(workspaceDocumentName(workspaceId));
  document?.broadcastStateless(JSON.stringify(message));
}

/** Broadcast `workspace:changed` so clients refetch workspace details. */
export function notifyWorkspaceChanged(
  workspaceId: string,
  instance: Hocuspocus<CollabContext>
): void {
  const message = workspaceChangedMessageSchema.parse({
    type: "workspace:changed",
    workspaceId,
  });
  const document = instance.documents.get(workspaceDocumentName(workspaceId));
  document?.broadcastStateless(JSON.stringify(message));
}

/** Broadcast `notifications:changed` so clients refetch their own inbox. */
export function notifyNotificationsChanged(
  workspaceId: string,
  instance: Hocuspocus<CollabContext>
): void {
  const message = notificationsChangedMessageSchema.parse({
    type: "notifications:changed",
    workspaceId,
  });
  const document = instance.documents.get(workspaceDocumentName(workspaceId));
  document?.broadcastStateless(JSON.stringify(message));
}
