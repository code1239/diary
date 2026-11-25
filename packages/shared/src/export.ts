import { formatDate } from "./dates";
import { createTranslator } from "./i18n";
import { moodEmoji } from "./mood";
import { docToHtml, docToMarkdown } from "./richtext";
import type { Entry, Locale } from "./schemas";

/** Entries are expected oldest first. */
export function entriesToMarkdown(entries: Entry[], locale: Locale): string {
  const t = createTranslator(locale);
  const parts = [`# ${t("export.title")}`];
  for (const e of entries) {
    const head = [`## ${formatDate(e.entryDate, locale)}${e.title ? ` — ${e.title}` : ""}`];
    const meta: string[] = [];
    if (e.mood) meta.push(`${moodEmoji(e.mood)} ${t("export.mood", { n: e.mood })}`);
    if (e.tags.length) meta.push(e.tags.map((x) => `#${x.replace(/\s+/g, "_")}`).join(" "));
    if (meta.length) head.push(`*${meta.join(" · ")}*`);
    parts.push([...head, "", docToMarkdown(e.content, 1)].join("\n"));
  }
  return parts.join("\n\n") + "\n";
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Standalone printable HTML used for PDF export (browser print on web, expo-print on mobile). */
export function entriesToHtml(entries: Entry[], locale: Locale, exportedAt = new Date()): string {
  const t = createTranslator(locale);
  const body = entries
    .map((e) => {
      const meta: string[] = [];
      if (e.mood) meta.push(`${moodEmoji(e.mood)} ${esc(t("export.mood", { n: e.mood }))}`);
      if (e.tags.length) meta.push(e.tags.map((x) => `<span class="tag">#${esc(x)}</span>`).join(" "));
      return `<article>
  <div class="date">${esc(formatDate(e.entryDate, locale))}</div>
  ${e.title ? `<h2>${esc(e.title)}</h2>` : ""}
  ${meta.length ? `<div class="meta">${meta.join(" · ")}</div>` : ""}
  <div class="body">${docToHtml(e.content, 1)}</div>
</article>`;
    })
    .join("\n");
  const stamp = new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", { dateStyle: "long" }).format(exportedAt);
  return `<!doctype html>
<html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t("export.title"))}</title>
<style>
  @page { margin: 18mm 16mm; }
  body { font-family: Georgia, "Times New Roman", serif; color: #1f1b16; line-height: 1.6; max-width: 720px; margin: 0 auto; padding: 24px; }
  header { border-bottom: 1px solid #d8d0c4; margin-bottom: 24px; padding-bottom: 12px; }
  header h1 { margin: 0; font-size: 28px; }
  header p { margin: 4px 0 0; color: #7a6f62; font-size: 13px; font-family: system-ui, sans-serif; }
  article { break-inside: avoid-page; padding: 16px 0 20px; border-bottom: 1px solid #ece6dc; }
  .date { font-family: system-ui, sans-serif; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #8a5a2b; }
  h2 { margin: 4px 0 6px; font-size: 20px; }
  .meta { font-family: system-ui, sans-serif; font-size: 13px; color: #7a6f62; margin-bottom: 8px; }
  .tag { color: #5b4a37; }
  .body p { margin: 0 0 .7em; }
  blockquote { border-left: 3px solid #d8d0c4; margin: 0 0 .7em; padding-left: 12px; color: #5b5147; }
</style></head>
<body><header><h1>${esc(t("export.title"))}</h1><p>${esc(t("export.exportedAt", { date: stamp }))}</p></header>
${body}
</body></html>`;
}
