import type { ReactNode } from "react";

/** A single notebook page with the app name written in the margin. */
export function AuthSheet({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="ruled w-full max-w-md rounded-sm px-6 pb-10 pt-8 shadow-[0_1px_0_var(--rule-strong),0_18px_40px_-24px_rgba(28,42,90,.35)] md:pl-[7.5rem] md:pr-10">
        <p className="mb-6 font-serif text-lg italic text-margin md:-ml-[6rem] md:mb-2 md:w-20 md:text-right">Defter</p>
        <h1 className="font-serif text-3xl font-semibold text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}
