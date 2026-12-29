import type { Command, InputEdge, SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { World } from "@bumpers/sim";
import { expect, it } from "vitest";
import table from ".";
import rules from "./rules";

const M = 1_000_000;
function game(ready = true) {
  const r = new RulesRuntime(rules, 3);
  r.handle([], [{ key: "start", down: true }]);
  const out: Command[] = [];
  const hit = (...ids: string[]) => {
    for (const id of ids) {
      out.push(...r.handle([{ t: "switch", id, closed: true } as SimEvent], []));
      out.push(...r.handle([{ t: "switch", id, closed: false } as SimEvent], []));
    }
  };
  const wait = (ms: number) => {
    for (let i = 0; i < ms; i++) out.push(...r.handle([], []));
  };
  const press = (key: InputEdge["key"], ms = 0) => {
    out.push(...r.handle([], [{ key, down: true }]));
    wait(ms);
    out.push(...r.handle([], [{ key, down: false }]));
  };
  // biome-ignore lint/suspicious/noExplicitAny: tests look into the table's private state
  const state = () => r.state.players[0]?.state as any;
  const score = () => r.state.players[0]?.score ?? 0;
  const drain = () => out.push(...r.handle([{ t: "drain" }], []));
  const launch = () => r.handle([{ t: "fire", part: "plunger", kind: "plunger" }], []);
  const last = (id: string) =>
    out
      .flatMap((c) => (c.t === "coil" && c.id === id && c.action !== "fire" ? [c.action] : []))
      .at(-1);
  if (ready) {
    launch();
    state().skill = 0;
    for (let i = 0; i < 100; i++) r.handle([], []);
  }
  return { r, out, hit, wait, press, state, score, drain, launch, last };
}
type G = ReturnType<typeof game>;
const GO: Record<string, string> = { rampL: "rampLMade", rampR: "rampRMade", spin: "spinner" };
/** Shots, far enough apart not to be combos. */
const go = (g: G, ...shots: string[]) => {
  for (const x of shots) {
    g.wait(5100);
    if (x === "under") g.hit("underRamp");
    else g.hit(GO[x] ?? x);
  }
};
const start = (g: G, at: number) => {
  Object.assign(g.state(), { part: at < 4 ? 0 : 1, ready: true, done: [] });
  g.state().pick = at % 4;
  g.hit("underRamp");
  expect(g.state().pattern).toMatchObject({ at, phase: 0 });
};
/** Down the hatch and up again, through the cellar. */
const down = (g: G, ...inside: string[]) => {
  expect(g.last("hatch")).toBe("enable");
  g.hit("hatch", ...inside, "cellarUp", "tubeL");
};

it("R-PATTERNS: the first ball lets you choose a part of the book", () => {
  const g = game(false);
  g.press("left");
  expect(g.state().part).toBe(1);
  g.press("right");
  g.press("right");
  g.launch();
  g.press("right");
  expect(g.state().part).toBe(1);
});
it("R-SKILL: the lit letter, and the harder one with a held flipper", () => {
  const g = game(false);
  g.hit("shooterLane");
  const lit = g.state().skill;
  g.wait(900);
  expect(g.state().skill).toBe((lit % 6) + 1);
  g.launch();
  g.hit(`blood${g.state().skill}`);
  expect(g.score()).toBeGreaterThan(1.5 * M);
  const h = game(false);
  h.hit("shooterLane");
  h.r.handle([], [{ key: "left", down: true }]);
  h.launch();
  const x = h.state().sharp;
  expect(x).not.toBe("");
  h.hit(GO[x] ?? x);
  expect(h.score()).toBeGreaterThan(3 * M);
});
it("R-PATTERNS: one ramp lights the first, two the second; the book turns the page", () => {
  const g = game();
  go(g, "rampL");
  expect(g.state().ready).toBe(true);
  expect(g.last("under")).toBe("enable");
  g.hit("book");
  g.hit("underRamp");
  expect(g.state().pattern.at).toBe(1);
  expect(g.last("under")).toBe("disable");
  g.hit("blood1", "blood2", "blood3", "blood4", "charm1");
  expect(g.state().done).toEqual([1]);
  g.wait(40_000);
  expect(g.state().pattern).toBeNull();
  go(g, "rampL");
  expect(g.state().ready).toBe(false);
  go(g, "rampR");
  expect(g.state().ready).toBe(true);
  const next = g.state().pick;
  g.press("launch");
  expect(g.state()).toMatchObject({ ready: false, pick: next + 1 });
});
it("R-PATTERN-1: four targets, the hatch, red shots and a super", () => {
  const g = game();
  start(g, 0);
  expect(g.last("hatchBank")).toBe("raise");
  g.hit("hatch3", "hatch1", "hatch2", "hatch3", "hatch1");
  down(g);
  expect(g.state().done).toEqual([0]);
  go(g, "orbitL", "rampL", "room", "rampR");
  const was = g.score();
  down(g);
  expect(g.score() - was).toBeGreaterThanOrEqual(6 * M);
  expect(g.state().pattern.count).toBe(0);
});
it("R-PATTERN-1: too slow for the hatch costs one more target", () => {
  const g = game();
  start(g, 0);
  g.hit("hatch1", "hatch2", "hatch3", "hatch1");
  g.wait(15_000);
  expect(g.state().pattern).toMatchObject({ phase: 0, count: 3 });
});
it("R-PATTERN-3: four trees, then scare and hide four times", () => {
  const g = game();
  start(g, 2);
  for (let round = 0; round < 4; round++) {
    for (let i = 0; i < 4 && g.state().pattern.phase === 0; i++) go(g, g.state().pattern.lit[0]);
    go(g, "room");
    down(g);
  }
  g.wait(200);
  expect(g.state()).toMatchObject({ done: [2], pattern: null });
});
it("R-PATTERN-4: both ramps, dig, and two balls until one is lost", () => {
  const g = game();
  start(g, 3);
  g.hit("rampLMade", "rampRMade");
  down(g, "stairs");
  expect(g.r.state.ballsInPlay).toBe(2);
  const v = g.state().pattern.value;
  g.hit("charm2");
  expect(g.state().pattern.value).toBe(v + 100_000);
  g.wait(20_000);
  g.drain();
  expect(g.state()).toMatchObject({ done: [3], pattern: null });
});
it("R-PATTERN-5: dance, blue shots, two hollows and the last waltz", () => {
  const g = game();
  start(g, 4);
  for (let i = 0; i < 40; i++) g.hit("spinner");
  go(g, "orbitL", "orbitR", "room", "spin", "orbitL");
  down(g);
  expect(g.last("eli")).toBe("raise");
  g.hit("eli", "june");
  expect(g.state()).toMatchObject({ done: [4], pattern: { phase: 3 } });
  const left = g.r.state.timers.find((t) => t.name === "pattern")?.at ?? 0;
  g.hit(GO[g.state().pattern.lit[0]] ?? g.state().pattern.lit[0]);
  expect(g.r.state.timers.find((t) => t.name === "pattern")?.at ?? 0).toBeGreaterThan(left);
});
it("R-PATTERN-6: three hits, the hatch, five fingers and a super", () => {
  const g = game();
  start(g, 5);
  g.hit("hand", "hand", "hand");
  down(g);
  expect(g.r.state.ballsInPlay).toBe(2);
  go(g, "orbitL", "rampL", "spin", "room", "cabinDoor");
  const was = g.score();
  g.hit("hand");
  expect(g.score() - was).toBeGreaterThan(8 * M);
});
it("R-PATTERN-7: blue arrows, three places to hide, run", () => {
  const g = game();
  start(g, 6);
  go(g, "orbitL", "spin", "room", "orbitR");
  expect(g.last("under")).toBe("enable");
  go(g, "under", "scoop");
  down(g);
  expect(g.state()).toMatchObject({ done: [6], pattern: { phase: 2 } });
});
it("R-PATTERN-8: red shots, hatch targets light buttons", () => {
  const g = game();
  start(g, 7);
  for (const x of [...g.state().pattern.lit]) go(g, x === "cabin" ? "cabinDoor" : x);
  expect(g.last("hatchBank")).toBe("raise");
  g.hit("hatch2");
  const lit = g.state().pattern.fresh[0];
  const was = g.score();
  g.hit(lit);
  expect(g.score() - was).toBeGreaterThan(2 * M);
});
it("R-WIZARDS: two patterns, four patterns, both parts", () => {
  const g = game();
  Object.assign(g.state(), { done: [0, 1], need: 3 });
  g.hit("shellA");
  down(g);
  expect(g.state().wizard).toMatchObject({ which: "small", part: 0 });
  expect(g.r.state.ballsInPlay).toBe(3);
  for (let i = 0; i < 9; i++) g.hit("hatch1");
  g.wait(40_500);
  expect(g.state().wizard.phase).toBe(1);
  go(g, "orbitL", "rampL", "spin", "room", "rampR");
  down(g);
  expect(g.state().smallDone[0]).toBe(true);
  g.drain();
  g.wait(40_000);
  g.drain();
  g.drain();
  g.drain();
  expect(g.state().wizard).toBeNull();
  // The big one
  const h = game();
  Object.assign(h.state(), { done: [0, 1, 2, 3], smallDone: [true, false], need: 1 });
  go(h, "rampL", "under");
  expect(h.state().wizard).toMatchObject({ which: "big", part: 0 });
  const all = ["orbitL", "rampL", "spin", "room", "cabinDoor", "rampR", "orbitR"];
  go(h, ...all);
  h.hit("book", "book", "book", "book", "book");
  down(h);
  expect(h.state()).toMatchObject({ wizard: null, part: 1, bigDone: [true, false] });
  // The last one
  const u = game();
  Object.assign(u.state(), { bigDone: [true, true], done: [0, 1, 2, 3, 4, 5, 6, 7], need: 1 });
  go(u, "rampL", "under", ...all);
  for (let i = 0; i < 3; i++) {
    u.hit("eli", "june");
    u.wait(1300);
  }
  for (let i = 0; i < 6; i++) u.hit("hatch2");
  go(u, ...all);
  down(u);
  expect(u.state()).toMatchObject({ lastDone: 1, done: [] });
  expect(u.score()).toBeGreaterThan(100 * M);
});
it("R-BLOWER: load both, the cellar, ready aim fire, puff", () => {
  const g = game();
  g.hit("shellA", "shellB");
  down(g, "load", "stairs");
  expect(g.state().aim).toBe("ready");
  expect(g.r.holding).toBe(true);
  for (let i = 0; i < 4000 && g.state().aim !== "fire"; i++) g.wait(1);
  const was = g.score();
  g.press("launch");
  expect(g.score() - was).toBeGreaterThan(4 * M);
  expect(g.r.state.ballsInPlay).toBe(2);
  go(g, "orbitL", "rampL", "spin", "room", "rampR");
  expect(g.r.state.ballsInPlay).toBe(3);
  g.hit("shellA", "shellB");
  const then = g.score();
  g.press("launch");
  expect(g.score() - then).toBeGreaterThanOrEqual(3 * M);
});
it("R-BLOWER: three falls or fifteen seconds end the visit to the cellar", () => {
  const g = game();
  g.hit("shellA", "shellB", "hatch", "cellarDrain");
  expect(g.last("cellarUp")).toBe("disable");
  g.hit("cellarDrain");
  expect(g.last("cellarUp")).toBe("enable");
  g.hit("cellarUp", "tubeL");
  expect(g.state()).toMatchObject({ shotgun: null, cellar: null });
  g.hit("hatch");
  g.wait(15_100);
  expect(g.last("cellarUp")).toBe("enable");
});
it("R-CABIN: the door, three guests, two jackpots light the super", () => {
  const g = game();
  for (let i = 0; i < 3; i++) g.hit("cabinDoor", "cabin");
  g.wait(2000);
  expect(g.state().cabin).not.toBeNull();
  expect(g.r.state.ballsInPlay).toBe(3);
  go(g, "orbitL", "rampL");
  const was = g.score();
  g.hit("cabin");
  expect(g.score() - was).toBeGreaterThan(8 * M);
});
it("R-KNOTS: four lanes, both sides, two hollows, jackpots behind them", () => {
  const g = game();
  go(g, "orbitL", "rampL", "rampR", "orbitR");
  g.hit("inA", "inR");
  expect(g.last("june")).toBe("raise");
  g.hit("eli", "june");
  expect(g.r.state.ballsInPlay).toBe(2);
  expect(g.state().haunt).toMatchObject({ frenzy: false, behind: [true, true] });
  const was = g.score();
  g.hit("rampLMade");
  expect(g.score() - was).toBeGreaterThan(1.7 * M);
  g.wait(1600);
  expect(g.state().hollows.up[0]).toBe(true);
});
it("R-CROWN: 25 hollows, ten shots, and everything is worth more", () => {
  const g = game();
  Object.assign(g.state().hollows, { hits: 24, up: [true, false] });
  g.hit("eli");
  expect(g.state().king).not.toBeNull();
  for (let i = 0; i < 10; i++) {
    g.wait(3600);
    g.hit(i % 2 ? "orbitL" : "room");
  }
  expect(g.state().crown).toBe(1.25);
});
it("R-LETTERS: the word lights the mystery; in order it is worth more", () => {
  const g = game();
  g.hit("blood1", "blood2", "blood3", "blood4", "blood5", "blood6");
  expect(g.state()).toMatchObject({ order: true, mystery: true });
  g.hit("orbitR");
  expect(g.state().wheel).not.toBeNull();
  g.wait(700);
  g.press("launch");
  expect(g.state().wheel).toBeNull();
});
it("R-MITTEN: super bumpers, extra ball, and midnight with four times", () => {
  const g = game();
  g.hit("hand", "hand", "hand");
  g.hit("popA");
  expect(g.state().hand).toBe(5);
  g.hit("hand", "hand");
  expect(g.state().extraLit).toBe(1);
  g.hit("orbitR");
  expect(g.r.state.players[0]?.extraBalls).toBe(1);
  for (let i = 0; i < 5; i++) g.hit("hand");
  expect(g.state().midnight).not.toBeNull();
  for (let i = 0; i < 6; i++) g.hit("hand");
  const was = g.score();
  g.hit("hand");
  expect(g.score() - was).toBeGreaterThanOrEqual(8 * M);
});
it("R-DOLLY, R-FLOOD and R-NEEDLES: the multipliers", () => {
  const g = game();
  g.hit("scoop");
  expect(g.state().bad).toBe(true);
  g.hit("flood1", "flood2", "flood3");
  expect(g.state().floodX).toBe(2);
  g.hit("inA", "orbitR");
  expect(g.state().knifes).toBe(1);
  g.press("launch");
  const was = g.score();
  g.hit("shellA");
  expect(g.score() - was).toBe(150_000);
  g.wait(31_000);
  expect(g.state()).toMatchObject({ floodX: 1, knifes: 0 });
});
it("R-MIRROR: the lamp is on the wrong side", () => {
  const g = game();
  g.state().shells = [false, false];
  g.hit("book", "book", "book", "room");
  g.wait(10);
  expect(g.state().mirror.now).toBe("rampR");
  expect(g.r.state.lamps["rampLArrow"]).toBe("fast");
  g.hit("rampRMade");
  expect(g.state().mirror.count).toBe(1);
});
it("R-RUN: a lost page starts the run, and it always ends", () => {
  const g = game();
  g.state().lost = 2;
  g.hit("scoop");
  expect(g.r.holding).toBe(true);
  g.wait(60_000);
  expect(g.state()).toMatchObject({ run: null, held: "", lost: 0 });
});
it("every part and lamp that the rules name is on the table", () => {
  const g = game();
  const w = new World(table.table, 1);
  const lamps = new Set(table.table.lamps.map((l) => l.id));
  for (const q of [0, 1, 2, 3, 4, 5, 6, 7]) {
    Object.assign(g.state(), { pattern: null, wizard: null });
    start(g, q);
    g.wait(2);
    for (const id of Object.keys(g.r.state.lamps)) expect(lamps, id).toContain(id);
  }
  for (const c of g.out) if (c.t === "coil") w.apply(c);
});
it("R-PATTERN-2: five cuts, then left and right in turn; untouched targets pay a super", () => {
  const g = game();
  start(g, 1);
  g.hit("blood1", "blood2", "blood3", "charm1", "charm2");
  expect(g.state().pattern.phase).toBe(1);
  const worth = (id: string) => {
    const before = g.score();
    g.hit(id);
    return g.score() - before;
  };
  const fresh = worth("blood4");
  const right = worth("charm3");
  expect(fresh).toBeGreaterThanOrEqual(2 * M);
  expect(right).toBeGreaterThanOrEqual(M);
  expect(worth("charm3")).toBeLessThan(M);
  g.wait(40_000);
  expect(g.state().pattern).toBeNull();
});
