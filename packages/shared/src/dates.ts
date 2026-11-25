/** Dates are calendar days in the user's local time, written as YYYY-MM-DD. */
const pad = (n: number) => String(n).padStart(2, "0");

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** "2026-11" */
export function monthKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}

export type CalendarCell = { date: string; inMonth: boolean };

/** 6x7 grid for a month, weeks starting on Monday. */
export function monthGrid(key: string): CalendarCell[][] {
  const [y, m] = key.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const start = new Date(y, m - 1, 1 - offset);
  const weeks: CalendarCell[][] = [];
  for (let w = 0; w < 6; w++) {
    const row: CalendarCell[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + i);
      row.push({ date: toISODate(d), inMonth: d.getMonth() === m - 1 });
    }
    weeks.push(row);
  }
  return weeks;
}

export function monthRange(key: string): { from: string; to: string } {
  const [y, m] = key.split("-").map(Number);
  return { from: toISODate(new Date(y, m - 1, 1)), to: toISODate(new Date(y, m, 0)) };
}

const LOCALE_TAG = { tr: "tr-TR", en: "en-US" } as const;

export function formatDate(
  iso: string,
  locale: "tr" | "en",
  opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric", weekday: "long" },
): string {
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], opts).format(parseISODate(iso));
}

export function formatMonth(key: string, locale: "tr" | "en"): string {
  return formatDate(`${key}-01`, locale, { month: "long", year: "numeric" });
}

/** Monday-first short weekday names. */
export function weekdayNames(locale: "tr" | "en"): string[] {
  const monday = new Date(2024, 0, 1); // a Monday
  return Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(LOCALE_TAG[locale], { weekday: "short" }).format(
      new Date(monday.getFullYear(), 0, 1 + i),
    ),
  );
}
