import { json, route } from "@/lib/api";
import { restoreEntry } from "@/lib/entries";

export const POST = route<{ id: string }>(async (_req, user, { id }) => json({ entry: await restoreEntry(user.id, id) }));
