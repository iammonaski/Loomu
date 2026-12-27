import { describe, expect, it } from "vitest";
import {
  filterAndSortWorkspaces,
  formatMemberCount,
  formatPageCount,
  getInitials,
  getWorkspaceInitial,
  type WorkspaceSummary,
} from "./workspace-hub";

const sampleWorkspaces: WorkspaceSummary[] = [
  {
    id: "1",
    name: "Design System",
    role: "owner",
    createdAt: "2026-12-01T10:00:00.000Z",
    lastActivityAt: "2026-12-20T10:00:00.000Z",
    memberCount: 4,
    membersPreview: [],
    pageCount: 12,
  },
  {
    id: "2",
    name: "alpha notes",
    role: "editor",
    createdAt: "2026-12-10T10:00:00.000Z",
    lastActivityAt: "2026-12-25T10:00:00.000Z",
    memberCount: 2,
    membersPreview: [],
    pageCount: 3,
  },
  {
    id: "3",
    name: "Research Hub",
    role: "viewer",
    createdAt: "2026-12-15T10:00:00.000Z",
    lastActivityAt: null,
    memberCount: 1,
    membersPreview: [],
    pageCount: 0,
  },
];

describe("workspace-hub helpers", () => {
  it("filters case-insensitively with trimmed query", () => {
    const result = filterAndSortWorkspaces(
      sampleWorkspaces,
      "  design  ",
      "recent"
    );
    expect(result.map((w) => w.id)).toEqual(["1"]);
  });

  it("returns all workspaces when query is blank", () => {
    const result = filterAndSortWorkspaces(sampleWorkspaces, "   ", "az");
    expect(result).toHaveLength(3);
  });

  it("sorts without mutating the source array", () => {
    const originalOrder = sampleWorkspaces.map((w) => w.id);

    expect(
      filterAndSortWorkspaces(sampleWorkspaces, "", "recent").map((w) => w.id)
    ).toEqual(["2", "1", "3"]);
    expect(
      filterAndSortWorkspaces(sampleWorkspaces, "", "newest").map((w) => w.id)
    ).toEqual(["3", "2", "1"]);
    expect(
      filterAndSortWorkspaces(sampleWorkspaces, "", "az").map((w) => w.id)
    ).toEqual(["2", "1", "3"]);
    expect(
      filterAndSortWorkspaces(sampleWorkspaces, "", "za").map((w) => w.id)
    ).toEqual(["3", "1", "2"]);

    expect(sampleWorkspaces.map((w) => w.id)).toEqual(originalOrder);
  });

  it("formats initials and counts cleanly", () => {
    expect(getInitials("Ada Lovelace")).toBe("AL");
    expect(getInitials("  single ")).toBe("S");
    expect(getInitials("")).toBe("U");
    expect(getWorkspaceInitial("  syncora")).toBe("S");
    expect(getWorkspaceInitial("")).toBe("W");
    expect(formatMemberCount(1)).toBe("1 member");
    expect(formatMemberCount(4)).toBe("4 members");
    expect(formatPageCount(0)).toBe("No pages yet");
    expect(formatPageCount(1)).toBe("1 page");
    expect(formatPageCount(5)).toBe("5 pages");
  });
});
