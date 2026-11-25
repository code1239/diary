import { entryDateSchema } from "@diary/shared";
import { z } from "zod";
import { json, query, route } from "@/lib/api";
import { stats } from "@/lib/entries";

const schema = z.object({
  /** The client's local date, so streaks follow the user's day rather than UTC. */
  today: entryDateSchema.default(() => new Date().toISOString().slice(0, 10)),
  range: z.coerce.number().int().refine((n) => [30, 90, 365].includes(n)).default(30),
});

export const GET = route(async (req, user) => {
  const q = query(req, schema);
  return json(await stats(user.id, q.today, q.range));
});
