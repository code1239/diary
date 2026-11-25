import type { User } from "@diary/shared";
import { useQueryClient } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useState } from "react";
import { Alert, ScrollView, View } from "react-native";
import { Button, Field, Input, Text } from "@/components/ui";
import { api, errCode } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useUsers } from "@/lib/queries";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

function tempPassword() {
  const words = ["defter", "kalem", "deniz", "bulut", "umut", "yaprak", "kayak", "lale", "nehir", "yildiz"];
  const pick = () => words[Math.floor(Math.random() * words.length)];
  return `${pick()}-${1000 + Math.floor(Math.random() * 9000)}-${pick()}`;
}

export default function UsersScreen() {
  const { c } = useColors();
  const { t, err } = useI18n();
  const { user: me } = useAuth();
  const q = useUsers();
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: "", email: "", temporaryPassword: tempPassword() });
  const [busy, setBusy] = useState(false);

  const showPassword = (email: string, password: string) => Alert.alert(t("admin.userCreated"), `${email}\n${password}`);

  const create = async () => {
    setBusy(true);
    try {
      await api("/admin/users", { method: "POST", json: { ...form, email: form.email.trim(), role: "user" } });
      showPassword(form.email.trim(), form.temporaryPassword);
      setForm({ name: "", email: "", temporaryPassword: tempPassword() });
      qc.invalidateQueries({ queryKey: ["users"] });
    } catch (e) {
      Alert.alert(err(errCode(e)));
    } finally {
      setBusy(false);
    }
  };

  const patch = async (u: User, body: Record<string, unknown>) => {
    try {
      await api(`/admin/users/${u.id}`, { method: "PATCH", json: body });
      if (body.temporaryPassword) showPassword(u.email, String(body.temporaryPassword));
      qc.invalidateQueries({ queryKey: ["users"] });
    } catch (e) {
      Alert.alert(err(errCode(e)));
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t("admin.users") }} />
      {(q.data ?? []).map((u) => (
        <View key={u.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.rule, gap: 4 }}>
          <Text style={{ fontFamily: fonts.uiSemi, color: u.active ? c.ink : c.muted, textDecorationLine: u.active ? "none" : "line-through" }}>
            {u.name} {u.id === me?.id ? `(${t("admin.you")})` : ""}
          </Text>
          <Text variant="small">
            {u.email}, {u.role === "admin" ? t("admin.roleAdmin") : t("admin.roleUser")}
            {u.mustChangePassword ? `, ${t("admin.mustChange")}` : ""}
          </Text>
          {u.id !== me?.id && (
            <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
              <Button variant="outline" title={t("admin.resetPassword")} onPress={() => patch(u, { temporaryPassword: tempPassword() })} />
              <Button variant={u.active ? "danger" : "outline"} title={u.active ? t("admin.deactivate") : t("admin.activate")} onPress={() => patch(u, { active: !u.active })} />
            </View>
          )}
        </View>
      ))}
      <View style={{ marginTop: 24, gap: 14 }}>
        <Text variant="heading">{t("admin.addUser")}</Text>
        <Field label={t("settings.name")}>
          <Input value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
        </Field>
        <Field label={t("auth.email")}>
          <Input value={form.email} onChangeText={(email) => setForm({ ...form, email })} autoCapitalize="none" keyboardType="email-address" />
        </Field>
        <Field label={t("admin.temporaryPassword")} hint={t("auth.passwordHint")}>
          <Input value={form.temporaryPassword} onChangeText={(temporaryPassword) => setForm({ ...form, temporaryPassword })} autoCapitalize="none" />
        </Field>
        <Button title={t("admin.addUser")} onPress={create} loading={busy} disabled={!form.name.trim() || !form.email.trim() || form.temporaryPassword.length < 8} />
      </View>
    </ScrollView>
  );
}
