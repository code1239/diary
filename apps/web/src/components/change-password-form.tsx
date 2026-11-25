"use client";

import { errorMessage } from "@diary/shared";
import { useState } from "react";
import { api, errCode } from "@/lib/client-api";
import { useI18n } from "./providers";
import { useToast } from "./toast";
import { Button, ErrorText, Field, Input } from "./ui";

export function ChangePasswordForm({ redirectTo }: { redirectTo?: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get("newPassword") !== f.get("confirm")) return setError(t("auth.passwordsDontMatch"));
    setBusy(true);
    setError("");
    try {
      await api("/me/password", {
        method: "POST",
        json: { currentPassword: f.get("currentPassword"), newPassword: f.get("newPassword") },
      });
      toast(t("auth.passwordChanged"));
      form.reset();
      if (redirectTo) window.location.href = redirectTo;
    } catch (err) {
      setError(errorMessage(t, errCode(err)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field label={t("auth.currentPassword")}>
        <Input name="currentPassword" type="password" autoComplete="current-password" required />
      </Field>
      <Field label={t("auth.newPassword")} hint={t("auth.passwordHint")}>
        <Input name="newPassword" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <Field label={t("auth.confirmPassword")}>
        <Input name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy}>
        {busy ? t("common.saving") : t("settings.changePassword")}
      </Button>
    </form>
  );
}
