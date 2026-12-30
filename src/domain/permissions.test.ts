import { describe, expect, it } from "vitest";
import {
  can,
  canEditPage,
  isWorkspaceRole,
  workspaceRoles,
  type Permission,
  type WorkspaceRole,
} from "./permissions";

const permissions: Permission[] = [
  "pages:read",
  "pages:write",
  "pages:lock",
  "pages:publish",
  "content:write",
  "comments:write",
  "ai:summarize",
  "ai:use",
  "calls:join",
  "calls:end",
  "members:manage",
  "workspace:rename",
  "workspace:delete",
];

const expected: Record<WorkspaceRole, Record<Permission, boolean>> = {
  viewer: {
    "pages:read": true,
    "pages:write": false,
    "pages:lock": false,
    "pages:publish": false,
    "content:write": false,
    "comments:write": false,
    "ai:summarize": true,
    "ai:use": false,
    "calls:join": false,
    "calls:end": false,
    "members:manage": false,
    "workspace:rename": false,
    "workspace:delete": false,
  },
  editor: {
    "pages:read": true,
    "pages:write": true,
    "pages:lock": false,
    "pages:publish": false,
    "content:write": true,
    "comments:write": true,
    "ai:summarize": true,
    "ai:use": true,
    "calls:join": true,
    "calls:end": false,
    "members:manage": false,
    "workspace:rename": false,
    "workspace:delete": false,
  },
  owner: {
    "pages:read": true,
    "pages:write": true,
    "pages:lock": true,
    "pages:publish": true,
    "content:write": true,
    "comments:write": true,
    "ai:summarize": true,
    "ai:use": true,
    "calls:join": true,
    "calls:end": true,
    "members:manage": true,
    "workspace:rename": true,
    "workspace:delete": true,
  },
};

describe("permission matrix", () => {
  it("exposes exactly owner, editor and viewer roles", () => {
    expect([...workspaceRoles]).toEqual(["owner", "editor", "viewer"]);
  });

  for (const role of workspaceRoles) {
    for (const permission of permissions) {
      it(`${role} ${expected[role][permission] ? "can" : "cannot"} ${permission}`, () => {
        expect(can(role, permission)).toBe(expected[role][permission]);
      });
    }
  }

  it("denies every permission for an unknown role", () => {
    for (const permission of permissions) {
      expect(can("member" as WorkspaceRole, permission)).toBe(false);
    }
  });
});

describe("isWorkspaceRole", () => {
  it("accepts every supported role", () => {
    for (const role of workspaceRoles) {
      expect(isWorkspaceRole(role)).toBe(true);
    }
  });

  it("rejects unknown or malformed values", () => {
    for (const value of ["member", "admin", "Owner", "owner ", "", "viewers"]) {
      expect(isWorkspaceRole(value)).toBe(false);
    }
  });
});

describe("canEditPage", () => {
  it("allows owners to edit unlocked and locked pages", () => {
    expect(canEditPage("owner", false)).toBe(true);
    expect(canEditPage("owner", true)).toBe(true);
  });

  it("allows editors to edit only when the page is unlocked", () => {
    expect(canEditPage("editor", false)).toBe(true);
    expect(canEditPage("editor", true)).toBe(false);
  });

  it("denies viewers regardless of lock state", () => {
    expect(canEditPage("viewer", false)).toBe(false);
    expect(canEditPage("viewer", true)).toBe(false);
  });
});
