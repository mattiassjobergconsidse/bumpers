import type { DisplayView, DotDrawing } from "@bumpers/format";

/** What the dot display shows while a menu is open. Times are in seconds. */
const W = 128;
const text = (t: string, y: number, big = false, level = 255): DotDrawing => ({
  t: "text",
  text: t,
  x: Math.round((W - t.length * (big ? 12 : 6)) / 2),
  y,
  big,
  level,
});
/** As large as fits. */
const line = (t: string, y: number): DotDrawing =>
  t.length <= 10 ? text(t, y, true) : text(t.slice(0, 21), y + 4);
const BALL = [".###.", "#####", "#####", "#####", ".###."];
const POT = ["..####..", ".#....#.", "#.####.#", "#.####.#", ".#....#.", "..####.."];

/** A ball bounces along between three bumpers. */
function bounce(time: number): DotDrawing[] {
  const t = (time % 4) / 4;
  const hop = (t * 5) % 1;
  const x = -6 + t * 140;
  const y = 21 - 4 * hop * (1 - hop) * 5;
  const out: DotDrawing[] = [{ t: "rect", x: 0, y: 31, w: W, h: 1, level: 100 }];
  for (let i = 0; i < 4; i++) {
    const at = 18 + i * 28;
    const near = Math.abs(x + 2 - at - 4) < 7 && y > 18;
    out.push({ t: "sprite", rows: POT, x: at, y: 25, level: near ? 255 : 110 });
  }
  out.push({ t: "sprite", rows: BALL, x: Math.round(x), y: Math.round(y) });
  return out;
}

export interface MenuFacts {
  /** Title of the chosen table, its best score, and two short hints. */
  title: string;
  best: string;
  pick: string;
  start: string;
  calm: boolean;
}
export function attractDots(f: MenuFacts, time: number): DotDrawing[] {
  const scenes: (() => DotDrawing[])[] = [
    () => [text("BUMPERS", 0, true), ...(f.calm ? [] : bounce(time))],
    () => [line(f.title, 2), text(f.best || f.start, 21, false, 200)],
    () => [text(f.pick, 6), text(f.start, 19, false, 200)],
  ];
  return scenes[Math.floor(time / 4) % scenes.length]?.() ?? [];
}
export function messageDots(title: string, sub: string, time: number): DotDrawing[] {
  const on = Math.floor(time * 1.4) % 2 === 0;
  return [line(title, 2), text(sub.slice(0, 21), 21, false, on ? 255 : 150)];
}
/** A display with nothing but a picture. */
export const only = (picture: DotDrawing[]): DisplayView => ({
  phase: "playing",
  players: [{ score: 0, ball: 1 }],
  current: 0,
  title: "",
  sub: "",
  ballSave: false,
  tilted: false,
  picture,
  launchLabel: "",
});
