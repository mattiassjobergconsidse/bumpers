import type { DotDrawing } from "@bumpers/format";
import { FIN } from "./pictures";

/**
 * R-GAME: a small game on the dot display. The fin looks out of one of three holes.
 * Left flipper, launch button and right flipper each aim at their own place. Three misses end it.
 */
export const HITS_TO_WIN = 14;
export interface Hunt {
  hits: number;
  misses: number;
  hole: number;
  from: number;
  ms: number;
  bump: { hole: number; at: number } | null;
}
export type HuntEvent = "none" | "hit" | "miss" | "won" | "lost";

function next(w: Hunt, time: number, random: number): void {
  // Never the same hole twice in a row.
  w.hole = (w.hole + 1 + Math.floor(random * 2)) % 3;
  w.from = time + 400;
  w.ms = Math.max(800, 1700 - (w.hits + w.misses) * 60);
}
export function newHunt(time: number, random: number): Hunt {
  const w: Hunt = { hits: 0, misses: 0, hole: 0, from: 0, ms: 0, bump: null };
  next(w, time + 900, random);
  return w;
}
function miss(w: Hunt, time: number, random: number): HuntEvent {
  w.misses++;
  next(w, time, random);
  return w.misses >= 3 ? "lost" : "miss";
}
export function strike(w: Hunt, hole: number, time: number, random: number): HuntEvent {
  if (time < w.from) return "none";
  if (hole !== w.hole) return miss(w, time, random);
  w.hits++;
  w.bump = { hole, at: time };
  next(w, time, random);
  return w.hits >= HITS_TO_WIN ? "won" : "hit";
}
/** Has the fin gone down again by itself? */
export const wait = (w: Hunt, time: number, random: number): HuntEvent =>
  time >= w.from + w.ms ? miss(w, time, random) : "none";

export function drawHunt(w: Hunt, time: number): DotDrawing[] {
  const out: DotDrawing[] = [];
  for (let i = 0; i < 3; i++) {
    const x = 12 + i * 42;
    if (i === w.hole && time >= w.from) {
      const up = Math.min(1, (time - w.from) / 140, (w.from + w.ms - time) / 140);
      out.push({
        t: "sprite",
        rows: FIN,
        x,
        y: Math.round(28 - Math.max(0, up) * (FIN.length + 1)),
        level: 255,
      });
    }
    // The water in front hides what is below.
    out.push({ t: "rect", x: x - 3, y: 26, w: 28, h: 6, level: 0 });
    out.push({ t: "rect", x: x - 3, y: 27, w: 28, h: 2, level: 150 });
    out.push({ t: "rect", x: x - 6, y: 30, w: 34, h: 2, level: 110 });
    if (w.bump?.hole === i && time - w.bump.at < 450) {
      out.push({ t: "text", text: "BANG", x: x - 1, y: 11, level: 255 });
    }
  }
  out.push({ t: "text", text: `${w.hits}/${HITS_TO_WIN}`, x: 2, y: 0, level: 200 });
  for (let k = 0; k < 3 - w.misses; k++) out.push({ t: "rect", x: 108 + k * 7, y: 1, w: 5, h: 5 });
  return out;
}
