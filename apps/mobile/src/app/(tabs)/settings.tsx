import type { Locale, User } from "@diary/shared";
import DateTimePicker from "@react-native-community/datetimepicker";
import Constants from "expo-constants";
import { router } from "expo-router";
import { ChevronRight, Download, FileText, Printer, Trash2, Users } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Alert, Pressable, ScrollView, Switch, View } from "react-native";
import { ChangePasswordForm } from "@/components/change-password-form";
import { Button, Field, Input, Text } from "@/components/ui";
import { api, errCode } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { exportJournal } from "@/lib/export";
import { canLock, verify } from "@/lib/lock";
import { cancelReminders, scheduleDailyReminder } from "@/lib/reminder";
import { useSettings, type ThemePref } from "@/lib/settings";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

export default function SettingsScreen() {
  const { c } = useColors();
  const { t, locale, err } = useI18n();
  const { user, setUser, logout } = useAuth();
  const { settings, update } = useSettings();
  const [name, setName] = useState(user?.name ?? "");
  const [timeOpen, setTimeOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  if (!user) return null;

  const patchMe = async (body: { name?: string; locale?: Locale }) => {
    try {
      const res = await api<{ user: User }>("/me", { method: "PATCH", json: body });
      setUser(res.user);
    } catch (e) {
      Alert.alert(err(errCode(e)));
    }
  };

  const toggleLock = async (on: boolean) => {
    if (on) {
      if (!(await canLock())) return Alert.alert(t("settings.appLockUnavailable"));
      if (!(await verify(t("lock.prompt"), t("common.cancel")))) return;
    }
    update({ lockEnabled: on });
  };

  const setReminder = async (enabled: boolean, hour = settings.reminder.hour, minute = settings.reminder.minute) => {
    if (enabled) {
      const ok = await scheduleDailyReminder(hour, minute, t("settings.reminderTitle"), t("settings.reminderBody"));
      if (!ok) return Alert.alert(t("settings.notificationsDenied"));
    } else await cancelReminders();
    update({ reminder: { enabled, hour, minute } });
  };

  const doExport = async (format: "json" | "md" | "pdf") => {
    setBusy(format);
    try {
      await exportJournal(format, locale);
    } catch (e) {
      Alert.alert(err(errCode(e)));
    } finally {
      setBusy(null);
    }
  };

  const time = `${String(settings.reminder.hour).padStart(2, "0")}:${String(settings.reminder.minute).padStart(2, "0")}`;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <Section title={t("settings.profile")}>
        <Field label={t("settings.name")}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Input value={name} onChangeText={setName} style={{ flex: 1 }} maxLength={100} />
            <Button title={t("common.save")} disabled={!name.trim() || name.trim() === user.name} onPress={() => patchMe({ name: name.trim() })} />
          </View>
        </Field>
        <Text variant="muted">{user.email}</Text>
      </Section>

      <Section title={t("settings.language")}>
        <Segmented value={user.locale} options={[{ value: "tr", label: "Türkçe" }, { value: "en", label: "English" }]} onChange={(v) => patchMe({ locale: v as Locale })} />
      </Section>

      <Section title={t("settings.theme")}>
        <Segmented
          value={settings.theme}
          options={[
            { value: "system", label: t("settings.themeSystem") },
            { value: "light", label: t("settings.themeLight") },
            { value: "dark", label: t("settings.themeDark") },
          ]}
          onChange={(v) => update({ theme: v as ThemePref })}
        />
      </Section>

      <Section title={t("settings.security")}>
        <Row label={t("settings.appLock")} hint={t("settings.appLockHint")}>
          <Switch value={settings.lockEnabled} onValueChange={toggleLock} trackColor={{ true: c.pen, false: c.ruleStrong }} thumbColor={c.sheet} />
        </Row>
        {showPassword ? (
          <ChangePasswordForm onDone={() => (setShowPassword(false), Alert.alert(t("auth.passwordChanged")))} />
        ) : (
          <Button variant="outline" title={t("settings.changePassword")} onPress={() => setShowPassword(true)} />
        )}
      </Section>

      <Section title={t("settings.reminder")}>
        <Row label={t("settings.reminder")} hint={t("settings.reminderHint")}>
          <Switch value={settings.reminder.enabled} onValueChange={(v) => setReminder(v)} trackColor={{ true: c.pen, false: c.ruleStrong }} thumbColor={c.sheet} />
        </Row>
        {settings.reminder.enabled && (
          <Pressable onPress={() => setTimeOpen(true)} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 10 }}>
            <Text>{t("settings.reminderTime")}</Text>
            <Text style={{ fontFamily: fonts.uiSemi, color: c.pen }}>{time}</Text>
          </Pressable>
        )}
        {timeOpen && (
          <DateTimePicker
            mode="time"
            is24Hour
            value={new Date(2000, 0, 1, settings.reminder.hour, settings.reminder.minute)}
            onChange={(e, d) => {
              setTimeOpen(false);
              if (e.type === "set" && d) void setReminder(true, d.getHours(), d.getMinutes());
            }}
          />
        )}
      </Section>

      <Section title={t("settings.export")} hint={t("settings.exportHint")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Button variant="outline" title={t("settings.exportJson")} loading={busy === "json"} onPress={() => doExport("json")} icon={<Download size={16} color={c.ink} />} />
          <Button variant="outline" title={t("settings.exportMarkdown")} loading={busy === "md"} onPress={() => doExport("md")} icon={<FileText size={16} color={c.ink} />} />
          <Button variant="outline" title={t("settings.exportPdf")} loading={busy === "pdf"} onPress={() => doExport("pdf")} icon={<Printer size={16} color={c.ink} />} />
        </View>
      </Section>

      <Section>
        <LinkRow icon={<Trash2 size={18} color={c.ink} />} label={t("nav.trash")} onPress={() => router.push("/trash")} />
        {user.role === "admin" && <LinkRow icon={<Users size={18} color={c.ink} />} label={t("nav.users")} onPress={() => router.push("/users")} />}
      </Section>

      <Section>
        <Button variant="danger" title={t("auth.logout")} onPress={logout} style={{ alignSelf: "flex-start", paddingHorizontal: 0 }} />
        <Text variant="small">
          {t("settings.version")} {Constants.expoConfig?.version}
        </Text>
      </Section>
    </ScrollView>
  );
}

