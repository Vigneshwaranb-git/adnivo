import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { __adnivoPool?: Pool };

function pool(): Pool {
  globalForDb.__adnivoPool ??= new Pool({ connectionString: getEnv().DATABASE_URL, max: 10 });
  return globalForDb.__adnivoPool;
}

let _db: ReturnType<typeof create> | undefined;
function create() {
  return drizzle(pool(), { schema });
}

/** Lazily constructed so importing this module never connects at build time. */
export function db() {
  return (_db ??= create());
}

export type Db = ReturnType<typeof db>;
export { schema };
