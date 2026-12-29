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
    for (const id of ids)
      out.push(...r.handle([{ t: "switch", id, closed: true } as SimEvent], []));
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
  const coils = () => out.flatMap((c) => (c.t === "coil" ? [`${c.id} ${c.action}`] : []));
  const drain = () => out.push(...r.handle([{ t: "drain" }], []));
  const launch = () => r.handle([{ t: "fire", part: "plunger", kind: "plunger" }], []);
  if (ready) {
    launch();
    state().skill = false;
    for (let i = 0; i < 400; i++) r.handle([], []);
  }
  return { r, out, hit, wait, press, state, score, coils, drain, launch };
}
const GO: Record<string, string[]> = {
  orbitL: ["orbitLow", "orbitL"],
  cliffs: ["cliffsMade"],
  side: ["sideMade"],
  centre: ["centreMade"],
};
type G = ReturnType<typeof game>;
/** Shots, far enough apart not to be combos. */
const go = (g: G, ...shots: string[]) => {
  for (const x of shots) {
    g.wait(5600);
    g.hit(...(GO[x] ?? [x]));
  }
};
const last = (g: G, id: string) =>
  g
    .coils()
    .filter((x) => x.startsWith(`${id} `))
    .at(-1);
const plates = (g: G) => {
  g.wait(1000);
  g.hit("drop1", "drop2", "drop3", "drop4");
};

