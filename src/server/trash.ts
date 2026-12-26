import { trashCutoff } from "@/domain/trash";
import type { Database } from "@/server/db";
import {
  deletePagesByIds,
  listExpiredDeletedPages,
  listWorkspacesWithExpiredPages,
} from "@/server/db/pages-repository";
import { withWorkspaceLock } from "@/server/db/transaction";
import {
  closePageConnections,
  getHocuspocus,
  notifyTreeChanged,
} from "@/server/collab";

/** How often the server sweeps expired trashed pages. */
export const TRASH_PURGE_INTERVAL_MS = 60 * 60 * 1000;

export interface PurgeResult {
  workspaces: number;
  pages: number;
}

/**
 * Permanently delete every trashed page whose 14-day retention window has
 * elapsed. Runs per workspace under the same lock as tree mutations so it
 * cannot race a restore or permanent delete. Children of an expired page are
 * cascaded by the database foreign key.
 */
export async function purgeExpiredTrash(
  db: Database,
  now: Date = new Date()
): Promise<PurgeResult> {
  const cutoff = trashCutoff(now);
  const workspaceIds = await listWorkspacesWithExpiredPages(db, cutoff);
  let pages = 0;

  for (const workspaceId of workspaceIds) {
    const deletedIds = await withWorkspaceLock(db, workspaceId, async (tx) => {
      const expired = await listExpiredDeletedPages(tx, workspaceId, cutoff);
      const ids = expired.map((row) => row.id);
      await deletePagesByIds(tx, ids);
      return ids;
    });

    if (deletedIds.length === 0) continue;
    pages += deletedIds.length;
    const hocuspocus = getHocuspocus();
    closePageConnections(deletedIds, hocuspocus);
    notifyTreeChanged(workspaceId, hocuspocus);
  }

  return { workspaces: workspaceIds.length, pages };
}

/**
 * Run `purgeExpiredTrash` on an interval. The returned function stops the
 * timer. Failures are logged and never left unhandled.
 */
export function startTrashPurge(
  db: Database,
  intervalMs: number = TRASH_PURGE_INTERVAL_MS
): () => void {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const result = await purgeExpiredTrash(db);
      if (result.pages > 0) {
        console.log("[trash] purged expired pages", result);
      }
    } catch (error) {
      console.error("[trash] failed to purge expired pages", error);
    } finally {
      running = false;
    }
  };

  // Sweep once on boot so an idle service catches up after a restart, then
  // hourly. The timer never keeps the process alive on its own.
  void run();
  const timer = setInterval(() => void run(), intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
