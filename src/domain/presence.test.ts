import { describe, expect, it } from "vitest";
import {
  callParticipants,
  groupPresenceByPage,
  initialsForName,
  presenceForPage,
  type PresenceUser,
} from "./presence";

const alice: PresenceUser = {
  userId: "user-alice",
  name: "Alice",
  color: "#4F46E5",
  pageId: "page-1",
  inCall: false,
};
const bob: PresenceUser = {
  userId: "user-bob",
  name: "Bob",
  color: "#0EA5E9",
  pageId: "page-1",
  inCall: false,
};
const carol: PresenceUser = {
  userId: "user-carol",
  name: "Carol",
  color: "#14B8A6",
  pageId: "page-2",
  inCall: false,
};

describe("presenceForPage", () => {
  it("returns only users on the given page", () => {
    expect(presenceForPage([alice, bob, carol], "page-1")).toEqual([
      alice,
      bob,
    ]);
  });

  it("dedupes the same user across multiple tabs", () => {
    const secondTab: PresenceUser = { ...alice, color: "#84CC16" };
    expect(presenceForPage([alice, secondTab], "page-1")).toEqual([alice]);
  });

  it("prefers an active tab over an idle tab when deduping", () => {
    const idleAlice: PresenceUser = { ...alice, idle: true };
    const activeAlice: PresenceUser = { ...alice, idle: false };
    expect(presenceForPage([idleAlice, activeAlice], "page-1")).toEqual([
      activeAlice,
    ]);
  });

  it("can exclude the current user", () => {
    expect(
      presenceForPage([alice, bob], "page-1", { excludeUserId: "user-alice" })
    ).toEqual([bob]);
  });

  it("ignores users who are not on a page", () => {
    expect(presenceForPage([{ ...alice, pageId: null }], "page-1")).toEqual([]);
  });

  it("sorts users deterministically by name", () => {
    const zoe: PresenceUser = { ...bob, userId: "user-zoe", name: "Zoe" };
    expect(presenceForPage([zoe, bob, alice], "page-1")).toEqual([
      alice,
      bob,
      zoe,
    ]);
  });
});

describe("groupPresenceByPage", () => {
  it("groups and dedupes users per page", () => {
    const secondTab: PresenceUser = { ...alice, color: "#84CC16" };
    const grouped = groupPresenceByPage([alice, secondTab, bob, carol]);

    expect(grouped.get("page-1")).toEqual([alice, bob]);
    expect(grouped.get("page-2")).toEqual([carol]);
  });

  it("skips entries without a page", () => {
    const grouped = groupPresenceByPage([{ ...alice, pageId: null }]);
    expect(grouped.size).toBe(0);
  });

  it("excludes the current user when asked", () => {
    const grouped = groupPresenceByPage([alice, bob], {
      excludeUserId: "user-alice",
    });
    expect(grouped.get("page-1")).toEqual([bob]);
  });

  it("keeps a user present on two pages from two tabs on both pages", () => {
    const otherPage: PresenceUser = { ...alice, pageId: "page-2" };
    const grouped = groupPresenceByPage([alice, otherPage, carol]);

    expect(grouped.get("page-1")).toEqual([alice]);
    expect(grouped.get("page-2")).toEqual([otherPage, carol]);
  });
});

describe("callParticipants", () => {
  const callingAlice: PresenceUser = { ...alice, inCall: true };
  const callingBob: PresenceUser = { ...bob, inCall: true };

  it("returns only users in a call", () => {
    expect(callParticipants([callingAlice, bob, carol])).toEqual([
      callingAlice,
    ]);
  });

  it("dedupes the same user across multiple tabs", () => {
    const secondTab: PresenceUser = {
      ...callingAlice,
      pageId: "page-2",
      color: "#84CC16",
    };
    expect(callParticipants([callingAlice, secondTab])).toEqual([callingAlice]);
  });

  it("can exclude the current user", () => {
    expect(
      callParticipants([callingAlice, callingBob], {
        excludeUserId: "user-alice",
      })
    ).toEqual([callingBob]);
  });

  it("sorts users deterministically by name", () => {
    const zoe: PresenceUser = {
      ...callingBob,
      userId: "user-zoe",
      name: "Zoe",
      inCall: true,
    };
    expect(callParticipants([zoe, callingBob, callingAlice])).toEqual([
      callingAlice,
      callingBob,
      zoe,
    ]);
  });
});

describe("initialsForName", () => {
  it("uses the first letters of the first two words", () => {
    expect(initialsForName("Alice Wonderland")).toBe("AW");
    expect(initialsForName("  ada   lovelace ")).toBe("AL");
  });

  it("handles single names and empty input", () => {
    expect(initialsForName("Alice")).toBe("A");
    expect(initialsForName("")).toBe("");
    expect(initialsForName("   ")).toBe("");
  });
});
