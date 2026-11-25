import { formatDate } from "@diary/shared";
import { Stack } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, FlatList, View } from "react-native";
import { Button, Text } from "@/components/ui";
import { api, errCode } from "@/lib/api";
import { useInvalidateEntries, useTrash } from "@/lib/queries";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

export default function TrashScreen() {
  const { c } = useColors();
  const { t, locale, err } = useI18n();
  const q = useTrash();
  const invalidate = useInvalidateEntries();
  const [now] = useState(() => Date.now());

  const act = async (id: string, kind: "restore" | "delete") => {
    try {
      if (kind === "restore") await api(`/entries/${id}/restore`, { method: "POST" });
      else await api(`/entries/${id}?permanent=1`, { method: "DELETE" });
      invalidate();
    } catch (e) {
      Alert.alert(err(errCode(e)));
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: t("trash.title") }} />
      <FlatList
        data={q.data ?? []}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={<Text variant="muted" style={{ marginBottom: 12 }}>{t("trash.hint")}</Text>}
        ListEmptyComponent={q.isPending ? <ActivityIndicator color={c.pen} /> : <Text style={{ fontFamily: fonts.book, fontSize: 20, color: c.ink }}>{t("trash.empty")}</Text>}
        renderItem={({ item: e }) => {
          const left = Math.max(0, 30 - Math.floor((now - Date.parse(e.deletedAt!)) / 86400000));
          return (
            <View style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.rule, gap: 6 }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.bookSemi, fontSize: 17, color: c.ink }}>{e.title || t("common.untitled")}</Text>
              <Text variant="small">
                {formatDate(e.entryDate, locale, { day: "numeric", month: "long", year: "numeric" })}, {t("trash.daysLeft", { n: left })}
              </Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button variant="outline" title={t("trash.restore")} onPress={() => act(e.id, "restore")} />
                <Button
                  variant="danger"
                  title={t("trash.deleteForever")}
                  onPress={() =>
                    Alert.alert(t("common.confirm"), t("trash.deleteForeverConfirm"), [
                      { text: t("common.cancel"), style: "cancel" },
                      { text: t("trash.deleteForever"), style: "destructive", onPress: () => act(e.id, "delete") },
                    ])
                  }
                />
              </View>
            </View>
          );
        }}
      />
    </>
  );
}
