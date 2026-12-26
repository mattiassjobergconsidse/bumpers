import type { Command, InputEdge, SimEvent } from "@bumpers/format";
import { expect, it } from "vitest";
import { defineRules, format, RulesRuntime, short } from "./index";

const rules = defineRules<{ n: number }>({
  ballSaveMs: 1000,
  initial: () => ({ n: 0 }),
  bonus: (c) => c.state.n * 10,
  on: {
    "switch:a": (c) => {
      c.state.n++;
      c.score(100);
    },
    "switch:multi": (c) => c.addBalls(1),
  },
  lamps: (c) => ({ lit: c.state.n > 0 ? "on" : "off" }),
});
const START: InputEdge[] = [{ key: "start", down: true }];
const sw = (id: string): SimEvent => ({ t: "switch", id, closed: true });
const PLUNGE: SimEvent = { t: "fire", part: "plunger", kind: "plunger" };
const DRAIN: SimEvent = { t: "drain" };

function run() {
  const r = new RulesRuntime(rules, 1);
  const wait = (ms: number): Command[] => {
    const out: Command[] = [];
    for (let i = 0; i < ms; i++) out.push(...r.handle([], []));
    return out;
  };
  return { r, wait };
}

it("plays three balls, adds bonus and ends the game", () => {
  const { r, wait } = run();
  expect(r.handle([], START)).toContainEqual({ t: "serveBall", auto: false });
  for (let ball = 1; ball <= 3; ball++) {
    expect(r.view().players[0]?.ball).toBe(ball);
    r.handle([PLUNGE], []);
    r.handle([sw("a")], []);
    wait(1200);
    r.handle([DRAIN], []);
    expect(r.view().phase).toBe("bonus");
    wait(2300);
  }
  expect(r.view().phase).toBe("over");
  // 3 × 100 for the switch, bonus 10 + 20 + 30.
  expect(r.view().players[0]?.score).toBe(360);
});
it("returns a ball lost during ball save", () => {
  const { r } = run();
  r.handle([], START);
  r.handle([PLUNGE], []);
  expect(r.handle([DRAIN], [])).toContainEqual({ t: "serveBall", auto: true });
  expect(r.view().phase).toBe("playing");
});
it("takes turns between players", () => {
  const { r, wait } = run();
  r.handle([], START);
  r.handle([], START);
  r.handle([PLUNGE], []);
  wait(1200);
  r.handle([DRAIN], []);
  wait(2300);
  expect(r.view().current).toBe(1);
  expect(r.view().players.map((p) => p.ball)).toEqual([2, 1]);
});
it("keeps the ball going until every multiball ball is lost", () => {
  const { r, wait } = run();
  r.handle([], START);
  r.handle([PLUNGE, sw("multi")], []);
  wait(1200);
  r.handle([DRAIN], []);
  expect(r.view().phase).toBe("playing");
  r.handle([DRAIN], []);
  expect(r.view().phase).toBe("bonus");
});
it("switches off the flippers and pays no bonus on a tilt", () => {
  const { r } = run();
  r.handle([], START);
  r.handle([sw("a")], []);
  expect(r.handle([{ t: "tilt" }], [])).toContainEqual({ t: "flippers", on: false });
  r.handle([sw("a")], []);
  r.handle([DRAIN], []);
  expect(r.view().players[0]?.score).toBe(100);
});
it("keeps its state as plain JSON", () => {
  const { r } = run();
  r.handle([], START);
  r.handle([sw("a")], []);
  expect(JSON.parse(JSON.stringify(r.state))).toEqual(r.state);
});
it("formats scores", () => {
  expect(format(1234567)).toBe("1,234,567");
  expect(short(2_500_000_000)).toBe("2.5B");
});
