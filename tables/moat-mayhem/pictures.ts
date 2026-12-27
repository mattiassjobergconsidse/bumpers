import type { DotDrawing } from "@bumpers/format";

/** Pictures for the dot display, drawn from the time since they began (0 to 1). */
const PI = 3.14159265;
/** Close enough to a sine for a picture of dots. */
const wave = (x: number): number => {
  const turn = x / (2 * PI);
  const t = (turn - Math.floor(turn)) * 2;
  return t < 1 ? 4 * t * (1 - t) : -4 * (t - 1) * (2 - t);
};
const bar = (x: number, y: number, w: number, h: number, level = 255): DotDrawing => ({
  t: "rect",
  x: Math.round(x),
  y: Math.round(y),
  w,
  h,
  level,
});
const text = (t: string, y: number, big = false, level = 255): DotDrawing => ({
  t: "text",
  text: t,
  x: Math.round(64 - (t.length * (big ? 12 : 6)) / 2),
  y,
  big,
  level,
});
const TOWERS = [
  { x: 34, w: 11, h: 19 },
  { x: 83, w: 11, h: 19 },
  { x: 48, w: 9, h: 24 },
  { x: 71, w: 9, h: 24 },
];
/** The castle shakes and sinks, tower by tower. Then the points. */
export function drawCastleFall(t: number, title: string, points: string): DotDrawing[] {
  if (t > 0.6) return [text(title, 3), text(points, 14, true)];
  const out: DotDrawing[] = [];
  const shake = Math.round(((Math.floor(t * 70) % 3) - 1) * 1.4);
  const block = (x: number, w: number, h: number, late: number, level: number) => {
    const sunk = Math.min(1, Math.max(0, (t - 0.14 - late) / 0.24)) ** 2 * (h + 8);
    const top = 31 - h + sunk;
    if (top >= 31) return;
    out.push(bar(x + shake, top, w, Math.ceil(31 - top), level));
    for (let k = 0; k < w; k += 4) out.push(bar(x + shake + k, top - 2, 2, 2, level));
    if (top + 6 < 30) out.push(bar(x + shake + (w >> 1) - 1, top + 4, 2, 3, 0));
  };
  block(44, 40, 13, 0.16, 110);
  for (const [i, c] of TOWERS.entries()) block(c.x, c.w, c.h, i * 0.05, i < 2 ? 170 : 255);
  if (t < 0.3) out.push(bar(60 + shake, 24, 8, 7, 0));
  for (let k = 0; k < 24; k++) {
    const age = t * 6 - (k % 6) * 0.35;
    if (age <= 0) continue;
    const side = k % 2 ? 1 : -1;
    const x = 64 + side * (10 + (k % 5) * 6 + age * 9);
    const y = 28 - Math.abs(wave(age * 1.6)) * (6 + (k % 4) * 4);
    if (x > 0 && x < 126) out.push(bar(x, y, 2, 2, k % 3 ? 140 : 255));
  }
  out.push(bar(0, 31, 128, 1, 90));
  return out;
}

const THINGS: readonly (readonly string[])[] = [
  ["..####..", ".#.##.#.", "#.####.#", "##.##.##", "#.####.#", ".######.", "..####.."],
  ["......##", "....####", "..######", "########", "##.#####", "#####.##", "########"],
  ["..####..", ".######.", "........", "########", "........", "########", ".##..##."],
  ["........", "#......#", "#......#", "########", ".######.", ".#....#.", "........"],
];
/** Something flies in an arc and hits the wall on the right. */
export function drawThrow(t: number, thing: number, title: string, points: string): DotDrawing[] {
  if (t > 0.62) return [text(title, 3), text(points, 14, true)];
  const out: DotDrawing[] = [bar(0, 31, 128, 1, 90)];
  const fly = Math.max(0, (t - 0.1) / 0.36);
  const arm = Math.min(1, t / 0.1);
  for (let k = 0; k < 8; k++) {
    const a = 0.3 + arm * 1.6;
    out.push(bar(14 - wave(a + PI / 2) * k * 1.7, 24 - wave(a) * k * 1.7, 2, 2, 200));
  }
  out.push(bar(8, 26, 14, 3, 130), bar(9, 28, 3, 3), bar(18, 28, 3, 3));
  out.push(bar(108, 10, 14, 21, 130));
  for (let k = 0; k < 14; k += 4) out.push(bar(108 + k, 8, 2, 2, 130));
  if (fly < 1) {
    out.push({
      t: "sprite",
      rows: THINGS[thing % THINGS.length] ?? [],
      x: Math.round(14 + fly * 88),
      y: Math.round(18 - wave(fly * PI * 0.86) * 18),
    });
  } else {
    const d = (fly - 1) * 60;
    for (let k = 0; k < 12; k++) {
      out.push(bar(106 - ((k * 5) % 9) * d * 0.2, 14 + ((k * 7) % 13) + d * 0.2, 2, 2));
    }
  }
  return out;
}
/** Two crocodiles that go down when they are hit; the time in the middle. */
export function drawCrocs(left: [number, number], seconds: number, time: number): DotDrawing[] {
  const rows = [
    "..##....##..",
    ".#..#..#..#.",
    ".#.##..##.#.",
    "############",
    "############",
    "#.##.##.##.#",
    "............",
    "#.##.##.##.#",
    "############",
    ".##########.",
  ];
  const out: DotDrawing[] = [text(String(seconds), 12, true), text("CROCODILES", 1)];
  for (const [i, x] of [8, 108].entries()) {
    const hits = left[i] ?? 0;
    const bob = Math.floor(time / 260 + i) % 2;
    if (hits > 0) out.push({ t: "sprite", rows, x, y: 13 + bob });
    for (let k = 0; k < hits; k++) out.push(bar(x + k * 6, 27, 4, 2));
    out.push(bar(x - 4, 31, 20, 1, 90));
  }
  return out;
}
/** Bunting swings while the big word stands in the middle. */
export function drawFeast(title: string, line: string, t: number): DotDrawing[] {
  const out: DotDrawing[] = [text(title, 10), text(line, 21, false, 170)];
  for (let k = 0; k < 16; k++) {
    const y = Math.round(1.5 + wave(k * 0.8 + t * 9) * 1.2);
    for (let r = 0; r < 4; r++) out.push(bar(k * 8 + r, y + r, 7 - r * 2, 1, k % 2 ? 255 : 120));
  }
  return out;
}
