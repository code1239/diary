import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, isNotNull, isNull, lt, lte, or, sql } from "drizzle-orm";
import {
  addDays,
  countWords,
  docToText,
  excerpt,
  monthRange,
  normalizeTag,
  type CalendarResponse,
  type Entry,
  type EntryListResponse,
  type EntrySummary,
  type Mood,
  type RichTextDoc,
  type StatsResponse,
  type entryInputSchema,
  type entryListQuerySchema,
  type entryUpdateSchema,
} from "@diary/shared";
import type { z } from "zod";
import { getDb, type Db } from "@/db";
import { entries, entryTags, tags, type EntryRow } from "@/db/schema";
import { ApiError } from "./api";

export const TRASH_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/** Server clock is UTC; allow one day of slack so users east of UTC can write "today". */
function assertNotFuture(entryDate: string) {
  const limit = addDays(new Date().toISOString().slice(0, 10), 1);
  if (entryDate > limit) throw new ApiError(400, "future_date");
}

function textFields(content: RichTextDoc) {
  const contentText = docToText(content);
  return { contentText, wordCount: countWords(contentText) };
}

async function tagsFor(db: Db | Tx, entryIds: string[]): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (entryIds.length === 0) return map;
  const rows = await db
    .select({ entryId: entryTags.entryId, name: tags.name })
    .from(entryTags)
    .innerJoin(tags, eq(tags.id, entryTags.tagId))
    .where(inArray(entryTags.entryId, entryIds))
    .orderBy(asc(tags.name));
  for (const r of rows) map.set(r.entryId, [...(map.get(r.entryId) ?? []), r.name]);
  return map;
}

function toEntry(row: EntryRow, tagNames: string[]): Entry {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    contentText: row.contentText,
    mood: (row.mood as Mood | null) ?? null,
    entryDate: row.entryDate,
    tags: tagNames,
    wordCount: row.wordCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

function toSummary(row: EntryRow, tagNames: string[]): EntrySummary {
  const e = toEntry(row, tagNames);
  return {
    id: e.id, title: e.title, mood: e.mood, entryDate: e.entryDate, tags: e.tags, wordCount: e.wordCount,
    createdAt: e.createdAt, updatedAt: e.updatedAt, deletedAt: e.deletedAt, excerpt: excerpt(e.contentText),
  };
}

async function setTags(tx: Tx, userId: string, entryId: string, names: string[]) {
  const wanted = [...new Set(names.map(normalizeTag).filter(Boolean))].slice(0, 20);
  await tx.delete(entryTags).where(eq(entryTags.entryId, entryId));
  if (wanted.length) {
    await tx
      .insert(tags)
      .values(wanted.map((name) => ({ userId, name })))
      .onConflictDoNothing();
    const rows = await tx
      .select({ id: tags.id })
      .from(tags)
      .where(and(eq(tags.userId, userId), inArray(tags.name, wanted)));
    await tx.insert(entryTags).values(rows.map((r) => ({ entryId, tagId: r.id })));
  }
  // Drop tags no entry uses any more, so suggestions stay relevant.
  await tx.execute(sql`
    delete from ${tags} t where t.user_id = ${userId}
      and not exists (select 1 from ${entryTags} et where et.tag_id = t.id)`);
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

function encodeCursor(row: EntryRow) {
  return Buffer.from(`${row.entryDate}|${row.createdAt.toISOString()}|${row.id}`).toString("base64url");
}

function decodeCursor(cursor: string) {
  const [date, created, id] = Buffer.from(cursor, "base64url").toString().split("|");
  if (!date || !created || !id) throw new ApiError(400, "validation");
  return { date, created: new Date(created), id };
}

export async function listEntries(
  userId: string,
  q: z.output<typeof entryListQuerySchema>,
): Promise<EntryListResponse> {
  const db = getDb();
  const conds = [eq(entries.userId, userId), isNull(entries.deletedAt)];
  if (q.q) {
    const pattern = `%${escapeLike(q.q)}%`;
    conds.push(or(ilike(entries.title, pattern), ilike(entries.contentText, pattern))!);
  }
  if (q.from) conds.push(gte(entries.entryDate, q.from));
  if (q.to) conds.push(lte(entries.entryDate, q.to));
  if (q.moodMin !== undefined) conds.push(gte(entries.mood, q.moodMin));
  if (q.moodMax !== undefined) conds.push(lte(entries.mood, q.moodMax));
  if (q.moodMin !== undefined || q.moodMax !== undefined) conds.push(isNotNull(entries.mood));
  const tagNames = [...new Set(q.tags.map(normalizeTag))];
  if (tagNames.length) {
    // Entries carrying every selected tag.
    conds.push(sql`${entries.id} in (
      select et.entry_id from ${entryTags} et join ${tags} t on t.id = et.tag_id
      where t.user_id = ${userId} and t.name in ${tagNames}
      group by et.entry_id having count(distinct t.name) = ${tagNames.length})`);
  }
  if (q.cursor) {
    const c = decodeCursor(q.cursor);
    conds.push(
      sql`(${entries.entryDate}, ${entries.createdAt}, ${entries.id}) < (${c.date}::date, ${c.created.toISOString()}::timestamptz, ${c.id}::uuid)`,
    );
  }
  const rows = await db
    .select()
    .from(entries)
    .where(and(...conds))
    .orderBy(desc(entries.entryDate), desc(entries.createdAt), desc(entries.id))
    .limit(q.limit + 1);
  const page = rows.slice(0, q.limit);
  const tagMap = await tagsFor(db, page.map((r) => r.id));
  return {
    entries: page.map((r) => toSummary(r, tagMap.get(r.id) ?? [])),
    nextCursor: rows.length > q.limit ? encodeCursor(page[page.length - 1]) : null,
  };
}

async function findRow(db: Db | Tx, userId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError(404, "not_found");
  const [row] = await db.select().from(entries).where(and(eq(entries.id, id), eq(entries.userId, userId)));
  if (!row) throw new ApiError(404, "not_found");
  return row;
}

export async function getEntry(userId: string, id: string): Promise<Entry> {
  const db = getDb();
  const row = await findRow(db, userId, id);
  return toEntry(row, (await tagsFor(db, [id])).get(id) ?? []);
}

export async function createEntry(userId: string, input: z.output<typeof entryInputSchema>): Promise<Entry> {
  assertNotFuture(input.entryDate);
  const db = getDb();
  const id = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(entries)
      .values({
        userId,
        title: input.title,
        content: input.content as RichTextDoc,
        ...textFields(input.content as RichTextDoc),
        mood: input.mood,
        entryDate: input.entryDate,
      })
      .returning({ id: entries.id });
    await setTags(tx, userId, row.id, input.tags);
    return row.id;
  });
  return getEntry(userId, id);
}

