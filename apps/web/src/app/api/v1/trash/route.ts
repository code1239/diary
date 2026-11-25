import { json, route } from "@/lib/api";
import { TRASH_DAYS, listTrash } from "@/lib/entries";

export const GET = route(async (_req, user) => json({ entries: await listTrash(user.id), retentionDays: TRASH_DAYS }));
