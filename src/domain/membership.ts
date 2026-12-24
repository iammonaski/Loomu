/**
 * Maximum number of members in one workspace. Tuned for a single small
 * instance (Render free tier): membership rows are cheap, but each online
 * member holds two Hocuspocus connections and awareness state.
 */
export const MAX_WORKSPACE_MEMBERS = 20;

/** Whether a new member can be added when the workspace has `memberCount`. */
export function canAddMember(memberCount: number): boolean {
  return memberCount < MAX_WORKSPACE_MEMBERS;
}
