"use client";

import { createTranslator, type Locale, type Translator } from "@diary/shared";
import { ThemeProvider } from "next-themes";
import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { Toaster } from "./toast";

const I18nContext = createContext<{ locale: Locale; t: Translator }>({ locale: "tr", t: createTranslator("tr") });

export function useI18n() {
  return useContext(I18nContext);
}

export function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => ({ locale, t: createTranslator(locale) }), [locale]);
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <I18nContext value={value}>
        <Toaster>{children}</Toaster>
      </I18nContext>
    </ThemeProvider>
  );
}

const noop = () => () => {};
/** False during SSR and hydration, true afterwards (for values only known in the browser, like the theme). */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}
