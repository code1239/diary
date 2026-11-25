import { entryDateSchema } from "@diary/shared";
import { z } from "zod";
import { json, query, route } from "@/lib/api";
import { entriesOn } from "@/lib/entries";

const schema = z.object({ date: entryDateSchema });

export const GET = route(async (req, user) => json({ entries: await entriesOn(user.id, query(req, schema).date) }));
