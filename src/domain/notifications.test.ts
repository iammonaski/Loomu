import { describe, expect, it } from "vitest";
import {
  buildNotificationMessage,
  formatUnreadBadge,
  getNotificationHref,
  selectRecipientIds,
  type NotificationSummary,
} from "./notifications";

describe("selectRecipientIds", () => {
  it("excludes the actor and deduplicates ids", () => {
    expect(selectRecipientIds(["u1", "u2", "u2", "u3", "u1"], "u1")).toEqual([
      "u2",
      "u3",
    ]);
  });

  it("returns all unique ids when actor is null", () => {
    expect(selectRecipientIds(["u1", "u2", "u1"], null)).toEqual(["u1", "u2"]);
  });
});

describe("formatUnreadBadge", () => {
  it("returns null for zero or negative counts", () => {
    expect(formatUnreadBadge(0)).toBeNull();
    expect(formatUnreadBadge(-2)).toBeNull();
  });

  it("returns string count up to 99", () => {
    expect(formatUnreadBadge(1)).toBe("1");
    expect(formatUnreadBadge(42)).toBe("42");
    expect(formatUnreadBadge(99)).toBe("99");
  });

  it("caps display at 99+", () => {
    expect(formatUnreadBadge(100)).toBe("99+");
    expect(formatUnreadBadge(250)).toBe("99+");
  });
});

describe("buildNotificationMessage", () => {
  const base: NotificationSummary = {
    type: "member_joined",
    actorName: "Ada",
    pageTitle: null,
    role: null,
    descendantCount: 0,
  };

  it("formats member_joined", () => {
    expect(buildNotificationMessage(base)).toBe("Ada joined the workspace");
    expect(buildNotificationMessage({ ...base, actorName: null })).toBe(
      "Someone joined the workspace"
    );
  });

  it("formats role_changed", () => {
    expect(
      buildNotificationMessage({
        ...base,
        type: "role_changed",
        role: "editor",
      })
    ).toBe("Ada changed your role to editor");
    expect(
      buildNotificationMessage({
        ...base,
        type: "role_changed",
        role: null,
      })
    ).toBe("Ada updated your role");
  });

  it("formats page_deleted with optional descendant count", () => {
    expect(
      buildNotificationMessage({
        ...base,
        type: "page_deleted",
        pageTitle: "Roadmap",
      })
    ).toBe("Ada moved “Roadmap” to trash");
    expect(
      buildNotificationMessage({
        ...base,
        type: "page_deleted",
        pageTitle: "Roadmap",
        descendantCount: 2,
      })
    ).toBe("Ada moved “Roadmap” and 2 subpages to trash");
    expect(
      buildNotificationMessage({
        ...base,
        type: "page_deleted",
        pageTitle: "Roadmap",
        descendantCount: 1,
      })
    ).toBe("Ada moved “Roadmap” and 1 subpage to trash");
  });

  it("formats page_restored", () => {
    expect(
      buildNotificationMessage({
        ...base,
        type: "page_restored",
        pageTitle: "Roadmap",
      })
    ).toBe("Ada restored “Roadmap”");
  });
});

describe("getNotificationHref", () => {
  it("routes page_deleted to trash", () => {
    expect(
      getNotificationHref({
        workspaceId: "w1",
        type: "page_deleted",
        pageId: "p1",
      })
    ).toBe("/w/w1/trash");
  });

  it("routes page_restored with a pageId to that page", () => {
    expect(
      getNotificationHref({
        workspaceId: "w1",
        type: "page_restored",
        pageId: "p1",
      })
    ).toBe("/w/w1/p/p1");
  });

  it("routes member events to workspace home", () => {
    expect(
      getNotificationHref({
        workspaceId: "w1",
        type: "member_joined",
        pageId: null,
      })
    ).toBe("/w/w1");
  });

  it("falls back to workspace home when pageId is null on page_restored", () => {
    expect(
      getNotificationHref({
        workspaceId: "w1",
        type: "page_restored",
        pageId: null,
      })
    ).toBe("/w/w1");
  });
});
