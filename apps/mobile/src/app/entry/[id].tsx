import { EMPTY_DOC, formatDate, moodEmoji, normalizeTag, todayISO, type Entry } from "@diary/shared";
import { EditorKeyboardAvoidingView } from "@10play/tentap-editor";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { ChevronDown, ChevronUp, Trash2, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, TextInput, View } from "react-native";
import { DateField } from "@/components/date-field";
import { MoodPicker } from "@/components/mood";
import { EditorToolbar, RichEditor, useRichEditor } from "@/components/rich-editor";
import { TagChip } from "@/components/tag";
import { Button, Loading, Text } from "@/components/ui";
import { api, errCode } from "@/lib/api";
import { Autosaver, type EntryFields, type SaveStatus } from "@/lib/autosave";
import { clearDraft, loadDraft } from "@/lib/drafts";
import { useEntry, useInvalidateEntries, useTags } from "@/lib/queries";
import { fonts, LINE } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

const MARGIN = 52;

export default function EntryScreen() {
  const { id, date } = useLocalSearchParams<{ id: string; date?: string }>();
  const isNew = id === "new";
  const existing = useEntry(isNew ? null : id);
  const [draft, setDraft] = useState<{ fields: EntryFields; restored: boolean } | null>(null);

  // A new entry starts from the saved local draft if there is one.
  useEffect(() => {
    if (!isNew) return;
    const today = todayISO();
    loadDraft().then((d) =>
      setDraft(
        d
          ? { fields: { title: d.title, content: d.content, mood: d.mood, entryDate: d.entryDate, tags: d.tags }, restored: true }
          : {
              fields: { title: "", content: EMPTY_DOC, mood: null, entryDate: date && date <= today ? date : today, tags: [] },
              restored: false,
            },
      ),
    );
  }, [isNew, date]);

  if (isNew) return draft ? <Editor initial={draft.fields} entry={null} restored={draft.restored} /> : <Loading />;
  if (existing.isPending) return <Loading />;
  if (!existing.data) return <NotFound />;
  return <Editor key={existing.data.id} entry={existing.data} initial={existing.data} restored={false} />;
}

function NotFound() {
  const { t } = useI18n();
  return (
    <View style={{ flex: 1, padding: 24, gap: 12 }}>
      <Text variant="heading">{t("errors.not_found")}</Text>
      <Button variant="outline" title={t("common.back")} onPress={() => router.back()} />
    </View>
  );
}