export async function updateEntry(
  userId: string,
  id: string,
  input: z.output<typeof entryUpdateSchema>,
): Promise<Entry> {
  if (input.entryDate) assertNotFuture(input.entryDate);
  const db = getDb();
  await db.transaction(async (tx) => {
    const row = await findRow(tx, userId, id);
    if (row.deletedAt) throw new ApiError(404, "not_found");
    const patch: Partial<typeof entries.$inferInsert> = { updatedAt: new Date() };
    if (input.title !== undefined) patch.title = input.title;
    if (input.content !== undefined) Object.assign(patch, { content: input.content, ...textFields(input.content as RichTextDoc) });
    if (input.mood !== undefined) patch.mood = input.mood;
    if (input.entryDate !== undefined) patch.entryDate = input.entryDate;
    await tx.update(entries).set(patch).where(eq(entries.id, id));
    if (input.tags !== undefined) await setTags(tx, userId, id, input.tags);
  });
  return getEntry(userId, id);
}

export async function trashEntry(userId: string, id: string) {
  const db = getDb();
  await findRow(db, userId, id);
  await db.update(entries).set({ deletedAt: new Date() }).where(eq(entries.id, id));
}

export async function restoreEntry(userId: string, id: string): Promise<Entry> {
  const db = getDb();
  await findRow(db, userId, id);
  await db.update(entries).set({ deletedAt: null }).where(eq(entries.id, id));
  return getEntry(userId, id);
}

export async function deleteEntryForever(userId: string, id: string) {
  const db = getDb();
  const row = await findRow(db, userId, id);
  if (!row.deletedAt) throw new ApiError(400, "validation");
  await db.transaction(async (tx) => {
    await tx.delete(entries).where(eq(entries.id, id));
    await tx.execute(sql`
      delete from ${tags} t where t.user_id = ${userId}
        and not exists (select 1 from ${entryTags} et where et.tag_id = t.id)`);
  });
}

/** Permanently removes entries trashed more than 30 days ago (all users, or one). */
export async function purgeTrash(userId?: string) {
  const cutoff = new Date(Date.now() - TRASH_DAYS * DAY);
  const conds = [lt(entries.deletedAt, cutoff)];
  if (userId) conds.push(eq(entries.userId, userId));
  const removed = await getDb().delete(entries).where(and(...conds)).returning({ id: entries.id });
  await getDb().execute(sql`
    delete from ${tags} t where not exists (select 1 from ${entryTags} et where et.tag_id = t.id)`);
  return removed.length;
}

export async function listTrash(userId: string): Promise<EntrySummary[]> {
  await purgeTrash(userId);
  const db = getDb();
  const rows = await db
    .select()
    .from(entries)
    .where(and(eq(entries.userId, userId), isNotNull(entries.deletedAt)))
    .orderBy(desc(entries.deletedAt));
  const tagMap = await tagsFor(db, rows.map((r) => r.id));
  return rows.map((r) => toSummary(r, tagMap.get(r.id) ?? []));
}

