import type { TableEntry } from "./tables";

/** The high score list of a table: at most ten scores, the best first. */
export const PLACES = 10;
export interface Score {
  score: number;
  /** Up to three characters, or "" when nobody has signed it. */
  name: string;
  /** When it was made. Missing for the first scores ever saved and for the made-up ones. */
  at?: number;
}
export const NOBODY = "---";
export const signed = (s: Score): string => s.name || NOBODY;

/** Reads a saved list. The first version saved plain numbers without names. */
export function readScores(saved: unknown): Score[] {
  if (!Array.isArray(saved)) return [];
  const list: Score[] = [];
  for (const s of saved as unknown[]) {
    if (typeof s === "number") list.push({ score: s, name: "" });
    else if (typeof s === "object" && s !== null) {
      const { score, name, at } = s as Partial<Score>;
      if (typeof score !== "number") continue;
      list.push({
        score,
        name: typeof name === "string" ? [...name].slice(0, 3).join("") : "",
        ...(typeof at === "number" ? { at } : {}),
      });
    }
  }
  return rank(list.filter((s) => Number.isFinite(s.score) && s.score > 0));
}
/** Best first. Of two equal scores, the older one keeps its place. */
export const rank = (list: readonly Score[]): Score[] =>
  [...list].sort((a, b) => b.score - a.score || (a.at ?? 0) - (b.at ?? 0)).slice(0, PLACES);

/** The list to show: the saved scores, and below them the made-up ones the table starts with. */
export const allScores = (saved: unknown, entry: Pick<TableEntry, "startScores">): Score[] =>
  rank([...readScores(saved), ...entry.startScores]);

/** The score that was made last, to point it out. */
export const newest = (list: readonly Score[]): Score | undefined =>
  list.reduce<Score | undefined>((a, s) => (s.at && s.at > (a?.at ?? 0) ? s : a), undefined);
