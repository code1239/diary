import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Field, Input, Text } from "@/components/ui";
import { errCode } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

export default function Login() {
  const { login } = useAuth();
  const { t, err } = useI18n();
  const { c } = useColors();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await login(email.trim(), password);
    } catch (e) {
      setError(err(errCode(e)));
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }} keyboardShouldPersistTaps="handled">
          <View style={{ backgroundColor: c.sheet, borderRadius: 4, padding: 24, paddingLeft: 32, borderLeftWidth: 2, borderLeftColor: c.margin, gap: 20 }}>
            <View>
              <Text style={{ fontFamily: fonts.bookItalic, fontSize: 18, color: c.margin }}>Defter</Text>
              <Text variant="title" style={{ marginTop: 8 }}>{t("auth.loginTitle")}</Text>
              <Text variant="muted">{t("auth.loginSubtitle")}</Text>
            </View>
            <Field label={t("auth.email")}>
              <Input value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
            </Field>
            <Field label={t("auth.password")}>
              <Input value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" onSubmitEditing={submit} returnKeyType="go" />
            </Field>
            {error ? <Text variant="error" accessibilityLiveRegion="polite">{error}</Text> : null}
            <Button title={t("auth.login")} onPress={submit} loading={busy} disabled={!email || !password} />
          </View>
          <Text variant="muted" style={{ marginTop: 24 }}>{t("auth.inviteOnly")}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
