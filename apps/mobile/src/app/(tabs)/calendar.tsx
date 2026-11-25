import { formatDate, formatMonth, monthGrid, monthKey, moodColor, moodEmoji, shiftMonth, todayISO, weekdayNames } from "@diary/shared";
import { router } from "expo-router";
import { ChevronLeft, ChevronRight, PenLine } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { EntryRow } from "@/components/entry-row";
import { Text } from "@/components/ui";
import { useCalendar, useDay } from "@/lib/queries";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

export default function CalendarScreen() {
  const { c } = useColors();
  const { t, locale } = useI18n();
  const today = todayISO();
  const [month, setMonth] = useState(monthKey());
  const [selected, setSelected] = useState<string | null>(today);
  const cal = useCalendar(month);
  const day = useDay(selected);
  const byDate = new Map((cal.data?.days ?? []).map((d) => [d.date, d]));

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={cal.isRefetching} onRefresh={() => void (cal.refetch(), day.refetch())} colors={[c.pen]} />}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <Text style={{ fontFamily: fonts.bookSemi, fontSize: 26, color: c.ink, textTransform: "capitalize" }}>{formatMonth(month, locale)}</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Pressable accessibilityLabel="‹" onPress={() => setMonth(shiftMonth(month, -1))} style={{ padding: 10 }}>
            <ChevronLeft size={22} color={c.muted} />
          </Pressable>
          <Pressable
            onPress={() => {
              setMonth(monthKey());
              setSelected(today);
            }}
            style={{ paddingHorizontal: 8, paddingVertical: 10 }}
          >
            <Text style={{ color: c.ink }}>{t("common.today")}</Text>
          </Pressable>
          <Pressable accessibilityLabel="›" onPress={() => setMonth(shiftMonth(month, 1))} style={{ padding: 10 }}>
            <ChevronRight size={22} color={c.muted} />
          </Pressable>
        </View>
      </View>

      <View style={{ flexDirection: "row", marginBottom: 6 }}>
        {weekdayNames(locale).map((w) => (
          <Text key={w} variant="small" style={{ flex: 1, textAlign: "center", textTransform: "capitalize" }}>
            {w}
          </Text>
        ))}
      </View>
      <View style={{ borderTopWidth: 1, borderLeftWidth: 1, borderColor: c.rule }}>
        {monthGrid(month).map((week, i) => (
          <View key={i} style={{ flexDirection: "row" }}>
            {week.map((cell) => {
              const d = byDate.get(cell.date);
              const isSel = cell.date === selected;
              const future = cell.date > today;
              return (
                <Pressable
                  key={cell.date}
                  disabled={future}
                  accessibilityLabel={`${formatDate(cell.date, locale)}${d ? `, ${t("calendar.entriesCount", { n: d.count })}` : ""}`}
                  accessibilityState={{ selected: isSel }}
                  onPress={() => {
                    setSelected(cell.date);
                    if (!cell.inMonth) setMonth(cell.date.slice(0, 7));
                  }}
                  style={{
                    flex: 1,
                    aspectRatio: 0.9,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRightWidth: 1,
                    borderBottomWidth: 1,
                    borderColor: c.rule,
                    backgroundColor: d?.avgMood != null ? `${moodColor(d.avgMood)}2e` : "transparent",
                    opacity: cell.inMonth ? 1 : 0.35,
                  }}
                >
                  {isSel && <View style={{ position: "absolute", inset: 0, borderWidth: 2, borderColor: c.pen }} pointerEvents="none" />}
                  <Text style={{ fontFamily: cell.date === today ? fonts.uiSemi : fonts.ui, color: future ? c.muted : cell.date === today ? c.pen : c.ink, fontSize: 14 }}>
                    {Number(cell.date.slice(8))}
                  </Text>
                  {d &&
                    (d.avgMood != null ? (
                      <Text style={{ fontSize: 16 }}>{moodEmoji(d.avgMood)}</Text>
                    ) : (
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.pen, marginTop: 4 }} />
                    ))}
                  {d && d.count > 1 && (
                    <View style={{ position: "absolute", top: 2, right: 2, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: c.ink, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 }}>
                      <Text style={{ color: c.paper, fontSize: 10, fontFamily: fonts.uiSemi }}>{d.count}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      {cal.isPending && <ActivityIndicator color={c.pen} style={{ marginTop: 12 }} />}

      {selected && (
        <View style={{ marginTop: 28 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: c.ruleStrong }}>
            <Text style={{ fontFamily: fonts.bookSemi, fontSize: 18, color: c.ink, flex: 1, textTransform: "capitalize" }}>{formatDate(selected, locale)}</Text>
            {selected <= today && (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/entry/[id]", params: { id: "new", date: selected } })}
                style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 6 }}
              >
                <PenLine size={16} color={c.pen} />
                <Text style={{ color: c.pen, fontFamily: fonts.uiMedium }}>{t("calendar.write")}</Text>
              </Pressable>
            )}
          </View>
          {day.isPending ? (
            <ActivityIndicator color={c.pen} style={{ marginTop: 16 }} />
          ) : day.data?.length ? (
            day.data.map((e) => <EntryRow key={e.id} e={e} />)
          ) : (
            <Text variant="muted" style={{ paddingVertical: 16 }}>{t("calendar.noEntries")}</Text>
          )}
        </View>
      )}
    </ScrollView>
  );
}
