import type { Command, SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { World } from "@bumpers/sim";
import { expect, it } from "vitest";
import table from ".";
import { drawEvent, drawMole, drawNews, drawPoints } from "./pictures";
import rules from "./rules";

const M = 1_000_000;
function game() {
  const r = new RulesRuntime(rules, 3);
  r.handle([], [{ key: "start", down: true }]);
  r.handle([{ t: "fire", part: "plunger", kind: "plunger" }], []);
  const out: Command[] = [];
  const hit = (...ids: string[]) => {
    for (const id of ids) {
      const e: SimEvent = { t: "switch", id, closed: true };
      out.push(...r.handle([e], []));
    }
  };
  const wait = (ms: number) => {
    for (let i = 0; i < ms; i++) out.push(...r.handle([], []));
  };
  const press = (key: "left" | "right" | "launch") => {
    out.push(...r.handle([], [{ key, down: true }]), ...r.handle([], [{ key, down: false }]));
  };
  // biome-ignore lint/suspicious/noExplicitAny: tests look into the table's private state
  const state = () => r.state.players[0]?.state as any;
  state().skill = null;
  const score = () => r.state.players[0]?.score ?? 0;
  const coils = () => out.flatMap((c) => (c.t === "coil" ? [`${c.id} ${c.action}`] : []));
  return { r, out, hit, wait, press, state, score, coils };
}
/** Drops a ball here and tells which switches it closes. */
function roll(
  at: { x: number; y: number; vx: number; vy: number },
  ms = 4000,
  coils: string[] = [],
) {
  const w = new World(table.table, 2);
  for (const id of coils) w.apply({ t: "coil", id, action: "enable" });
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  Object.assign(w.balls[0] ?? {}, { ...at, x: at.x / 1000, y: at.y / 1000 });
  const seen: string[] = [];
  for (let i = 0; i < ms; i++) {
    for (const e of w.advance([])) if (e.t === "switch" && e.closed) seen.push(e.id);
  }
  return seen;
}

it("R-SKILL: the gate pays once and gives a tool", () => {
  const g = game();
  g.state().skill = "gate";
  g.hit("gate");
  expect(g.state()).toMatchObject({ skill: null, gear: 1 });
  expect(g.score()).toBeGreaterThan(10 * M);
});
it("R-WORMS and R-MOLE: worms lure the mole, a bell lights the ramps", () => {
  const g = game();
  g.state().visitsLit = false;
  g.hit("bucket");
  expect(g.state().worms).toHaveLength(5);
  g.hit("loopTop", "slideMade", "swingMade");
  expect(g.state().up).toBe("bait");
  expect(g.coils()).toContain("mole raise");
  g.hit("mole");
  expect(g.state()).toMatchObject({ bells: 1, moleReady: true });
  g.hit("slideMade");
  expect(g.state()).toMatchObject({ mode: "mole", level: 1 });
  expect(g.r.state.ballsInPlay).toBe(3);
  g.wait(1600);
  g.hit("loopTop", "swingMade", "plankMade");
  expect(g.state()).toMatchObject({ superOn: true, up: "super" });
  g.hit("mole");
  expect(g.state().goals).toEqual(["Mole"]);
});
it("R-MOLE: it gets away, and one worm brings it back", () => {
  const g = game();
  g.state().visitsLit = false;
  g.hit("bucket", "loopTop", "slideMade", "swingMade");
  g.wait(25_100);
  expect(g.state().up).toBe("none");
  g.hit("plankMade");
  expect(g.state().up).toBe("bait");
});
it("R-CARROT: quick shots grow", () => {
  const g = game();
  g.hit("carrot", "mole", "carrot");
  const before = g.score();
  g.hit("mole");
  expect(g.score() - before).toBe(4 * M);
  g.hit("carrot");
  g.wait(7100);
  expect(g.state().quicks).toBe(0);
});
const VISITS: [string, string, string[]][] = [
  ["slide", "slideMade", ["loopTop", "slideMade", "swingMade"]],
  ["swing", "swingMade", Array(12).fill("hive")],
  ["hose", "hose", Array(16).fill("hose")],
  ["plank", "plankMade", ["plankMade", "loopTop", "plankMade"]],
];
it.each(VISITS)("R-VISIT: %s ends with the mole and sharper shears", (shot, start, steps) => {
  const g = game();
  g.hit(start);
  expect(g.state().visit).toBe(shot);
  for (const id of steps) {
    g.hit(id);
    g.wait(1600);
  }
  if (shot === "plank") g.hit("loopTop");
  expect(g.state()).toMatchObject({ finale: true, up: "visit" });
  g.hit("mole");
  expect(g.state()).toMatchObject({ visit: null, visitsWon: [shot], sharp: 3 });
});
it("R-VISIT: the night patrol moves after each hit; the scarecrow opens the garden again", () => {
  const switches: Record<string, string> = {
    loop: "loopTop",
    slide: "slideMade",
    swing: "swingMade",
    hose: "hose",
    plank: "plankMade",
  };
  const g = game();
  g.hit("loopTop");
  for (let i = 0; i < 3; i++) {
    g.wait(2600);
    g.hit(switches[g.state().roam] ?? "");
  }
  expect(g.state().finale).toBe(true);
  g.hit("mole", "scare", "scare", "scare");
  expect(g.state().visitsLit).toBe(true);
});
it("R-PESTS: two planks start a hunt, and tracks lead to the snail", () => {
  const g = game();
  g.state().visitsLit = false;
  g.hit("plankMade", "plankMade");
  expect(g.state().hunt).toBe(0);
  for (let i = 0; i < 3; i++) {
    g.state().huntAt = ["swing"];
    g.hit("swingMade");
  }
  // One more ball helps to pull it out.
  expect(g.state()).toMatchObject({ hunt: 0, reel: 100 });
  expect(g.r.state.ballsInPlay).toBe(2);
  g.hit("scare", "scare", "scare");
  for (let i = 0; i < 5; i++) g.hit("hose");
  expect(g.state()).toMatchObject({ hunt: null, pests: [0], gear: 1 });
});
it("R-BEDS and R-GEAR: harvest, shears and the sale of the tools", () => {
  const g = game();
  g.hit("bed1", "bed2", "bed3");
  expect(g.state()).toMatchObject({ harvestLit: true, shearsLit: true });
  g.hit("gate", "inL");
  expect(g.state().harvestLit).toBe(false);
  const before = g.score();
  g.hit("perch");
  expect(g.score() - before).toBe(M);
  g.state().visitsLit = false;
  g.state().gear = 6;
  g.hit("plankMade");
  expect(g.state().goals).toContain("Gear");
});
it("R-GNOMES: two pairs start a frenzy", () => {
  const g = game();
  g.hit("gnome1", "gnome2", "gnome1", "gnome2");
  for (let i = 0; i < 20; i++) g.hit("hive");
  g.wait(25_100);
  expect(g.state()).toMatchObject({ frenzy: 20, gear: 1 });
});
it("R-RAKE: three hits guard the side lanes, once", () => {
  const g = game();
  g.hit("rake", "rake", "rake");
  expect(g.state().saver).toBe(true);
  g.wait(16_000);
  g.hit("shieldR");
  g.wait(600);
  expect(g.coils()).toContain("shieldR fire");
  expect(g.state().saver).toBe(false);
});
it("R-BLOOM and R-PRIZE: the fair and the final wait at the swing", () => {
  const g = game();
  Object.assign(g.state(), {
    visitsLit: false,
    bloom: { loop: 3, slide: 3, swing: 3, hose: 3, plank: 3 },
  });
  g.hit("swingMade");
  expect(g.state()).toMatchObject({ mode: "fair", fairDone: true });
  const h = game();
  h.state().visitsLit = false;
  h.state().goals = ["Visits", "Mole", "Pests", "Fair", "Gear"];
  h.hit("swingMade");
  expect(h.state().mode).toBe("prize");
  h.hit("loopTop", "slideMade", "plankMade", "mole");
  expect(h.state().goals).toEqual([]);
  expect(h.score()).toBeGreaterThan(100 * M);
});

it("every shot leads where it should", () => {
  expect(roll({ x: 92, y: 740, vx: -0.3, vy: 2.6 })).toEqual(
    expect.arrayContaining(["loopTop", "carrot", "inL"]),
  );
  expect(roll({ x: 145, y: 800, vx: -0.7, vy: 2.6 }, 7000)).toEqual(
    expect.arrayContaining(["slideMade", "wheel"]),
  );
  expect(roll({ x: 214, y: 860, vx: 0.4, vy: 2.7 })).toEqual(
    expect.arrayContaining(["swingMade", "inL"]),
  );
  expect(roll({ x: 428, y: 850, vx: 0.3, vy: 2.8 })).toEqual(
    expect.arrayContaining(["plankMade", "inR"]),
  );
  expect(
    roll({ x: 366, y: 800, vx: 0, vy: 2.4 }).filter((x) => x === "hose").length,
  ).toBeGreaterThan(5);
  // Behind the bucket a hidden tunnel brings the ball back.
  expect(roll({ x: 168, y: 900, vx: 0, vy: 0 })).toEqual(
    expect.arrayContaining(["lost2", "carrot"]),
  );
});
it("the mole ducks when it is hit", () => {
  const w = new World(table.table, 1);
  w.apply({ t: "coil", id: "mole", action: "raise" });
  w.apply({ t: "serveBall", auto: false });
  for (let i = 0; i < 400; i++) w.advance([]);
  const { parts } = w.snapshot();
  expect(parts["mole"]).toBe(0);
  Object.assign(w.balls[0] ?? {}, {
    x: (parts["mole.x"] ?? 0) / 1000,
    y: (parts["mole.y"] ?? 0) / 1000 - 0.06,
    vx: 0,
    vy: 1.5,
  });
  const seen: string[] = [];
  for (let i = 0; i < 300; i++)
    for (const e of w.advance([])) if (e.t === "switch") seen.push(e.id);
  expect(seen).toContain("mole");
  expect(w.snapshot().parts["mole"]).toBe(1);
});
it("keeps every picture on the display", () => {
  for (let k = 0; k <= 10; k++) {
    const t = k * 137;
    for (const d of [
      ...drawNews("mole", "BELL ON ITS TAIL", "WORMS EVERYWHERE", t),
      ...drawEvent("goat", "NIGHT PATROL", 5, 16, 60, t),
      ...drawMole("TIE A BELL ON", k / 10, t),
      ...drawPoints("THE MAGPIE IS OUT", "1,250M"),
    ]) {
      const wide =
        d.t === "text"
          ? d.text.length * (d.big ? 12 : 6)
          : d.t === "rect"
            ? d.w
            : (d.rows[0]?.length ?? 0);
      expect(d.x, JSON.stringify(d)).toBeGreaterThanOrEqual(0);
      expect(d.x + wide, JSON.stringify(d)).toBeLessThanOrEqual(129);
    }
  }
});

it("has a tune for everything that can happen", async () => {
  const { audio } = await import("./music");
  const { state } = game();
  const tune = (change: object) =>
    // Only the state and the timers are read before the tune is chosen.
    rules.music?.({ state: { ...state(), ...change }, timeLeft: () => 0 } as never)?.[0];
  for (const mode of ["mole", "market", "fair", "prize"]) expect(tune({ mode })).toBe(mode);
  expect(tune({ hunt: 0 })).toBe("hunt");
  expect(tune({ visit: "loop" })).toBe("visit");
  expect(tune({ up: "bait" })).toBe("bait");
  for (const id of ["hunt", "visit", "bait"]) expect(Object.keys(audio.music)).toContain(id);
  for (const id of ["mole", "market", "fair", "prize", "waiting", "main", "bonus", "over"]) {
    expect(Object.keys(audio.music)).toContain(id);
  }
});

it("R-PESTS: when all four are gone their grandfather comes", () => {
  const g = game();
  Object.assign(g.state(), { visitsLit: false, pests: [0, 1, 2, 3], planks: 1 });
  g.hit("plankMade");
  expect(g.state().hunt).toBe(4);
});
it("R-RAIN: a bed in full bloom pays when it is shot again", () => {
  const g = game();
  g.state().visitsLit = false;
  g.hit("swingMade", "swingMade", "swingMade");
  expect(g.state().rain).toBe("swing");
  const before = g.score();
  g.hit("swingMade");
  expect(g.score() - before).toBe(15 * M);
  expect(g.state().rain).toBeNull();
});
it("R-PATHS: a walk scores once", () => {
  const g = game();
  g.state().visitsLit = false;
  g.hit("slideMade", "plankMade");
  expect(g.state()).toMatchObject({ paths: [0], bonusX: 2 });
  g.hit("slideMade");
  expect(g.state().paths).toEqual([0]);
});
it("R-GEAR: the tools help until they are sold", () => {
  const g = game();
  Object.assign(g.state(), { visitsLit: false, gear: 5 });
  g.hit("rake");
  expect(g.state().saver).toBe(true);
  g.hit("bucket", "loopTop");
  expect(g.state().dug).toBe(2);
  expect(g.state().bloom.loop).toBe(2);
});
it("R-TREE: the perch makes one step of a visit", () => {
  const g = game();
  g.hit("swingMade", "perch", "perch");
  // Two small hits, and four from the bird.
  expect(g.state().visitHits).toBe(6);
});
it("R-GAME: hit the right hole fourteen times", () => {
  const g = game();
  Object.assign(g.state(), { gameLit: true, visitsLit: false });
  g.hit("nest");
  expect(g.r.holding).toBe(true);
  for (let i = 0; i < 14; i++) {
    g.wait(i ? 700 : 1400);
    g.press((["left", "launch", "right"] as const)[g.state().game?.hole ?? 0] ?? "left");
  }
  expect(g.state()).toMatchObject({ game: null, extraLit: 1 });
  g.wait(1100);
  expect(g.coils()).toContain("nest fire");
});
