# PLAN.md

Work one milestone at a time. Each milestone ends with `bun run check` passing and a short note of what was verified. Do not start the next one until the current one is reviewed.

## v1 scope

Google sign-in, workspaces with invite links and roles, a nested page tree, a Notion-style block editor with live multi-user editing, named cursors and presence, comments, offline editing that syncs on reconnect, quick find by title, soft delete with a 14-day trash.

**Out of v1 (do not build):** voice and video, file or image uploads, per-page sharing, version history, full-text search, templates, databases/tables-as-views, public pages, email notifications, mobile apps.

**v2:** voice calling in the workspace (LiveKit, not raw WebRTC), then video, version history and per-page sharing.

## M0: Scaffold and deploy

- Create the Next.js app (see `DESIGN.md` setup), strict TypeScript, ESLint, Prettier.
- Add `bun run check`, Vitest, and a GitHub Actions workflow that runs it (bun install with a frozen lockfile).
- Add `server.ts` (Next.js + Hocuspocus on `/collab` through `ws`, with upgrade handling that touches only `/collab`), `tsup` build, `src/env.ts` with Zod, `.env.example`, `.nvmrc`, `engines`, `packageManager`.
- A throwaway test page: two browser tabs bound to one Y.Text through `HocuspocusProvider` stay in sync.
- Deploy to Render with Neon connected.
- Done when: the deployed URL loads, two tabs sync the test text, CI is green.

## M1: Auth, workspaces, members

- Drizzle schema (`workspaces`, `workspace_members`, `pages`, `page_documents`), migrations, Better Auth with Google, generated auth schema.
- `src/domain/permissions` with tests first.
- tRPC: create and list workspaces, get workspace (invite code returned only to owners), join by invite code, list members, change role, remove member, regenerate invite code.
- Pages: login, workspace list, `/join/[code]`, members dialog.
- Done when: sign in, create a workspace, join it from a second account, owner changes a role.

## M2: Page tree

- `src/domain/tree` and `ordering` with tests first.
- tRPC: create, rename, set icon, move, soft-delete page (cascading to descendants), restore (requires a live parent; appends at the end; no-op for an already-live page), list tree. Tree mutations run in transactions with a workspace-scoped row lock; `tree:changed` is sent after commit.
- Sidebar with nested tree, create, rename, move, delete with undo toast (restores deleted IDs root-first), quick find (Cmd/Ctrl+K). It refreshes via `tree:changed`.
- Trash page (`/w/[workspaceId]/trash`): restore or permanently delete trashed pages, show each page's countdown to automatic permanent deletion 14 days after it was deleted. `pages.listTrash` (collapsed top-most branches), `pages.deletePermanently`, hourly purge job in `src/server/trash.ts`.
- Done when: the tree behaves correctly for two users, the sidebar refreshes via `tree:changed`, and trashed pages persist for 14 days before purging.

## M3: Collaborative editing

- Write the integration tests from `ARCHITECTURE.md` first (convergence, persistence across restart, viewer read-only, rejection of non-members and deleted pages, access revocation closes connections, pending stores flushed on shutdown).
- Hocuspocus `onAuthenticate`, database persistence, `workspace:` documents kept ephemeral, `tree:changed` notifications, closing underlying WebSockets when membership or role changes, a workspace is deleted, or pages are soft-deleted.
- Page route with BlockNote bound to the Y.Doc (collaboration option), viewer read-only mode.
- Done when: two browsers edit the same page live and all integration tests pass.

## M4: Presence, cursors, offline

- Awareness with colour and name, cursor labels, header avatars, sidebar presence dots, connection pill, `y-indexeddb` offline persistence.
- Done when: cursors show for others, going offline and editing then reconnecting merges correctly, and the pill reflects each state.

## M5: Comments

- **Spike first:** confirm the current BlockNote comments API and thread store with a minimal working example, then write a short plan before building.
- Comments panel, replies, resolve, user lookup through tRPC, viewers cannot comment.
- Done when: two users comment and reply on selected text, live.

## M6: Polish and tests

- Emoji icon picker, empty and loading states, access-lost dialog, accessibility pass, dark mode check, share/invite UI polish.
- Done when: the polish checklist is complete and `bun run check` passes.

## M7: Ship

- README: what it is, an architecture diagram, why Yjs (and why not CRDTs for the earlier task board idea), authorisation model, decisions and trade-offs, known limitations (title last-write-wins, single instance), how it would scale, screenshots or a short demo.
- Final deploy check on Render and Neon.

## v2 M1: Voice calls

- Domain first: `calls:join` permission (owner and editor only), workspace call room naming and LiveKit grant builder in `src/domain/call.ts` with tests.
- Env: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` in `src/env.ts` and `.env.example`; LiveKit Cloud project.
- Server: `calls.token` mutation (session + membership + role, 1h token scoped to `call:<workspaceId>`) and `calls.active` query; remove participants on member removal or role downgrade to viewer, and delete the room on workspace deletion.
- Client: `CallProvider` using `livekit-client` (microphone only, mute, deafen, device selection), top-bar call button (start, join, status), floating call dock with participant avatars and speaking indicator, `inCall` presence hint; shadcn UI and DESIGN.md tokens only.
- Tests and docs: unit tests for grants and token claims, integration test for token authorization, update ARCHITECTURE.md, DESIGN.md and README.
- Done when: two editors in a workspace join the call and hear each other, a viewer has no call controls and is refused a token, removing a member kicks them from the call, an owner can end the call for everyone, and `bun run check` passes.