export async function listTags(userId: string): Promise<{ name: string; count: number }[]> {
  const rows = await getDb()
    .select({ name: tags.name, count: sql<number>`count(${entries.id})::int` })
    .from(tags)
    .leftJoin(entryTags, eq(entryTags.tagId, tags.id))
    .leftJoin(entries, and(eq(entries.id, entryTags.entryId), isNull(entries.deletedAt)))
    .where(eq(tags.userId, userId))
    .groupBy(tags.name)
    .orderBy(desc(sql`count(${entries.id})`), asc(tags.name));
  return rows.filter((r) => r.count > 0);
}

export async function calendarMonth(userId: string, month: string): Promise<CalendarResponse> {
  const { from, to } = monthRange(month);
  const rows = await getDb()
    .select({
      date: entries.entryDate,
      count: sql<number>`count(*)::int`,
      avgMood: sql<string | null>`avg(${entries.mood})`,
    })
    .from(entries)
    .where(and(eq(entries.userId, userId), isNull(entries.deletedAt), gte(entries.entryDate, from), lte(entries.entryDate, to)))
    .groupBy(entries.entryDate)
    .orderBy(asc(entries.entryDate));
  return {
    month,
    days: rows.map((r) => ({ date: r.date, count: r.count, avgMood: r.avgMood === null ? null : Number(Number(r.avgMood).toFixed(2)) })),
  };
}

/** Entries of one day, newest first (calendar day view). */
export async function entriesOn(userId: string, date: string): Promise<EntrySummary[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(entries)
    .where(and(eq(entries.userId, userId), isNull(entries.deletedAt), eq(entries.entryDate, date)))
    .orderBy(desc(entries.createdAt));
  const tagMap = await tagsFor(db, rows.map((r) => r.id));
  return rows.map((r) => toSummary(r, tagMap.get(r.id) ?? []));
}

/** Streaks are counted on distinct entry dates; `today` is the client's local date. */
export async function stats(userId: string, today: string, rangeDays: number): Promise<StatsResponse> {
  const db = getDb();
  const live = and(eq(entries.userId, userId), isNull(entries.deletedAt));
  const [totals] = await db
    .select({
      totalEntries: sql<number>`count(*)::int`,
      totalWords: sql<number>`coalesce(sum(${entries.wordCount}), 0)::int`,
      averageMood: sql<string | null>`avg(${entries.mood})`,
    })
    .from(entries)
    .where(live);
  const dateRows = await db
    .selectDistinct({ d: entries.entryDate })
    .from(entries)
    .where(live)
    .orderBy(asc(entries.entryDate));
  const dates = dateRows.map((r) => r.d);

  let longest = 0;
  let run = 0;
  for (let i = 0; i < dates.length; i++) {
    run = i > 0 && addDays(dates[i - 1], 1) === dates[i] ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  const set = new Set(dates);
  let current = 0;
  let cursor = set.has(today) ? today : addDays(today, -1); // yesterday still counts until today ends
  while (set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  const distRows = await db
    .select({ mood: entries.mood, count: sql<number>`count(*)::int` })
    .from(entries)
    .where(and(live, isNotNull(entries.mood)))
    .groupBy(entries.mood);
  const dist = new Map(distRows.map((r) => [r.mood!, r.count]));

  const from = addDays(today, -(rangeDays - 1));
  const series = await db
    .select({ date: entries.entryDate, avg: sql<string>`avg(${entries.mood})` })
    .from(entries)
    .where(and(live, isNotNull(entries.mood), gte(entries.entryDate, from), lte(entries.entryDate, today)))
    .groupBy(entries.entryDate)
    .orderBy(asc(entries.entryDate));

  return {
    totalEntries: totals.totalEntries,
    totalWords: totals.totalWords,
    daysWritten: dates.length,
    currentStreak: current,
    longestStreak: longest,
    averageMood: totals.averageMood === null ? null : Number(Number(totals.averageMood).toFixed(1)),
    moodDistribution: Array.from({ length: 10 }, (_, i) => ({ mood: i + 1, count: dist.get(i + 1) ?? 0 })),
    moodSeries: series.map((r) => ({ date: r.date, avgMood: Number(Number(r.avg).toFixed(2)) })),
  };
}

/** Every live entry, oldest first, for export. */
export async function exportEntries(userId: string): Promise<Entry[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(entries)
    .where(and(eq(entries.userId, userId), isNull(entries.deletedAt)))
    .orderBy(asc(entries.entryDate), asc(entries.createdAt));
  const tagMap = await tagsFor(db, rows.map((r) => r.id));
  return rows.map((r) => toEntry(r, tagMap.get(r.id) ?? []));
}
