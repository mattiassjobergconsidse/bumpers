import type { DotDrawing } from "@bumpers/format";

/** Small moving pictures for the dot display. Everything is drawn from the time since the start. */
const TITAN = [
  "..#..#..#..#..#..",
  "...#.#.###.#.#...",
  "#...#########...#",
  "##.###########.##",
  ".##.#.##.##.#.##.",
  "..#############..",
  "..#.#.#.#.#.#.#..",
  "..#...........#..",
  "..#..#.#.#.#..#..",
  "..#.#########.#..",
  "...###########...",
];
const TITAN_SHUT = [
  ".................",
  "..#..#..#..#..#..",
  "...#.#.###.#.#...",
  "#...#########...#",
  "##.###########.##",
  ".##.#.##.##.#.##.",
  "..#############..",
  "..#.#.#.#.#.#.#..",
  "..##.#.#.#.#.##..",
  "..#############..",
  "...###########...",
];
/** Eel, worm, kraken and tusk, in the same order as the rivals. */
export const FACES: readonly (readonly string[])[] = [
  [
    "......######.....",
    ".....##.#######..",
    ".....###########.",
    "......###.#.#.#..",
    ".....####........",
    "....####...##....",
    "...####...####...",
    "...###...###.##..",
    "...####.###...##.",
    "....######...###.",
    ".....####..####..",
    "..........###....",
  ],
  [
    "..#...#####...#..",
    "...#.#######.#...",
    "....###...###....",
    "#..##.#.#.#.##..#",
    ".#.#.#.....#.#.#.",
    "..##.........##..",
    ".#.#.#.....#.#.#.",
    "#..##.#.#.#.##..#",
    "....###...###....",
    "...#.#######.#...",
    "..#.....######...",
    "........#######..",
  ],
  [
    "........#........",
    "......#####......",
    ".....#######.....",
    "...###########...",
    "..#.#########.#..",
    "....#########....",
    "....#..###..#....",
    "....##.###.##....",
    ".....#######.....",
    "..##.#.#.#.#.##..",
    ".#...#.#.#.#...#.",
    ".##.##.#.#.##.##.",
  ],
  [
    ".....#######.....",
    "....#########....",
    "...###########...",
    "...##.#####.##...",
    "...###########...",
    "..#####...#####..",
    "..######.######..",
    "..##.#######.##..",
    "...####.#.####...",
    "...###.#.#.###...",
    "..####.#.#.####..",
    "..####.#.#.####..",
  ],
];

const text = (t: string, x: number, y: number, level = 255, big = false): DotDrawing => ({
  t: "text",
  text: t,
  x: Math.round(x - (t.length * (big ? 12 : 6)) / 2),
  y,
  big,
  level,
});
const bar = (x: number, y: number, w: number, h: number, level: number): DotDrawing => ({
  t: "rect",
  x,
  y,
  w,
  h,
  level,
});

/** Choosing a rival: its face in the middle, arrows on both sides. */
export function drawChoice(i: number, name: string, hint: string, time: number): DotDrawing[] {
  const bob = Math.floor(time / 300) % 2;
  return [
    { t: "sprite", rows: FACES[i] ?? TITAN, x: 4, y: 3 + bob },
    { t: "sprite", rows: FACES[i] ?? TITAN, x: 107, y: 4 - bob },
    text(name, 64, 3),
    text(hint, 64, 14, 170),
    text("< >", 64, 24, bob ? 255 : 120),
  ];
}
/** During a battle: face, time, hits left and the score. */
export function drawBattle(
  i: number,
  name: string,
  hits: number,
  needed: number,
  seconds: number,
  score: string,
  time: number,
): DotDrawing[] {
  const bob = Math.floor(time / 220) % 2;
  const out: DotDrawing[] = [
    { t: "sprite", rows: FACES[i] ?? TITAN, x: 3 + bob, y: 2 },
    text(name, 66, 1),
    text(String(seconds), 115, 1, 255, true),
    text(score, 64, 23, 170),
  ];
  for (let k = 0; k < needed; k++) out.push(bar(36 + k * 13, 12, 11, 5, k < hits ? 60 : 255));
  return out;
}

/** The tower shakes and goes down floor by floor in a cloud of dust. */
export function drawFall(t: number): DotDrawing[] {
  const out: DotDrawing[] = [];
  const gone = Math.max(0, Math.min(1, (t - 0.25) / 0.6));
  const shake = t < 0.9 ? Math.round(((Math.floor(t * 60) % 3) - 1) * (t < 0.25 ? 1 : 2)) : 0;
  for (const [x, w, h] of [
    [6, 15, 9],
    [24, 10, 14],
    [38, 12, 7],
    [80, 13, 12],
    [96, 9, 8],
    [108, 16, 11],
  ] as const) {
    out.push(bar(x, 32 - h, w, h, 70));
  }
  const floors = 5;
  for (let k = 0; k < floors; k++) {
    const y = 27 - k * 6 + Math.round(gone * k * 6);
    if (y > 28) continue;
    const lean = Math.round(gone * k * 1.6);
    out.push(bar(54 + shake + lean, y - 1, 20, 6, 0), bar(54 + shake + lean, y, 20, 5, 190));
    for (let q = 0; q < 4; q++) out.push(bar(56 + shake + lean + q * 5, y + 1, 2, 2, 0));
  }
  const dust = Math.max(0, t - 0.35) * 60;
  for (let k = 0; k < 26; k++) {
    const side = k % 2 ? 1 : -1;
    const far = ((k * 7) % 11) / 11;
    const x = 64 + side * (6 + far * Math.min(56, dust * 1.5));
    const y = 31 - ((k * 5) % 9) * Math.min(1, dust / 18) - (k % 3);
    if (dust > 0) out.push(bar(Math.round(x), Math.round(y), 2, 2, k % 3 ? 130 : 255));
  }
  return out;
}
/** A wave rolls in from the right and covers everything. */
export function drawWave(t: number): DotDrawing[] {
  const out: DotDrawing[] = [
    { t: "sprite", rows: Math.floor(t * 8) % 2 ? TITAN : TITAN_SHUT, x: 24, y: 20 },
  ];
  const front = 128 - t * 190;
  for (let x = 0; x < 128; x += 2) {
    const d = x - front;
    if (d < 0) continue;
    const crest = Math.min(30, d * 1.3);
    const ripple = (Math.floor(d / 5) % 3) - 1;
    const h = Math.round(Math.max(2, crest + (d > 24 ? ripple - 3 : 0)));
    out.push(bar(x, 32 - h, 2, h, 80), bar(x, 32 - h, 2, 2, 255));
    if (d < 14) out.push(bar(x - 3, 31 - h, 1, 1, 255));
  }
  return out;
}
/** The titan snaps its claws while the points are shown. */
export function drawSnap(title: string, points: string, t: number): DotDrawing[] {
  const shut = Math.floor(t * 9) % 2 === 0;
  const rows = shut ? TITAN_SHUT : TITAN;
  const out: DotDrawing[] = [
    { t: "sprite", rows, x: 2, y: 10 },
    { t: "sprite", rows, x: 109, y: 10 },
    text(title, 64, 2),
    text(points, 64, 14, 255, true),
  ];
  for (let k = 0; k < 10; k++) {
    const x = (k * 37 + Math.floor(t * 40) * 5) % 128;
    out.push(bar(x, (k * 11) % 9, 1, 1, 150));
  }
  return out;
}
