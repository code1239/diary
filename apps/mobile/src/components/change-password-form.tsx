import type { User } from "@diary/shared";
import { useState } from "react";
import { View } from "react-native";
import { api, errCode } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/ui-context";
import { Button, Field, Input, Text } from "./ui";

export function ChangePasswordForm({ onDone }: { onDone?: () => void }) {
  const { setUser } = useAuth();
  const { t, err } = useI18n();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (next !== confirm) return setError(t("auth.passwordsDontMatch"));
    if (next.length < 8) return setError(t("auth.passwordHint"));
    setBusy(true);
    setError("");
    try {
      const { user } = await api<{ user: User }>("/me/password", { method: "POST", json: { currentPassword: current, newPassword: next } });
      setCurrent("");
      setNext("");
      setConfirm("");
      setUser(user);
      onDone?.();
    } catch (e) {
      setError(err(errCode(e)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 16 }}>
      <Field label={t("auth.currentPassword")}>
        <Input value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" />
      </Field>
      <Field label={t("auth.newPassword")} hint={t("auth.passwordHint")}>
        <Input value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" />
      </Field>
      <Field label={t("auth.confirmPassword")}>
        <Input value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" />
      </Field>
      {error ? <Text variant="error">{error}</Text> : null}
      <Button title={t("settings.changePassword")} onPress={submit} loading={busy} disabled={!current || !next || !confirm} />
    </View>
  );
}
