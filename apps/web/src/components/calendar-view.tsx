"use client";

import {
  formatDate,
  formatMonth,
  monthGrid,
  moodColor,
  moodEmoji,
  shiftMonth,
  todayISO,
  weekdayNames,
  type CalendarDay,
  type EntrySummary,
} from "@diary/shared";
import { ChevronLeft, ChevronRight, PenLine } from "lucide-react";
import Link from "next/link";
import { EntryRow } from "./entry-list";
import { useI18n } from "./providers";
import { cx } from "./ui";

export function CalendarView({
  month,
  days,
  selected,
  dayEntries,
}: {
  month: string;
  days: CalendarDay[];
  selected: string | null;
  dayEntries: EntrySummary[];
}) {
  const { t, locale } = useI18n();
  const today = todayISO();
  const byDate = new Map(days.map((d) => [d.date, d]));
  const grid = monthGrid(month);
  const weekdays = weekdayNames(locale);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-serif text-3xl font-semibold capitalize text-ink md:text-4xl">{formatMonth(month, locale)}</h1>
        <div className="flex items-center gap-1">
          <Link href={`/calendar?month=${shiftMonth(month, -1)}`} aria-label="‹" className="rounded-md p-2 text-muted hover:bg-pen-soft hover:text-ink">
            <ChevronLeft size={20} aria-hidden />
          </Link>
          <Link href="/calendar" className="rounded-md px-3 py-2 text-sm text-ink hover:bg-pen-soft">
            {t("common.today")}
          </Link>
          <Link href={`/calendar?month=${shiftMonth(month, 1)}`} aria-label="›" className="rounded-md p-2 text-muted hover:bg-pen-soft hover:text-ink">
            <ChevronRight size={20} aria-hidden />
          </Link>
        </div>
      </div>

      <table className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            {weekdays.map((w) => (
              <th key={w} scope="col" className="pb-2 text-center text-xs font-medium capitalize text-muted">
                {w}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.map((week, i) => (
            <tr key={i}>
              {week.map((cell) => {
                const d = byDate.get(cell.date);
                const isSel = cell.date === selected;
                const future = cell.date > today;
                const color = d?.avgMood != null ? moodColor(d.avgMood) : null;
                return (
                  <td key={cell.date} className="border border-rule p-0">
                    <Link
                      href={`/calendar?month=${month}&day=${cell.date}`}
                      scroll={false}
                      aria-label={`${formatDate(cell.date, locale)}${d ? `, ${t("calendar.entriesCount", { n: d.count })}` : ""}`}
                      aria-current={isSel ? "date" : undefined}
                      className={cx(
                        "relative flex aspect-square flex-col items-center justify-center gap-0.5 text-sm transition-colors md:aspect-[5/4]",
                        !cell.inMonth && "opacity-35",
                        future && "pointer-events-none",
                        isSel ? "ring-2 ring-inset ring-pen" : "hover:bg-pen-soft/50",
                      )}
                      style={color ? { background: `${color}26` } : undefined}
                    >
                      <span className={cx("tabular-nums", cell.date === today ? "font-bold text-pen" : "text-ink", future && "text-muted")}>
                        {Number(cell.date.slice(8))}
                      </span>
                      {d && (d.avgMood != null ? (
                        <span aria-hidden className="text-lg leading-none md:text-xl">{moodEmoji(d.avgMood)}</span>
                      ) : (
                        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-pen" />
                      ))}
                      {d && d.count > 1 && (
                        <span className="absolute right-1 top-1 rounded-full bg-ink px-1.5 text-[10px] font-semibold leading-4 text-paper tabular-nums">
                          {d.count}
                        </span>
                      )}
                    </Link>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {selected && (
        <section className="mt-10" aria-live="polite">
          <div className="mb-2 flex items-end justify-between gap-4">
            <h2 className="font-serif text-xl font-semibold capitalize text-ink">{formatDate(selected, locale)}</h2>
            {selected <= today && (
              <Link href={`/entries/new?date=${selected}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-pen hover:underline">
                <PenLine size={15} aria-hidden /> {t("calendar.write")}
              </Link>
            )}
          </div>
          {dayEntries.length ? (
            <ul className="border-t border-rule-strong">
              {dayEntries.map((e) => (
                <EntryRow key={e.id} e={e} />
              ))}
            </ul>
          ) : (
            <p className="border-t border-rule py-6 text-muted">{t("calendar.noEntries")}</p>
          )}
        </section>
      )}
    </div>
  );
}
