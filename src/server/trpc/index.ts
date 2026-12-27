import { accountRouter } from "./routers/account";
import { callsRouter } from "./routers/calls";
import { notificationsRouter } from "./routers/notifications";
import { pagesRouter } from "./routers/pages";
import { workspacesRouter } from "./routers/workspaces";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  account: accountRouter,
  workspaces: workspacesRouter,
  pages: pagesRouter,
  calls: callsRouter,
  notifications: notificationsRouter,
});

export type AppRouter = typeof appRouter;
