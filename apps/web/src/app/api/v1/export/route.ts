import { entriesToHtml, entriesToMarkdown, localeSchema, todayISO } from "@diary/shared";
import { z } from "zod";
import { query, route } from "@/lib/api";
import { exportEntries } from "@/lib/entries";

const schema = z.object({
  format: z.enum(["json", "md", "html"]).default("json"),
  locale: localeSchema.optional(),
});

/** json = full backup, md = readable Markdown, html = printable page used for PDF export. */
export const GET = route(async (req, user) => {
  const { format, locale = user.locale } = query(req, schema);
  const entries = await exportEntries(user.id);
  const stamp = todayISO();
  if (format === "html")
    return new Response(entriesToHtml(entries, locale), { headers: { "content-type": "text/html; charset=utf-8" } });
  if (format === "md")
    return new Response(entriesToMarkdown(entries, locale), {
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        "content-disposition": `attachment; filename="defter-${stamp}.md"`,
      },
    });
  const backup = { app: "defter", version: 1, exportedAt: new Date().toISOString(), entries };
  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="defter-${stamp}.json"`,
    },
  });
});
