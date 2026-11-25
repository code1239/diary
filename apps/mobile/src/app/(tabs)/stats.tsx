import { addDays, formatDate, moodEmoji, todayISO, type StatsResponse } from "@diary/shared";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Line, Polyline, Text as SvgText } from "react-native-svg";
import { Button, Text } from "@/components/ui";
import { errCode } from "@/lib/api";
import { useStats } from "@/lib/queries";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

const RANGES = [30, 90, 365] as const;

export default function StatsScreen() {
  const { c } = useColors();
  const { t, locale, err } = useI18n();
  const [range, setRange] = useState<(typeof RANGES)[number]>(30);
  const q = useStats(range);
  const nf = new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US");
  const d = q.data;

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} colors={[c.pen]} />}
    >
      {q.isPending && <ActivityIndicator color={c.pen} style={{ marginTop: 40 }} />}
      {q.isError && (
        <View style={{ gap: 12, marginTop: 24 }}>
          <Text variant="error">{err(errCode(q.error))}</Text>
          <Button variant="outline" title={t("common.retry")} onPress={() => q.refetch()} />
        </View>
      )}
      {d && (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", borderTopWidth: 1, borderTopColor: c.ruleStrong }}>
            {[
              [t("stats.currentStreak"), t("stats.days", { n: d.currentStreak })],
              [t("stats.longestStreak"), t("stats.days", { n: d.longestStreak })],
              [t("stats.totalEntries"), nf.format(d.totalEntries)],
              [t("stats.totalWords"), nf.format(d.totalWords)],
              [t("stats.daysWritten"), nf.format(d.daysWritten)],
              [t("stats.averageMood"), d.averageMood == null ? "–" : `${moodEmoji(d.averageMood)} ${d.averageMood.toLocaleString(locale)}`],
            ].map(([label, value]) => (
              <View key={label} style={{ width: "50%", paddingVertical: 14, paddingRight: 8, borderBottomWidth: 1, borderBottomColor: c.rule }}>
                <Text variant="muted">{label}</Text>
                <Text style={{ fontFamily: fonts.bookSemi, fontSize: 22, color: c.ink, marginTop: 2 }}>{value}</Text>
              </View>
            ))}
          </View>

          <View style={{ marginTop: 32, gap: 12 }}>
            <Text variant="heading">{t("stats.moodOverTime")}</Text>
            <View accessibilityRole="radiogroup" style={{ flexDirection: "row", alignSelf: "flex-start", borderWidth: 1, borderColor: c.rule, borderRadius: 8, padding: 2 }}>
              {RANGES.map((r) => (
                <Pressable
                  key={r}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: range === r }}
                  onPress={() => setRange(r)}
                  style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6, backgroundColor: range === r ? c.penSoft : "transparent" }}
                >
                  <Text style={{ color: range === r ? c.pen : c.muted, fontFamily: range === r ? fonts.uiMedium : fonts.ui }}>
                    {t(r === 30 ? "stats.range30" : r === 90 ? "stats.range90" : "stats.range365")}
                  </Text>
                </Pressable>
              ))}
            </View>
            {d.moodSeries.length ? (
              <MoodLine series={d.moodSeries} range={range} />
            ) : (
              <Text variant="muted" style={{ paddingVertical: 24, textAlign: "center" }}>{t("stats.noMoodData")}</Text>
            )}
          </View>

          <View style={{ marginTop: 32, gap: 12 }}>
            <Text variant="heading">{t("stats.moodDistribution")}</Text>
            <MoodBars dist={d.moodDistribution} />
          </View>
        </>
      )}
    </ScrollView>
  );
}

/** Single series: no legend, the heading names it. Tap a point for its value. */
function MoodLine({ series, range }: { series: StatsResponse["moodSeries"]; range: number }) {
  const { c } = useColors();
  const { locale } = useI18n();
  const { width } = useWindowDimensions();
  const [sel, setSel] = useState<number | null>(null);
  const W = width - 32, H = 200, L = 26, R = 8, T = 10, B = 24;
  const end = todayISO();
  const start = addDays(end, -(range - 1));
  const idx = (s: string) => Math.round((Date.parse(s) - Date.parse(start)) / 86400000);
  const x = (s: string) => L + (idx(s) / Math.max(1, range - 1)) * (W - L - R);
  const y = (v: number) => T + ((10 - v) / 9) * (H - T - B);
  const segs: (typeof series)[] = [];
  series.forEach((p, i) => {
    if (i === 0 || idx(p.date) - idx(series[i - 1].date) > 1) segs.push([]);
    segs.at(-1)!.push(p);
  });
  const ticks = [0, 0.5, 1].map((f) => addDays(start, Math.round(f * (range - 1))));
  const short = (s: string) => formatDate(s, locale, range > 90 ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" });
  const p = sel != null ? series[sel] : null;

  return (
    <View>
      <Svg
        width={W}
        height={H}
        onPress={(e) => {
          const px = e.nativeEvent.locationX;
          let best = 0;
          series.forEach((s, i) => Math.abs(x(s.date) - px) < Math.abs(x(series[best].date) - px) && (best = i));
          setSel(best);
        }}
      >
        {[1, 4, 7, 10].map((v) => (
          <Line key={v} x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={c.rule} strokeWidth={1} />
        ))}
        {[1, 4, 7, 10].map((v) => (
          <SvgText key={`l${v}`} x={L - 6} y={y(v) + 4} fontSize={10} fill={c.muted} textAnchor="end">
            {v}
          </SvgText>
        ))}
        {ticks.map((s, i) => (
          <SvgText key={s} x={x(s)} y={H - 6} fontSize={10} fill={c.muted} textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"}>
            {short(s)}
          </SvgText>
        ))}
        {p && <Line x1={x(p.date)} x2={x(p.date)} y1={T} y2={H - B} stroke={c.ruleStrong} strokeWidth={1} />}
        {segs.map((s, i) =>
          s.length > 1 ? (
            <Polyline key={i} points={s.map((q) => `${x(q.date)},${y(q.avgMood)}`).join(" ")} fill="none" stroke={c.pen} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ) : null,
        )}
        {series.map((q, i) => (
          <Circle key={q.date} cx={x(q.date)} cy={y(q.avgMood)} r={sel === i ? 5 : range > 90 ? 2.5 : 4} fill={c.pen} stroke={c.paper} strokeWidth={2} />
        ))}
      </Svg>
      <Text variant="small" style={{ minHeight: 18 }}>
        {p ? `${formatDate(p.date, locale, { day: "numeric", month: "long" })}: ${moodEmoji(p.avgMood)} ${p.avgMood.toLocaleString(locale)} / 10` : " "}
      </Text>
    </View>
  );
}

function MoodBars({ dist }: { dist: StatsResponse["moodDistribution"] }) {
  const { c } = useColors();
  const max = Math.max(1, ...dist.map((d) => d.count));
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", height: 160, gap: 6, borderBottomWidth: 1, borderBottomColor: c.ruleStrong }}>
        {dist.map((d) => (
          <View key={d.mood} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" }} accessibilityLabel={`${d.mood}/10: ${d.count}`}>
            {d.count > 0 && <Text variant="small">{d.count}</Text>}
            <View style={{ width: "100%", height: `${(d.count / max) * 82}%`, minHeight: d.count ? 4 : 0, backgroundColor: c.pen, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
        {dist.map((d) => (
          <View key={d.mood} style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 14 }}>{moodEmoji(d.mood)}</Text>
            <Text variant="small">{d.mood}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
