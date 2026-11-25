"use client";

import { errorMessage, type Locale, type User } from "@diary/shared";
import { Download, FileText, Printer } from "lucide-react";
import { useTheme } from "next-themes";
import { useState, type ReactNode } from "react";
import { api, errCode } from "@/lib/client-api";
import { ChangePasswordForm } from "./change-password-form";
import { useI18n, useMounted } from "./providers";
import { useToast } from "./toast";
import { Button, cx, ErrorText, Field, Input, PageTitle } from "./ui";

export function SettingsView({ user }: { user: User }) {
  const { t } = useI18n();
  const toast = useToast();
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState("");

  async function patch(body: { name?: string; locale?: Locale }) {
    try {
      await api("/me", { method: "PATCH", json: body });
      if (body.locale) {
        document.cookie = `defter_locale=${body.locale}; path=/; max-age=31536000; samesite=lax`;
        window.location.reload();
      } else toast(t("common.saved"));
    } catch (e) {
      setError(errorMessage(t, errCode(e)));
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle>{t("nav.settings")}</PageTitle>
      <ErrorText>{error}</ErrorText>

      <Section title={t("settings.profile")}>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void patch({ name });
          }}
        >
          <div className="flex-1">
            <Field label={t("settings.name")}>
              <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
            </Field>
          </div>
          <Button type="submit" disabled={name.trim() === user.name || !name.trim()}>{t("common.save")}</Button>
        </form>
        <p className="mt-3 text-sm text-muted">{user.email}</p>
      </Section>

      <Section title={t("settings.language")}>
        <Segmented
          value={user.locale}
          options={[{ value: "tr", label: "Türkçe" }, { value: "en", label: "English" }]}
          onChange={(v) => v !== user.locale && patch({ locale: v as Locale })}
        />
      </Section>

      <Section title={t("settings.theme")}>
        {mounted && (
          <Segmented
            value={theme ?? "system"}
            options={[
              { value: "system", label: t("settings.themeSystem") },
              { value: "light", label: t("settings.themeLight") },
              { value: "dark", label: t("settings.themeDark") },
            ]}
            onChange={setTheme}
          />
        )}
      </Section>

      <Section title={t("settings.export")} hint={t("settings.exportHint")}>
        <div className="flex flex-wrap gap-2">
          <a href="/api/v1/export?format=json" className="inline-flex h-10 items-center gap-2 rounded-md border border-rule px-4 text-sm text-ink hover:bg-pen-soft">
            <Download size={16} aria-hidden /> {t("settings.exportJson")}
          </a>
          <a href={`/api/v1/export?format=md&locale=${user.locale}`} className="inline-flex h-10 items-center gap-2 rounded-md border border-rule px-4 text-sm text-ink hover:bg-pen-soft">
            <FileText size={16} aria-hidden /> {t("settings.exportMarkdown")}
          </a>
          <a href="/print" target="_blank" className="inline-flex h-10 items-center gap-2 rounded-md border border-rule px-4 text-sm text-ink hover:bg-pen-soft">
            <Printer size={16} aria-hidden /> {t("settings.exportPdf")}
          </a>
        </div>
      </Section>

      <Section title={t("settings.changePassword")}>
        <ChangePasswordForm />
      </Section>

      <Section title={t("auth.logout")}>
        <Button
          variant="quiet"
          className="-ml-4"
          onClick={async () => {
            await api("/auth/logout", { method: "POST" }).catch(() => {});
            window.location.href = "/login";
          }}
        >
          {t("auth.logout")}
        </Button>
      </Section>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="border-t border-rule py-8">
      <h2 className="font-serif text-xl font-semibold text-ink">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Segmented({ value, options, onChange }: { value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" className="inline-flex rounded-md border border-rule p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx("rounded px-4 py-1.5 text-sm", value === o.value ? "bg-pen-soft font-medium text-pen" : "text-muted hover:text-ink")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
