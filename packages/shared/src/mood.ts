/** Mood is an optional score from 1 (worst) to 10 (best); each score has an emoji and a colour. */
export const MOOD_MIN = 1;
export const MOOD_MAX = 10;
export const MOOD_SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export type Mood = (typeof MOOD_SCORES)[number];

const EMOJI: Record<Mood, string> = {
  1: "😭", 2: "😢", 3: "😞", 4: "🙁", 5: "😐",
  6: "🙂", 7: "😊", 8: "😄", 9: "😁", 10: "🤩",
};

/** Red → amber → green scale, readable on both light and dark backgrounds. */
const COLOR: Record<Mood, string> = {
  1: "#dc2626", 2: "#e4493a", 3: "#ec6a3e", 4: "#f08a3c", 5: "#eab308",
  6: "#bcc22a", 7: "#8bbf3a", 8: "#5bb450", 9: "#34a35a", 10: "#16915a",
};

export function isMood(n: unknown): n is Mood {
  return typeof n === "number" && Number.isInteger(n) && n >= MOOD_MIN && n <= MOOD_MAX;
}

/** Rounds an average (e.g. a day's mean) to the nearest score. */
export function toMood(n: number): Mood {
  return Math.min(MOOD_MAX, Math.max(MOOD_MIN, Math.round(n))) as Mood;
}

export function moodEmoji(score: number): string {
  return EMOJI[toMood(score)];
}

export function moodColor(score: number): string {
  return COLOR[toMood(score)];
}
