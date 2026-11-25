"use client";

import { BarChart3, BookOpen, CalendarDays, PenLine, Settings, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useI18n } from "./providers";
import { cx } from "./ui";

export function AppShell({ user, children }: { user: { name: string; isAdmin: boolean }; children: ReactNode }) {
  const { t } = useI18n();
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" || path.startsWith("/entries/") && path !== "/entries/new" : path.startsWith(href));

  const main = [
    { href: "/", label: t("nav.entries"), icon: BookOpen },
    { href: "/calendar", label: t("nav.calendar"), icon: CalendarDays },
    { href: "/stats", label: t("nav.stats"), icon: BarChart3 },
  ];
  const secondary = [
    { href: "/trash", label: t("nav.trash"), icon: Trash2 },
    ...(user.isAdmin ? [{ href: "/admin/users", label: t("nav.users"), icon: Users }] : []),
    { href: "/settings", label: t("nav.settings"), icon: Settings },
  ];

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="no-print sticky top-0 hidden h-dvh flex-col border-r border-rule px-4 py-6 md:flex">
        <Link href="/" className="mb-8 px-3 font-serif text-2xl font-semibold italic text-ink">
          Defter
        </Link>
        <Link
          href="/entries/new"
          className="mb-6 flex h-10 items-center gap-2 rounded-md bg-pen px-3 text-sm font-medium text-white dark:text-paper"
        >
          <PenLine size={16} aria-hidden /> {t("nav.newEntry")}
        </Link>
        <nav className="space-y-0.5">
          {main.map((l) => (
            <NavLink key={l.href} {...l} active={active(l.href)} />
          ))}
        </nav>
        <nav className="mt-auto space-y-0.5 border-t border-rule pt-4">
          {secondary.map((l) => (
            <NavLink key={l.href} {...l} active={active(l.href)} />
          ))}
          <p className="truncate px-3 pt-3 text-xs text-muted">{user.name}</p>
        </nav>
      </aside>

      <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between border-b border-rule bg-paper/95 px-4 backdrop-blur md:hidden">
        <Link href="/" className="font-serif text-xl font-semibold italic text-ink">
          Defter
        </Link>
        <div className="flex items-center gap-1">
          {secondary.map((l) => (
            <Link key={l.href} href={l.href} aria-label={l.label} className={cx("rounded-md p-2", active(l.href) ? "text-pen" : "text-muted")}>
              <l.icon size={20} aria-hidden />
            </Link>
          ))}
        </div>
      </header>

      <main className="min-w-0 px-4 pb-28 pt-6 md:px-10 md:pb-16 md:pt-10">{children}</main>

      <nav className="no-print fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-rule bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {main.slice(0, 1).map((l) => (
          <TabLink key={l.href} {...l} active={active(l.href)} />
        ))}
        <TabLink href="/entries/new" label={t("nav.newEntry")} icon={PenLine} active={path === "/entries/new"} />
        {main.slice(1).map((l) => (
          <TabLink key={l.href} {...l} active={active(l.href)} />
        ))}
      </nav>
    </div>
  );
}

type L = { href: string; label: string; icon: typeof BookOpen; active: boolean };

function NavLink({ href, label, icon: Icon, active }: L) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cx(
        "flex h-9 items-center gap-3 rounded-md px-3 text-sm",
        active ? "bg-pen-soft font-medium text-pen" : "text-text hover:bg-pen-soft/60",
      )}
    >
      <Icon size={16} aria-hidden /> {label}
    </Link>
  );
}

function TabLink({ href, label, icon: Icon, active }: L) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cx("flex flex-col items-center gap-0.5 py-2 text-[11px]", active ? "text-pen" : "text-muted")}
    >
      <Icon size={20} aria-hidden />
      {label}
    </Link>
  );
}
