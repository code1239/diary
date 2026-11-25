import "server-only";
import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import type { User } from "@diary/shared";
import { tokenFromRequest, userFromToken } from "./session";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message ?? code);
  }
}

export const fail = (status: number, code: string) => {
  throw new ApiError(status, code);
};

export function errorResponse(e: unknown) {
  if (e instanceof ApiError) return NextResponse.json({ error: { code: e.code } }, { status: e.status });
  if (e instanceof ZodError)
    return NextResponse.json({ error: { code: "validation", message: z.prettifyError(e) } }, { status: 400 });
  if (e instanceof SyntaxError) return NextResponse.json({ error: { code: "validation" } }, { status: 400 });
  console.error(e);
  return NextResponse.json({ error: { code: "server" } }, { status: 500 });
}

type Ctx<P> = { params: Promise<P> };
type Opts = { admin?: boolean; allowPasswordChange?: boolean };

/**
 * Wraps a route handler: resolves the user from the Bearer token or cookie, enforces
 * the forced password change and admin role, and turns thrown errors into JSON.
 */
export function route<P = Record<string, never>>(
  handler: (req: Request, user: User, params: P) => Promise<Response>,
  opts: Opts = {},
) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      const user = await userFromToken(tokenFromRequest(req));
      if (!user) throw new ApiError(401, "unauthorized");
      if (user.mustChangePassword && !opts.allowPasswordChange) throw new ApiError(403, "must_change_password");
      if (opts.admin && user.role !== "admin") throw new ApiError(403, "forbidden");
      return await handler(req, user, await ctx.params);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export async function body<T extends z.ZodType>(req: Request, schema: T): Promise<z.output<T>> {
  return schema.parse(await req.json());
}

export function query<T extends z.ZodType>(req: Request, schema: T): z.output<T> {
  const params = new URL(req.url).searchParams;
  const obj: Record<string, string | string[]> = {};
  for (const key of new Set(params.keys())) {
    const all = params.getAll(key);
    obj[key] = all.length > 1 ? all : all[0];
  }
  return schema.parse(obj);
}

export const json = (data: unknown, init?: ResponseInit) => NextResponse.json(data, init);

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}
