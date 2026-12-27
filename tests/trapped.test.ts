import { Game } from "@bumpers/game";
import { expect, it } from "vitest";
import table from "../tables/moat-mayhem";

it("a ball that keeps falling back into the same pocket is launched again", () => {
  // Without the hidden tunnel this pocket has no way out.
  const parts = table.table.parts.filter((p) => !("id" in p && p.id === "lostR"));
  const g = new Game({ ...table, table: { ...table.table, parts } }, "pocket");
  g.step([{ key: "start", down: true }]);
  for (let i = 0; i < 500; i++) g.step();
  Object.assign(g.world.balls[0] ?? {}, { x: 0.459, y: 0.52, z: 0.0135, vx: 0, vy: 0 });
  for (let i = 0; i < 40_000 && g.rescues === 0; i++) g.step();
  expect(g.rescues).toBe(1);
  expect(g.searches).toBeLessThan(10);
});
