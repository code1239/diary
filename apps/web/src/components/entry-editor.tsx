"use client";

import {
  EMPTY_DOC,
  errorMessage,
  formatDate,
  normalizeTag,
  todayISO,
  type Entry,
  type RichTextDoc,
} from "@diary/shared";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Heading3, Italic, List, ListOrdered, Redo2, Strikethrough, Trash2, Undo2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Autosaver, type EntryFields, type SaveStatus } from "@/lib/autosave";
import { api, errCode } from "@/lib/client-api";
import { MoodPicker } from "./mood";
import { useI18n } from "./providers";
import { TagChip } from "./tag";
import { useToast } from "./toast";
import { Button, cx } from "./ui";

export function EntryEditor({ entry, defaultDate, allTags }: { entry: Entry | null; defaultDate?: string; allTags: string[] }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const today = todayISO();

  const [fields, setFields] = useState<EntryFields>(() => ({
    title: entry?.title ?? "",
    content: entry?.content ?? EMPTY_DOC,
    mood: entry?.mood ?? null,
    entryDate: entry?.entryDate ?? (defaultDate && defaultDate <= today ? defaultDate : today),
    tags: entry?.tags ?? [],
  }));
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [saver] = useState(
    () =>
      new Autosaver(entry?.id ?? null, fields, {
        status: setStatus,
        error: setErrorCode,
        // Swap the URL without remounting the editor (keeps focus and cursor).
        created: (id) => window.history.replaceState(null, "", `/entries/${id}`),
      }),
  );
  const error = errorCode ? errorMessage(t, errorCode) : "";

  const update = (patch: Partial<EntryFields>) => {
    const next = { ...fields, ...patch };
    setFields(next);
    saver.change(next);
  };

  // Flush on tab hide, tab close and client-side navigation away.
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && saver.flush();
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saver.pending) {
        saver.flush();
        e.preventDefault();
      }
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onBeforeUnload);
      saver.flush();
    };
  }, [saver]);

  // TipTap keeps the first onUpdate it was given; route it through a ref to reach current state.
  const onContent = useRef((content: RichTextDoc) => update({ content }));
  useEffect(() => {
    onContent.current = (content) => update({ content });
  });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: false, codeBlock: false, code: false }),
      Placeholder.configure({ placeholder: t("entry.bodyPlaceholder") }),
    ],
    content: fields.content,
    editorProps: { attributes: { class: "prose-entry", "aria-label": t("entry.bodyPlaceholder") } },
    onUpdate: ({ editor }) => onContent.current(editor.getJSON() as RichTextDoc),
  });

  async function remove() {
    await saver.settle();
    const id = saver.id;
    if (!id) return router.push("/");
    try {
      await api(`/entries/${id}`, { method: "DELETE" });
      toast(t("entry.movedToTrash"), {
        label: t("entry.undo"),
        run: () => api(`/entries/${id}/restore`, { method: "POST" }).then(() => router.push(`/entries/${id}`)),
      });
      router.push("/");
      router.refresh();
    } catch (e) {
      setErrorCode(errCode(e));
    }
  }

  const statusText =
    status === "saving" ? t("common.saving") : status === "saved" ? t("common.saved") : status === "error" ? t("common.saveFailed") : "";

  return (
    <div className="mx-auto max-w-4xl">
      {/* Meta: date, mood, tags */}
      <div className="mb-4 flex flex-wrap items-start gap-x-8 gap-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">{t("entry.date")}</span>
          <input
            type="date"
            value={fields.entryDate}
            max={today}
            required
            onChange={(e) => e.target.value && e.target.value <= today && update({ entryDate: e.target.value })}
            className="h-10 rounded-md border border-rule-strong bg-sheet px-3 text-sm text-text"
          />
        </label>
        <div className="min-w-0 flex-1 basis-72">
          <span className="mb-1.5 block text-sm font-medium text-ink">
            {t("entry.mood")} <span className="font-normal text-muted">({t("common.optional")})</span>
          </span>
          <MoodPicker value={fields.mood} onChange={(mood) => update({ mood })} />
        </div>
      </div>
      <TagInput value={fields.tags} onChange={(tags) => update({ tags })} suggestions={allTags} />

      {/* Toolbar */}
      <div className="no-print sticky top-14 z-10 mt-6 flex items-center justify-between gap-2 border-y border-rule bg-paper/95 py-1.5 backdrop-blur md:top-0">
        {editor ? <Toolbar editor={editor} /> : <div className="h-8" />}
        <div className="flex items-center gap-2">
          <span aria-live="polite" className={cx("text-xs", status === "error" ? "text-danger" : "text-muted")}>
            {statusText}
          </span>
          <Button variant="danger" className="h-8 px-2" onClick={remove} aria-label={t("common.delete")} title={t("common.delete")}>
            <Trash2 size={16} aria-hidden />
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}{" "}
          <button className="underline" onClick={() => void saver.save()}>
            {t("common.retry")}
          </button>
        </p>
      )}

      {/* The ruled page */}
      <article className="ruled relative mt-4 min-h-[70vh] rounded-sm pb-[calc(var(--line)*4)] pl-[calc(var(--margin-x)+1rem)] pr-5 pt-[calc(var(--line)*2)] shadow-[0_1px_0_var(--rule-strong),0_18px_40px_-28px_rgba(28,42,90,.35)] md:pr-12">
        <time
          dateTime={fields.entryDate}
          className="absolute left-0 top-[calc(var(--line)*2)] w-[var(--margin-x)] pr-2 text-right font-serif italic leading-[var(--line)] text-margin"
        >
          <span className="block text-[1.5rem] font-semibold not-italic">{Number(fields.entryDate.slice(8, 10))}</span>
          <span className="hidden text-sm capitalize md:block">
            {formatDate(fields.entryDate, locale, { month: "short", year: "numeric" })}
          </span>
        </time>
        <input
          value={fields.title}
          onChange={(e) => update({ title: e.target.value })}
          placeholder={t("entry.titlePlaceholder")}
          aria-label={t("entry.titlePlaceholder")}
          maxLength={200}
          className="block h-[var(--line)] w-full bg-transparent p-0 font-serif text-[1.5rem] font-semibold leading-[var(--line)] text-ink placeholder:text-muted/70 focus:outline-none"
        />
        <EditorContent editor={editor} />
      </article>
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const { t } = useI18n();
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      ({
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            strike: e.isActive("strike"),
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            ul: e.isActive("bulletList"),
            ol: e.isActive("orderedList"),
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
          }),
  });
  const c = () => editor.chain().focus();
  const items = [
    { label: t("entry.format.bold"), icon: Bold, on: s.bold, run: () => c().toggleBold().run() },
    { label: t("entry.format.italic"), icon: Italic, on: s.italic, run: () => c().toggleItalic().run() },
    { label: t("entry.format.strike"), icon: Strikethrough, on: s.strike, run: () => c().toggleStrike().run() },
    { label: t("entry.format.h2"), icon: Heading2, on: s.h2, run: () => c().toggleHeading({ level: 2 }).run() },
    { label: t("entry.format.h3"), icon: Heading3, on: s.h3, run: () => c().toggleHeading({ level: 3 }).run() },
    { label: t("entry.format.bulletList"), icon: List, on: s.ul, run: () => c().toggleBulletList().run() },
    { label: t("entry.format.orderedList"), icon: ListOrdered, on: s.ol, run: () => c().toggleOrderedList().run() },
  ];
  return (
    <div role="toolbar" aria-label="Format" className="flex flex-wrap items-center gap-0.5">
      {items.map((i) => (
        <button
          key={i.label}
          type="button"
          title={i.label}
          aria-label={i.label}
          aria-pressed={i.on}
          onClick={i.run}
          className={cx("rounded p-1.5", i.on ? "bg-pen-soft text-pen" : "text-muted hover:text-ink")}
        >
          <i.icon size={17} aria-hidden />
        </button>
      ))}
      <span className="mx-1 h-5 w-px bg-rule" aria-hidden />
      <button type="button" title={t("entry.format.undo")} aria-label={t("entry.format.undo")} disabled={!s.canUndo} onClick={() => c().undo().run()} className="rounded p-1.5 text-muted hover:text-ink disabled:opacity-40">
        <Undo2 size={17} aria-hidden />
      </button>
      <button type="button" title={t("entry.format.redo")} aria-label={t("entry.format.redo")} disabled={!s.canRedo} onClick={() => c().redo().run()} className="rounded p-1.5 text-muted hover:text-ink disabled:opacity-40">
        <Redo2 size={17} aria-hidden />
      </button>
    </div>
  );
}

