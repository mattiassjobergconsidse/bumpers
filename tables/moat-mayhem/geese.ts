import type { DotDrawing } from "@bumpers/format";

/**
 * R-GEESE: a small game on the dot display. Geese run for the farmer's pies from both sides.
 * Press the flipper on that side in time to chase each one away. Three stolen pies end it.
 */
export const GEESE_TO_WIN = 15;
export interface Geese {
  chased: number;
  stolen: number;
  /** The goose that is running now: which side, when it started, and how long it needs. */
  side: 0 | 1;
  from: number;
  ms: number;
  /** When and where a goose was last chased off. */
  honk: { side: 0 | 1; at: number } | null;
}
export type GeeseEvent = "none" | "chased" | "stolen" | "won" | "lost";

/** The next goose runs faster than the last one. */
function next(g: Geese, time: number, random: number): void {
  g.side = random < 0.5 ? 0 : 1;
  g.from = time + 350;
  g.ms = Math.max(750, 1700 - (g.chased + g.stolen) * 65);
}
export function newGeese(time: number, random: number): Geese {
  const g: Geese = { chased: 0, stolen: 0, side: 0, from: 0, ms: 0, honk: null };
  next(g, time + 900, random);
  return g;
}
function steal(g: Geese, time: number, random: number): GeeseEvent {
  g.stolen++;
  next(g, time, random);
  return g.stolen >= 3 ? "lost" : "stolen";
}
/** A flipper button was pressed. Pressing for the wrong side lets the goose through. */
export function shoo(g: Geese, side: 0 | 1, time: number, random: number): GeeseEvent {
  if (time < g.from) return "none";
  if (side !== g.side) return steal(g, time, random);
  g.chased++;
  g.honk = { side, at: time };
  next(g, time, random);
  return g.chased >= GEESE_TO_WIN ? "won" : "chased";
}
/** Has the goose got to the pies? */
export const run = (g: Geese, time: number, random: number): GeeseEvent =>
  time >= g.from + g.ms ? steal(g, time, random) : "none";

const GOOSE = [
  "........##.",
  ".......####",
  "........##.",
  "........##.",
  "..#######..",
  ".########..",
  "########...",
  ".######....",
  "...#..#....",
];
const FLAT = GOOSE.map((row) => [...row].reverse().join(""));
export function drawGeese(g: Geese, time: number): DotDrawing[] {
  const out: DotDrawing[] = [
    { t: "rect", x: 0, y: 31, w: 128, h: 1, level: 90 },
    { t: "text", text: `${g.chased}/${GEESE_TO_WIN}`, x: 49, y: 1, level: 200 },
  ];
  // The pies that are left, on a table in the middle.
  out.push({ t: "rect", x: 52, y: 25, w: 24, h: 2, level: 130 });
  for (const x of [54, 72]) out.push({ t: "rect", x, y: 27, w: 2, h: 4, level: 130 });
  for (let k = 0; k < 3 - g.stolen; k++) {
    out.push({ t: "rect", x: 53 + k * 8, y: 21, w: 6, h: 3 });
    out.push({ t: "rect", x: 55 + k * 8, y: 20, w: 2, h: 1 });
  }
  const done = Math.min(1, (time - g.from) / g.ms);
  if (done >= 0) {
    const far = Math.round(done * 40);
    const hop = Math.floor(time / 110) % 2;
    const x = g.side === 0 ? far : 117 - far;
    out.push({ t: "sprite", rows: g.side === 0 ? GOOSE : FLAT, x, y: 21 - hop, level: 255 });
  }
  if (g.honk && time - g.honk.at < 500) {
    out.push({ t: "text", text: "HONK", x: g.honk.side === 0 ? 8 : 96, y: 9, level: 255 });
  }
  return out;
}
