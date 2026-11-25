import { z } from "zod";
import { json, query, route } from "@/lib/api";
import { calendarMonth } from "@/lib/entries";

const schema = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) });

export const GET = route(async (req, user) => json(await calendarMonth(user.id, query(req, schema).month)));
