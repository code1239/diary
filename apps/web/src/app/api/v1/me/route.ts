import { updateProfileSchema } from "@diary/shared";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { body, json, route } from "@/lib/api";
import { getUser } from "@/lib/users";

export const GET = route(async (_req, user) => json({ user }), { allowPasswordChange: true });

export const PATCH = route(
  async (req, user) => {
    const patch = await body(req, updateProfileSchema);
    if (Object.keys(patch).length) await getDb().update(users).set(patch).where(eq(users.id, user.id));
    return json({ user: await getUser(user.id) });
  },
  { allowPasswordChange: true },
);
