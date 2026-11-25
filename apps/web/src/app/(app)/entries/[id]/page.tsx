import { notFound } from "next/navigation";
import { EntryEditor } from "@/components/entry-editor";
import { ApiError } from "@/lib/api";
import { getEntry, listTags } from "@/lib/entries";
import { requireUser } from "@/lib/session";

export default async function EntryPage({ params }: PageProps<"/entries/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const entry = await getEntry(user.id, id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  });
  if (!entry || entry.deletedAt) notFound();
  const tags = await listTags(user.id);
  return <EntryEditor key={entry.id} entry={entry} allTags={tags.map((t) => t.name)} />;
}
