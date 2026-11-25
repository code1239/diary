import Link from "next/link";
import { getT } from "@/lib/i18n";

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="mx-auto max-w-xl px-6 py-24">
      <h1 className="font-serif text-3xl font-semibold text-ink">{t("errors.not_found")}</h1>
      <Link href="/" className="mt-6 inline-block text-pen underline-offset-4 hover:underline">{t("nav.entries")}</Link>
    </main>
  );
}