it("R-SKILL: every new skill shot gives a letter, except the plain one", () => {
  for (const [id, letters] of [
    ["pit1", 0],
    ["river", 1],
    ["inOut", 1],
    ["outR", 1],
  ] as const) {
    const g = game(false);
    g.launch();
    g.hit(id);
    expect(g.score()).toBeGreaterThanOrEqual(M);
    expect(g.state().letters).toBe(letters);
    expect(g.state().rivers).toBe(0);
  }
});
it("R-CLIMB: lit shots lift him, and there is something on every ledge", () => {
  const g = game();
  g.state().arrows = ["cliffs", "centre", "uTurn", "side"];
  go(g, "cliffs", "cliffs", "centre", "uTurn", "side");
  expect(g.state()).toMatchObject({ feet: 100, sets: 1, map: 1 });
  for (let i = 0; i < 80 && g.state().feet < 1250; i++) {
    const s = g.state();
    Object.assign(s, { huntLit: false, attack: null, planes: 0, temple: false });
    go(g, s.arrows[0]);
  }
  expect(g.state()).toMatchObject({ feet: 1250, towerLit: true, cityLit: 3, locksLit: 3 });
  expect(g.state().extraGiven).toContain("climb");
  expect(last(g, "punch")).toBe("punch lower");
});
it("R-ROOF: swat one, two and three planes; the plates give strength back", () => {
  const g = game();
  g.state().towerLit = true;
  g.hit("lair");
  for (let wave = 1; wave <= 3; wave++) {
    for (let i = 0; i < 40 && !g.state().tower.jackpot; i++) {
      g.wait(500);
      const k = g.state().tower.planes.find((x: number) => x >= 0);
      const x = ["orbitL", "cliffs", "centre", "uTurn", "gong", "punch"][k];
      if (x) g.hit(...(GO[x] ?? [x]));
    }
    g.hit("sideMade");
  }
  expect(g.state()).toMatchObject({ tower: null, feet: 0 });
  expect(g.state().gates[3]).toBe(true);
  const h = game();
  h.state().towerLit = true;
  h.hit("lair");
  h.wait(25_000);
  expect(h.state().tower.energy).toBeLessThan(100);
  const was = h.state().tower.energy;
  h.hit("drop1");
  expect(h.state().tower.energy).toBe(was + 20);
  h.wait(130_000);
  expect(h.state().tower).toBeNull();
});
const enter = (g: G, at: number) => {
  g.state().pick = at;
  g.hit("gong");
  expect(last(g, "gong")).toBe("gong lower");
  g.hit("temple");
  expect(g.r.holding).toBe(true);
  g.press("launch");
  expect(g.state().scene).toMatchObject({ at });
};
it.each([0, 1, 2, 3, 4])("R-SCENES: scene %i can be finished", (at) => {
  const g = game();
  enter(g, at);
  for (let i = 0; i < 60 && g.state().scene; i++) {
    const q = g.state().scene;
    g.wait(700);
    if (at === 0 && q.lit.includes("gong")) g.hit("gong");
    else if (at === 2 && !q.lit.includes("cave")) g.hit(`drop${g.state().jarAt + 1}`);
    else if (at === 2) g.hit("cave");
    else if (at === 1) g.hit("ledge", "cliffsMade");
    else if (at === 4) g.hit(i % 2 ? "loop" : "punch");
    else g.hit(...(GO[q.lit[0]] ?? [q.lit[0]]));
  }
  expect(g.state()).toMatchObject({ scene: null, finished: [at] });
  expect(g.state().totals[at]).toBeGreaterThan(5 * M);
});
it("R-SCENES: the flippers choose, the gong gives more film, and time runs out", () => {
  const g = game();
  g.hit("gong", "temple");
  g.press("right");
  g.press("right");
  g.wait(6100);
  expect(g.state().scene.at).toBe(2);
  g.wait(30_000);
  g.hit("gong");
  g.wait(35_000);
  expect(g.state().scene).not.toBeNull();
  g.wait(12_000);
  expect(g.state()).toMatchObject({ scene: null, finished: [] });
});
it("R-DUO: a ball in the hidden hole makes the next scene one with two, and a jackpot in the pit", () => {
  const g = game();
  g.state().locksLit = 1;
  g.hit("lair");
  expect(g.state()).toMatchObject({ duoNext: true, scene: null });
  enter(g, 0);
  expect(g.r.state.ballsInPlay).toBe(2);
  go(g, "cliffs");
  g.hit("cliffsMade");
  expect(last(g, "pit")).toBe("pit enable");
  const total = g.state().scene.total;
  g.hit("pit");
  expect(g.state().scene.total).toBe(2 * total + 5 * M);
  g.hit("pit2");
  expect(g.state().scene.total).toBeGreaterThan(4 * total);
});
it("R-FENCE: after five scenes five hurry-ups, and a super that doubles", () => {
  const g = game();
  Object.assign(g.state(), {
    fenceLit: true,
    totals: [10 * M, 0, 0, 0, 0],
    finished: [0, 1, 2, 3, 4],
  });
  g.hit("gong", "temple");
  g.hit("gong", "cliffsMade", "drop1", "uTurn", "punch");
  expect(g.state().fence).toMatchObject({ superOn: true, times: 1 });
  g.hit("sideMade");
  expect(g.state().fence).toMatchObject({ superOn: false, times: 2 });
  g.wait(91_000);
  expect(g.state()).toMatchObject({ fence: null, finished: [] });
});
it("R-FENCE: the lamp at the gate comes when all five scenes have been tried", () => {
  const g = game();
  g.state().played = [0, 1, 2, 3];
  enter(g, 4);
  expect(g.state().gates[4]).toBe(true);
});
it.each([0, 1, 2])("R-CITY: show %i, with three balls, with flips and on time", (show) => {
  for (const way of [0, 1, 2]) {
    const g = game();
    g.state().cityLit = 1;
    g.state().shown = Array.from({ length: show }, () => [0, 9]);
    g.hit("lair");
    for (let i = 0; i < way; i++) g.press("right");
    g.press("launch");
    expect(g.state().city).toMatchObject({ show, way });
    expect(g.r.state.ballsInPlay).toBe(way === 0 ? 3 : 1);
    for (let i = 0; i < 400 && g.state().city; i++) {
      const t = g.state().city;
      if (show === 0) {
        const want = ["centreMade", "spinR", "", "spinL", "cave"][t.phase];
        if (t.count < 0) g.hit("punch");
        else if (want) g.hit(want);
        else plates(g);
      } else if (show === 1) {
        if (t.phase > 0) g.hit(way === 0 ? "loop" : "cave");
        else for (const x of ["cliffsMade", "centreMade", "sideMade", "punch"]) g.hit(x, x);
      } else if (i % 2) g.hit("sideMade");
      else g.hit(...(GO[t.lit[0]] ?? [t.lit[0]]));
      g.wait(show === 0 ? 10 : 200);
    }
    expect(g.state().city).toBeNull();
    expect(g.state().map > 0 || g.state().huntLit).toBe(true);
  }
});
it("R-CITY: thirty flips on each side, and then it is over", () => {
  const g = game();
  g.state().cityLit = 1;
  g.hit("lair");
  g.press("right");
  g.press("launch");
  for (let i = 0; i < 30; i++) g.press("left");
  expect(g.state().city).not.toBeNull();
  for (let i = 0; i < 30; i++) g.press("right");
  expect(g.state().city).toBeNull();
});
it("R-LETTERS: hits light the gong, and eight letters call the serpents", () => {
  const g = game();
  for (let i = 0; i < 62; i++) g.hit("inL");
  expect(g.state().gongLit).toBe(true);
  g.hit("gong");
  expect(g.state()).toMatchObject({ letters: 1, gongLit: false });
  g.state().letters = 7;
  g.state().gongLit = true;
  g.hit("gong");
  expect(g.state().serpentsLit).toBe(true);
  g.hit("gong");
  expect(g.state().serpents).toMatchObject({ boss: false });
  expect(g.r.state.ballsInPlay).toBe(4);
});
it("R-SERPENTS: three of a colour, strangle twice, and the third time it dies", () => {
  const g = game();
  Object.assign(g.state(), { letters: 8, serpentsLit: true });
  g.hit("gong");
  for (const colour of [
    ["orbitL", "cliffs", "centre"],
    ["uTurn", "punch", "cave"],
  ]) {
    for (let k = 0; k < 3; k++) {
      go(g, ...colour);
      g.hit("pit");
      if (k < 2) {
        const before = g.score();
        g.press("left");
        g.press("right");
        expect(g.score() - before).toBe(202_000);
        g.wait(10_100);
      }
    }
  }
  expect(g.state()).toMatchObject({ serpents: null, serpentsDone: 1, letters: 0 });
  expect(g.r.state.ballsInPlay).toBe(5);
  Object.assign(g.state(), { letters: 8, serpentsLit: true });
  g.wait(2000);
  g.hit("gong");
  expect(g.state().serpents).toMatchObject({ boss: true, times: 2 });
  for (let k = 0; k < 2; k++) {
    go(g, "cliffs", "centre", "punch", "side", "cave");
    g.hit("pit");
    g.wait(10_100);
  }
  expect(g.state().serpentsDone).toBe(2);
});
it("R-SERPENTS: fifteen slingshots put the star in danger", () => {
  const g = game();
  g.state().serpentsLit = true;
  g.hit("gong");
  go(g, "cliffs");
  for (let i = 0; i < 15; i++) g.hit("slingL");
  expect(g.state().serpents.lost).toBe(true);
  g.hit("gong");
  expect(g.state().serpents).toMatchObject({ lost: false, hits: [1, 0] });
  for (let i = 0; i < 15; i++) g.hit("slingL");
  g.wait(20_100);
  expect(g.state().serpents.hits).toEqual([0, 0]);
});
it("R-TRAIN: all plates, three passengers, then plate, jackpot and super", () => {
  const g = game();
  plates(g);
  expect(g.state().lockLit).toBe(3);
  expect(last(g, "rails")).toBe("rails enable");
  g.hit("train", "train");
  expect(g.r.state.ballsInPlay).toBe(1);
  g.hit("train");
  expect(g.r.state.ballsInPlay).toBe(3);
  g.wait(1000);
  g.hit("drop2", "cliffsMade");
  let before = g.score();
  g.hit("punch");
  expect(g.score() - before).toBeGreaterThanOrEqual(10 * M);
  before = g.score();
  g.hit("sideMade");
  expect(g.score() - before).toBeGreaterThanOrEqual(15 * M);
  expect(g.state().gates[0]).toBe(true);
  // From now on it takes all four plates.
  g.hit("drop1");
  expect(g.state().train.lit).toEqual(["drop"]);
  g.hit("drop3", "drop4");
  expect(g.state().train.lit).toContain("punch");
  go(g, "orbitL", "centre", "cave");
  expect(last(g, "rails")).toBe("rails enable");
  g.hit("gong", "gong");
  expect(g.r.state.ballsInPlay).toBe(4);
});
it("R-TOMB: two blinking plates, then what stands on the shelf", () => {
  const g = game();
  for (let k = 0; k < 2; k++) {
    g.hit("punch");
    expect(g.state().tomb).toBe(true);
    expect(last(g, "log")).toBe("log disable");
    g.hit(`drop${g.state().jarAt + 1}`);
  }
  expect(g.state().treasureLit).toBe(true);
  const before = g.score();
  g.hit("treasure");
  expect(g.score() - before).toBe(10 * M);
  const spin = g.score();
  g.hit("spinL");
  expect(g.score() - spin).toBe(100_000);
  g.state().treasures = 2;
  g.state().treasureLit = true;
  g.hit("treasure");
  expect(g.r.state.ballsInPlay).toBe(3);
});
it("R-LOG: the launch button lays the log down until a ball has walked over it", () => {
  const g = game();
  expect(g.r.view().launchLabel).toBe("DROP THE LOG");
  g.press("launch");
  expect(g.state()).toMatchObject({ logs: 0, bridge: true });
  expect(last(g, "log")).toBe("log disable");
  g.hit("ledge");
  expect(last(g, "log")).toBe("log enable");
  g.press("launch");
  expect(g.state().bridge).toBe(false);
});
it("R-PLANES: three times up the side ramp, then thirty seconds to swat them", () => {
  const g = game();
  go(g, "side", "side", "side");
  expect(g.state().attack).not.toBeNull();
  const v = g.state().attack.value;
  g.hit("spinL");
  expect(g.state().attack.value).toBe(v + 50_000);
  g.hit("orbitLow", "orbitL", "sideMade");
  expect(g.state().planesDown).toBe(1);
  expect(g.state().attack.value).toBe(v + 800_000);
  g.hit("river", "punch", "sideMade", "sideMade");
  expect(g.state()).toMatchObject({ planesDown: 3, letters: 1 });
  g.wait(62_000);
  expect(g.state().attack).toBeNull();
});
it.each([0, 1, 2, 3])("R-PIT: creature %i comes out and can be killed", (at) => {
  const g = game();
  Object.assign(g.state(), { creature: at, slain: 20 * M });
  for (let i = 0; i < 4 + 2 * at; i++) g.hit("pit1");
  expect(g.state().beast).toMatchObject({ at });
  const before = g.score();
  if (at === 0) {
    // Three pokes, the lizard bites, and the other ball knocks it loose.
    g.hit("pit1", "pit2", "pit3");
    expect(last(g, "pit")).toBe("pit enable");
    g.hit("pit", "pit1");
    expect(g.score() - before).toBeGreaterThan(10 * M);
  } else if (at === 1) {
    g.hit("cliffsMade", "x1", "x2", "x3", "x4", "pit2");
    expect(g.score() - before).toBeGreaterThan(6 * M);
  } else if (at === 2) {
    for (let i = 0; i < 31; i++) g.hit("inL");
    g.hit("cliffsMade", "centreMade", "sideMade", "pit2");
    expect(g.score() - before).toBeGreaterThan(100 * M);
  } else {
    g.hit("treasure", "treasure", "treasure");
    expect(g.r.state.ballsInPlay).toBe(5);
    g.hit("cliffsMade", "centreMade", "sideMade", "uTurn", "pit2");
    expect(g.score() - before).toBeGreaterThan(15 * M);
  }
  expect(g.state().beast.jackpots).toBe(1);
  g.wait(30_000);
  while (g.r.state.ballsInPlay > 1) g.drain();
  expect(g.state()).toMatchObject({ beast: null, creature: (at + 1) % 4 });
  expect(g.state().gates[5]).toBe(at === 3);
});
it("R-SCENES: whoever is too late on the logs loses one again", () => {
  const g = game();
  enter(g, 1);
  expect(last(g, "log")).toBe("log disable");
  g.hit("ledge", "cliffsMade");
  g.wait(1500);
  g.hit("uTurn");
  expect(g.state().scene).toMatchObject({ count: 1, times: 2 });
  g.hit("ledge");
  g.wait(9100);
  expect(g.state().scene).toMatchObject({ count: 0, value: 1.5 * M, times: 1 });
});
it("R-COMBO: points after the plates, once more at the red target, and eight pairs", () => {
  const g = game();
  g.hit("cliffsMade", "centreMade");
  expect(g.state().comboPot).toBe(0);
  plates(g);
  g.wait(6000);
  g.hit("cliffsMade", "centreMade", "cliffsMade");
  expect(g.state()).toMatchObject({ combo: 3, comboPot: 750_000 });
  const before = g.score();
  g.hit("treasure");
  expect(g.score() - before).toBe(2_250_000);
  const map = g.state().map;
  g.state().pairs = Array.from({ length: 7 }, (_, i) => String(i));
  g.hit("loop");
  expect(g.state().map).toBe(map + 1);
});
it("R-LETTERS: the second time the word does other things", () => {
  const g = game();
  Object.assign(g.state(), { serpentsDone: 1, letters: 2, gongLit: true });
  g.hit("gong");
  expect(g.state()).toMatchObject({ plane2: true, cliffs2: false, logs: 2 });
});
it("R-RIVER and R-CAVE: mystery, wild water, and an extra ball", () => {
  const g = game();
  const row = (n: number) => {
    for (let i = 0; i < n; i++) {
      g.wait(1600);
      g.hit("river");
    }
  };
  row(3);
  expect(g.state().mystery).toBe(true);
  g.hit("cave");
  expect(g.state().mystery).toBe(false);
  row(2);
  expect(g.state().rapids).not.toBeNull();
  for (let i = 0; i < 10; i++) g.hit("spinR");
  g.hit("uTurn");
  expect(g.state().rapids).toMatchObject({ value: 6 * M, times: 2 });
  const before = g.score();
  g.hit("cave");
  expect(g.score() - before).toBeGreaterThanOrEqual(12 * M);
  row(3);
  expect(g.state().extraLit).toBe(1);
  g.hit("cave");
  expect(g.r.state.players[0]?.extraBalls).toBe(1);
});
it("R-SHARP: thirty safe seconds, three marks and a jackpot in the river", () => {
  const g = game();
  g.state().sharpLit = true;
  g.hit("cave");
  g.hit("inL", "inOut", "outL");
  expect(g.state().sharp).toMatchObject({ jackpot: true });
  const before = g.score();
  g.hit("river");
  expect(g.score() - before).toBeGreaterThan(15 * M);
});
it("R-MAP: parts make a map, and the map leads back to the cave", () => {
  const g = game();
  g.state().huntLit = true;
  g.hit("cave");
  let shots = 0;
  while (g.state().hunt.now !== "cave") {
    shots++;
    go(g, g.state().hunt.now);
    Object.assign(g.state(), { temple: true, attack: null, planes: 0 });
  }
  expect(shots).toBe(5);
  const before = g.score();
  g.hit("cave");
  expect(g.score() - before).toBeGreaterThan(20 * M);
  expect(g.state()).toMatchObject({ hunt: null, maps: 1, treasures: 1 });
});
it("R-DOUBLE: four X, then the one that wanders", () => {
  const g = game();
  g.hit("x1", "x2", "x3", "x4");
  g.hit(`x${g.state().roam + 1}`);
  const before = g.score();
  g.hit("slingL");
  expect(g.score() - before).toBe(2000);
  g.wait(29_000);
  g.hit(`x${g.state().roam + 1}`);
  g.wait(5000);
  expect(g.r.state.lamps["twiceL"]).toBe("blink");
});
it("R-SWEEP: two plates and the orbit, then the side ramp", () => {
  const g = game();
  g.hit("drop4", "drop3", "orbitLow", "orbitL");
  const before = g.score();
  g.hit("sideMade");
  expect(g.score() - before).toBeGreaterThanOrEqual(10 * M);
});
it("R-WIND: six climbs save the left outlane, if you hit a plate", () => {
  const g = game();
  g.wait(20_000);
  Object.assign(g.state(), { wind: true });
  g.hit("outL");
  g.drain();
  expect(g.r.state.players[0]?.ball).toBe(1);
  g.hit("drop2");
  g.wait(17_000);
  expect(g.out.some((c) => c.t === "flippers" && !c.on)).toBe(false);
  g.state().wind = true;
  g.hit("outL");
  g.wait(17_000);
  expect(g.out.some((c) => c.t === "flippers" && !c.on)).toBe(true);
});
it("R-FINALE: six lamps at the gate, six balls, seven shots and the gong", () => {
  const g = game();
  Object.assign(g.state(), {
    gates: [true, true, true, true, true, true],
    finaleLit: true,
    treasures: 3,
  });
  g.hit("gong");
  expect(g.r.state.ballsInPlay).toBe(6);
  go(g, "orbitL", "cliffs", "side", "centre", "uTurn", "punch", "cave");
  const before = g.score();
  g.hit("gong");
  expect(g.score() - before).toBeGreaterThanOrEqual(75 * M);
  expect(g.state().finale).toMatchObject({ jackpot: 125 * M, gong: false });
  g.wait(131_000);
  expect(g.state().finale).toBeNull();
  Object.assign(g.state(), { finaleLit: true, strong: Array(6).fill(true) });
  while (g.r.state.ballsInPlay > 1) g.drain();
  g.hit("gong");
  expect(g.state().finale.jackpot).toBe(150 * M);
});
/** Drops a ball here and tells which switches it closes. */
function roll(x: number, y: number, vx: number, vy: number, coils: string[] = [], ms = 6000) {
  const w = new World(table.table, 2);
  for (const id of coils)
    w.apply({
      t: "coil",
      id,
      action: id === "punch" ? "lower" : "enable",
    });
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  Object.assign(w.balls[0] ?? {}, { x: x / 1000, y: y / 1000, vx, vy });
  const seen: string[] = [];
  for (let i = 0; i < ms; i++)
    for (const e of w.advance([])) if (e.t === "switch" && e.closed) seen.push(e.id);
  return seen;
}
it("every shot leads where it should", () => {
  expect(roll(78, 800, 0, 2.7)).toEqual(expect.arrayContaining(["orbitLow", "orbitL", "orbitR"]));
  expect(roll(130, 820, 0, 2.6)).toEqual(expect.arrayContaining(["cliffsMade"]));
  expect(roll(245, 700, -1.3, 1.9)).toEqual(expect.arrayContaining(["sideMade", "inR"]));
  expect(roll(252, 770, -1.6, 1.4)).toEqual(expect.arrayContaining(["loop"]));
  expect(roll(268, 790, 0, 2.6)).toEqual(expect.arrayContaining(["centreMade", "inL"]));
  expect(roll(268, 790, 0, 2.6, ["rails"])).toContain("train");
  expect(roll(326, 780, 0, 2.6, ["log"])).toEqual(
    expect.arrayContaining(["uTurn", "river", "leap"]),
  );
  expect(roll(326, 780, 0, 2.6)).not.toContain("river");
  expect(roll(452, 780, 0, 2.2)).toContain("punch");
  expect(roll(452, 780, 0, 2.2, ["punch", "lair"])).toContain("lair");
  expect(roll(436, 530, 0.8, -0.2)).toContain("cave");
});
