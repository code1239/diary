import { entriesToHtml, todayISO, type Locale } from "@diary/shared";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { api } from "./api";

async function shareText(name: string, text: string, mimeType: string) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

/** JSON and Markdown come from the server; the PDF is rendered on the device from the shared HTML. */
export async function exportJournal(format: "json" | "md" | "pdf", locale: Locale) {
  const stamp = todayISO();
  if (format === "pdf") {
    const backup = JSON.parse(await api<string>("/export?format=json", { raw: true }));
    const { uri } = await Print.printToFileAsync({ html: entriesToHtml(backup.entries, locale) });
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
    return;
  }
  const text = await api<string>(`/export?format=${format}&locale=${locale}`, { raw: true });
  if (format === "json") await shareText(`defter-${stamp}.json`, text, "application/json");
  else await shareText(`defter-${stamp}.md`, text, "text/markdown");
}
