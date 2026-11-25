import { EntryEditor } from "@/components/entry-editor";
import { listTags } from "@/lib/entries";
import { requireUser } from "@/lib/session";

export default async function NewEntryPage({ searchParams }: PageProps<"/entries/new">) {
  const user = await requireUser();
  const { date } = await searchParams;
  const tags = await listTags(user.id);
  return (
    <EntryEditor
      entry={null}
      defaultDate={typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined}
      allTags={tags.map((t) => t.name)}
    />
  );
}
