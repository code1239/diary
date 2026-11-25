import "server-only";
import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool as PgPool } from "pg";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

/**
 * Neon in production; plain node-postgres for a local database (dev and tests), since
 * Neon's driver talks WebSockets that a local Postgres doesn't serve.
 */
/** Both drivers expose the same Postgres query builder; one type keeps call sites simple. */
export type Db = NodePgDatabase<typeof schema>;

function create(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (isLocal(url)) return drizzlePg(new PgPool({ connectionString: url }), { schema });
  return drizzleNeon(new NeonPool({ connectionString: url }), { schema }) as unknown as Db;
}

export function isLocal(url: string) {
  return /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);
}

const g = globalThis as unknown as { db?: Db };

/** Lazily created so `next build` works without DATABASE_URL. */
export function getDb(): Db {
  g.db ??= create();
  return g.db;
}

export { schema };
