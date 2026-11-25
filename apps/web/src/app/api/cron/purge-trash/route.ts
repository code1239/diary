import { NextResponse } from "next/server";
import { purgeTrash } from "@/lib/entries";

/** Daily Vercel cron (vercel.json): permanently deletes entries trashed over 30 days ago. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: { code: "unauthorized" } }, { status: 401 });
  return NextResponse.json({ purged: await purgeTrash() });
}
