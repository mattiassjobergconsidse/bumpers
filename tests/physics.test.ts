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
