import "server-only";
import bcrypt from "bcryptjs";
import { and, asc, eq, gt, lt, or } from "drizzle-orm";
import { getDb } from "@/db";
import { loginAttempts, users } from "@/db/schema";
import { ApiError } from "./api";
import { toUser } from "./session";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_EMAIL = 5;
const MAX_PER_IP = 20;
// Compared against when the email is unknown, so timing doesn't reveal which emails exist.
const DUMMY_HASH = "$2b$12$uZ12OmNVfvuOzW3auagR0eGauxwpn0A/QaepkeY8CFABs3wkQJXXO";

export const hashPassword = (p: string) => bcrypt.hash(p, 12);

export async function verifyLogin(email: string, password: string, ip: string) {
  const db = getDb();
  const since = new Date(Date.now() - WINDOW_MS);
  const recent = await db
    .select({ email: loginAttempts.email, ip: loginAttempts.ip })
    .from(loginAttempts)
    .where(and(gt(loginAttempts.createdAt, since), or(eq(loginAttempts.email, email), eq(loginAttempts.ip, ip))));
  if (recent.filter((r) => r.email === email).length >= MAX_PER_EMAIL || recent.filter((r) => r.ip === ip).length >= MAX_PER_IP)
    throw new ApiError(429, "too_many_attempts");

  const [row] = await db.select().from(users).where(eq(users.email, email));
  const ok = await bcrypt.compare(password, row?.passwordHash ?? DUMMY_HASH);
  if (!row || !ok || !row.active) {
    await db.insert(loginAttempts).values({ email, ip });
    await db.delete(loginAttempts).where(lt(loginAttempts.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)));
    throw new ApiError(401, "invalid_credentials");
  }
  await db.delete(loginAttempts).where(eq(loginAttempts.email, email));
  return toUser(row);
}

export async function changePassword(userId: string, current: string, next: string) {
  const db = getDb();
  const [row] = await db.select().from(users).where(eq(users.id, userId));
  if (!row || !(await bcrypt.compare(current, row.passwordHash))) throw new ApiError(400, "wrong_password");
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(next), mustChangePassword: false })
    .where(eq(users.id, userId));
}

export async function listUsers() {
  const rows = await getDb().select().from(users).orderBy(asc(users.createdAt));
  return rows.map(toUser);
}

export async function getUser(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError(404, "not_found");
  const [row] = await getDb().select().from(users).where(eq(users.id, id));
  if (!row) throw new ApiError(404, "not_found");
  return toUser(row);
}
