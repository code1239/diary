import { z } from "zod";
import { MOOD_MAX, MOOD_MIN, type Mood } from "./mood";

export const LOCALES = ["tr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const localeSchema = z.enum(LOCALES);

export const moodSchema = z.number().int().min(MOOD_MIN).max(MOOD_MAX);

/** YYYY-MM-DD, the day the entry is about (not when it was written). */
export const entryDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const tagNameSchema = z.string().trim().min(1).max(40);

/** Rich text is stored as the editor's JSON document (TipTap/ProseMirror). */
export const richTextSchema = z.object({ type: z.literal("doc") }).passthrough();
export type RichTextDoc = { type: "doc"; content?: RichTextNode[] };
export type RichTextNode = {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: RichTextNode[];
};

export const entryInputSchema = z.object({
  title: z.string().trim().max(200).default(""),
  content: richTextSchema,
  mood: moodSchema.nullable().default(null),
  entryDate: entryDateSchema,
  tags: z.array(tagNameSchema).max(20).default([]),
});
export type EntryInput = z.input<typeof entryInputSchema>;

export const entryUpdateSchema = z.object({
  title: z.string().trim().max(200).optional(),
  content: richTextSchema.optional(),
  mood: moodSchema.nullable().optional(),
  entryDate: entryDateSchema.optional(),
  tags: z.array(tagNameSchema).max(20).optional(),
});
export type EntryUpdate = z.input<typeof entryUpdateSchema>;

export type Entry = {
  id: string;
  title: string;
  content: RichTextDoc;
  contentText: string;
  mood: Mood | null;
  entryDate: string;
  tags: string[];
  wordCount: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type EntrySummary = Omit<Entry, "content" | "contentText"> & { excerpt: string };

export const entryListQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : v.split(",")).map((s) => s.trim()).filter(Boolean)),
  from: entryDateSchema.optional(),
  to: entryDateSchema.optional(),
  moodMin: z.coerce.number().int().min(MOOD_MIN).max(MOOD_MAX).optional(),
  moodMax: z.coerce.number().int().min(MOOD_MIN).max(MOOD_MAX).optional(),
  /** Opaque cursor returned as `nextCursor` by the previous page. */
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type EntryListQuery = z.input<typeof entryListQuerySchema>;
export type EntryListResponse = { entries: EntrySummary[]; nextCursor: string | null };

export type CalendarDay = { date: string; count: number; avgMood: number | null };
export type CalendarResponse = { month: string; days: CalendarDay[] };

export type StatsResponse = {
  totalEntries: number;
  totalWords: number;
  daysWritten: number;
  currentStreak: number;
  longestStreak: number;
  averageMood: number | null;
  /** count of entries per mood score 1..10 */
  moodDistribution: { mood: number; count: number }[];
  /** daily average mood for the requested range */
  moodSeries: { date: string; avgMood: number }[];
};

export type Role = "admin" | "user";
export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  locale: Locale;
  mustChangePassword: boolean;
  active: boolean;
  createdAt: string;
};

export const emailSchema = z.string().trim().toLowerCase().email().max(200);
export const passwordSchema = z.string().min(8).max(200);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
  /** "mobile" returns the token in the body instead of setting a cookie. */
  client: z.enum(["web", "mobile"]).default("web"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: passwordSchema,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  locale: localeSchema.optional(),
});

export const createUserSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(1).max(100),
  temporaryPassword: passwordSchema,
  role: z.enum(["admin", "user"]).default("user"),
});

export const updateUserSchema = z.object({
  active: z.boolean().optional(),
  role: z.enum(["admin", "user"]).optional(),
  temporaryPassword: passwordSchema.optional(),
});

/** Error body returned by every API route. `code` is a translation key under `errors`. */
export type ApiError = { error: { code: string; message?: string } };
