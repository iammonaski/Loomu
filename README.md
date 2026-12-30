# Loomu

**Loomu is a collaborative workspace for teams that write, plan, and make decisions together.**

Create nested pages for a project, document, or team knowledge base, then edit them with teammates in real time. Loomu combines a Notion-inspired block editor with live cursors and presence, inline comments, role-based permissions, offline editing, workspace voice calls, public page sharing, document exports, and **Koda**, a page-aware AI writing assistant.

> Built with **Next.js 16 (App Router)**, **Yjs + Hocuspocus**, **BlockNote**, **tRPC**, **Better Auth**, **PostgreSQL (Drizzle ORM)**, **LiveKit Cloud**, and a provider-agnostic **OpenAI-compatible AI streaming API**.

---

## Table of Contents

- [Features](#features)
  - [Koda AI Assistant](#koda-ai-assistant)
  - [Collaborative Block Editor & Real-Time Sync](#collaborative-block-editor--real-time-sync)
  - [Presence, Cursors & Offline Editing](#presence-cursors--offline-editing)
  - [Workspaces, Members & Nested Page Tree](#workspaces-members--nested-page-tree)
  - [Comments](#comments)
  - [Public Sharing & Page Locking](#public-sharing--page-locking)
  - [Workspace Voice Calls](#workspace-voice-calls)
  - [Export](#export)
  - [In-App Notifications](#in-app-notifications)
  - [Trash & 14-Day Auto-Purge](#trash--14-day-auto-purge)
  - [Account & Workspace Settings](#account--workspace-settings)
- [Architecture](#architecture)
  - [Responsibility Split](#responsibility-split)
  - [Data Model](#data-model)
  - [Hocuspocus Documents](#hocuspocus-documents)
- [Authorisation Matrix](#authorisation-matrix)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Local Setup](#local-setup)
  - [Environment Variables](#environment-variables)
- [Development Commands](#development-commands)
- [Deployment](#deployment)
- [Design Decisions & Known Limitations](#design-decisions--known-limitations)
- [How This Would Scale](#how-this-would-scale)

---

## Features

### Koda AI Assistant

Loomu includes **Koda**, a page-aware, streaming AI writing assistant built directly into the workspace editor. It is designed around the same collaboration and security model as the rest of the app: **the server never mutates your Yjs document**, and no AI chat history or copied page content is stored in Postgres.

#### Capabilities & Quick Actions

In the docked right sidebar (**AI assistant**, sharing the right rail with Comments), owners and editors can run multi-turn conversations or trigger one-click actions:

| Action | ID | What it does |
|---|---|---|
| **Summarize page** | `summarize` | Produces a concise overview with key bullet points from the current page. |
| **Draft a section** | `draft` | Generates a structured new section or continuation tailored to the page title and content. |
| **Continue writing** | `continue` | Picks up naturally from where the document leaves off. |
| **Extract action items** | `action_items` | Turns notes into a Markdown checkbox list (`- [ ]`). |
| **Improve selection** | `improve` | Rewrites the currently selected blocks to be clearer, sharper, and more concise. |
| **Free-form chat** | `chat` | Multi-turn Q&A, drafting, editing, and refining with page context and up to 12 recent messages. |

#### Applying AI Output Safely (Yjs-Native)

- Accepted output is stripped of accidental outer Markdown fences and parsed client-side with BlockNote's `editor.tryParseMarkdownToBlocks`.
- Three apply modes are offered directly below each assistant message:
  - **Insert** — inserts blocks right after the current cursor position (or replaces the initial empty paragraph on a blank page).
  - **Append** — appends blocks to the end of the page.
  - **Replace selection** — shown when blocks were selected, replacing the highlighted selection in place.
- If the page is still **Untitled** and Koda starts its reply with a leading `# Heading`, Loomu automatically extracts that heading as the real page title instead of duplicating it in the body.
- Because edits go straight through BlockNote, they sync over **Yjs**, participate in **undo/redo**, and work with **offline persistence** just like normal typing.
- Every message also supports **Copy** (Markdown), **Regenerate** (on the latest response), and **Stop** (via `AbortController` / `Esc`).

#### Role-Based Access Split

- **Owners & Editors** (on unlocked pages) have the `ai:use` permission and get the full docked **AI assistant** sidebar for drafting, rewriting, action items, chat, and summarizing.
- **Viewers** (and non-owners on locked pages) have the `ai:summarize` permission and get a compact rounded **Summarize this page** button below the page for read-only summaries with **Copy**, **Retry**, and **Stop**.
- The server enforces this split on `POST /api/ai` and rejects non-`summarize` actions for viewers or non-owners on locked pages with `403`.

#### Provider-Agnostic Streaming Backend

- `src/server/ai/client.ts` calls any **OpenAI-compatible** `/chat/completions` endpoint with `stream: true` using native `fetch` (zero extra SDK dependencies). Works out of the box with **Groq** (default), OpenAI, OpenRouter, Together, Ollama, and other compatible providers.
- Default model: `openai/gpt-oss-120b` via `https://api.groq.com/openai/v1` (configurable with `AI_BASE_URL`, `AI_API_KEY`, and `AI_MODEL`).
- If `AI_API_KEY` is not set, `POST /api/ai` cleanly returns `503`.
- Responses stream back as plain UTF-8 chunks (`Content-Type: text/plain; charset=utf-8`), capped at **`max_tokens: 1500`**, `temperature: 0.4`.

#### Context Limits & Safety

- Input validation via Zod (`aiRequestSchema` in `src/shared/schemas.ts`).
- Requires a valid Better Auth session, active workspace membership, and a live (non-deleted) page belonging to that workspace.
- Context guards defined in `src/domain/ai.ts`:
  - Page context truncated to **12,000 characters** (`MAX_AI_CONTEXT_CHARS`).
  - Selection context truncated to **4,000 characters** (`MAX_AI_SELECTION_CHARS`).
  - Chat history capped at the last **12 messages** (`MAX_AI_HISTORY_MESSAGES`).
- **In-memory rate limiting** (`src/server/ai/rate-limit.ts`) with periodic stale-key eviction:
  - **20 requests / minute** per user
  - **100 requests / day** per user
  - **60 requests / minute** per workspace
  - Exceeding a limit returns `429` with a `Retry-After` header.
- **Privacy:** no AI prompts, completions, or chat history are persisted to PostgreSQL.

---

### Collaborative Block Editor & Real-Time Sync

- Notion-style **BlockNote** editor (MPL-licensed packages only — no `@blocknote/xl-*`) supporting headings, paragraphs, bullet/numbered/checklist/toggle lists, quotes, code blocks, tables, and links.
- Custom slash menu, formatting toolbar, block side menu, emoji icon picker, and floating **Table of Contents** outline.
- Powered by **Yjs** CRDTs over **Hocuspocus** WebSockets so concurrent edits converge automatically.
- Debounced binary persistence (~2s debounce, max ~10s) to PostgreSQL `page_documents`, with pending stores flushed on graceful shutdown (`SIGTERM` / `SIGINT`).
- Instant **Quick Find** (`Cmd/Ctrl + K`) to jump between pages by title.

### Presence, Cursors & Offline Editing

- Live named cursors and selections inside the editor with deterministic per-user colors derived from the user ID (`src/domain/colors.ts`).
- **Workspace presence** via an ephemeral `workspace:<workspaceId>` Hocuspocus document showing who is online, which page they are viewing (sidebar dots + page header avatars), whether they are idle, and whether they are in a voice call.
- **Offline persistence** with `y-indexeddb` so edits made offline are cached locally and merge cleanly upon reconnect.
- **Connection status pill** reflecting **Connected**, **Connecting**, and **Offline** states (with unsynced change counts when available).

### Workspaces, Members & Nested Page Tree

- **Google sign-in** via Better Auth (session cookie shared seamlessly across HTTP and WebSocket upgrades on one origin).
- Workspaces support up to **20 members** (`MAX_WORKSPACE_MEMBERS` in `src/domain/membership.ts`).
- **Invite links:** owner-only copy/regenerate link (`/join/[code]`). Joining grants `editor`. Removing a member automatically rotates the invite code so old links stop working.
- **Nested page tree** with fractional indexing (`COLLATE "C"`), cycle-checked moves, drag/reorder support, emoji icons, and live cross-client sidebar updates via stateless `tree:changed` notifications.
- All structure mutations run inside PostgreSQL transactions holding a workspace-scoped row lock.
- Access revocation immediately closes open WebSocket connections for affected users or deleted pages (and kicks affected users from active voice calls).

### Comments

- Inline BlockNote comments (`@blocknote/core/comments` + `YjsThreadStore`) stored directly inside the page's Yjs document (`threads` `Y.Map`) — no separate comments table.
- Supports creating threads on selected text, replying, resolving, and inline hint markers.
- Comment authors are resolved via `workspaces.resolveMembers`; departed members display as `"Unknown member"`.
- Viewers receive a read-only `ThreadStoreAuth` and server-enforced `connection.readOnly = true`.

### Public Sharing & Page Locking

- **Publish to the web (owners only):** generate a unique `/share/[token]` URL so anyone (including anonymous users and non-members) can view a single published page live in read-only mode (no comments, no `workspace:` presence access, no `y-indexeddb`).
- Unpublishing or resetting the share token disconnects public WebSocket viewers without affecting workspace members.
- **Page locking (owners only):** lock a page so only owners can edit it, run non-summarize AI actions, or comment; editors and viewers stay read-only.

### Workspace Voice Calls

- Built on **LiveKit Cloud** with one open voice room per workspace (`call:<workspaceId>`).
- No ringing: workspace awareness hints `inCall` so members see **"Join call (N)"**.
- **Editors and owners** can join; viewers cannot and are refused a token by the server (`calls.token`).
- **Owners** can end the call for everyone (`calls.end` deletes the LiveKit room).
- Call survives page navigation (`CallProvider` lives in the workspace shell).
- Includes microphone selection, mute, deafen, audio playback fallback ("Enable audio"), speaking indicators, participant avatars, synthesized Web Audio hang-up tone, and a "Call ended" state when disconnected remotely.
- Removing a member, downgrading them to viewer, or deleting the workspace calls LiveKit `RemoveParticipant` / `DeleteRoom` after the transaction commits.

### Export

Export any page directly from the top bar in five formats (`src/client/export-page.ts` + pure helpers in `src/domain/export.ts`):

- **Markdown** (`.md`)
- **HTML** (`.html`, standalone styled document)
- **Plain Text** (`.txt`)
- **Word Document** (`.docx`, via `docx`)
- **PDF** (`.pdf`, via `jspdf`)

### In-App Notifications

- Bell icon in the workspace header with unread count badge (formatted up to `99+`).
- Real-time refresh via payload-free `notifications:changed` Hocuspocus pings; clients refetch their own recipient-scoped inbox via tRPC.
- Tracks:
  - `member_joined`
  - `role_changed`
  - `page_deleted` (with subpage count, linking to Trash)
  - `page_restored` (linking to the restored page)

### Trash & 14-Day Auto-Purge

- Soft-deleting a page cascades to its descendants inside a single transaction, with an undo toast that restores root-first.
- Trash page at `/w/[workspaceId]/trash` lists collapsed top-most deleted branches with descendant counts and a live countdown (**"Deletes in 14 days"**, **"Deletes in 18 hours"**, etc.).
- Restoring requires a live parent and appends the page with a fresh position; permanently deleting hard-deletes the page and cascades to `page_documents`.
- Background sweep (`src/server/trash.ts`) runs on server boot and hourly to purge pages past `TRASH_RETENTION_DAYS` (14 days).

### Account & Workspace Settings

- **Account settings** (`/settings`): update profile name, switch theme (**Light / Dark / System** via `next-themes`), and view/revoke active sessions (never exposes session tokens).
- **Workspace settings** (`/w/[workspaceId]/settings`): rename workspace (owners), open members dialog, and delete workspace with confirmation popover (owners).

---

## Architecture

A single custom Node server (`server.ts`) serves both HTTP (Next.js App Router, Better Auth, tRPC, AI streaming route) and WebSockets (Hocuspocus on `/collab`) from **one origin**. This keeps Better Auth's `SameSite=Lax` cookie working with no custom domain and lets Hocuspocus read the session straight from the WebSocket handshake.

```text
Browser
  Next.js UI + BlockNote Editor <-> Y.Doc <-> HocuspocusProvider (+ y-indexeddb)
        |                             |                        |
        | HTTP: tRPC, Auth,           | WebSocket: /collab     | WebRTC Audio
        |       POST /api/ai          |                        |
        v                             v                        v
server.ts (Node >=22) --------> Hocuspocus Server        LiveKit Cloud
  |-- Next.js App Router          |-- onAuthenticate      (call:<workspaceId>)
  |-- Better Auth (/api/auth)     |-- Database extension
  |-- tRPC (/api/trpc)            |-- Stateless pings
  |-- AI Proxy (/api/ai) ----+
        |                    |
        v                    v
  PostgreSQL (Neon)    OpenAI-compatible LLM
  (structure tables    (Groq default / custom
   + page_documents)    AI_BASE_URL)
```

### Responsibility Split

| Concern | Owner | Notes |
|---|---|---|
| Workspaces, members, roles | tRPC + Postgres | Transactions with workspace-scoped row lock, Zod, `src/domain/permissions.ts` |
| Page tree (parent, order, title, icon, lock, publish, trash) | tRPC + Postgres | Last write wins on title; cycle-checked moves; 14-day trash retention |
| Page content (blocks, text) | Yjs via Hocuspocus | CRDT merge; persisted as binary in `page_documents` |
| Live cursors & workspace presence | Yjs awareness | Cosmetic only — never used for authorisation |
| Comments | BlockNote comments | Stored in page Y.Doc `threads` `Y.Map` |
| AI assistant (Koda) | `POST /api/ai` + client apply | Stateless SSE proxy; accepted Markdown parsed client-side into BlockNote/Yjs |
| Voice calls | LiveKit Cloud + tRPC | Room `call:<workspaceId>`; editors & owners only; no Postgres call tables |
| Offline editing | `y-indexeddb` | Auto-resyncs and merges on reconnect |

### Data Model

Auth tables (`user`, `session`, `account`, `verification`) are generated by Better Auth (`src/server/db/auth-schema.ts`).

| Table | Purpose |
|---|---|
| `workspaces` | Workspace ID, name, unique `invite_code`, creator, timestamp |
| `workspace_members` | Composite PK `(workspace_id, user_id)`, role (`owner` / `editor` / `viewer`), `joined_at` |
| `pages` | Tree structure (`parent_id`, fractional `position` with `COLLATE "C"`), `title`, `icon`, lock fields (`locked_at`, `locked_by`), publish fields (`published_at`, `published_by`, `share_token`), `deleted_at` |
| `page_documents` | `page_id` (PK, FK cascade), `state` (`bytea` Yjs binary), `updated_at` |
| `notifications` | Recipient-scoped inbox (`member_joined`, `role_changed`, `page_deleted`, `page_restored`), `metadata` JSONB, `read_at` |

### Hocuspocus Documents

- `page:<pageId>` — persisted in `page_documents`. Holds the BlockNote content (`Y.XmlFragment`) and comment threads (`threads` `Y.Map`).
- `workspace:<workspaceId>` — **ephemeral, never persisted.** Carries workspace awareness (`{ userId, name, color, pageId, inCall, idle }`) and stateless server-to-client pings (`tree:changed`, `workspace:changed`, `notifications:changed`).

---

## Authorisation Matrix

Enforced on the server in **tRPC procedures** (`src/domain/permissions.ts`), **Hocuspocus `onAuthenticate`** (`connection.readOnly`), and **`POST /api/ai`**.

| Action | `viewer` | `editor` | `owner` |
|---|---|---|---|
| Read pages and trash | Yes | Yes | Yes |
| Summarize a page with Koda AI (read-only) | Yes | Yes | Yes |
| Use Koda AI sidebar (draft / rewrite / chat) | No | Yes* | Yes |
| Edit content & write comments | No | Yes* | Yes |
| Create, rename, move, delete, restore pages | No | Yes | Yes |
| Permanently delete a trashed page | No | Yes | Yes |
| Lock or unlock a page | No | No | Yes |
| Publish, unpublish, or rotate share link | No | No | Yes |
| Join the workspace voice call | No | Yes | Yes |
| End the workspace voice call for everyone | No | No | Yes |
| Invite, change roles, remove members, rename/delete workspace | No | No | Yes |

\* Blocked for editors when a page is locked by an owner.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript (strict)
- **Styling & UI:** Tailwind CSS v4, shadcn/ui, Base UI, Phosphor Icons, `next-themes`, Sonner
- **API & Data Fetching:** tRPC v11, TanStack Query v5, Zod v4
- **Real-Time & Editor:** Yjs, Hocuspocus v4 (`@hocuspocus/server`, `@hocuspocus/provider`, `@hocuspocus/extension-database`), `y-indexeddb`, `ws`, BlockNote (`@blocknote/core`, `@blocknote/react`, `@blocknote/shadcn` — MPL packages only)
- **Auth:** Better Auth (Google OAuth)
- **Database:** PostgreSQL (Neon / local Docker), Drizzle ORM, `pg` driver
- **Voice Calls:** LiveKit (`livekit-client`, `livekit-server-sdk`)
- **AI:** Native `fetch` against any OpenAI-compatible streaming `/chat/completions` endpoint
- **Export:** `docx`, `jspdf`, custom pure exporters for Markdown, HTML, and plain text
- **Testing:** Vitest (unit + Postgres/Hocuspocus integration tests)
- **Tooling:** Bun (package manager), Node.js >= 22 (runtime), `tsx`, `tsup`, ESLint, Prettier, Husky

---

## Project Structure

```text
server.ts               Custom HTTP server: Next.js + Hocuspocus on /collab
src/
  app/                  Routes: /, /login, /workspaces, /join/[code], /share/[token],
                        /settings, /w/[workspaceId] (/p/[pageId], /settings, /trash),
                        and API handlers (/api/auth, /api/trpc, /api/ai)
  client/               Hocuspocus/y-indexeddb client, AI streaming & BlockNote apply,
                        comments helpers, export builders, tRPC client, hooks
  components/           ui/ (shadcn), ai/, editor/, sidebar/, presence/, comments/,
                        call/, members/, activity/, layout/, landing/, brand/, auth/
  domain/               Pure, zero-I/O business logic & tests: ai, call, colors,
                        connection, export, membership, notifications, ordering,
                        outline, permissions, presence, sessions, trash, tree
  server/
    ai/                 OpenAI-compatible SSE client + in-memory rate limiter
    auth.ts             Better Auth configuration
    calls/              LiveKit RoomService & token signing
    collab/             Hocuspocus server, auth, upgrade routing, revocation, pings
    db/                 pg pool, Drizzle schema, generated auth-schema, repositories
    trpc/               Routers: account, workspaces, pages, calls, notifications
    trash.ts            Boot & hourly purge job for expired trashed pages
  shared/               Zod schemas & Hocuspocus document-name helpers
  env.ts                Validated environment variables
```

---

## Getting Started

### Prerequisites

- **Node.js >= 22** (see `.nvmrc`)
- **Bun** (package manager — `bun.lock` is committed)
- **PostgreSQL** (local via `docker-compose.yml` or hosted via Neon)
- **Google OAuth** credentials
- **LiveKit Cloud** project credentials
- *(Optional)* An API key for an OpenAI-compatible AI provider (e.g., **Groq**) to enable Koda AI

### Local Setup

```bash
# 1. Install dependencies
bun install

# 2. Copy environment template and fill in your values
cp .env.example .env

# 3. (Optional) Start local Postgres on port 5433
docker compose up -d

# 4. Apply Drizzle migrations
bun run db:migrate

# 5. Start the dev server (Next.js + Hocuspocus)
bun run dev
```

Open `http://localhost:3000`.

### Environment Variables

Defined and validated in `src/env.ts` (keep `.env.example` in sync):

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string (`pg` driver) |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PORT` | No | `3000` | HTTP and WebSocket port |
| `BETTER_AUTH_SECRET` | Yes | — | Random secret, at least 32 characters |
| `BETTER_AUTH_URL` | Yes | — | App base URL (e.g. `http://localhost:3000`) |
| `GOOGLE_CLIENT_ID` | Yes | — | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | — | Google OAuth client secret |
| `LIVEKIT_URL` | Yes | — | LiveKit Cloud WebSocket URL (`wss://...`) |
| `LIVEKIT_API_KEY` | Yes | — | LiveKit API key |
| `LIVEKIT_API_SECRET` | Yes | — | LiveKit API secret |
| `AI_BASE_URL` | No | `https://api.groq.com/openai/v1` | OpenAI-compatible API base URL |
| `AI_API_KEY` | No | — | API key for Koda AI (if unset, `/api/ai` returns `503`) |
| `AI_MODEL` | No | `openai/gpt-oss-120b` | Model name sent to `/chat/completions` |

---

## Development Commands

```bash
bun run dev               # Start Next.js + Hocuspocus collaboration server (tsx watch)
bun run build             # Build Next.js and bundle server.ts into dist/
bun run start             # Run production server (node dist/server.js)
bun run check             # Run typecheck, lint, format:check, and unit tests
bun run typecheck         # TypeScript check (tsc --noEmit)
bun run lint              # ESLint
bun run format            # Format with Prettier
bun run format:check      # Check formatting
bun run test              # Vitest unit tests
bun run test:integration  # Vitest integration tests (requires DATABASE_URL)
bun run db:generate       # Generate Drizzle migration
bun run db:migrate        # Apply Drizzle migrations
bun run auth:generate     # Regenerate src/server/db/auth-schema.ts from Better Auth
```

---

## Deployment

Configured for **Render** (`render.yaml`) + **Neon Postgres** in the same region:

- **Build command:** `bun install --frozen-lockfile && bun run build`
- **Start command:** `node dist/server.js`
- **Runtime:** Node `>= 22`
- **Health check:** `/`
- **Free-tier notes:** Render sleeps after ~15 minutes of idle time (WebSocket traffic keeps it awake) and Neon scales to zero after ~5 idle minutes. Active voice calls stay alive on LiveKit Cloud even if Render sleeps, though minting a token to join requires the web service to be awake. Remember to add `AI_API_KEY` (and optionally `AI_BASE_URL` / `AI_MODEL`) in Render's dashboard to enable Koda AI in production.

---

## Design Decisions & Known Limitations

- **Why Yjs for page content:** Block documents have high concurrent edit density where CRDT convergence and offline merging (`y-indexeddb`) matter far more than strict serializability. Structure (tree, titles, roles) uses plain Postgres transactions via tRPC so invariants like cycle prevention, row locks, and permission checks stay simple and authoritative.
- **Page titles are last-write-wins:** Titles commit on blur or Enter via tRPC rather than being stored in Yjs.
- **Single-instance collaboration server:** Hocuspocus documents and stateless pings (`tree:changed`, `workspace:changed`, `notifications:changed`) run in one Node process; AI rate-limit buckets are also in-memory per process.
- **Comment ownership enforcement:** Read-only vs. read-write is enforced by the server via `connection.readOnly`. Per-comment author ownership is enforced client-side by BlockNote's `YjsThreadStore`.
- **No file/image uploads:** Excluded to stay within free-tier storage limits; image embeds use URLs only.
- **Account deletion:** Not included in v1 because `workspaces.created_by` cascades on user deletion.
- **Workspace member cap:** Hard-capped at 20 members per workspace to keep single-instance memory usage predictable.

---

## How This Would Scale

- **Horizontal Hocuspocus scaling:** Add `@hocuspocus/extension-redis` and move stateless notifications (`tree:changed`, `workspace:changed`, `notifications:changed`) onto Redis pub/sub.
- **Distributed AI rate limiting:** Move `src/server/ai/rate-limit.ts` counters to Redis or a durable store with usage metering.
- **Object storage & CDN:** Support direct image and file uploads via S3/R2 presigned URLs.
- **Version history:** Persist periodic Yjs state snapshots for point-in-time restore and diffs.
- **Full-text search:** Index extracted plain text asynchronously (e.g., Postgres `tsvector` or a dedicated search engine) while keeping Yjs binary as the single source of truth.
- **Collaborative titles:** Move page titles into the Yjs document or sync updates incrementally.
