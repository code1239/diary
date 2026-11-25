import { config } from "dotenv";

config({ path: ".env.local" });
config();

export const DATABASE_URL = process.env.DATABASE_URL ?? "";
if (!DATABASE_URL) {
  console.error("DATABASE_URL is not set (put it in apps/web/.env.local)");
  process.exit(1);
}

export const isLocal = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(DATABASE_URL);

/** Same driver choice as src/db/index.ts, without the server-only guard. */
export async function connect() {
  const schema = await import("../src/db/schema");
  if (isLocal) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const pool = new Pool({ connectionString: DATABASE_URL });
    return { db: drizzle(pool, { schema }), end: () => pool.end(), kind: "pg" as const };
  }
  const { Pool } = await import("@neondatabase/serverless");
  const { drizzle } = await import("drizzle-orm/neon-serverless");
  const pool = new Pool({ connectionString: DATABASE_URL });
  return { db: drizzle(pool, { schema }), end: () => pool.end(), kind: "neon" as const };
}
