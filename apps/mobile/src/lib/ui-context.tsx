import { createTranslator, errorMessage, type Locale } from "@diary/shared";
import { useColorScheme } from "react-native";
import { useAuth } from "./auth";
import { useSettings } from "./settings";
import { palette } from "./theme";

/** Language follows the account (shared with the web app), else the device. */
export function useI18n() {
  const { user, deviceLocale } = useAuth();
  const locale: Locale = user?.locale ?? deviceLocale;
  const t = createTranslator(locale);
  return { t, locale, err: (code: string) => errorMessage(t, code) };
}

export function useColors() {
  const system = useColorScheme();
  const { settings } = useSettings();
  const dark = settings.theme === "dark" || (settings.theme === "system" && system === "dark");
  return { c: dark ? palette.dark : palette.light, dark };
}
