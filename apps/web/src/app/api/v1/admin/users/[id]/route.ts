import { updateUserSchema } from "@diary/shared";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { ApiError, body, json, route } from "@/lib/api";
import { deleteUserSessions } from "@/lib/session";
import { getUser, hashPassword } from "@/lib/users";

export const PATCH = route<{ id: string }>(
  async (req, admin, { id }) => {
    const input = await body(req, updateUserSchema);
    await getUser(id);
    if (id === admin.id && (input.active === false || (input.role && input.role !== admin.role)))
      throw new ApiError(400, "cannot_change_self");
    const patch: Partial<typeof users.$inferInsert> = {};
    if (input.active !== undefined) patch.active = input.active;
    if (input.role !== undefined) patch.role = input.role;
    if (input.temporaryPassword) {
      patch.passwordHash = await hashPassword(input.temporaryPassword);
      patch.mustChangePassword = true;
    }
    if (Object.keys(patch).length) await getDb().update(users).set(patch).where(eq(users.id, id));
    // A reset or deactivation signs the user out everywhere.
    if (input.temporaryPassword || input.active === false) await deleteUserSessions(id);
    return json({ user: await getUser(id) });
  },
  { admin: true },
);
