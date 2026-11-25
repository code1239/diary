import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type ThemePref = "system" | "light" | "dark";
export type Settings = {
  theme: ThemePref;
  lockEnabled: boolean;
  reminder: { enabled: boolean; hour: number; minute: number };
};

const KEY = "defter.settings";
const DEFAULTS: Settings = { theme: "system", lockEnabled: false, reminder: { enabled: false, hour: 21, minute: 0 } };

type Ctx = { settings: Settings; ready: boolean; update: (patch: Partial<Settings>) => void };
const SettingsContext = createContext<Ctx>({ settings: DEFAULTS, ready: false, update: () => {} });

/** Device-only preferences (theme, app lock, reminder), persisted in AsyncStorage. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setSettings({ ...DEFAULTS, ...JSON.parse(raw) }))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const update = (patch: Partial<Settings>) =>
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });

  return <SettingsContext value={{ settings, ready, update }}>{children}</SettingsContext>;
}

export const useSettings = () => useContext(SettingsContext);
