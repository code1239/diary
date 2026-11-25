import { formatMonth, MOOD_SCORES, type EntrySummary } from "@diary/shared";
import { router } from "expo-router";
import { PenLine, Search, SlidersHorizontal, X } from "lucide-react-native";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, SectionList, View } from "react-native";
import { DateField } from "@/components/date-field";
import { EntryRow } from "@/components/entry-row";
import { TagChip } from "@/components/tag";
import { Button, Centered, Input, Text } from "@/components/ui";
import { errCode } from "@/lib/api";
import { useEntries, useTags, type ListFilters } from "@/lib/queries";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

const EMPTY: ListFilters = { tags: [] };

export default function EntriesScreen() {
  const { c } = useColors();
  const { t, locale, err } = useI18n();
  const [filters, setFilters] = useState<ListFilters>(EMPTY);
  const [draft, setDraft] = useState<ListFilters>(EMPTY);
  const [open, setOpen] = useState(false);
  const q = useEntries(filters);
  const tags = useTags();
  const filtered = Boolean(filters.q || filters.tags.length || filters.from || filters.to || filters.moodMin || filters.moodMax);

  const sections = useMemo(() => {
    const out: { title: string; data: EntrySummary[] }[] = [];
    for (const e of q.data?.pages.flatMap((p) => p.entries) ?? []) {
      const m = e.entryDate.slice(0, 7);
      if (out.at(-1)?.title !== m) out.push({ title: m, data: [] });
      out.at(-1)!.data.push(e);
    }
    return out;
  }, [q.data]);

  const apply = (f: ListFilters) => {
    setDraft(f);
    setFilters(f);
  };

  const header = (
    <View style={{ gap: 10, paddingBottom: 12 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1, justifyContent: "center" }}>
          <Search size={16} color={c.muted} style={{ position: "absolute", left: 12, zIndex: 1 }} />
          <Input
            value={draft.q ?? ""}
            onChangeText={(v) => setDraft({ ...draft, q: v })}
            onSubmitEditing={() => apply(draft)}
            placeholder={t("common.search")}
            accessibilityLabel={t("filters.text")}
            returnKeyType="search"
            style={{ paddingLeft: 36 }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("filters.title")}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={{ width: 46, alignItems: "center", justifyContent: "center", borderRadius: 8, borderWidth: 1, borderColor: c.rule, backgroundColor: open ? c.penSoft : "transparent" }}
        >
          <SlidersHorizontal size={18} color={open ? c.pen : c.ink} />
        </Pressable>
      </View>
      {open && (
        <View style={{ gap: 14, padding: 14, borderRadius: 8, borderWidth: 1, borderColor: c.rule, backgroundColor: c.sheet }}>
          {(tags.data?.length ?? 0) > 0 && (
            <View style={{ gap: 6 }}>
              <Text variant="label">{t("filters.tags")}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {tags.data!.map(({ name }) => {
                  const on = draft.tags.includes(name);
                  return (
                    <TagChip key={name} name={name} pressed={on} onPress={() => setDraft({ ...draft, tags: on ? draft.tags.filter((x) => x !== name) : [...draft.tags, name] })} />
                  );
                })}
              </View>
            </View>
          )}
          <View style={{ gap: 6 }}>
            <Text variant="label">{t("filters.dateRange")}</Text>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <DateField value={draft.from} placeholder={t("filters.from")} onChange={(v) => setDraft({ ...draft, from: v })} clearable />
              <Text variant="muted">–</Text>
              <DateField value={draft.to} placeholder={t("filters.to")} onChange={(v) => setDraft({ ...draft, to: v })} clearable />
            </View>
          </View>
          <View style={{ gap: 6 }}>
            <Text variant="label">{t("filters.moodRange")}</Text>
            <MoodRange min={draft.moodMin} max={draft.moodMax} onChange={(moodMin, moodMax) => setDraft({ ...draft, moodMin, moodMax })} />
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title={t("common.apply")} onPress={() => apply(draft)} style={{ flex: 1 }} />
            {filtered && <Button variant="outline" title={t("filters.reset")} onPress={() => apply(EMPTY)} icon={<X size={16} color={c.ink} />} />}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <SectionList
        sections={sections}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => <EntryRow e={item} />}
        renderSectionHeader={({ section }) => (
          <View style={{ backgroundColor: c.paper, paddingTop: 16, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: c.ruleStrong }}>
            <Text style={{ fontFamily: fonts.bookSemi, fontSize: 19, color: c.ink, textTransform: "capitalize" }}>{formatMonth(section.title, locale)}</Text>
          </View>
        )}
        ListHeaderComponent={header}
        stickySectionHeadersEnabled
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 110 }}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} colors={[c.pen]} />}
        ListFooterComponent={q.isFetchingNextPage ? <ActivityIndicator color={c.pen} style={{ marginTop: 16 }} /> : undefined}
        ListEmptyComponent={
          q.isPending ? (
            <ActivityIndicator color={c.pen} style={{ marginTop: 40 }} />
          ) : q.isError ? (
            <Centered>
              <Text variant="error">{err(errCode(q.error))}</Text>
              <Button variant="outline" title={t("common.retry")} onPress={() => q.refetch()} />
            </Centered>
          ) : (
            <View style={{ paddingVertical: 48, gap: 8, borderTopWidth: 1, borderTopColor: c.rule }}>
              <Text style={{ fontFamily: fonts.book, fontSize: 22, color: c.ink }}>{filtered ? t("entry.noResults") : t("entry.empty")}</Text>
              {!filtered && <Text variant="muted">{t("entry.emptyHint")}</Text>}
              {filtered && <Button variant="outline" title={t("filters.reset")} onPress={() => apply(EMPTY)} style={{ alignSelf: "flex-start", marginTop: 8 }} />}
            </View>
          )
        }
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("nav.newEntry")}
        onPress={() => router.push({ pathname: "/entry/[id]", params: { id: "new" } })}
        style={({ pressed }) => ({
          position: "absolute",
          right: 20,
          bottom: 20,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 18,
          height: 52,
          borderRadius: 26,
          backgroundColor: c.pen,
          opacity: pressed ? 0.85 : 1,
          elevation: 4,
        })}
      >
        <PenLine size={20} color={c.onPen} />
        <Text style={{ color: c.onPen, fontFamily: fonts.uiSemi }}>{t("nav.newEntry")}</Text>
      </Pressable>
    </View>
  );
}

function MoodRange({ min, max, onChange }: { min?: number; max?: number; onChange: (min?: number, max?: number) => void }) {
  const { c } = useColors();
  const inRange = (m: number) => (min ?? 1) <= m && m <= (max ?? 10) && (min !== undefined || max !== undefined);
  // Tap once to start the range, again to end it; a third tap starts over.
  const tap = (m: number) => {
    if (min === undefined || max !== undefined) onChange(m, undefined);
    else onChange(Math.min(min, m), Math.max(min, m));
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
      {MOOD_SCORES.map((m) => (
        <Pressable
          key={m}
          accessibilityRole="button"
          accessibilityLabel={`${m}/10`}
          accessibilityState={{ selected: inRange(m) }}
          onPress={() => tap(m)}
          style={{ width: 32, height: 32, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: inRange(m) ? c.penSoft : "transparent", borderWidth: 1, borderColor: inRange(m) ? c.pen : c.rule }}
        >
          <Text style={{ fontFamily: fonts.uiSemi, color: inRange(m) ? c.pen : c.muted, fontSize: 13 }}>{m}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
