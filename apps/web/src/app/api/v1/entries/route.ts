import { entryInputSchema, entryListQuerySchema } from "@diary/shared";
import { body, json, query, route } from "@/lib/api";
import { createEntry, listEntries } from "@/lib/entries";

export const GET = route(async (req, user) => json(await listEntries(user.id, query(req, entryListQuerySchema))));

export const POST = route(async (req, user) =>
  json({ entry: await createEntry(user.id, await body(req, entryInputSchema)) }, { status: 201 }),
);
