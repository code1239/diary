import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { RichTextDoc } from "@diary/shared";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "user"] }).notNull().default("user"),
  locale: text("locale", { enum: ["tr", "en"] }).notNull().default("tr"),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/** Opaque session tokens; only the SHA-256 of the token is stored. Used by web cookies and mobile Bearer tokens. */
export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    client: text("client", { enum: ["web", "mobile"] }).notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
    lastUsedAt: ts("last_used_at").notNull().defaultNow(),
    expiresAt: ts("expires_at").notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** Failed sign-ins, for rate limiting. Pre-auth, so keyed by email and IP rather than user. */
export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    ip: text("ip").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("login_attempts_email_idx").on(t.email, t.createdAt), index("login_attempts_ip_idx").on(t.ip, t.createdAt)],
);

export const entries = pgTable(
  "entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull().default(""),
    content: jsonb("content").$type<RichTextDoc>().notNull(),
    /** Plain text of `content`, kept for search, excerpts and word counts. */
    contentText: text("content_text").notNull().default(""),
    wordCount: integer("word_count").notNull().default(0),
    mood: smallint("mood"),
    entryDate: date("entry_date", { mode: "string" }).notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
    /** Set when moved to the trash; rows older than 30 days are purged. */
    deletedAt: ts("deleted_at"),
  },
  (t) => [
    index("entries_user_date_idx").on(t.userId, t.entryDate.desc(), t.createdAt.desc()),
    index("entries_user_deleted_idx").on(t.userId, t.deletedAt),
    index("entries_title_trgm_idx").using("gin", sql`${t.title} gin_trgm_ops`),
    index("entries_text_trgm_idx").using("gin", sql`${t.contentText} gin_trgm_ops`),
  ],
);

export const tags = pgTable(
  "tags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    /** Normalised with `normalizeTag` (trimmed, lowercased). */
    name: text("name").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("tags_user_name_idx").on(t.userId, t.name)],
);

export const entryTags = pgTable(
  "entry_tags",
  {
    entryId: uuid("entry_id").notNull().references(() => entries.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.entryId, t.tagId] }), index("entry_tags_tag_idx").on(t.tagId)],
);

export type UserRow = typeof users.$inferSelect;
export type EntryRow = typeof entries.$inferSelect;
