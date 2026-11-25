import { formatDate, parseISODate, toISODate, todayISO } from "@diary/shared";
import DateTimePicker from "@react-native-community/datetimepicker";
import { CalendarDays, X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";
import { Text } from "./ui";

/** Tappable date that opens the native picker; never allows dates after today. */
export function DateField({
  value,
  onChange,
  placeholder,
  clearable,
}: {
  value?: string;
  onChange: (v: string | undefined) => void;
  placeholder?: string;
  clearable?: boolean;
}) {
  const { c } = useColors();
  const { locale } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={placeholder}
        onPress={() => setOpen(true)}
        style={{ flex: 1, minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: c.ruleStrong, backgroundColor: c.sheet }}
      >
        <CalendarDays size={16} color={c.muted} />
        <Text style={{ fontFamily: fonts.ui, color: value ? c.text : c.muted, fontSize: 14 }} numberOfLines={1}>
          {value ? formatDate(value, locale, { day: "numeric", month: "short", year: "numeric" }) : placeholder}
        </Text>
      </Pressable>
      {clearable && value ? (
        <Pressable accessibilityLabel="×" onPress={() => onChange(undefined)} hitSlop={8} style={{ position: "absolute", right: 8 }}>
          <X size={16} color={c.muted} />
        </Pressable>
      ) : null}
      {open && (
        <DateTimePicker
          value={value ? parseISODate(value) : new Date()}
          mode="date"
          maximumDate={parseISODate(todayISO())}
          onChange={(event, d) => {
            setOpen(false);
            if (event.type === "set" && d) onChange(toISODate(d));
          }}
        />
      )}
    </View>
  );
}
