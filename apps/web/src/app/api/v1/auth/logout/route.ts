import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { SESSION_COOKIE, deleteSession, tokenFromRequest } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const token = tokenFromRequest(req);
    if (token) await deleteSession(token);
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(SESSION_COOKIE);
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}
