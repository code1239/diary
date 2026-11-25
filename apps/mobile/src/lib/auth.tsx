import type { Locale, User } from "@diary/shared";
import { pickLocale } from "@diary/shared";
import { getLocales } from "expo-localization";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, ApiError, loadToken, setToken, setUnauthorizedHandler } from "./api";

type Ctx = {
  user: User | null;
  /** false until the stored token has been checked */
  ready: boolean;
  deviceLocale: Locale;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
};

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const deviceLocale = pickLocale(getLocales()[0]?.languageTag);

  const clear = useCallback(async () => {
    await setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => void clear());
    (async () => {
      try {
        if (await loadToken()) {
          const { user } = await api<{ user: User }>("/me");
          setUser(user);
        }
      } catch (e) {
        // Keep the token when offline; only drop it when the server says it's invalid.
        if (e instanceof ApiError && e.status === 401) await setToken(null);
      } finally {
        setReady(true);
      }
    })();
  }, [clear]);

  const value = useMemo<Ctx>(
    () => ({
      user,
      ready,
      deviceLocale,
      setUser,
      login: async (email, password) => {
        const res = await api<{ user: User; token: string }>("/auth/login", {
          method: "POST",
          json: { email, password, client: "mobile" },
        });
        await setToken(res.token);
        setUser(res.user);
        return res.user;
      },
      logout: async () => {
        await api("/auth/logout", { method: "POST" }).catch(() => {});
        await clear();
      },
    }),
    [user, ready, deviceLocale, clear],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
}
