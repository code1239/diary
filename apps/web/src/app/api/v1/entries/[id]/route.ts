import { entryUpdateSchema } from "@diary/shared";
import { body, json, route } from "@/lib/api";
import { deleteEntryForever, getEntry, trashEntry, updateEntry } from "@/lib/entries";

type P = { id: string };

export const GET = route<P>(async (_req, user, { id }) => json({ entry: await getEntry(user.id, id) }));

export const PATCH = route<P>(async (req, user, { id }) =>
  json({ entry: await updateEntry(user.id, id, await body(req, entryUpdateSchema)) }),
);

/** Moves to the trash; `?permanent=1` deletes an already-trashed entry for good. */
export const DELETE = route<P>(async (req, user, { id }) => {
  if (new URL(req.url).searchParams.get("permanent") === "1") await deleteEntryForever(user.id, id);
  else await trashEntry(user.id, id);
  return json({ ok: true });
});
