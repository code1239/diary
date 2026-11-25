import { describe, expect, it } from "vitest";
import {
  countWords,
  createTranslator,
  docToMarkdown,
  docToText,
  entriesToMarkdown,
  entryListQuerySchema,
  messages,
  monthGrid,
  moodEmoji,
  normalizeTag,
  pickLocale,
  shiftMonth,
  tagHue,
  type Entry,
  type RichTextDoc,
} from "../src";

const doc: RichTextDoc = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Sabah" }] },
    { type: "paragraph", content: [{ type: "text", text: "Çok " }, { type: "text", text: "güzel", marks: [{ type: "bold" }] }, { type: "text", text: " bir gün." }] },
    { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "simit" }] }] }] },
  ],
};

describe("calendar", () => {
  it("starts weeks on Monday and covers six weeks", () => {
    const g = monthGrid("2026-11"); // 1 Nov 2026 is a Sunday
    expect(g).toHaveLength(6);
    expect(g[0][0].date).toBe("2026-10-26");
    expect(g[0][6]).toEqual({ date: "2026-11-01", inMonth: true });
  });
  it("shifts months across years", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});

describe("rich text", () => {
  it("extracts plain text with block breaks", () => {
    expect(docToText(doc)).toBe("Sabah\nÇok güzel bir gün.\nsimit");
  });
  it("counts Turkish words", () => {
    expect(countWords("Bugün İstanbul'da çay içtik, 3 simit aldık.")).toBe(7);
  });
  it("renders Markdown with demoted headings inside an export", () => {
    expect(docToMarkdown(doc)).toBe("## Sabah\n\nÇok **güzel** bir gün.\n\n- simit");
    expect(docToMarkdown(doc, 1)).toContain("### Sabah");
  });
  it("exports entries oldest first with mood and tags", () => {
    const e = { title: "İlk", content: doc, mood: 8, entryDate: "2026-11-25", tags: ["iş hayatı"] } as Entry;
    const md = entriesToMarkdown([e], "tr");
    expect(md).toContain("## 25 Kasım 2026 Çarşamba — İlk");
    expect(md).toContain(`${moodEmoji(8)} Mood: 8/10 · #iş_hayatı`);
  });
});

describe("tags", () => {
  it("normalises with Turkish casing", () => {
    expect(normalizeTag("  İŞ   Hayatı ")).toBe("iş hayatı");
  });
  it("derives a stable colour from the name", () => {
    expect(tagHue("Aile")).toBe(tagHue("aile"));
  });
});

describe("i18n", () => {
  it("has the same keys in both languages", () => {
    const keys = (o: object, p = ""): string[] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [p + k] : keys(v, `${p}${k}.`)));
    expect(keys(messages.en).sort()).toEqual(keys(messages.tr).sort());
  });
  it("interpolates and falls back to the key", () => {
    const t = createTranslator("en");
    expect(t("stats.days", { n: 3 })).toBe("3 days");
    expect(pickLocale("en-GB,en;q=0.9")).toBe("en");
    expect(pickLocale("de-DE")).toBe("tr");
  });
});

describe("list query", () => {
  it("accepts comma-separated tags and coerces numbers", () => {
    const q = entryListQuerySchema.parse({ tags: "aile,iş", moodMin: "5", limit: "10" });
    expect(q).toMatchObject({ tags: ["aile", "iş"], moodMin: 5, limit: 10 });
  });
});
