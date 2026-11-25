import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { User } from "@diary/shared";
import { getDb } from "@/db";
import { sessions, users, type UserRow } from "@/db/schema";

export const SESSION_COOKIE = "defter_session";
const SESSION_DAYS = 60;
const DAY = 24 * 60 * 60 * 1000;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export function toUser(u: UserRow): User {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    locale: u.locale,
    mustChangePassword: u.mustChangePassword,
    active: u.active,
    createdAt: u.createdAt.toISOString(),
  };
}

export async function createSession(userId: string, client: "web" | "mobile") {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY);
  await getDb().insert(sessions).values({ tokenHash: hash(token), userId, client, expiresAt });
  return { token, expiresAt };
}

export async function deleteSession(token: string) {
  await getDb().delete(sessions).where(eq(sessions.tokenHash, hash(token)));
}

export async function deleteUserSessions(userId: string, exceptToken?: string) {
  const db = getDb();
  const rows = await db.select({ h: sessions.tokenHash }).from(sessions).where(eq(sessions.userId, userId));
  const keep = exceptToken ? hash(exceptToken) : null;
  for (const r of rows) if (r.h !== keep) await db.delete(sessions).where(eq(sessions.tokenHash, r.h));
}

/** Resolves an active user from a session token, sliding the expiry at most once a day. */
export async function userFromToken(token: string | undefined | null): Promise<User | null> {
  if (!token) return null;
  const db = getDb();
  const tokenHash = hash(token);
  const now = new Date();
  const [row] = await db
    .select({ user: users, lastUsedAt: sessions.lastUsedAt })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)));
  if (!row || !row.user.active) return null;
  if (now.getTime() - row.lastUsedAt.getTime() > DAY) {
    await db
      .update(sessions)
      .set({ lastUsedAt: now, expiresAt: new Date(now.getTime() + SESSION_DAYS * DAY) })
      .where(eq(sessions.tokenHash, tokenHash));
    // Opportunistic cleanup of this user's expired sessions.
    await db.delete(sessions).where(and(eq(sessions.userId, row.user.id), lt(sessions.expiresAt, now)));
  }
  return toUser(row.user);
}

/** Token from `Authorization: Bearer` (mobile) or the session cookie (web). */
export function tokenFromRequest(req: Request): string | null {
  const auth = req.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  const cookie = req.headers.get("cookie") ?? "";
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export function sessionCookie(token: string, expiresAt: Date) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}

/** Current user for Server Components, deduplicated per request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return userFromToken(token);
});

/** For app pages: signed in and past the forced password change. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}
