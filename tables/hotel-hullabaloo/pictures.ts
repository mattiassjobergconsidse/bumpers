import type { DotDrawing } from "@bumpers/format";

/** Pictures for the dot display. `t` runs from 0 to 1. */
const bar = (x: number, y: number, w: number, h: number, level = 255): DotDrawing => ({
  t: "rect",
  x: Math.round(x),
  y: Math.round(y),
  w,
  h,
  level,
});
const text = (t: string, y: number, big = false, level = 255, at = 64): DotDrawing => ({
  t: "text",
  text: t,
  x: Math.round(at - (t.length * (big ? 12 : 6)) / 2),
  y,
  big,
  level,
});
const sprite = (rows: readonly string[], x: number, y: number, level = 255): DotDrawing => ({
  t: "sprite",
  rows,
  x: Math.round(x),
  y: Math.round(y),
  level,
});
export const GHOST = [
  "....####....",
  "..########..",
  ".##########.",
  ".##..##..##.",
  "###..##..###",
  "############",
  "#####..#####",
  "#####..#####",
  "############",
  "############",
  "##.###.###.#",
  "#...#...#...",
];
const COUNT = [
  "....#####....",
  "...#######...",
  "...#.###.#...",
  "#..#######..#",
  "##..#.#.#..##",
  "###..###..###",
  "####.#.#.####",
  "#####.#.#####",
  "######.######",
  "######.######",
  "#####...#####",
];
/** The lift doors open and somebody looks out. */
export function drawDoors(t: number, title: string, line: string): DotDrawing[] {
  const open = Math.min(1, t * 2.4) * 22;
  const out: DotDrawing[] = [
    bar(6, 1, 34, 30, 90),
    bar(8, 3, 30, 28, 0),
    sprite(GHOST, 17, 14 - Math.min(1, t * 3) * 6 + (Math.floor(t * 12) % 2)),
  ];
  for (const side of [0, 1]) {
    const w = Math.max(0, Math.round(15 - open * 0.68));
    if (w > 0) out.push(bar(side ? 38 - w : 8, 3, w, 28, 160));
  }
  out.push(text(title, 5, false, 255, 85), text(line, 18, false, 180, 85));
  return out;
}
/** The staircase turns; the floors light up one by one. */
export function drawStairs(t: number, title: string, line: string): DotDrawing[] {
  const out: DotDrawing[] = [];
  const swing = Math.max(0, 1 - t * 2);
  for (let k = 0; k < 7; k++) {
    out.push(bar(4 + k * 5 + swing * (3 - k) * 2, 28 - k * 4, 6, 3, k / 7 < t * 2 ? 255 : 90));
  }
  out.push(text(title, 5, false, 255, 85), text(line, 18, false, 180, 85));
  return out;
}
/** A big word with a row of ghosts dancing under it. */
export function drawBall(t: number, title: string, line: string): DotDrawing[] {
  const out: DotDrawing[] = [];
  for (let k = 0; k < 8; k++) {
    const up = (Math.floor(t * 14) + k) % 2;
    out.push(sprite(GHOST.slice(0, 9), 2 + k * 16, 24 - up * 2, k % 2 ? 110 : 160));
  }
  out.push(text(title, 1), text(line, 12, false, 200));
  return out;
}
export function drawPoints(title: string, points: string): DotDrawing[] {
  return [text(title, 3), text(points, 14, true)];
}
/** The count and the player, with the hits that are left. */
export function drawDuel(left: number, seconds: number, time: number): DotDrawing[] {
  const bob = Math.floor(time / 240) % 2;
  const out: DotDrawing[] = [
    sprite(COUNT, 5, 10 + bob),
    text("THE COUNT IS ANGRY", 1, false, 255, 72),
    text(String(seconds), 14, true, 255, 110),
  ];
  for (let k = 0; k < 2; k++) out.push(bar(34 + k * 22, 17, 18, 7, k < left ? 255 : 60));
  return out;
}
/** One small picture for each night, with two poses. */
const ICONS: readonly (readonly [readonly string[], readonly string[]])[] = [
  // A pillow in the air, with feathers.
  [
    [
      "................",
      "..##########....",
      ".#..........#...",
      ".#.#......#.#...",
      "..#........#....",
      ".#.#......#.#...",
      ".#..........#...",
      "..##########....",
      "................",
      "...#.......#....",
      "........#.......",
      ".#...........#..",
      "......#.........",
    ],
    [
      "....##########..",
      "...#..........#.",
      "...#.#......#.#.",
      "....#........#..",
      "...#.#......#.#.",
      "...#..........#.",
      "....##########..",
      "................",
      "..#.......#.....",
      "......#.......#.",
      "...........#....",
      "....#...........",
      ".#.......#......",
    ],
  ],
  // A dancing couple.
  [
    [
      "...##....##.....",
      "..####..####....",
      "..####..####....",
      "...##....##.....",
      "..##########....",
      ".####....####...",
      "#.###....######.",
      "..###....######.",
      "..###...########",
      "..#.#...########",
      "..#.#....#..#...",
      ".##.##..##..##..",
      "................",
    ],
    [
      "................",
      "....##....##....",
      "...####..####...",
      "...####..####...",
      "....##....##....",
      "...##########...",
      "..####....####..",
      ".#.###....######",
      "...###...#######",
      "...#.#...#######",
      "..#...#...#..#..",
      ".##...##.##..##.",
      "................",
    ],
  ],
  // A sleepwalker in a night cap, with the arms out.
  [
    [
      "....###.........",
      "...######.......",
      "..#######.......",
      ".#.#####........",
      "...#..##........",
      "...#####........",
      "....###.........",
      "...##########...",
      "...##########...",
      "...#####........",
      "...#####........",
      "...##.##........",
      "..###.###.......",
    ],
    [
      "....###.........",
      "...######.......",
      "..#######.......",
      ".#.#####........",
      "...#..##........",
      "...#####........",
      "....###.........",
      "...##########...",
      "...##########...",
      "...#####........",
      "..######........",
      ".##...##........",
      ".##....###......",
    ],
  ],
  // A pipe with a tap and a leak.
  [
    [
      "......####......",
      ".......##.......",
      "......####......",
      "##############..",
      "###############.",
      "##############..",
      "...........###..",
      "...........###..",
      "...........###..",
      "...........###..",
      "............#...",
      "................",
      "............#...",
    ],
    [
      "......####......",
      ".......##.......",
      "......####......",
      "##############..",
      "###############.",
      "##############..",
      "...........###..",
      "...........###..",
      "...........###..",
      "...........###..",
      "................",
      "............#...",
      "...........###..",
    ],
  ],
  // A suitcase with a sticker.
  [
    [
      ".....######.....",
      ".....#....#.....",
      ".....#....#.....",
      ".##############.",
      ".#..#......#..#.",
      ".#..#.###..#..#.",
      ".#..#.###..#..#.",
      ".#..#.###..#..#.",
      ".#..#......#..#.",
      ".#..#......#..#.",
      ".##############.",
      "..##........##..",
      "................",
    ],
    [
      "................",
      ".....######.....",
      ".....#....#.....",
      ".....#....#.....",
      ".##############.",
      ".#..#......#..#.",
      ".#..#.###..#..#.",
      ".#..#.###..#..#.",
      ".#..#.###..#..#.",
      ".#..#......#..#.",
      ".#..#......#..#.",
      ".##############.",
      "..##........##..",
    ],
  ],
  // A dog that howls at the moon.
  [
    [
      "..........####..",
      ".........######.",
      ".........######.",
      "..#......######.",
      ".##.......####..",
      "####............",
      ".####...........",
      "..####..........",
      "..######........",
      "..########......",
      "..##.#####.#....",
      "..##..####.##...",
      ".###.######.#...",
    ],
    [
      "..........####..",
      "#........######.",
      ".##......######.",
      ".###.....######.",
      "..###.....####..",
      "..###...........",
      "..####..........",
      "..####..........",
      "..######........",
      "..########......",
      "..##.#####.#....",
      "..##..####..#...",
      ".###.######..#..",
    ],
  ],
];
/** What happens tonight: name, time and what is left to do. */
export function drawNight(
  n: number,
  name: string,
  done: number,
  need: number,
  seconds: number,
  time: number,
): DotDrawing[] {
  const pose = ICONS[n - 1]?.[Math.floor(time / 380) % 2] ?? [];
  const out: DotDrawing[] = [
    text(`NIGHT ${n}`, 1, false, 150, 61),
    text(name, 11, false, 255, 61),
    text(String(seconds), 8, true, 255, 114),
    sprite(pose, 2, 6),
  ];
  const wide = Math.floor(120 / need);
  for (let k = 0; k < need; k++) out.push(bar(4 + k * wide, 24, wide - 2, 6, k < done ? 255 : 70));
  return out;
}
/** A guest with a hat and a racket. */
const GUEST = [
  "....####........",
  "....####....###.",
  "..########.#.#.#",
  "....####...##.##",
  "....#..#...#.#.#",
  "....####....###.",
  "..########...#..",
  ".##########..#..",
  ".#.######.####..",
  ".#.######....#..",
  "...######.......",
  "...##..##.......",
  "...##..##.......",
  "..###..###......",
];
/** The score of the match on the roof, with both teams. */
export function drawMatch(mine: number, foes: number, title: string, time: number): DotDrawing[] {
  const hop = Math.floor(time / 260) % 2;
  return [
    text(title, 1),
    sprite(GUEST, 14, 13 + hop),
    text(`${mine}-${foes}`, 13, true),
    sprite(GHOST, 100, 17 - hop),
  ];
}
/** Balls in the bubbling pot. */
export function drawPot(balls: number, title: string, line: string, t: number): DotDrawing[] {
  const out: DotDrawing[] = [
    bar(5, 15, 34, 3, 200),
    bar(7, 18, 30, 9, 120),
    bar(11, 27, 22, 3, 120),
  ];
  for (let k = 0; k < balls; k++) {
    const drop = k === balls - 1 ? Math.min(1, t * 3) : 1;
    out.push(sprite([".###.", "#####", "#####", ".###."], 11 + k * 11, -4 + drop * 14));
  }
  for (let k = 0; k < 3; k++) {
    const up = (t * 26 + k * 5) % 14;
    out.push(bar(12 + k * 9, 14 - up * 0.8, 2, 2, 150));
  }
  out.push(text(title, 5, false, 255, 85), text(line, 18, false, 180, 85));
  return out;
}
/** The door to room 13, with a crack for every other knock. */
export function drawRoom(left: number, need: number, time: number): DotDrawing[] {
  const x = 8 + (Math.floor(time / 160) % 2);
  const out: DotDrawing[] = [
    // The frame, and the door itself with its number and handle.
    bar(x, 1, 30, 31, 170),
    bar(x + 2, 3, 26, 29, 0),
    text("13", 6, false, 255, x + 15),
    bar(x + 22, 18, 3, 3),
  ];
  const cracks = Math.floor(((need - left) / need) * 6);
  for (let k = 0; k < cracks; k++) {
    out.push(
      bar(x + 4 + ((k * 7) % 13), 16 + k * 2.4, 5, 1),
      bar(x + 8 + ((k * 7) % 13), 17 + k * 2.4, 3, 1),
    );
  }
  out.push(text("KNOCKS LEFT", 3, false, 190, 85), text(String(left), 14, true, 255, 85));
  return out;
}
