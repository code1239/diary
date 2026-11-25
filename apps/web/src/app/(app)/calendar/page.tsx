import { monthKey, todayISO } from "@diary/shared";
import { CalendarView } from "@/components/calendar-view";
import { calendarMonth, entriesOn } from "@/lib/entries";
import { requireUser } from "@/lib/session";

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const user = await requireUser();
  const sp = await searchParams;
  const month = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : monthKey();
  const day = typeof sp.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.day) ? sp.day : null;
  const selected = day ?? (todayISO().startsWith(month) ? todayISO() : null);
  const [cal, dayEntries] = await Promise.all([
    calendarMonth(user.id, month),
    selected ? entriesOn(user.id, selected) : Promise.resolve([]),
  ]);
  return <CalendarView month={month} days={cal.days} selected={selected} dayEntries={dayEntries} />;
}
