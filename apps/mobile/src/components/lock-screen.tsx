import { Lock } from "lucide-react-native";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { useColors, useI18n } from "@/lib/ui-context";
import { Button, Text } from "./ui";

/** Covers the whole app until the device verifies the user. */
export function LockScreen({ onUnlock }: { onUnlock: (prompt: string, cancel: string) => void }) {
  const { c } = useColors();
  const { t } = useI18n();
  const ask = () => onUnlock(t("lock.prompt"), t("common.cancel"));
  useEffect(() => {
    ask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.paper, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 }]}>
      <Lock size={36} color={c.margin} />
      <Text variant="title">{t("lock.title")}</Text>
      <Button title={t("lock.unlock")} onPress={ask} />
    </View>
  );
}
