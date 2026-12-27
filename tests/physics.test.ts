import { Game } from "@bumpers/game";
import { World } from "@bumpers/sim";
import { describe, expect, it } from "vitest";
import { loadTable } from "../scripts/tables";

const { table } = await loadTable("testbench");
function place(x: number, y: number, vx: number, vy: number, seed = 1) {
  const w = new World(table, seed);
  w.apply({ t: "flippers", on: true });
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  const ball = w.balls[0];
  if (!ball) throw new Error("no ball was served");
  Object.assign(ball, { x: x / 1000, y: y / 1000, vx, vy });
  return { w, ball };
}
const wait = (w: World, ms: number) => {
  for (let i = 0; i < ms; i++) w.advance([]);
};

describe("flippers", () => {
  it("a later flip sends the ball further to the outside, in small steps", () => {
    const angles: number[] = [];
    for (let delay = 130; delay <= 210; delay += 5) {
      const { w, ball } = place(129, 239, 0.45, -0.26);
      wait(w, 100 + delay);
      w.advance([{ key: "left", down: true }]);
      wait(w, 60);
      angles.push((Math.atan2(ball.vx, ball.vy) * 180) / Math.PI);
    }
    for (let i = 1; i < angles.length; i++) {
      expect(angles[i]).toBeGreaterThan((angles[i - 1] as number) - 1);
      expect(angles[i]).toBeLessThan((angles[i - 1] as number) + 9);
    }
    expect((angles.at(-1) as number) - (angles[0] as number)).toBeGreaterThan(25);
  });
  it("a raised flipper cradles the ball", () => {
    const { w, ball } = place(134, 236, 0, 0);
    w.advance([{ key: "left", down: true }]);
    wait(w, 5000);
    expect(ball.y).toBeGreaterThan(0.19);
    expect(Math.abs(ball.vx) + Math.abs(ball.vy)).toBeLessThan(0.05);
  });
  it("a ball falling on a flipper at rest bounces over to the other side", () => {
    const { w, ball } = place(196, 420, 0, -0.6);
    let across = false;
    for (let i = 0; i < 1500; i++) {
      w.advance([]);
      if (ball.x > 0.26 && ball.y > 0.17) across = true;
    }
    expect(across).toBe(true);
  });
  it("sends the ball up the table at a realistic speed", () => {
    const { w, ball } = place(129, 239, 0.45, -0.26);
    wait(w, 240);
    w.advance([{ key: "left", down: true }]);
    wait(w, 60);
    const speed = Math.hypot(ball.vx, ball.vy);
    expect(speed).toBeGreaterThan(2.2);
    expect(speed).toBeLessThan(6);
  });
});

it("no ball passes through a wall in 3,000 hard shots", () => {
  for (let i = 0; i < 3000; i++) {
    const a = i * 2.399963;
    const { w, ball } = place(240, 480 + (i % 7) * 12, 9 * Math.cos(a), 9 * Math.sin(a), i);
    for (let t = 0; t < 300; t++) {
      w.advance([]);
      if (w.balls.length === 0) break;
      expect(ball.x > 0 && ball.x < 0.514 && ball.y < 1.067 && ball.z < 0.4).toBe(true);
    }
  }
});
it("balls never overlap for long", () => {
  const { w } = place(240, 600, 0.1, 0);
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  const [a, b] = w.balls;
  if (!a || !b) throw new Error("two balls expected");
  Object.assign(b, { x: 0.243, y: 0.7, vx: 0, vy: -1.5 });
  wait(w, 400);
  expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeGreaterThan(0.0265);
});

it("a ball knocked into the air stays inside the cabinet and under the glass", () => {
  for (const [vx, vy, vz] of [
    [-3, 0.3, 1],
    [3, 0.3, 1],
    [0.2, 5, 1.2],
    [0, 0, 5],
  ] as const) {
    const { w, ball } = place(257, 600, vx, vy);
    Object.assign(ball, { z: 0.09, vz });
    for (let i = 0; i < 600 && w.balls.length > 0; i++) {
      w.advance([]);
      expect(ball.x).toBeGreaterThan(0.01);
      expect(ball.x * 1000).toBeLessThan(table.playfield.width - 10);
      expect(ball.y * 1000).toBeLessThan(table.playfield.length - 10);
      expect(ball.z).toBeLessThan(0.131);
    }
  }
});

it.each([
  // Only a flying ball can end up in these places.
  ["inside the right slingshot", 0.3707, 0.3193],
  ["behind the left targets", 0.0215, 0.4708],
])("a ball stuck %s is launched again", async (_, x, y) => {
  const module = await loadTable("saucer-siege");
  const game = new Game(module, "stuck");
  game.step([{ key: "start", down: true }]);
  for (let i = 0; i < 500; i++) game.step();
  const ball = game.world.balls[0];
  if (!ball) throw new Error("no ball was served");
  Object.assign(ball, { x, y, vx: 0, vy: 0 });
  for (let i = 0; i < 30_000 && game.rescues === 0; i++) game.step();
  expect(game.rescues).toBe(1);
  expect(game.world.ballCount).toBe(1);
  expect(game.rules.state.ballsInPlay).toBe(1);
});

it("a captive ball reports hits, moves and comes back", async () => {
  const { table: harbour } = await loadTable("harbour-havoc");
  const w = new World(harbour, 1);
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  const ball = w.balls[0];
  if (!ball) throw new Error("no ball was served");
  Object.assign(ball, { x: 0.179, y: 0.7, vx: 0, vy: 2 });
  let hits = 0;
  let far = 0;
  for (let i = 0; i < 1500; i++) {
    for (const e of w.advance([])) if (e.t === "switch" && e.id === "anchor" && e.closed) hits++;
    far = Math.max(far, w.snapshot().parts["anchor"] ?? 0);
  }
  expect(hits).toBe(1);
  expect(far).toBeGreaterThan(0.5);
  expect(w.snapshot().parts["anchor"]).toBe(0);
});
it("a magnet holds a ball in sight and lets go", async () => {
  const { table: harbour } = await loadTable("harbour-havoc");
  const w = new World(harbour, 1);
  w.apply({ t: "coil", id: "magnet", action: "enable" });
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  w.apply({ t: "launch" });
  let held = false;
  for (let i = 0; i < 6000 && !held; i++) {
    held = w.advance([]).some((e) => e.t === "switch" && e.id === "magnet" && e.closed);
  }
  expect(held).toBe(true);
  expect(w.snapshot().balls[0]?.hidden).toBe(false);
  w.apply({ t: "coil", id: "magnet", action: "fire" });
  w.apply({ t: "coil", id: "magnet", action: "disable" });
  for (let i = 0; i < 800; i++) w.advance([]);
  expect(w.balls[0]?.y ?? 0).toBeLessThan(0.7);
});
