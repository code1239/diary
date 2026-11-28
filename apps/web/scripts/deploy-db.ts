/**
 * Runs before `next build` on Vercel (see vercel.json `buildCommand`):
 * 1. applies pending migrations (already-applied ones are skipped, so existing data is untouched);
 * 2. creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD only if no admin exists yet.
 *    It never changes an existing user, so re-deploys can't reset anyone's password.
 *
 * Without DATABASE_URL (e.g. a preview deployment that has no database) it skips and lets the build go on.
 */
import { config } from "dotenv";

config({ path: ".env.local" });
config();

async function main() {
  if (!process.env.DATABASE_URL) {
    console.warn("deploy-db: DATABASE_URL is not set, skipping migrations and admin seed.");
    return;
  }

  const { connect, isLocal } = await import("./env");
  const { db, end } = await connect();
  try {
    if (isLocal) {
      const { migrate } = await import("drizzle-orm/node-postgres/migrator");
      await migrate(db as never, { migrationsFolder: "./drizzle" });
    } else {
      const { migrate } = await import("drizzle-orm/neon-serverless/migrator");
      await migrate(db as never, { migrationsFolder: "./drizzle" });
    }
    console.log("deploy-db: migrations applied.");

    const { eq } = await import("drizzle-orm");
    const { users } = await import("../src/db/schema");
    const [admin] = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin")).limit(1);
    if (admin) {
      console.log("deploy-db: an admin already exists, not touching users.");
      return;
    }

    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD ?? "";
    const name = process.env.ADMIN_NAME?.trim() || "Admin";
    if (!email || password.length < 8) {
      console.warn("deploy-db: no admin yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) and redeploy to create one.");
      return;
    }

    const bcrypt = (await import("bcryptjs")).default;
    const passwordHash = await bcrypt.hash(password, 12);
    await db
      .insert(users)
      .values({ email, name, passwordHash, role: "admin", mustChangePassword: true })
      .onConflictDoNothing({ target: users.email });
    console.log(`deploy-db: admin ${email} created (must change password on first sign-in).`);
  } finally {
    await end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
