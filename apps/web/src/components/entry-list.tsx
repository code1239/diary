"use client";

import {
  errorMessage,
  formatDate,
  formatMonth,
  type EntryListResponse,
  type EntrySummary,
  MOOD_SCORES,
} from "@diary/shared";
import { Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errCode } from "@/lib/client-api";
import { MoodBadge } from "./mood";
import { useI18n } from "./providers";
import { TagChip } from "./tag";
import { Button, cx, ErrorText, Input } from "./ui";

type Q = { q?: string; tags: string[]; from?: string; to?: string; moodMin?: number; moodMax?: number; limit: number };

function toParams(q: Partial<Q>) {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  if (q.tags?.length) p.set("tags", q.tags.join(","));
  if (q.from) p.set("from", q.from);
  if (q.to) p.set("to", q.to);
  if (q.moodMin) p.set("moodMin", String(q.moodMin));
  if (q.moodMax) p.set("moodMax", String(q.moodMax));
  return p;
}

export function EntryList({
  initial,
  query,
  allTags,
  filtered,
}: {
  initial: EntryListResponse;
  query: Q;
  allTags: string[];
  filtered: boolean;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [entries, setEntries] = useState(initial.entries);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(Boolean(query.tags.length || query.from || query.to || query.moodMin || query.moodMax));
  const [draft, setDraft] = useState<Q>(query);

  const apply = (next: Q) => router.push(`/?${toParams(next)}`);

  async function loadMore() {
    if (!cursor) return;
    setLoading(true);
    try {
      const p = toParams(query);
      p.set("cursor", cursor);
      const res = await api<EntryListResponse>(`/entries?${p}`);
      setEntries((e) => [...e, ...res.entries]);
      setCursor(res.nextCursor);
    } catch (e) {
      setError(errorMessage(t, errCode(e)));
    } finally {
      setLoading(false);
    }
  }

  // Group by month for the ruled list.
  const groups: { month: string; items: EntrySummary[] }[] = [];
  for (const e of entries) {
    const m = e.entryDate.slice(0, 7);
    if (groups.at(-1)?.month !== m) groups.push({ month: m, items: [] });
    groups.at(-1)!.items.push(e);
  }

  return (
    <>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          apply(draft);
        }}
        className="mb-8"
      >
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <Input
              type="search"
              value={draft.q ?? ""}
              onChange={(e) => setDraft({ ...draft, q: e.target.value })}
              placeholder={t("common.search")}
              aria-label={t("filters.text")}
              className="pl-9"
            />
          </div>
          <Button
            type="button"
            variant="quiet"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className={cx("border border-rule", open && "bg-pen-soft")}
          >
            <SlidersHorizontal size={16} aria-hidden />
            <span className="hidden sm:inline">{t("filters.title")}</span>
          </Button>
        </div>

        {open && (
          <div className="mt-3 space-y-5 rounded-md border border-rule bg-sheet p-4">
            {allTags.length > 0 && (
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-ink">{t("filters.tags")}</legend>
                <div className="flex flex-wrap gap-1.5">
                  {allTags.map((tag) => {
                    const on = draft.tags.includes(tag);
                    return (
                      <TagChip
                        key={tag}
                        name={tag}
                        pressed={on}
                        onClick={() =>
                          setDraft({ ...draft, tags: on ? draft.tags.filter((x) => x !== tag) : [...draft.tags, tag] })
                        }
                      />
                    );
                  })}
                </div>
              </fieldset>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-ink">{t("filters.dateRange")}</legend>
                <div className="flex items-center gap-2">
                  <Input type="date" aria-label={t("filters.from")} value={draft.from ?? ""} onChange={(e) => setDraft({ ...draft, from: e.target.value || undefined })} />
                  <span className="text-muted">–</span>
                  <Input type="date" aria-label={t("filters.to")} value={draft.to ?? ""} onChange={(e) => setDraft({ ...draft, to: e.target.value || undefined })} />
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-ink">{t("filters.moodRange")}</legend>
                <div className="flex items-center gap-2">
                  <MoodSelect label={t("filters.from")} value={draft.moodMin} onChange={(v) => setDraft({ ...draft, moodMin: v })} any={t("filters.any")} />
                  <span className="text-muted">–</span>
                  <MoodSelect label={t("filters.to")} value={draft.moodMax} onChange={(v) => setDraft({ ...draft, moodMax: v })} any={t("filters.any")} />
                </div>
              </fieldset>
            </div>
            <div className="flex gap-2">
              <Button type="submit">{t("common.apply")}</Button>
              {filtered && (
                <Button type="button" variant="quiet" onClick={() => router.push("/")}>
                  <X size={16} aria-hidden /> {t("filters.reset")}
                </Button>
              )}
            </div>
          </div>
        )}
      </form>

      {entries.length === 0 ? (
        <div className="border-t border-rule py-16">
          <p className="font-serif text-2xl text-ink">{filtered ? t("entry.noResults") : t("entry.empty")}</p>
          {!filtered && <p className="mt-2 text-muted">{t("entry.emptyHint")}</p>}
          {filtered ? (
            <Button variant="quiet" className="mt-6 -ml-4" onClick={() => router.push("/")}>
              {t("filters.reset")}
            </Button>
          ) : (
            <Link href="/entries/new" className="mt-6 inline-flex h-10 items-center rounded-md bg-pen px-4 text-sm font-medium text-white dark:text-paper">
              {t("nav.newEntry")}
            </Link>
          )}
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.month} className="mb-10">
            <h2 className="mb-1 font-serif text-xl font-semibold capitalize text-ink">{formatMonth(g.month, locale)}</h2>
            <ul className="border-t border-rule-strong">
              {g.items.map((e) => (
                <EntryRow key={e.id} e={e} />
              ))}
            </ul>
          </section>
        ))
      )}
      <ErrorText>{error}</ErrorText>
      {cursor && (
        <Button variant="quiet" className="w-full border border-rule" disabled={loading} onClick={loadMore}>
          {loading ? t("common.loading") : locale === "tr" ? "Daha eski girdiler" : "Older entries"}
        </Button>
      )}
    </>
  );
}

