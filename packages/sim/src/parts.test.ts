import { type Command, tableSchema } from "@bumpers/format";
import { expect, it } from "vitest";
import { World } from "./world";

const base = [
  { type: "plunger", id: "plunger", pos: [493, 62] },
  { type: "drain", id: "drain", y: 40 },
];
const world = (...parts: object[]) =>
  new World(
    tableSchema.parse({
      formatVersion: 1,
      id: "t",
      title: "T",
      description: "d",
      era: "video",
      playfield: { width: 514, length: 1168 },
      parts: [...base, ...parts],
    }),
    1,
  );
const put = (w: World, x: number, y: number, vx = 0, vy = 0, z = 13.5) => {
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  const ball = w.balls[0];
  if (!ball) throw new Error("no ball");
  Object.assign(ball, { x: x / 1000, y: y / 1000, z: z / 1000, vx, vy, vz: 0 });
  return ball;
};
const run = (w: World, ms: number) => {
  const seen: string[] = [];
  for (let i = 0; i < ms; i++)
    for (const e of w.advance([])) if (e.t === "switch" && e.closed) seen.push(e.id);
  return seen;
};
const coil = (id: string, action: "enable" | "lower" | "fire"): Command => ({
  t: "coil",
  id,
  action,
});

it("a ball stays in a lower playfield, and balls above roll over its window", () => {
  const cellar = [
    [200, 400],
    [350, 400],
    [350, 600],
    [200, 600],
  ];
  const w = world(
    { type: "deck", id: "cellar", z: -60, outline: cellar },
    { type: "wall", deck: "cellar", path: cellar, closed: true, height: 58 },
    { type: "target", id: "above", a: [240, 640], b: [300, 640], switch: "above" },
  );
  const low = put(w, 270, 560, 0.4, 1, -46.5);
  run(w, 3000);
  expect(low.y).toBeGreaterThan(0.39);
  expect(low.y).toBeLessThan(0.45);
  expect(low.z).toBeCloseTo(-0.0465, 3);
  const high = put(w, 270, 380, 0, 1.6);
  Object.assign(w.balls[0] ?? {}, { x: 0.27, y: 0.38, z: 0.0135, vx: 0, vy: 1.6 });
  expect(run(w, 400)).toContain("above");
  expect(high.z).toBeGreaterThan(-0.05);
});
it("a launcher throws the ball where it points, and a stop holds it still", () => {
  const w = world({
    type: "kicker",
    id: "gun",
    pos: [250, 300],
    switch: "gun",
    aim: { from: 0, to: 180, speed: 1, stops: [90] },
    eject: { velocity: [0, 0, 0], jitter: 0 },
  });
  const ball = put(w, 250, 300);
  run(w, 5);
  expect(ball.heldBy).toBe("gun");
  w.apply(coil("gun.1", "enable"));
  w.apply(coil("gun", "fire"));
  expect(ball.vx).toBeCloseTo(0, 5);
  expect(ball.vy).toBeCloseTo(1, 5);
});
it("a hanging spinner only turns when it is down", () => {
  const w = world({
    type: "spinner",
    id: "cap",
    a: [230, 500],
    b: [270, 500],
    switch: "cap",
    raised: true,
  });
  put(w, 250, 470, 0, 2);
  expect(run(w, 500)).not.toContain("cap");
  w.apply(coil("cap", "lower"));
  run(w, 300);
  Object.assign(w.balls[0] ?? {}, { x: 0.25, y: 0.47, vx: 0, vy: 2 });
  expect(run(w, 500)).toContain("cap");
});
it("a kicking target throws the ball back", () => {
  const w = world({
    type: "target",
    id: "fist",
    a: [230, 500],
    b: [270, 500],
    switch: "fist",
    kick: 2.5,
  });
  const ball = put(w, 250, 470, 0, 0.8);
  expect(run(w, 40)).toContain("fist");
  expect(ball.vy).toBeLessThan(-2);
});
it("a hinged target lets balls through from behind, and can be taken away", () => {
  const w = world({
    type: "target",
    id: "fist",
    a: [230, 500],
    b: [270, 500],
    switch: "fist",
    kick: 2,
    pass: [0, -1],
  });
  const ball = put(w, 250, 530, 0, -1);
  expect(run(w, 100)).toEqual([]);
  expect(ball.y).toBeLessThan(0.47);
  Object.assign(ball, { x: 0.25, y: 0.46, vx: 0, vy: 1.5 });
  expect(run(w, 60)).toEqual(["fist"]);
  w.apply(coil("fist", "lower"));
  Object.assign(ball, { x: 0.25, y: 0.46, vx: 0, vy: 1.5 });
  expect(run(w, 100)).toEqual([]);
  expect(ball.y).toBeGreaterThan(0.53);
});
