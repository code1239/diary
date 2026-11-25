"use client";

import { errorMessage, type User } from "@diary/shared";
import { useState } from "react";
import { api, errCode } from "@/lib/client-api";
import { useI18n } from "./providers";
import { useToast } from "./toast";
import { Button, cx, ErrorText, Field, Input, PageTitle } from "./ui";

/** Readable temporary password, e.g. "kayak-4821-umut". */
function tempPassword() {
  const words = ["defter", "kalem", "deniz", "bulut", "umut", "yaprak", "kayak", "lale", "nehir", "yildiz"];
  const pick = () => words[crypto.getRandomValues(new Uint32Array(1))[0] % words.length];
  return `${pick()}-${1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000)}-${pick()}`;
}

export function UsersAdmin({ meId, initial }: { meId: string; initial: User[] }) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const [users, setUsers] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", temporaryPassword: tempPassword(), role: "user" as "user" | "admin" });
  const [revealed, setRevealed] = useState<{ email: string; password: string } | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { user } = await api<{ user: User }>("/admin/users", { method: "POST", json: form });
      setUsers((u) => [...u, user]);
      setRevealed({ email: user.email, password: form.temporaryPassword });
      setForm({ name: "", email: "", temporaryPassword: tempPassword(), role: "user" });
      toast(t("admin.userCreated"));
    } catch (err) {
      setError(errorMessage(t, errCode(err)));
    } finally {
      setBusy(false);
    }
  }

  async function update(u: User, body: Record<string, unknown>) {
    setError("");
    try {
      const { user } = await api<{ user: User }>(`/admin/users/${u.id}`, { method: "PATCH", json: body });
      setUsers((all) => all.map((x) => (x.id === u.id ? user : x)));
      if (body.temporaryPassword) setRevealed({ email: u.email, password: String(body.temporaryPassword) });
    } catch (err) {
      setError(errorMessage(t, errCode(err)));
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle>{t("admin.users")}</PageTitle>
      <ErrorText>{error}</ErrorText>

      {revealed && (
        <div role="status" className="mb-6 rounded-md border border-pen/40 bg-pen-soft p-4 text-sm text-ink">
          <p>{t("admin.userCreated")}</p>
          <p className="mt-2">
            {revealed.email}: <code className="select-all rounded bg-sheet px-1.5 py-0.5 font-semibold">{revealed.password}</code>
          </p>
        </div>
      )}

      <ul className="border-t border-rule-strong">
        {users.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-4">
            <div className="min-w-0">
              <p className={cx("font-medium text-ink", !u.active && "text-muted line-through")}>
                {u.name} {u.id === meId && <span className="text-sm font-normal text-muted">({t("admin.you")})</span>}
              </p>
              <p className="text-sm text-muted">
                {u.email}, {u.role === "admin" ? t("admin.roleAdmin") : t("admin.roleUser")}
                {u.mustChangePassword && `, ${t("admin.mustChange")}`}
                {!u.active && `, ${t("admin.inactive")}`}
              </p>
              <p className="text-xs text-muted">{new Date(u.createdAt).toLocaleDateString(locale)}</p>
            </div>
            {u.id !== meId && (
              <div className="flex flex-wrap gap-1">
                <Button variant="quiet" onClick={() => update(u, { temporaryPassword: tempPassword() })}>{t("admin.resetPassword")}</Button>
                <Button variant={u.active ? "danger" : "quiet"} onClick={() => update(u, { active: !u.active })}>
                  {u.active ? t("admin.deactivate") : t("admin.activate")}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <section className="mt-10">
        <h2 className="mb-4 font-serif text-xl font-semibold text-ink">{t("admin.addUser")}</h2>
        <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
          <Field label={t("settings.name")}>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={100} />
          </Field>
          <Field label={t("auth.email")}>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </Field>
          <Field label={t("admin.temporaryPassword")} hint={t("auth.passwordHint")}>
            <Input value={form.temporaryPassword} onChange={(e) => setForm({ ...form, temporaryPassword: e.target.value })} required minLength={8} />
          </Field>
          <Field label={t("admin.role")}>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as "user" | "admin" })}
              className="h-10 w-full rounded-md border border-rule-strong bg-sheet px-3 text-sm text-text"
            >
              <option value="user">{t("admin.roleUser")}</option>
              <option value="admin">{t("admin.roleAdmin")}</option>
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy}>{t("admin.addUser")}</Button>
          </div>
        </form>
      </section>
    </div>
  );
}
