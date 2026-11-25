import { formatDate, type EntrySummary } from "@diary/shared";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";
import { MoodBadge } from "./mood";
import { TagChip } from "./tag";
import { Text } from "./ui";

export function EntryRow({ e }: { e: EntrySummary }) {
  const { c } = useColors();
  const { t, locale } = useI18n();
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/entry/[id]", params: { id: e.id } })}
      style={({ pressed }) => ({
        flexDirection: "row",
        gap: 14,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: c.rule,
        backgroundColor: pressed ? c.sheet : "transparent",
      })}
    >
      <View style={{ width: 44, alignItems: "center" }}>
        <Text style={{ fontFamily: fonts.bookSemi, fontSize: 24, color: c.ink }}>{Number(e.entryDate.slice(8, 10))}</Text>
        <Text variant="small" style={{ textTransform: "capitalize" }}>
          {formatDate(e.entryDate, locale, { weekday: "short" })}
        </Text>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text numberOfLines={1} style={{ fontFamily: e.title ? fonts.bookSemi : fonts.bookItalic, fontSize: 18, color: e.title ? c.ink : c.muted }}>
          {e.title || t("common.untitled")}
        </Text>
        {e.excerpt ? (
          <Text numberOfLines={2} style={{ fontSize: 14, color: c.text, opacity: 0.85 }}>
            {e.excerpt}
          </Text>
        ) : null}
        {e.tags.length > 0 && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
            {e.tags.map((tag) => (
              <TagChip key={tag} name={tag} />
            ))}
          </View>
        )}
      </View>
      <MoodBadge mood={e.mood} />
    </Pressable>
  );
}
