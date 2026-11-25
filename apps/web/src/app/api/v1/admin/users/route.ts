import { createUserSchema } from "@diary/shared";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { ApiError, body, json, route } from "@/lib/api";
import { toUser } from "@/lib/session";
import { hashPassword, listUsers } from "@/lib/users";

export const GET = route(async () => json({ users: await listUsers() }), { admin: true });

/** Invite-only sign-up: the admin sets a temporary password the user must change on first sign-in. */
export const POST = route(
  async (req) => {
    const input = await body(req, createUserSchema);
    const [row] = await getDb()
      .insert(users)
      .values({
        email: input.email,
        name: input.name,
        role: input.role,
        passwordHash: await hashPassword(input.temporaryPassword),
        mustChangePassword: true,
      })
      .onConflictDoNothing({ target: users.email })
      .returning();
    if (!row) throw new ApiError(409, "email_taken");
    return json({ user: toUser(row) }, { status: 201 });
  },
  { admin: true },
);
