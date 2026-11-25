import { entriesToHtml } from "@diary/shared";
import { exportEntries } from "@/lib/entries";
import { getCurrentUser } from "@/lib/session";

/** Printable journal; opens the print dialog so the user can save it as PDF. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return Response.redirect(new URL("/login", req.url), 302);
  const html = entriesToHtml(await exportEntries(user.id), user.locale).replace(
    "</body>",
    "<script>addEventListener('load',()=>setTimeout(()=>print(),300))</script></body>",
  );
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
