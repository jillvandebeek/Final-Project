/** Display helpers (owner: Kai). Wording stays in copy; these only shape data. */

/** Tag not in a copy map: strip the "xx:" prefix and turn hyphens into spaces (copy.md 2, Sven 2.3). */
export function tagName(tag: string, map?: Record<string, string>): string {
  const mapped = map?.[tag];
  if (mapped) return mapped;
  return tag.replace(/^[a-z]{2,3}:/, "").replace(/-/g, " ").trim();
}

/** Clamp a Green-Score for display only (doc 04, GC-03 criterion 8). */
export function displayScore(score: number): number {
  return Math.round(Math.min(100, Math.max(0, score)));
}
