"use client";

import { errorMessage } from "@diary/shared";
import { useState } from "react";
import { useI18n } from "@/components/providers";
import { Button, ErrorText, Field, Input } from "@/components/ui";
import { api, errCode } from "@/lib/client-api";

export function LoginForm() {
  const { t } = useI18n();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const { user } = await api<{ user: { mustChangePassword: boolean } }>("/auth/login", {
        method: "POST",
        json: { email: f.get("email"), password: f.get("password"), client: "web" },
      });
      window.location.href = user.mustChangePassword ? "/change-password" : "/";
    } catch (err) {
      setError(errorMessage(t, errCode(err)));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field label={t("auth.email")}>
        <Input name="email" type="email" autoComplete="email" required autoFocus />
      </Field>
      <Field label={t("auth.password")}>
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? t("common.loading") : t("auth.login")}
      </Button>
    </form>
  );
}
