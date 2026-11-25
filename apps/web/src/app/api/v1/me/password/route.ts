import { changePasswordSchema } from "@diary/shared";
import { body, json, route } from "@/lib/api";
import { deleteUserSessions, tokenFromRequest } from "@/lib/session";
import { changePassword, getUser } from "@/lib/users";

/** Changes the password and signs out every other session of this user. */
export const POST = route(
  async (req, user) => {
    const { currentPassword, newPassword } = await body(req, changePasswordSchema);
    await changePassword(user.id, currentPassword, newPassword);
    await deleteUserSessions(user.id, tokenFromRequest(req) ?? undefined);
    return json({ user: await getUser(user.id) });
  },
  { allowPasswordChange: true },
);
