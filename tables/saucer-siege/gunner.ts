import type { DotDrawing } from "@bumpers/format";

/**
 * Rooftop Gunner (R-GUNNER): a small game on the dot display. The flipper buttons move the gun,
 * it fires by itself, and the launch button drops one H-bomb. One landed saucer ends it.
 */
export const TICK_MS = 40;
const FIELD = 96;
const ROOF = 26;
const PLANE_AT = 30;
const BOSS_AT = 50;
export const BOSS_HITS = 40;

export interface Gunner {
  tick: number;
  x: number;
  shots: { x: number; y: number }[];
  ships: { x: number; y: number; dx: number }[];
  pops: { x: number; y: number; until: number }[];
  hits: number;
  nextShip: number;
  bomb: boolean;
  /** The newsreel plane flies past once. Hitting it gives an extra ball. */
  plane: number | null;
  planeDone: boolean;
  boss: { x: number; y: number; dx: number; left: number } | null;
}
export type GunnerEvent = "zap" | "hit" | "plane" | "boss" | "bossHit" | "won" | "lost";

export const newGunner = (): Gunner => ({
  tick: 0,
  x: FIELD / 2,
  shots: [],
  ships: [],
  pops: [],
  hits: 0,
  nextShip: 10,
  bomb: true,
  plane: null,
  planeDone: false,
  boss: null,
});

const SHIP = ["...###...", ".#######.", "##.#.#.##", "..#####.."];
const GUN = ["...#...", "...#...", "..###..", ".#####.", "#######"];
const POP = ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"];
const PLANE = [
  "##...........",
  "###...####...",
  "#############",
  "#############",
  "...#######...",
  "......####...",
  ".......##....",
];
const BOSS = [
  ".........#######.........",
  ".......###########.......",
  ".....###############.....",
  "..#####################..",
  "#########################",
  "##..##..##..#..##..##..##",
  ".#######################.",
  "....#################....",
  "......##....#....##......",
];
const BOMB = ["..#..", ".###.", "#####", ".###.", "..#.."];
/** Roofs along the bottom: left edge, width, height. */
const HOUSES = [
  [0, 11, 5],
  [13, 7, 8],
  [22, 14, 4],
  [38, 8, 7],
  [48, 12, 3],
  [62, 7, 9],
  [71, 11, 5],
  [84, 12, 7],
] as const;

const bounce = (o: { x: number; dx: number }, half: number) => {
  o.x += o.dx;
  if (o.x < half) o.dx = Math.abs(o.dx);
  if (o.x > FIELD - half) o.dx = -Math.abs(o.dx);
};
const pop = (g: Gunner, x: number, y: number) => {
  g.pops.push({ x, y, until: g.tick + 6 });
};

export function stepGunner(
  g: Gunner,
  left: boolean,
  right: boolean,
  random: () => number,
): GunnerEvent[] {
  const out: GunnerEvent[] = [];
  g.tick++;
  if (left !== right) g.x = Math.min(FIELD - 4, Math.max(4, g.x + (left ? -2 : 2)));
  if (g.tick % 4 === 0) {
    g.shots.push({ x: g.x, y: ROOF - 1 });
    if (g.tick % 8 === 0) out.push("zap");
  }
  for (const shot of g.shots) shot.y -= 2;
  g.pops = g.pops.filter((p) => p.until > g.tick);

  if (!g.boss && g.hits + g.ships.length < BOSS_AT && g.tick >= g.nextShip) {
    g.ships.push({ x: 6 + random() * (FIELD - 12), y: -4, dx: (random() - 0.5) * 0.9 });
    g.nextShip = g.tick + Math.max(14, 38 - g.hits * 0.7);
  }
  for (const ship of g.ships) {
    ship.y += 0.18 + g.hits * 0.008;
    bounce(ship, 5);
  }
  const alive: Gunner["shots"] = [];
  for (const shot of g.shots) {
    const ship = g.ships.find(
      (s) => Math.abs(s.x - shot.x) <= 5 && shot.y >= s.y - 1 && shot.y <= s.y + 5,
    );
    if (ship) {
      g.ships = g.ships.filter((s) => s !== ship);
      g.hits++;
      pop(g, ship.x, ship.y);
      out.push("hit");
    } else if (g.plane !== null && Math.abs(g.plane - shot.x) <= 7 && shot.y < 8) {
      pop(g, g.plane, 3);
      g.plane = null;
      out.push("plane");
    } else if (
      g.boss &&
      Math.abs(g.boss.x - shot.x) <= 12 &&
      shot.y >= g.boss.y &&
      shot.y <= g.boss.y + 8
    ) {
      g.boss.left--;
      pop(g, shot.x, shot.y - 2);
      out.push("bossHit");
    } else if (shot.y > -2) alive.push(shot);
  }
  g.shots = alive;

  if (g.hits >= PLANE_AT && !g.planeDone) {
    g.planeDone = true;
    g.plane = -7;
  }
  if (g.plane !== null) {
    g.plane += 0.9;
    if (g.plane > FIELD + 7) g.plane = null;
  }
  if (g.hits >= BOSS_AT && !g.boss && g.ships.length === 0) {
    g.boss = { x: FIELD / 2, y: -9, dx: 0.7, left: BOSS_HITS };
    out.push("boss");
  }
  if (g.boss) {
    g.boss.y += 0.05;
    bounce(g.boss, 13);
    if (g.boss.left <= 0) out.push("won");
    else if (g.boss.y + 9 >= ROOF) out.push("lost");
  }
  if (g.ships.some((s) => s.y + 4 >= ROOF)) out.push("lost");
  return out;
}

/** Clears the sky once. Returns how many saucers it took; the mothership loses ten hits. */
export function gunnerBomb(g: Gunner): number {
  if (!g.bomb) return 0;
  g.bomb = false;
  for (const s of g.ships) pop(g, s.x, s.y);
  const n = g.ships.length;
  g.hits += n;
  g.ships = [];
  if (g.boss) g.boss.left -= 10;
  return n;
}

export function drawGunner(g: Gunner): DotDrawing[] {
  const out: DotDrawing[] = HOUSES.map(([x, w, h]) => ({
    t: "rect",
    x,
    y: 32 - h,
    w,
    h,
    level: 70,
  }));
  const sprite = (rows: readonly string[], x: number, y: number, level = 255) => {
    const wide = rows[0]?.length ?? 0;
    out.push({ t: "sprite", rows, x: Math.round(x - (wide - 1) / 2), y: Math.round(y), level });
  };
  for (const s of g.shots) out.push({ t: "rect", x: Math.round(s.x), y: s.y, w: 1, h: 2 });
  for (const s of g.ships) sprite(SHIP, s.x, s.y, 190);
  if (g.boss) {
    sprite(BOSS, g.boss.x, g.boss.y, 190);
  }
  if (g.plane !== null) sprite(PLANE, g.plane, 1);
  for (const p of g.pops) sprite(POP, p.x, p.y);
  sprite(GUN, g.x, ROOF + 1);
  out.push({ t: "rect", x: FIELD, y: 0, w: 32, h: 32, level: 0 });
  out.push({ t: "rect", x: FIELD, y: 0, w: 1, h: 32, level: 120 });
  const count = String(g.hits);
  out.push({ t: "text", text: count, x: 113 - count.length * 6, y: 3, big: true });
  if (g.boss) {
    out.push({ t: "rect", x: 98, y: 21, w: Math.ceil((28 * g.boss.left) / BOSS_HITS), h: 2 });
  }
  if (g.bomb) {
    out.push({ t: "sprite", rows: BOMB, x: 110, y: 25 });
  }
  return out;
}
