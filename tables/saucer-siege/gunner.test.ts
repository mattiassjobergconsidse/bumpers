import { Rng } from "@bumpers/sim";
import { expect, it } from "vitest";
import { drawGunner, type Gunner, gunnerBomb, newGunner, stepGunner } from "./gunner";

/** Aims at the lowest saucer, but sees the sky `delay` ticks late. */
function playGunner(seed: number, delay: number) {
  const rng = new Rng(seed);
  const g = newGunner();
  const seen: Gunner["ships"][] = [];
  let plane = false;
  for (let i = 0; i < 8000; i++) {
    seen.push(structuredClone(g.ships));
    const old = seen[Math.max(0, seen.length - 1 - delay)] ?? [];
    const low = [...old].sort((a, b) => b.y - a.y)[0];
    const goal = g.boss?.x ?? low?.x ?? 48;
    if ((low?.y ?? 0) > 17) gunnerBomb(g);
    const events = stepGunner(g, goal < g.x - 2, goal > g.x + 2, () => rng.next());
    if (events.includes("plane")) plane = true;
    if (events.includes("won")) return { won: true, hits: g.hits, plane, ticks: g.tick };
    if (events.includes("lost")) return { won: false, hits: g.hits, plane, ticks: g.tick };
  }
  throw new Error("The game never ended");
}

it("ends by itself when nobody plays", () => {
  const g = newGunner();
  const rng = new Rng(1);
  let ticks = 0;
  while (!stepGunner(g, false, false, () => rng.next()).includes("lost")) ticks++;
  expect(ticks).toBeLessThan(3000);
});
it("can be won by a good player and is hard for a slow one", () => {
  const games = (delay: number) => Array.from({ length: 30 }, (_, i) => playGunner(i + 1, delay));
  const good = games(5);
  const slow = games(25);
  expect(good.filter((x) => x.won).length).toBeGreaterThan(5);
  const mean = (l: { hits: number }[]) => l.reduce((n, x) => n + x.hits, 0) / l.length;
  expect(mean(slow)).toBeLessThan(mean(good));
});
it("has one bomb, and draws only inside the display", () => {
  const g = newGunner();
  g.ships.push({ x: 20, y: 5, dx: 0 }, { x: 60, y: 9, dx: 0 });
  expect(gunnerBomb(g)).toBe(2);
  expect(gunnerBomb(g)).toBe(0);
  for (const d of drawGunner(g)) expect(d.x).toBeLessThan(128);
});
