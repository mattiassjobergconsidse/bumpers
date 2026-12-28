import type { DotDrawing } from "@bumpers/format";

/**
 * R-RATS: a small game on the dot display. Rats run for the village's grain from both sides.
 * Press the flipper on that side in time to chase each one away. Three lost sacks end it.
 */
export const RATS_TO_WIN = 15;
export interface Rats {
  chased: number;
  stolen: number;
  /** The rat that is running now: which side, when it started, and how long it needs. */
  side: 0 | 1;
  from: number;
  ms: number;
  /** When and where a rat was last chased off. */
  squeak: { side: 0 | 1; at: number } | null;
}
export type RatEvent = "none" | "chased" | "stolen" | "won" | "lost";

/** The next rat runs faster than the last one. */
function next(g: Rats, time: number, random: number): void {
  g.side = random < 0.5 ? 0 : 1;
  g.from = time + 350;
  g.ms = Math.max(750, 1700 - (g.chased + g.stolen) * 65);
}
export function newRats(time: number, random: number): Rats {
  const g: Rats = { chased: 0, stolen: 0, side: 0, from: 0, ms: 0, squeak: null };
  next(g, time + 900, random);
  return g;
}
function steal(g: Rats, time: number, random: number): RatEvent {
  g.stolen++;
  next(g, time, random);
  return g.stolen >= 3 ? "lost" : "stolen";
}
/** A flipper button was pressed. Pressing for the wrong side lets the rat through. */
export function stop(g: Rats, side: 0 | 1, time: number, random: number): RatEvent {
  if (time < g.from) return "none";
  if (side !== g.side) return steal(g, time, random);
  g.chased++;
  g.squeak = { side, at: time };
  next(g, time, random);
  return g.chased >= RATS_TO_WIN ? "won" : "chased";
}
/** Has the rat got to the grain? */
export const run = (g: Rats, time: number, random: number): RatEvent =>
  time >= g.from + g.ms ? steal(g, time, random) : "none";

const RAT = [
  "...........",
  "...........",
  "....####...",
  "..#######..",
  ".#########.",
  "#.#########",
  "#..#######.",
  ".#..#..#...",
  "...........",
];
const FLAT = RAT.map((row) => [...row].reverse().join(""));
export function drawRats(g: Rats, time: number): DotDrawing[] {
  const out: DotDrawing[] = [
    { t: "rect", x: 0, y: 31, w: 128, h: 1, level: 90 },
    { t: "text", text: `${g.chased}/${RATS_TO_WIN}`, x: 49, y: 1, level: 200 },
  ];
  // The sacks that are left, on a pallet in the middle.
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
    out.push({ t: "sprite", rows: g.side === 0 ? RAT : FLAT, x, y: 21 - hop, level: 255 });
  }
  if (g.squeak && time - g.squeak.at < 500) {
    out.push({ t: "text", text: "CRUNCH", x: g.squeak.side === 0 ? 8 : 96, y: 9, level: 255 });
  }
  return out;
}
