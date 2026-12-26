import { and, eq, ne } from "drizzle-orm";
import type { DbExecutor } from "./index";
import { session } from "./schema";

/** Session fields safe to expose to the session owner (never the token). */
export interface AccountSessionRow {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
}

export async function listActiveSessionsForUser(
  db: DbExecutor,
  userId: string,
  now: Date
): Promise<AccountSessionRow[]> {
  const rows = await db
    .select({
      id: session.id,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      expiresAt: session.expiresAt,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
    })
    .from(session)
    .where(eq(session.userId, userId));
  return rows.filter((row) => row.expiresAt.getTime() > now.getTime());
}

export async function deleteSessionForUser(
  db: DbExecutor,
  userId: string,
  sessionId: string
): Promise<boolean> {
  const deleted = await db
    .delete(session)
    .where(and(eq(session.id, sessionId), eq(session.userId, userId)))
    .returning({ id: session.id });
  return deleted.length > 0;
}

export async function deleteOtherSessionsForUser(
  db: DbExecutor,
  userId: string,
  currentSessionId: string
): Promise<number> {
  const deleted = await db
    .delete(session)
    .where(and(eq(session.userId, userId), ne(session.id, currentSessionId)))
    .returning({ id: session.id });
  return deleted.length;
}
