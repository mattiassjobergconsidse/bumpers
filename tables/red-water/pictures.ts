import type { DotDrawing } from "@bumpers/format";

/** Pictures for the dot display: a small animated figure on the left and two lines of text. */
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
const FIGURES = {
  fin: [
    ".........##.....",
    "........####....",
    ".......#####....",
    "......######....",
    ".....#######....",
    "....#######.....",
    "...########.....",
    "..#########.....",
    "..##########....",
    ".###########....",
    "################",
  ],
  blood: [
    ".......#........",
    "......###.......",
    "......###.......",
    ".....#####......",
    "....#######.....",
    "....#######.....",
    "....#.#####.....",
    ".....#####......",
    "................",
    ".##..####..##..#",
    "#..##....##..##.",
  ],
  eel: [
    "..#####.........",
    ".##.####........",
    ".#######........",
    "####.###........",
    ".....###...###..",
    "..######..#####.",
    ".......#.###.###",
    ".......####...##",
    "........##...##.",
    "............##..",
  ],
  ray: [
    ".......##.......",
    ".....######.....",
    "...##.####.##...",
    ".##############.",
    "################",
    ".##.########.##.",
    ".....######.....",
    ".......##.......",
    "........#.......",
    ".........##.....",
    "...........#....",
  ],
  hammer: [
    ".###############",
    ".#.#.........#.#",
    ".######...######",
    ".....######.....",
    ".....#######....",
    "......########..",
    ".....#.#######..",
    "........######..",
    ".........####.#.",
    "..........####..",
    "...........#....",
  ],
  tiger: [
    "........##......",
    ".......###.....#",
    "...########...##",
    ".##.#.#.#.####..",
    "####.#.#.#.###..",
    ".#..########..##",
    ".###...##......#",
    "........#.......",
  ],
  shark: [
    ".......##.......",
    "......####......",
    ".....######.....",
    "....##.##.##....",
    "....########....",
    "...##......##...",
    "...#.#.##.#.#...",
    "...#........#...",
    "...##.#..#.##...",
    "....########....",
    "...##########...",
    "..#..######..#..",
  ],
  frenzy: [
    "..#.........#...",
    ".###...#...###..",
    "#####.###.#####.",
    "......####......",
    ".##............#",
    "#..##..##..##.##",
    "....##....##....",
    ".#.....##.....#.",
    "###...####...###",
  ],
  swimmer: [
    ".......#........",
    "......#.........",
    ".....#..###.....",
    "....#..#####....",
    ".......#.#.#....",
    "...#...#####....",
    "....##..###..#..",
    "......#######...",
    ".......#####....",
    "##..##..##..##..",
    "..##..##..##..##",
  ],
  ring: [
    "....######......",
    "..##.####.##....",
    ".####....####...",
    ".###......###...",
    "##..........##..",
    "##..........##..",
    "##..........##..",
    ".###......###...",
    ".####....####...",
    "..##.####.##....",
    "....######......",
  ],
} as const;
export const FIN: readonly string[] = FIGURES.fin;
export type FigureName = keyof typeof FIGURES;
/** News: at most 16 letters in each line. The figure hops. */
export function drawNews(
  figure: FigureName,
  title: string,
  line: string,
  time: number,
): DotDrawing[] {
  const rows = FIGURES[figure];
  const hop = Math.floor(time / 240) % 2;
  return [
    { t: "sprite", rows, x: 3, y: Math.round((30 - rows.length) / 2) + hop, level: 255 },
    text(title, 6, false, 255, 74),
    text(line, 19, false, 190, 74),
  ];
}
/** An event with a clock: what is done and what is left. */
export function drawEvent(
  figure: FigureName,
  title: string,
  done: number,
  need: number,
  seconds: number,
  time: number,
): DotDrawing[] {
  const rows = FIGURES[figure];
  const hop = Math.floor(time / 300) % 2;
  const wide = Math.floor(82 / need);
  const out: DotDrawing[] = [
    { t: "sprite", rows, x: 3, y: Math.round((30 - rows.length) / 2) + hop, level: 255 },
    text(title, 3, false, 255, 62),
    text(String(seconds), 8, true, 255, 115),
  ];
  for (let k = 0; k < need; k++) {
    out.push(bar(22 + k * wide, 20, Math.max(1, wide - 2), 7, k < done ? 255 : 70));
  }
  return out;
}
/** A big number in the middle, for the best moments. */
export const drawPoints = (title: string, points: string): DotDrawing[] => [
  text(title, 3),
  text(points, 14, true),
];
/** The fin is up while time runs: hit it! */
export function drawFin(line: string, left: number, time: number): DotDrawing[] {
  const peep = Math.round(Math.abs(((time / 700) % 2) - 1) * 5);
  return [
    { t: "sprite", rows: FIGURES.fin, x: 10, y: 8 + peep, level: 255 },
    bar(4, 22, 30, 10, 90),
    text("HIT THE FIN", 4, false, 255, 82),
    text(line, 14, false, 200, 82),
    bar(46, 26, Math.max(1, Math.round(74 * Math.min(1, left))), 3),
  ];
}