function Editor({ entry, initial, restored }: { entry: Entry | null; initial: EntryFields; restored: boolean }) {
  const { c } = useColors();
  const { t, locale, err } = useI18n();
  const invalidate = useInvalidateEntries();
  const tags = useTags();
  const [fields, setFields] = useState<EntryFields>(initial);
  const [status, setStatus] = useState<SaveStatus>(restored ? "dirty" : "idle");
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [metaOpen, setMetaOpen] = useState(!entry);
  const [saver] = useState(
    () =>
      new Autosaver(entry?.id ?? null, initial, {
        status: setStatus,
        error: setErrorCode,
        saved: () => invalidate(),
      }),
  );

  const update = (patch: Partial<EntryFields>) => {
    setFields((prev) => {
      const next = { ...prev, ...patch };
      saver.change(next);
      return next;
    });
  };

  const editor = useRichEditor(initial.content, (content) => update({ content }), t("entry.bodyPlaceholder"));

  // A restored draft goes to the server straight away.
  useEffect(() => {
    if (restored) saver.change(initial);
  }, [restored, saver, initial]);

  // Save before leaving the screen; the request finishes after unmount.
  useEffect(
    () => () => {
      if (saver.pending) void saver.save();
    },
    [saver],
  );

  function confirmDelete() {
    Alert.alert(t("common.confirm"), t("entry.deleteConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: async () => {
          await saver.settle();
          if (!saver.id) {
            await clearDraft();
            return router.back();
          }
          try {
            await api(`/entries/${saver.id}`, { method: "DELETE" });
            invalidate();
            router.back();
          } catch (e) {
            setErrorCode(errCode(e));
          }
        },
      },
    ]);
  }

  const statusText =
    status === "saving" ? t("common.saving") : status === "saved" ? t("common.saved") : status === "error" ? t("common.saveFailed") : "";

  return (
    <EditorKeyboardAvoidingView style={{ flex: 1, backgroundColor: c.paper }}>
      <Stack.Screen
        options={{
          title: "",
          headerRight: () => (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Text variant="small" style={{ color: status === "error" ? c.danger : c.muted }} accessibilityLiveRegion="polite">
                {statusText}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t("common.delete")} onPress={confirmDelete} hitSlop={8}>
                <Trash2 size={20} color={c.danger} />
              </Pressable>
            </View>
          ),
        }}
      />

      {restored && status !== "saved" && (
        <Text variant="small" style={{ paddingHorizontal: 16, paddingBottom: 6 }}>{t("entry.draftRestored")}</Text>
      )}
      {errorCode && (
        <Pressable onPress={() => void saver.save()} style={{ paddingHorizontal: 16, paddingBottom: 6 }}>
          <Text variant="error">
            {err(errorCode)} {t("common.retry")}
          </Text>
        </Pressable>
      )}

      {/* Meta strip: date, mood, tags. Collapsed to one line while writing. */}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: metaOpen }}
        onPress={() => setMetaOpen(!metaOpen)}
        style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: metaOpen ? 0 : 1, borderColor: c.rule }}
      >
        <Text style={{ fontFamily: fonts.uiMedium, color: c.ink, textTransform: "capitalize" }}>
          {formatDate(fields.entryDate, locale, { day: "numeric", month: "long", weekday: "short" })}
        </Text>
        {fields.mood != null && <Text>{moodEmoji(fields.mood)} {fields.mood}</Text>}
        <Text variant="small" numberOfLines={1} style={{ flex: 1 }}>
          {fields.tags.map((x) => `#${x}`).join(" ")}
        </Text>
        {metaOpen ? <ChevronUp size={18} color={c.muted} /> : <ChevronDown size={18} color={c.muted} />}
      </Pressable>
      {metaOpen && (
        <ScrollView style={{ maxHeight: 280, flexGrow: 0, borderBottomWidth: 1, borderColor: c.rule }} contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 14 }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 6 }}>
            <Text variant="label">{t("entry.date")}</Text>
            <DateField value={fields.entryDate} onChange={(v) => v && update({ entryDate: v })} />
          </View>
          <View style={{ gap: 6 }}>
            <Text variant="label">
              {t("entry.mood")} <Text variant="small">({t("common.optional")})</Text>
            </Text>
            <MoodPicker value={fields.mood} onChange={(mood) => update({ mood })} />
          </View>
          <TagEditor value={fields.tags} onChange={(v) => update({ tags: v })} suggestions={tags.data?.map((x) => x.name) ?? []} />
        </ScrollView>
      )}

      {/* The ruled page */}
      <View style={{ flex: 1, backgroundColor: c.sheet }}>
        <View style={{ position: "absolute", left: MARGIN, top: 0, bottom: 0, width: 2, backgroundColor: c.margin, zIndex: 1 }} pointerEvents="none" />
        <View style={{ flexDirection: "row", height: LINE * 2, alignItems: "flex-end", borderBottomWidth: 1, borderBottomColor: c.rule }}>
          <Text style={{ width: MARGIN - 6, textAlign: "right", fontFamily: fonts.bookSemi, fontSize: 22, color: c.margin, lineHeight: LINE }}>
            {Number(fields.entryDate.slice(8, 10))}
          </Text>
          <TextInput
            value={fields.title}
            onChangeText={(title) => update({ title })}
            placeholder={t("entry.titlePlaceholder")}
            placeholderTextColor={c.muted}
            accessibilityLabel={t("entry.titlePlaceholder")}
            maxLength={200}
            onFocus={() => setMetaOpen(false)}
            style={{ flex: 1, marginLeft: 22, paddingVertical: 0, height: LINE, fontFamily: fonts.bookSemi, fontSize: 22, color: c.ink }}
          />
        </View>
        <View style={{ flex: 1, paddingLeft: MARGIN - 14 }}>
          <RichEditor editor={editor} />
        </View>
      </View>
      <EditorToolbar editor={editor} />
    </EditorKeyboardAvoidingView>
  );
}

function TagEditor({ value, onChange, suggestions }: { value: string[]; onChange: (v: string[]) => void; suggestions: string[] }) {
  const { c } = useColors();
  const { t } = useI18n();
  const [text, setText] = useState("");
  const add = (raw: string) => {
    const tag = normalizeTag(raw.replace(/^#/, ""));
    if (tag && tag.length <= 40 && !value.includes(tag) && value.length < 20) onChange([...value, tag]);
    setText("");
  };
  const matches = suggestions.filter((s) => !value.includes(s) && (!text || s.includes(normalizeTag(text)))).slice(0, 8);
  return (
    <View style={{ gap: 6 }}>
      <Text variant="label">{t("entry.tags")}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center", padding: 8, minHeight: 46, borderRadius: 8, borderWidth: 1, borderColor: c.ruleStrong, backgroundColor: c.sheet }}>
        {value.map((tag) => (
          <TagChip key={tag} name={tag} onPress={() => onChange(value.filter((x) => x !== tag))}>
            <X size={12} color={c.muted} />
          </TagChip>
        ))}
        <TextInput
          value={text}
          onChangeText={(v) => (v.endsWith(",") || v.endsWith(" ") ? add(v.slice(0, -1)) : setText(v))}
          onSubmitEditing={() => add(text)}
          submitBehavior="submit"
          placeholder={value.length ? "" : t("entry.addTag")}
          placeholderTextColor={c.muted}
          autoCapitalize="none"
          accessibilityLabel={t("entry.addTag")}
          style={{ flex: 1, minWidth: 100, paddingVertical: 4, color: c.text, fontFamily: fonts.ui, fontSize: 15 }}
        />
      </View>
      {matches.length > 0 && (
        <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {matches.map((s) => (
            <TagChip key={s} name={s} onPress={() => add(s)} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}
