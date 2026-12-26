import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { DAY_MS } from "@/domain/trash";
import { getDb } from "@/server/db";
import { pages, user, workspaceMembers, workspaces } from "@/server/db/schema";
import { purgeExpiredTrash } from "./trash";

const db = getDb();
const createdWorkspaceIds: string[] = [];
const createdUserIds: string[] = [];

async function createWorkspaceWithPages() {
  const userId = `test-${randomUUID()}`;
  await db.insert(user).values({
    id: userId,
    name: "Owner",
    email: `${userId}@example.test`,
    emailVerified: true,
  });
  createdUserIds.push(userId);

  const [workspace] = await db
    .insert(workspaces)
    .values({
      name: "Trash test",
      inviteCode: `inv-${randomUUID()}`,
      createdBy: userId,
    })
    .returning();
  if (!workspace) throw new Error("workspace insert failed");
  createdWorkspaceIds.push(workspace.id);

  await db.insert(workspaceMembers).values({
    workspaceId: workspace.id,
    userId,
    role: "owner",
  });

  const insertPage = async (
    title: string,
    deletedAt: Date | null,
    parentId: string | null = null
  ) => {
    const [page] = await db
      .insert(pages)
      .values({
        workspaceId: workspace.id,
        parentId,
        title,
        icon: null,
        position: title,
        createdBy: userId,
        deletedAt,
      })
      .returning();
    if (!page) throw new Error("page insert failed");
    return page;
  };

  return { workspaceId: workspace.id, insertPage };
}

afterEach(async () => {
  if (createdWorkspaceIds.length > 0) {
    await db
      .delete(workspaces)
      .where(inArray(workspaces.id, createdWorkspaceIds.splice(0)));
  }
  if (createdUserIds.length > 0) {
    await db.delete(user).where(inArray(user.id, createdUserIds.splice(0)));
  }
});

describe("purgeExpiredTrash", () => {
  it("deletes only pages past the 14-day retention window", async () => {
    const { workspaceId, insertPage } = await createWorkspaceWithPages();
    const now = new Date();
    const expired = await insertPage(
      "Expired",
      new Date(now.getTime() - 15 * DAY_MS)
    );
    const edgeExpired = await insertPage(
      "Edge expired",
      new Date(now.getTime() - 14 * DAY_MS - 1)
    );
    const kept = await insertPage(
      "Kept",
      new Date(now.getTime() - 13 * DAY_MS)
    );
    const live = await insertPage("Live", null);

    const result = await purgeExpiredTrash(db, now);

    expect(result.pages).toBeGreaterThanOrEqual(2);
    expect(result.workspaces).toBeGreaterThanOrEqual(1);

    const remaining = await db
      .select({ id: pages.id })
      .from(pages)
      .where(inArray(pages.id, [expired.id, edgeExpired.id, kept.id, live.id]));
    expect(remaining.map((row) => row.id).sort()).toEqual(
      [kept.id, live.id].sort()
    );
    expect(
      await db.select().from(pages).where(eq(pages.id, kept.id))
    ).toHaveLength(1);
    expect(
      await db.select().from(pages).where(eq(pages.id, live.id))
    ).toHaveLength(1);
    // The workspace itself is untouched.
    expect(
      await db
        .select({ id: workspaces.id })
        .from(workspaces)
        .where(eq(workspaces.id, workspaceId))
    ).toHaveLength(1);
  });

  it("cascades to descendants of an expired trashed parent", async () => {
    const { insertPage } = await createWorkspaceWithPages();
    const now = new Date();
    const expiredAt = new Date(now.getTime() - 20 * DAY_MS);
    const parent = await insertPage("Parent", expiredAt);
    const child = await insertPage("Child", expiredAt, parent.id);

    await purgeExpiredTrash(db, now);

    expect(
      await db.select().from(pages).where(eq(pages.id, parent.id))
    ).toHaveLength(0);
    expect(
      await db.select().from(pages).where(eq(pages.id, child.id))
    ).toHaveLength(0);
  });
});
