import { accountRouter } from "./routers/account";
import { callsRouter } from "./routers/calls";
import { pagesRouter } from "./routers/pages";
import { workspacesRouter } from "./routers/workspaces";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  account: accountRouter,
  workspaces: workspacesRouter,
  pages: pagesRouter,
  calls: callsRouter,
});

export type AppRouter = typeof appRouter;
