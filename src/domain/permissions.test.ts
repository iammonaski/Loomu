import { describe, expect, it } from "vitest";
import {
  can,
  isWorkspaceRole,
  workspaceRoles,
  type Permission,
  type WorkspaceRole,
} from "./permissions";

const permissions: Permission[] = [
  "pages:read",
  "pages:write",
  "content:write",
  "comments:write",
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
    "content:write": false,
    "comments:write": false,
    "calls:join": false,
    "calls:end": false,
    "members:manage": false,
    "workspace:rename": false,
    "workspace:delete": false,
  },
  editor: {
    "pages:read": true,
    "pages:write": true,
    "content:write": true,
    "comments:write": true,
    "calls:join": true,
    "calls:end": false,
    "members:manage": false,
    "workspace:rename": false,
    "workspace:delete": false,
  },
  owner: {
    "pages:read": true,
    "pages:write": true,
    "content:write": true,
    "comments:write": true,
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