export function EntryRow({ e, href }: { e: EntrySummary; href?: string }) {
  const { t, locale } = useI18n();
  const day = Number(e.entryDate.slice(8, 10));
  const weekday = formatDate(e.entryDate, locale, { weekday: "short" });
  return (
    <li className="border-b border-rule">
      <Link href={href ?? `/entries/${e.id}`} className="group grid grid-cols-[3.25rem_1fr_auto] gap-4 py-4 hover:bg-sheet md:grid-cols-[4rem_1fr_auto]">
        <div className="text-center">
          <div className="font-serif text-2xl font-semibold leading-none text-ink tabular-nums">{day}</div>
          <div className="mt-1 text-xs capitalize text-muted">{weekday}</div>
        </div>
        <div className="min-w-0">
          <p className="truncate font-serif text-lg font-semibold text-ink group-hover:text-pen">
            {e.title || <span className="font-normal italic text-muted">{t("common.untitled")}</span>}
          </p>
          {e.excerpt && <p className="mt-0.5 line-clamp-2 text-sm text-text/85">{e.excerpt}</p>}
          {e.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {e.tags.map((tag) => (
                <TagChip key={tag} name={tag} />
              ))}
            </div>
          )}
        </div>
        <div className="pr-1 pt-0.5">
          <MoodBadge mood={e.mood} />
        </div>
      </Link>
    </li>
  );
}

function MoodSelect({ label, value, onChange, any }: { label: string; value?: number; onChange: (v?: number) => void; any: string }) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
      className="h-10 w-full rounded-md border border-rule-strong bg-sheet px-2 text-sm text-text"
    >
      <option value="">{any}</option>
      {MOOD_SCORES.map((m) => (
        <option key={m} value={m}>
          {m}
        </option>
      ))}
    </select>
  );
}
