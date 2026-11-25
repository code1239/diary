import { entryListQuerySchema } from "@diary/shared";
import type { Metadata } from "next";
import { EntryList } from "@/components/entry-list";
import { listEntries, listTags } from "@/lib/entries";
import { getT } from "@/lib/i18n";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Girdiler" };

export default async function EntriesPage({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const sp = await searchParams;
  const parsed = entryListQuerySchema.safeParse({ ...sp, cursor: undefined });
  const q = parsed.success ? parsed.data : entryListQuerySchema.parse({});
  const [page, tags, t] = await Promise.all([listEntries(user.id, q), listTags(user.id), getT()]);
  const filtered = Boolean(q.q || q.tags.length || q.from || q.to || q.moodMin || q.moodMax);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="sr-only">{t("nav.entries")}</h1>
      <EntryList
        key={JSON.stringify(q)}
        initial={page}
        query={q}
        allTags={tags.map((x) => x.name)}
        filtered={filtered}
      />
    </div>
  );
}
