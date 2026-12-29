import type { DotDrawing } from "@bumpers/format";

const text = (words: string, y: number, big = false, level = 255, mid = 64): DotDrawing => ({
  t: "text",
  text: words,
  x: Math.max(0, Math.round(mid - (words.length * (big ? 12 : 6)) / 2)),
  y,
  big,
  level,
});
const bar = (x: number, y: number, w: number, h: number, level = 255): DotDrawing => ({
  t: "rect",
  x: Math.round(x),
  y: Math.round(y),
  w: Math.round(w),
  h: Math.round(h),
  level,
});
/** Those who are out tonight, for the dot display. All our own drawings. */
const FIGURES = {
  // A bent man with long wet hair, and his bow across the strings.
  nacken: [
    ".....#####......",
    "....#######.....",
    "...###...###....",
    "...##.#.#.##....",
    "...##.....##..#.",
    "..###.###.##.#..",
    "..####...###....",
    ".#####.####.....",
    ".##.#.#.#.##....",
    ".#..#######.#...",
    "...###.#.####...",
    "..##.###...##...",
    "..#...#.....#...",
    "~~~~~~~~~~~~~~~~",
    "................",
    ".~~~~..~~~~..~~.",
  ].map((r) => r.replaceAll("~", "#")),
  // A woman from behind: long hair, and a trunk where her back should be.
  huldra: [
    "......####......",
    ".....######.....",
    "....########....",
    "....########....",
    "....########....",
    "...##########...",
    "...###....###...",
    "..###..##..###..",
    "..##..#..#..##..",
    "..##..#..#..##..",
    "...##..##..##...",
    "...###....###...",
    "....########....",
    "....######.##...",
    "...#######..##..",
    "...########..#..",
    "..#########..##.",
    "..##########.##.",
  ],
  wolf: [
    "..#.........#...",
    "..##.......##...",
    "..###.....###...",
    "..###########...",
    ".#############..",
    ".##..#####..##..",
    ".###..###..###..",
    ".#############..",
    "..###########...",
    "...#########....",
    "...##.....##....",
    "....#.###.#.....",
    "....##.#.##.....",
    "....#.#.#.#.....",
    "....#######.....",
    ".....#.#.#......",
    ".....#####......",
    "......###.......",
  ],
  // The first one who was buried in the churchyard was not a man.
  grim: [
    ".......#........",
    ".....#####......",
    ".......#........",
    ".......#........",
    ".....#####......",
    "....#######.....",
    "...##..#..##....",
    "...##..#..##....",
    "...####.####....",
    "....#######.....",
    "....#.#.#.#.....",
    ".....#####......",
    "...#########....",
    "..###########...",
    "..##.#####.##...",
    ".##..#####..##..",
    ".##..#####..##..",
    "################",
  ],
  mara: [
    "....######......",
    "...########.....",
    "..##########....",
    "..#..####..#....",
    "..#.#.##.#.#....",
    "..#..####..#....",
    "..####..####....",
    "...###..###.....",
    "....######......",
    "...#..##..#.....",
    "..##########....",
    ".##.######.##...",
    ".#..######..#...",
    "##.########.##..",
    "#..##....##..#..",
    "...............#",
    "################",
    "################",
  ],
  rider: [
    ".....###........",
    "...#######......",
    ".....###........",
    ".#...###........",
    "..#.#####.......",
    "...#######..##..",
    "....#####..####.",
    "....####..######",
    "..##############",
    ".###########..##",
    "############....",
    "#.##########....",
    "#.##......###...",
    "..#.#....#..#...",
    ".#...#..#....#..",
    ".#...#..#.....#.",
  ],
  sun: [
    ".......#........",
    ".......#........",
    "..#...........#.",
    "...#..###....#..",
    ".....#####......",
    "....#######.....",
    "....#######.....",
    "##..#######..##.",
    "....#######.....",
    "....#######.....",
    ".....#####......",
    "...#..###..#....",
    "..#.........#...",
    "................",
    "################",
  ],
} satisfies Record<string, string[]>;
export type FigureName = keyof typeof FIGURES;

const sprite = (figure: FigureName, hop = 0): DotDrawing => {
  const rows = FIGURES[figure];
  return { t: "sprite", rows, x: 3, y: Math.round((30 - rows.length) / 2) + hop, level: 255 };
};
export const drawNews = (
  figure: FigureName,
  title: string,
  line: string,
  time: number,
): DotDrawing[] => [
  sprite(figure, Math.floor(time / 240) % 2),
  text(title, 6, false, 255, 74),
  text(line, 19, false, 190, 74),
];
/** Which tale: the flippers turn the page. */
export const drawChoice = (
  figure: FigureName,
  title: string,
  line: string,
  seconds: number,
): DotDrawing[] => [
  sprite(figure),
  text(title, 4, false, 255, 74),
  text(line, 14, false, 190, 74),
  text(`<  ${seconds}  >`, 24, false, 140, 74),
];
/** A tale with a candle that burns down. */
export const drawClock = (
  figure: FigureName,
  title: string,
  line: string,
  seconds: number,
  full: number,
): DotDrawing[] => [
  sprite(figure),
  text(title, 4, false, 255, 74),
  text(line, 14, false, 200, 74),
  bar(22, 25, 104, 4, 60),
  bar(22, 25, Math.min(104, Math.max(0, (seconds * 104) / full)), 4, 255),
];
export const drawPoints = (title: string, points: string): DotDrawing[] => [
  text(title, 3),
  text(points, 14, true),
];
/** Lussi night: one window goes light for every hour. */
export const drawHours = (hour: number, hours: number): DotDrawing[] => [
  text(hour === 0 ? "MIDNIGHT" : `${hour} O'CLOCK`, 3),
  ...Array.from({ length: hours }, (_, i) => bar(14 + i * 17, 14, 13, 13, i < hour ? 255 : 50)),
];
