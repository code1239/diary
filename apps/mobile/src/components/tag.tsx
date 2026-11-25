import { tagColors } from "@diary/shared";
import type { ReactNode } from "react";
import { Pressable, Text as RNText, View } from "react-native";
import { fonts } from "@/lib/theme";
import { useColors } from "@/lib/ui-context";

export function TagChip({ name, onPress, pressed, children }: { name: string; onPress?: () => void; pressed?: boolean; children?: ReactNode }) {
  const { dark } = useColors();
  const col = tagColors(name, dark);
  const body = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        height: 26,
        paddingHorizontal: 10,
        borderRadius: 13,
        backgroundColor: col.bg,
        borderWidth: pressed ? 1.5 : 0,
        borderColor: col.fg,
      }}
    >
      <RNText style={{ color: col.fg, fontFamily: fonts.uiMedium, fontSize: 12 }}>#{name}</RNText>
      {children}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: pressed }} onPress={onPress} hitSlop={4}>
      {body}
    </Pressable>
  );
}
