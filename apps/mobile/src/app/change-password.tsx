import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChangePasswordForm } from "@/components/change-password-form";
import { Button, Text } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useColors, useI18n } from "@/lib/ui-context";

/** Forced after signing in with a temporary password. */
export default function ChangePassword() {
  const { c } = useColors();
  const { t } = useI18n();
  const { logout } = useAuth();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          <Text variant="title">{t("auth.changePasswordTitle")}</Text>
          <Text variant="muted">{t("auth.mustChangePassword")}</Text>
        </View>
        <ChangePasswordForm />
        <Button variant="quiet" title={t("auth.logout")} onPress={logout} />
      </ScrollView>
    </SafeAreaView>
  );
}
