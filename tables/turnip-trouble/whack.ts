import type { DotDrawing } from "@bumpers/format";
import { MOLE } from "./pictures";

/**
 * R-GAME: a small game on the dot display. The mole looks out of one of three holes.
 * Left flipper, launch button and right flipper each hit their own hole. Three misses end it.
 */
export const WHACKS_TO_WIN = 14;
export interface Whack {
  hits: number;
  misses: number;
  hole: number;
  from: number;
  ms: number;
  bump: { hole: number; at: number } | null;
}
export type WhackEvent = "none" | "hit" | "miss" | "won" | "lost";

function next(w: Whack, time: number, random: number): void {
  // Never the same hole twice in a row.
  w.hole = (w.hole + 1 + Math.floor(random * 2)) % 3;
  w.from = time + 400;
  w.ms = Math.max(800, 1700 - (w.hits + w.misses) * 60);
}
export function newWhack(time: number, random: number): Whack {
  const w: Whack = { hits: 0, misses: 0, hole: 0, from: 0, ms: 0, bump: null };
  next(w, time + 900, random);
  return w;
}
function miss(w: Whack, time: number, random: number): WhackEvent {
  w.misses++;
  next(w, time, random);
  return w.misses >= 3 ? "lost" : "miss";
}
export function whack(w: Whack, hole: number, time: number, random: number): WhackEvent {
  if (time < w.from) return "none";
  if (hole !== w.hole) return miss(w, time, random);
  w.hits++;
  w.bump = { hole, at: time };
  next(w, time, random);
  return w.hits >= WHACKS_TO_WIN ? "won" : "hit";
}
/** Has the mole gone down again by itself? */
export const wait = (w: Whack, time: number, random: number): WhackEvent =>
  time >= w.from + w.ms ? miss(w, time, random) : "none";

export function drawWhack(w: Whack, time: number): DotDrawing[] {
  const out: DotDrawing[] = [];
  for (let i = 0; i < 3; i++) {
    const x = 12 + i * 42;
    if (i === w.hole && time >= w.from) {
      const up = Math.min(1, (time - w.from) / 140, (w.from + w.ms - time) / 140);
      out.push({
        t: "sprite",
        rows: MOLE,
        x,
        y: Math.round(28 - Math.max(0, up) * (MOLE.length + 1)),
        level: 255,
      });
    }
    // The heap in front hides what is below ground.
    out.push({ t: "rect", x: x - 3, y: 26, w: 28, h: 6, level: 0 });
    out.push({ t: "rect", x: x - 3, y: 27, w: 28, h: 2, level: 150 });
    out.push({ t: "rect", x: x - 6, y: 30, w: 34, h: 2, level: 110 });
    if (w.bump?.hole === i && time - w.bump.at < 450) {
      out.push({ t: "text", text: "BONK", x: x - 1, y: 11, level: 255 });
    }
  }
  out.push({ t: "text", text: `${w.hits}/${WHACKS_TO_WIN}`, x: 2, y: 0, level: 200 });
  for (let k = 0; k < 3 - w.misses; k++) out.push({ t: "rect", x: 108 + k * 7, y: 1, w: 5, h: 5 });
  return out;
}
