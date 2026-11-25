import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { connect } from "./env";

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD, or resets that user's password if it exists. */
async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  const name = process.env.ADMIN_NAME?.trim() || "Admin";
  if (!email || password.length < 8) {
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in apps/web/.env.local");
    process.exit(1);
  }
  const { db, end } = await connect();
  const { users } = await import("../src/db/schema");
  const passwordHash = await bcrypt.hash(password, 12);
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) {
    await db.update(users).set({ passwordHash, role: "admin", active: true }).where(eq(users.id, existing.id));
    console.log(`Admin ${email} updated.`);
  } else {
    await db.insert(users).values({ email, name, passwordHash, role: "admin" });
    console.log(`Admin ${email} created.`);
  }
  await end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