function Section({ title, hint, children }: { title?: string; hint?: string; children: ReactNode }) {
  const { c } = useColors();
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: c.rule, paddingVertical: 20, gap: 12 }}>
      {title && (
        <View>
          <Text variant="heading">{title}</Text>
          {hint && <Text variant="muted">{hint}</Text>}
        </View>
      )}
      {children}
    </View>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text>{label}</Text>
        {hint && <Text variant="small">{hint}</Text>}
      </View>
      {children}
    </View>
  );
}

function LinkRow({ icon, label, onPress }: { icon: ReactNode; label: string; onPress: () => void }) {
  const { c } = useColors();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 }}>
      {icon}
      <Text style={{ flex: 1 }}>{label}</Text>
      <ChevronRight size={18} color={c.muted} />
    </Pressable>
  );
}

function Segmented({ value, options, onChange }: { value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  const { c } = useColors();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: "row", alignSelf: "flex-start", borderWidth: 1, borderColor: c.rule, borderRadius: 8, padding: 2 }}>
      {options.map((o) => (
        <Pressable
          key={o.value}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === o.value }}
          onPress={() => value !== o.value && onChange(o.value)}
          style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6, backgroundColor: value === o.value ? c.penSoft : "transparent" }}
        >
          <Text style={{ color: value === o.value ? c.pen : c.muted, fontFamily: value === o.value ? fonts.uiMedium : fonts.ui }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
