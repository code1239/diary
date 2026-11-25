import { loginSchema } from "@diary/shared";
import { NextResponse } from "next/server";
import { body, clientIp, errorResponse } from "@/lib/api";
import { createSession, sessionCookie } from "@/lib/session";
import { verifyLogin } from "@/lib/users";

export async function POST(req: Request) {
  try {
    const { email, password, client } = await body(req, loginSchema);
    const user = await verifyLogin(email, password, clientIp(req));
    const { token, expiresAt } = await createSession(user.id, client);
    if (client === "mobile") return NextResponse.json({ user, token, expiresAt: expiresAt.toISOString() });
    const res = NextResponse.json({ user });
    res.cookies.set(sessionCookie(token, expiresAt));
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}
