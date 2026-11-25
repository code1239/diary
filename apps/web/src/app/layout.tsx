import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Literata } from "next/font/google";
import { Providers } from "@/components/providers";
import { getLocale } from "@/lib/i18n";
import "./globals.css";

const ui = Instrument_Sans({ variable: "--font-ui", subsets: ["latin", "latin-ext"] });
const book = Literata({ variable: "--font-book", subsets: ["latin", "latin-ext"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "Defter", template: "%s · Defter" },
  description: "Kişisel günlüğün / Your personal journal",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fa" },
    { media: "(prefers-color-scheme: dark)", color: "#12172a" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${ui.variable} ${book.variable} h-full`} suppressHydrationWarning>
      <body className="min-h-full">
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
