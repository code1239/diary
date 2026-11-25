import { json, route } from "@/lib/api";
import { listTags } from "@/lib/entries";

export const GET = route(async (_req, user) => json({ tags: await listTags(user.id) }));
