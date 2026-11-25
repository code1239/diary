"use client";

import { MOOD_SCORES, moodColor, moodEmoji } from "@diary/shared";
import { useI18n } from "./providers";
import { cx } from "./ui";

export function MoodBadge({ mood, size = "md" }: { mood: number | null; size?: "sm" | "md" }) {
  const { t } = useI18n();
  if (mood == null) return null;
  return (
    <span
      title={`${t("entry.mood")}: ${mood}/10`}
      className={cx("inline-flex items-center gap-1.5 tabular-nums", size === "sm" ? "text-xs" : "text-sm")}
    >
      <span aria-hidden className={size === "sm" ? "text-base" : "text-xl"}>
        {moodEmoji(mood)}
      </span>
      <span className="font-semibold" style={{ color: moodColor(mood) }}>
        {mood}
      </span>
    </span>
  );
}

/** 1–10 scale; picking the selected score again clears it (mood is optional). */
export function MoodPicker({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const { t } = useI18n();
  return (
    <div role="radiogroup" aria-label={t("entry.mood")} className="grid w-full max-w-[27rem] grid-cols-10 gap-1">
      {MOOD_SCORES.map((m) => {
        const on = value === m;
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`${m}/10`}
            onClick={() => onChange(on ? null : m)}
            className={cx(
              "flex min-w-0 flex-col items-center rounded-md border pb-1 pt-1.5 transition-colors",
              on ? "border-transparent" : "border-rule hover:border-rule-strong",
            )}
            style={on ? { background: `${moodColor(m)}22`, borderColor: moodColor(m) } : undefined}
          >
            <span aria-hidden className={cx("text-lg leading-none sm:text-xl", !on && value !== null && "opacity-40")}>
              {moodEmoji(m)}
            </span>
            <span className="mt-1 text-[11px] font-semibold tabular-nums" style={{ color: moodColor(m) }}>
              {m}
            </span>
          </button>
        );
      })}
    </div>
  );
}
