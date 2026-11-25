import { MOOD_SCORES, moodColor, moodEmoji } from "@diary/shared";
import { Pressable, Text as RNText, View } from "react-native";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

export function MoodBadge({ mood }: { mood: number | null }) {
  if (mood == null) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }} accessibilityLabel={`${mood}/10`}>
      <RNText style={{ fontSize: 20 }}>{moodEmoji(mood)}</RNText>
      <RNText style={{ fontFamily: fonts.uiSemi, color: moodColor(mood), fontSize: 14 }}>{mood}</RNText>
    </View>
  );
}

/** 1–10 in one row; tapping the selected score clears it (mood is optional). */
export function MoodPicker({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const { c } = useColors();
  const { t } = useI18n();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t("entry.mood")} style={{ flexDirection: "row", gap: 4 }}>
      {MOOD_SCORES.map((m) => {
        const on = value === m;
        return (
          <Pressable
            key={m}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${m}/10`}
            onPress={() => onChange(on ? null : m)}
            style={{
              flex: 1,
              alignItems: "center",
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: on ? moodColor(m) : c.rule,
              backgroundColor: on ? `${moodColor(m)}22` : "transparent",
            }}
          >
            <RNText style={{ fontSize: 18, opacity: value !== null && !on ? 0.4 : 1 }}>{moodEmoji(m)}</RNText>
            <RNText style={{ fontFamily: fonts.uiSemi, fontSize: 11, color: moodColor(m), marginTop: 2 }}>{m}</RNText>
          </Pressable>
        );
      })}
    </View>
  );
}
