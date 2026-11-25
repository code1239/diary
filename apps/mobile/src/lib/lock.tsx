import * as LocalAuthentication from "expo-local-authentication";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useSettings } from "./settings";

/** Can this device verify the user (biometrics or a device PIN/pattern)? */
export async function canLock() {
  return (await LocalAuthentication.getEnrolledLevelAsync()) > LocalAuthentication.SecurityLevel.NONE;
}

export async function verify(prompt: string, cancel: string) {
  const r = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: cancel, disableDeviceFallback: false });
  return r.success;
}

/**
 * Locked on launch and whenever the app returns from the background, if the lock is on.
 * Short trips (under 30 s, e.g. the share sheet or the auth prompt itself) don't relock.
 */
export function useAppLock() {
  const { settings, ready } = useSettings();
  // `locked` starts true for a launch with the lock on; turning the lock on from Settings
  // (already verified there) must not lock the screen immediately.
  const [st, setSt] = useState({ ready: false, enabled: false, locked: true });
  if (ready && !st.ready) setSt({ ready: true, enabled: settings.lockEnabled, locked: true });
  else if (st.ready && st.enabled !== settings.lockEnabled) setSt({ ...st, enabled: settings.lockEnabled, locked: false });
  const leftAt = useRef<number | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "background") leftAt.current = Date.now();
      if (s === "active" && leftAt.current && settings.lockEnabled && Date.now() - leftAt.current > 30_000)
        setSt((prev) => ({ ...prev, locked: true }));
      if (s === "active") leftAt.current = null;
    });
    return () => sub.remove();
  }, [settings.lockEnabled]);

  const unlock = useCallback(async (prompt: string, cancel: string) => {
    if (await verify(prompt, cancel)) setSt((prev) => ({ ...prev, locked: false }));
  }, []);

  return { locked: st.ready && settings.lockEnabled && st.locked, unlock };
}
