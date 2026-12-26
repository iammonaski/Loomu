# Syncora

Notion-style collaborative docs workspace: workspaces with invite links and roles, a nested page tree, live multi-user block editing with cursors, presence and comments, and workspace voice calls.

## Prerequisites

- Node.js >= 22 (see `.nvmrc`)
- Bun (package manager)
- Postgres (local `docker-compose.yml` or Neon)

## Setup

```bash
bun install
cp .env.example .env
bun run db:migrate
```

Update `.env` with your Postgres `DATABASE_URL`, Google OAuth credentials and a LiveKit Cloud project (`LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`).

## Development commands

```bash
bun run dev           # Start Next.js + Hocuspocus collaboration server (tsx watch)
bun run build         # Build Next.js and bundle server.ts into dist/
bun run start         # Run production server (node dist/server.js)
bun run check         # Run typecheck, lint, format check, and unit tests
bun run test          # Run Vitest unit tests
bun run db:generate   # Generate a Drizzle migration
bun run db:migrate    # Apply Drizzle migrations
bun run auth:generate # Regenerate the Better Auth schema
```
