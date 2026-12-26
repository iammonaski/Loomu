import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "@/env";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pool?: Pool;
};

function getPool(): Pool {
  if (!globalForDb.pool) {
    const pool = new Pool({
      connectionString: getEnv().DATABASE_URL,
    });
    // Without an error listener, an idle client error (for example a Neon
    // scale-to-zero disconnect) is re-emitted on the pool and crashes Node.
    pool.on("error", (error) => {
      console.error("[db] idle Postgres client error", error);
    });
    globalForDb.pool = pool;
  }
  return globalForDb.pool;
}

export const pool = new Proxy({} as Pool, {
  get(_target, prop, receiver) {
    const instance = getPool();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export function getDb() {
  return drizzle(getPool(), { schema });
}

export type Database = ReturnType<typeof getDb>;
type DatabaseTransactionCallback = Parameters<Database["transaction"]>[0];
export type DatabaseTransaction = Parameters<DatabaseTransactionCallback>[0];
/** Either the root database client or an open transaction. */
export type DbExecutor = Database | DatabaseTransaction;
