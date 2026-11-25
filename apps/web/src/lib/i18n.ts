import "server-only";
import { createTranslator, pickLocale, type Locale } from "@diary/shared";
import { cookies, headers } from "next/headers";
import { getCurrentUser } from "./session";

export const LOCALE_COOKIE = "defter_locale";

/** The signed-in user's language, else the locale cookie, else the browser's language. */
export async function getLocale(): Promise<Locale> {
  const user = await getCurrentUser();
  if (user) return user.locale;
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (c === "tr" || c === "en") return c;
  return pickLocale((await headers()).get("accept-language"));
}

export async function getT() {
  return createTranslator(await getLocale());
}
