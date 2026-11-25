/** Normalises a tag for storage and comparison: trimmed, inner spaces collapsed, locale-lowercased. */
export function normalizeTag(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr");
}

const TAG_HUES = [4, 24, 42, 90, 150, 172, 195, 215, 240, 265, 290, 320];

/** Stable colour derived from the tag name, so no colour setting is needed. */
export function tagHue(name: string): number {
  let h = 0;
  for (const ch of normalizeTag(name)) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return TAG_HUES[h % TAG_HUES.length];
}

export function tagColors(name: string, dark = false): { bg: string; fg: string } {
  const hue = tagHue(name);
  return dark
    ? { bg: `hsl(${hue} 45% 22%)`, fg: `hsl(${hue} 80% 82%)` }
    : { bg: `hsl(${hue} 80% 93%)`, fg: `hsl(${hue} 60% 30%)` };
}
