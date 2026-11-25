"use client";

import { errorMessage, formatDate, type EntrySummary } from "@diary/shared";
import { useState } from "react";
import { api, errCode } from "@/lib/client-api";
import { useI18n } from "./providers";
import { useToast } from "./toast";
import { Button, ErrorText, PageTitle } from "./ui";

const DAY = 86400000;

export function TrashList({ initial }: { initial: EntrySummary[] }) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const [items, setItems] = useState(initial);
  const [error, setError] = useState("");
  const [now] = useState(() => Date.now());

  async function act(e: EntrySummary, kind: "restore" | "delete") {
    if (kind === "delete" && !confirm(t("trash.deleteForeverConfirm"))) return;
    try {
      if (kind === "restore") await api(`/entries/${e.id}/restore`, { method: "POST" });
      else await api(`/entries/${e.id}?permanent=1`, { method: "DELETE" });
      setItems((all) => all.filter((x) => x.id !== e.id));
      if (kind === "restore") toast(t("trash.restore") + " ✓");
    } catch (err) {
      setError(errorMessage(t, errCode(err)));
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle>{t("trash.title")}</PageTitle>
      <p className="-mt-5 mb-6 text-muted">{t("trash.hint")}</p>
      <ErrorText>{error}</ErrorText>
      {items.length === 0 ? (
        <p className="border-t border-rule py-10 font-serif text-xl text-ink">{t("trash.empty")}</p>
      ) : (
        <ul className="border-t border-rule-strong">
          {items.map((e) => {
            const left = Math.max(0, 30 - Math.floor((now - Date.parse(e.deletedAt!)) / DAY));
            return (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-4">
                <div className="min-w-0">
                  <p className="truncate font-serif text-lg font-semibold text-ink">{e.title || t("common.untitled")}</p>
                  <p className="text-sm text-muted">
                    {formatDate(e.entryDate, locale, { day: "numeric", month: "long", year: "numeric" })}, {t("trash.daysLeft", { n: left })}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button variant="quiet" onClick={() => act(e, "restore")}>{t("trash.restore")}</Button>
                  <Button variant="danger" onClick={() => act(e, "delete")}>{t("trash.deleteForever")}</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
