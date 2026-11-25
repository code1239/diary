"use client";

import { addDays, errorMessage, formatDate, moodEmoji, todayISO, type StatsResponse } from "@diary/shared";
import { useEffect, useState } from "react";
import { api, errCode } from "@/lib/client-api";
import { useI18n } from "./providers";
import { cx, ErrorText } from "./ui";

const RANGES = [30, 90, 365] as const;

export function StatsView() {
  const { t, locale } = useI18n();
  const [range, setRange] = useState<(typeof RANGES)[number]>(30);
  const [data, setData] = useState<StatsResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    api<StatsResponse>(`/stats?today=${todayISO()}&range=${range}`)
      .then((d) => live && (setData(d), setError("")))
      .catch((e) => live && setError(errorMessage(t, errCode(e))));
    return () => {
      live = false;
    };
  }, [range, t]);

  const nf = new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US");
  const figures = data
    ? [
        { label: t("stats.currentStreak"), value: t("stats.days", { n: data.currentStreak }) },
        { label: t("stats.longestStreak"), value: t("stats.days", { n: data.longestStreak }) },
        { label: t("stats.totalEntries"), value: nf.format(data.totalEntries) },
        { label: t("stats.totalWords"), value: nf.format(data.totalWords) },
        { label: t("stats.daysWritten"), value: nf.format(data.daysWritten) },
        {
          label: t("stats.averageMood"),
          value: data.averageMood == null ? "–" : `${moodEmoji(data.averageMood)} ${data.averageMood.toLocaleString(locale)}`,
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-8 font-serif text-3xl font-semibold text-ink md:text-4xl">{t("nav.stats")}</h1>
      <ErrorText>{error}</ErrorText>
      {!data && !error && <p className="text-muted">{t("common.loading")}</p>}
      {data && (
        <>
          <dl className="grid grid-cols-2 border-t border-rule-strong sm:grid-cols-3">
            {figures.map((f) => (
              <div key={f.label} className="border-b border-rule py-4 pr-4">
                <dt className="text-sm text-muted">{f.label}</dt>
                <dd className="mt-1 font-serif text-2xl font-semibold text-ink tabular-nums">{f.value}</dd>
              </div>
            ))}
          </dl>

          <section className="mt-12">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold text-ink">{t("stats.moodOverTime")}</h2>
              <div role="group" aria-label={t("filters.dateRange")} className="flex rounded-md border border-rule p-0.5">
                {RANGES.map((r) => (
                  <button
                    key={r}
                    aria-pressed={range === r}
                    onClick={() => setRange(r)}
                    className={cx("rounded px-3 py-1 text-sm", range === r ? "bg-pen-soft font-medium text-pen" : "text-muted hover:text-ink")}
                  >
                    {t(r === 30 ? "stats.range30" : r === 90 ? "stats.range90" : "stats.range365")}
                  </button>
                ))}
              </div>
            </div>
            {data.moodSeries.length ? (
              <MoodLine series={data.moodSeries} range={range} />
            ) : (
              <p className="border-y border-rule py-10 text-center text-muted">{t("stats.noMoodData")}</p>
            )}
          </section>

          <section className="mt-12">
            <h2 className="mb-4 font-serif text-xl font-semibold text-ink">{t("stats.moodDistribution")}</h2>
            <MoodBars dist={data.moodDistribution} />
          </section>
        </>
      )}
    </div>
  );

  function MoodLine({ series, range }: { series: StatsResponse["moodSeries"]; range: number }) {
    const [hover, setHover] = useState<number | null>(null);
    const W = 720, H = 260, L = 34, R = 12, T = 12, B = 28;
    const end = todayISO();
    const start = addDays(end, -(range - 1));
    const dayIndex = (d: string) => Math.round((Date.parse(d) - Date.parse(start)) / 86400000);
    const x = (d: string) => L + (dayIndex(d) / Math.max(1, range - 1)) * (W - L - R);
    const y = (v: number) => T + ((10 - v) / 9) * (H - T - B);
    // Break the line where days are missing so gaps aren't drawn as trends.
    const segs: (typeof series)[] = [];
    series.forEach((p, i) => {
      if (i === 0 || dayIndex(p.date) - dayIndex(series[i - 1].date) > 1) segs.push([]);
      segs.at(-1)!.push(p);
    });
    const ticks = [0, 0.5, 1].map((f) => addDays(start, Math.round(f * (range - 1))));
    const short = (d: string) => formatDate(d, locale, range > 90 ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" });
    const h = hover != null ? series[hover] : null;

    return (
      <figure>
        <div className="relative">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full touch-none select-none"
            role="img"
            aria-label={t("stats.moodOverTime")}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              const px = ((e.clientX - box.left) / box.width) * W;
              let best = 0;
              series.forEach((p, i) => Math.abs(x(p.date) - px) < Math.abs(x(series[best].date) - px) && (best = i));
              setHover(best);
            }}
            onPointerLeave={() => setHover(null)}
          >
            {[1, 4, 7, 10].map((v) => (
              <g key={v}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--rule)" strokeWidth={1} />
                <text x={L - 8} y={y(v)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--muted)">
                  {v}
                </text>
              </g>
            ))}
            {ticks.map((d, i) => (
              <text key={d} x={x(d)} y={H - 8} fontSize={11} fill="var(--muted)" textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"}>
                {short(d)}
              </text>
            ))}
            {h && <line x1={x(h.date)} x2={x(h.date)} y1={T} y2={H - B} stroke="var(--rule-strong)" strokeWidth={1} />}
            {segs.map((s, i) =>
              s.length > 1 ? (
                <polyline
                  key={i}
                  points={s.map((p) => `${x(p.date)},${y(p.avgMood)}`).join(" ")}
                  fill="none"
                  stroke="var(--pen)"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ) : null,
            )}
            {series.map((p, i) => (
              <circle
                key={p.date}
                cx={x(p.date)}
                cy={y(p.avgMood)}
                r={hover === i ? 5 : range > 90 ? 2.5 : 4}
                fill="var(--pen)"
                stroke="var(--sheet)"
                strokeWidth={2}
              />
            ))}
          </svg>
          {h && (
            <div
              className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md border border-rule bg-sheet px-2.5 py-1.5 text-xs shadow-md"
              style={{ left: `${(x(h.date) / W) * 100}%` }}
            >
              <div className="text-muted">{formatDate(h.date, locale, { day: "numeric", month: "long" })}</div>
              <div className="font-semibold text-ink tabular-nums">
                {moodEmoji(h.avgMood)} {h.avgMood.toLocaleString(locale)} / 10
              </div>
            </div>
          )}
        </div>
        <DataTable rows={series.map((p) => [formatDate(p.date, locale, { day: "numeric", month: "short", year: "numeric" }), `${p.avgMood}`])} head={[t("entry.date"), t("entry.mood")]} />
      </figure>
    );
  }

  function MoodBars({ dist }: { dist: StatsResponse["moodDistribution"] }) {
    const max = Math.max(1, ...dist.map((d) => d.count));
    return (
      <figure>
        <div className="flex h-48 items-end gap-1.5 border-b border-rule-strong sm:gap-3" role="img" aria-label={t("stats.moodDistribution")}>
          {dist.map((d) => (
            <div key={d.mood} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.mood}/10: ${d.count}`}>
              {d.count > 0 && (
                <span className="mb-1 text-center text-xs text-muted tabular-nums">{d.count}</span>
              )}
              <div
                className="rounded-t bg-pen transition-opacity group-hover:opacity-80"
                style={{ height: `${(d.count / max) * 85}%`, minHeight: d.count ? 4 : 0 }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-1.5 sm:gap-3" aria-hidden>
          {dist.map((d) => (
            <div key={d.mood} className="flex flex-1 flex-col items-center text-xs text-muted">
              <span className="text-base leading-none">{moodEmoji(d.mood)}</span>
              <span className="mt-0.5 tabular-nums">{d.mood}</span>
            </div>
          ))}
        </div>
        <DataTable rows={dist.map((d) => [`${d.mood}/10`, String(d.count)])} head={[t("entry.mood"), t("stats.totalEntries")]} />
      </figure>
    );
  }

  function DataTable({ head, rows }: { head: string[]; rows: string[][] }) {
    return (
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">{locale === "tr" ? "Tablo olarak göster" : "Show as table"}</summary>
        <table className="mt-2 w-full max-w-sm text-left tabular-nums">
          <thead>
            <tr className="border-b border-rule text-muted">
              {head.map((h) => (
                <th key={h} className="py-1 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-rule">
                {r.map((c, j) => (
                  <td key={j} className="py-1">{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    );
  }
}
