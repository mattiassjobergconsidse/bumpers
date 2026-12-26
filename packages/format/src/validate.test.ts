import { expect, it } from "vitest";
import { parseTable } from "./validate";

const good = {
  formatVersion: 1,
  id: "demo",
  title: "Demo",
  era: "em",
  playfield: { width: 500, length: 1000 },
  parts: [
    { type: "plunger", id: "plunger", pos: [480, 60] },
    { type: "drain", id: "drain", y: 40 },
  ] as unknown[],
};
const withPart = (...parts: unknown[]) => ({ ...good, parts: [...good.parts, ...parts] });

it("accepts a minimal table and fills in defaults", () => {
  expect(parseTable(good).ball.diameter).toBe(27);
});
it("names the part when a value is wrong", () => {
  expect(() =>
    parseTable(withPart({ type: "popBumper", id: "jet9", pos: [1], switch: "jet" })),
  ).toThrow(/jet9/);
});
it("reports duplicate ids", () => {
  const post = { type: "post", id: "p", pos: [100, 100] };
  expect(() => parseTable(withPart(post, post))).toThrow(/"p" is used more than once/);
});
it("reports parts outside the playfield", () => {
  expect(() => parseTable(withPart({ type: "post", pos: [900, 100] }))).toThrow(/outside/);
});
it("reports a ramp diverter that leads nowhere", () => {
  const ramp = {
    type: "ramp",
    id: "r",
    path: [
      [100, 100, 0],
      [100, 300, 60],
    ],
    diverter: { id: "d", at: 0.5, to: "nowhere" },
  };
  expect(() => parseTable(withPart(ramp))).toThrow(/unknown kicker "nowhere"/);
});
it("needs exactly one plunger and drain", () => {
  expect(() => parseTable({ ...good, parts: [] })).toThrow(/exactly one plunger/);
});
