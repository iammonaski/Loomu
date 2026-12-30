export const workspaceRoles = ["owner", "editor", "viewer"] as const;
export type WorkspaceRole = (typeof workspaceRoles)[number];

export type Permission =
  | "pages:read"
  | "pages:write"
  | "pages:lock"
  | "pages:publish"
  | "content:write"
  | "comments:write"
  | "ai:summarize"
  | "ai:use"
  | "calls:join"
  | "calls:end"
  | "members:manage"
  | "workspace:rename"
  | "workspace:delete";

const viewerPermissions: ReadonlySet<Permission> = new Set<Permission>([
  "pages:read",
  "ai:summarize",
]);

const editorPermissions: ReadonlySet<Permission> = new Set<Permission>([
  ...viewerPermissions,
  "pages:write",
  "content:write",
  "comments:write",
  "ai:use",
  "calls:join",
]);

const ownerPermissions: ReadonlySet<Permission> = new Set<Permission>([
  ...editorPermissions,
  "pages:lock",
  "pages:publish",
  "calls:end",
  "members:manage",
  "workspace:rename",
  "workspace:delete",
]);

const matrix: Record<WorkspaceRole, ReadonlySet<Permission>> = {
  viewer: viewerPermissions,
  editor: editorPermissions,
  owner: ownerPermissions,
};

/** Return true if `role` is allowed to perform `permission`. */
export function can(role: WorkspaceRole, permission: Permission): boolean {
  const allowed = matrix[role];
  return allowed ? allowed.has(permission) : false;
}

/** Return true if `role` is allowed to edit a page given its lock state. */
export function canEditPage(role: WorkspaceRole, isLocked: boolean): boolean {
  if (!can(role, "content:write")) return false;
  if (isLocked && !can(role, "pages:lock")) return false;
  return true;
}

export function isWorkspaceRole(value: string): value is WorkspaceRole {
  return (workspaceRoles as readonly string[]).includes(value);
}