function TagInput({ value, onChange, suggestions }: { value: string[]; onChange: (v: string[]) => void; suggestions: string[] }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const add = (raw: string) => {
    const tag = normalizeTag(raw.replace(/^#/, ""));
    if (tag && tag.length <= 40 && !value.includes(tag) && value.length < 20) onChange([...value, tag]);
    setText("");
  };
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-ink">{t("entry.tags")}</span>
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-rule-strong bg-sheet px-2 py-1.5 focus-within:border-pen">
        {value.map((tag) => (
          <TagChip key={tag} name={tag}>
            <button type="button" aria-label={`${t("common.delete")} #${tag}`} onClick={() => onChange(value.filter((x) => x !== tag))} className="-mr-1 rounded-full opacity-70 hover:opacity-100">
              <X size={12} aria-hidden />
            </button>
          </TagChip>
        ))}
        <input
          list="tag-suggestions"
          value={text}
          onChange={(e) => {
            const v = e.target.value;
            if (v.endsWith(",")) add(v.slice(0, -1));
            else setText(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(text);
            } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={() => text && add(text)}
          placeholder={value.length ? "" : t("entry.addTag")}
          aria-label={t("entry.addTag")}
          className="min-w-24 flex-1 bg-transparent text-sm text-text placeholder:text-muted focus:outline-none"
        />
        <datalist id="tag-suggestions">
          {suggestions.filter((s) => !value.includes(s)).map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>
    </div>
  );
}
