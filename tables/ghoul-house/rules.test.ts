import type { Command, InputEdge, SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { World } from "@bumpers/sim";
import { expect, it } from "vitest";
import table from ".";
import { FILMS, type Spot } from "./films";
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
  const press = (key: InputEdge["key"]) => {
    out.push(...r.handle([], [{ key, down: true }]), ...r.handle([], [{ key, down: false }]));
  };
  // biome-ignore lint/suspicious/noExplicitAny: tests look into the table's private state
  const state = () => r.state.players[0]?.state as any;
  const score = () => r.state.players[0]?.score ?? 0;
  const coils = () => out.flatMap((c) => (c.t === "coil" ? [`${c.id} ${c.action}`] : []));
  // The launched ball is off the driveway by now.
  wait(3600);
  state().skill = false;
  return { r, out, hit, wait, press, state, score, coils };
}
const GO: Record<Spot, string[]> = {
  orbitL: ["orbitLLow", "orbitTop"],
  rampL: ["rampLMade"],
  garage: ["garage"],
  house: ["house"],
  rampR: ["rampRMade"],
  crypt: ["cryptGate"],
  orbitR: ["orbitRLow", "orbitTop"],
  cellar: ["cellar"],
  spin: ["spinner"],
  pop: ["pop1"],
  stone: ["stoneR"],
};

it("R-SKILL: a dead end pays once and raises the bonus; the back door starts the film", () => {
  const g = game();
  g.state().skill = true;
  g.hit("deadEnd1", "deadEnd2");
  expect(g.state()).toMatchObject({ skills: 1, bonusX: 6 });
  expect(g.score()).toBe(260_000);
  g.hit("backDoor");
  expect(g.state().film).toBe(0);
  g.wait(1600);
  expect(g.coils()).toContain("backDoor fire");
});
it("R-FILMS: the flippers choose, and the stairs start it", () => {
  const g = game();
  g.press("right");
  g.press("right");
  expect(g.state().pick).toBe(2);
  g.hit("house");
  expect(g.state()).toMatchObject({ film: 2, filmLit: false });
  g.wait(2400);
  expect(g.r.view().picture).not.toBeNull();
  g.wait(43_000);
  expect(g.state()).toMatchObject({ film: null, lost: [2] });
});
it.each(FILMS.map((f, i) => [f.name, i] as const))("R-FILMS: %s has an end", (_, n) => {
  const g = game();
  Object.assign(g.state(), { pick: n, bag: ["key"], room: n >= 6 ? n : null, doorOpen: false });
  g.hit("house");
  expect(g.state().film).toBe(n);
  for (let i = 0; i < 90 && g.state().film !== null; i++) {
    g.wait(1900);
    const s = g.state();
    // A werewolf calms down in the garage.
    const [spot] = s.wolf.on ? ["garage"] : s.lit;
    g.hit(...GO[spot as Spot]);
  }
  expect(g.state()).toMatchObject({ film: null, won: [n], reels: 1 });
  expect(g.state().caravan).not.toBeNull();
});
it("R-WOLF: every howl is worth more, and a ramp goes out until something else is hit", () => {
  const g = game();
  g.state().pick = 5;
  g.hit("house", ...GO.orbitL);
  expect(g.state().wolf.on).toBe(true);
  g.wait(1900);
  g.hit("rampLMade");
  expect(g.state().lit).not.toContain("rampL");
  const before = g.score();
  g.hit("rampRMade");
  // 550K, and 125K × (2² − 2) for the second in a row.
  expect(g.score() - before).toBe(800_000);
  g.wait(7100);
  expect(g.state().wolf.on).toBe(false);
});
it("R-CARAVAN: both ramps make the whole film count", () => {
  const g = game();
  g.state().caravan = { total: 8 * M, share: 2, ramps: [] };
  g.r.state.timers.push({ name: "caravan", at: g.r.state.time + 30_000 });
  g.hit("rampLMade", "rampRMade");
  const before = g.score();
  g.hit("house");
  expect(g.score() - before).toBeGreaterThan(7.9 * M);
});
it("R-GARAGE: one hit opens the door for three cars, then the ghouls skate", () => {
  const g = game();
  g.hit("garageDoor");
  expect(g.state().doorOpen).toBe(true);
  g.hit("garage", "garage");
  expect(g.out).toContainEqual({ t: "lock", id: "garage" });
  expect(g.r.state.ballsInPlay).toBe(1);
  g.hit("garage");
  expect(g.state()).toMatchObject({ mode: "skaters", garages: 1, cars: 0 });
  expect(g.r.state.ballsInPlay).toBe(3);
  g.hit("rampLMade", "rampRMade", "house", ...GO.orbitL);
  g.wait(1900);
  g.hit(...GO.orbitR);
  expect(g.state().superOn).toBe(true);
  const before = g.score();
  g.hit("house");
  expect(g.score() - before).toBeGreaterThanOrEqual(M);
  expect(g.state().jackpots).toEqual(["orbitL", "orbitR"]);
});
it("R-CHEST: three targets open it; two finds start two balls, four kinds the phone", () => {
  const g = game();
  g.hit("chest1", "chest2", "chest3");
  expect(g.coils()).toContain("lid enable");
  g.hit("chest");
  expect(g.state()).toMatchObject({ inChest: 1, lid: false });
  expect(g.state().bag).toHaveLength(1);
  g.hit("chest1", "chest2", "chest3", "chest");
  expect(g.state().mode).toBe("chest");
  expect(g.r.state.ballsInPlay).toBe(2);
  const h = game();
  Object.assign(h.state(), { inChest: 1, ever: ["key", "lab", "dagger", "ray"], lid: true });
  h.hit("chest");
  expect(h.state().mode).toBe("phone");
  h.hit("chest1", "chest2", "chest3", "rampLMade");
  expect(h.state().jackpots).toHaveLength(4);
});
it("R-RAY: the launch button makes a lit shot", () => {
  const g = game();
  g.state().bag = ["ray"];
  g.hit("house");
  expect(g.r.view().launchLabel).toBe("RAY GUN");
  g.press("launch");
  expect(g.state()).toMatchObject({ left: 1, bag: [] });
});
it("R-CRYPT: the gate, three hits on the head and one more shot", () => {
  const g = game();
  g.hit("cryptGate");
  expect(g.coils().at(-2)).toBe("cryptGate lower");
  g.hit("skull", "skull", "skull", "skull");
  expect(g.state()).toMatchObject({ heads: 1, returnLit: true });
  expect(g.state().tomb).toMatchObject({ gate: 2, skull: 5, open: false });
  g.wait(13_000);
  g.hit("outR");
  expect(g.state().returnLit).toBe(false);
  g.out.push(...g.r.handle([{ t: "drain" }], []));
  expect(g.r.state.players[0]?.ball).toBe(1);
});
it("R-ROCK: three full rounds of R-O-C-K make the gargoyles rock", () => {
  const g = game();
  const all = ["stoneR", "stoneO", "stoneC", "stoneK"];
  g.hit(...all, ...all);
  expect(g.state()).toMatchObject({ gauge: 2, side: null });
  g.hit(...all);
  expect(g.state().side?.what).toBe("rock");
  g.wait(30_100);
  expect(g.state().side).toBeNull();
});
it("R-ORDERS and R-RACE: five ramps, or five driveways", () => {
  const g = game();
  for (let i = 0; i < 5; i++) g.hit("rampLMade");
  expect(g.state()).toMatchObject({ orders: 1 });
  const before = g.score();
  g.hit("rampRMade");
  expect(g.score() - before).toBe(350_000);
  const h = game();
  for (let i = 0; i < 5; i++) {
    h.wait(1900);
    h.hit(...GO.orbitR);
  }
  expect(h.state().side?.what).toBe("race");
});
it("R-PALM: the outlane holds the ball, and the button stops the wheel", () => {
  const g = game();
  g.hit("palm1", "palm2", "palm3");
  expect(g.coils()).toContain("palmHold enable");
  g.hit("palmHold");
  expect(g.r.holding).toBe(true);
  g.wait(1000);
  expect(g.r.view().picture).not.toBeNull();
  g.press("launch");
  expect(g.state()).toMatchObject({ wheel: null, spinLit: false });
  expect(g.state().promised).toHaveLength(1);
  g.wait(1000);
  expect(g.coils()).toContain("palmHold fire");
});
it("R-PALM: too late gives nothing, and the same promise is not given twice", () => {
  const g = game();
  const spin = () => {
    g.hit("palm1", "palm2", "palm3", "palmHold");
  };
  spin();
  g.wait(6500);
  expect(g.state()).toMatchObject({ wheel: null, promised: [] });
  spin();
  g.wait(100);
  g.press("launch");
  expect(g.state().promised).toEqual([0]);
  spin();
  g.wait(100);
  const before = g.state().promised.length;
  g.press("launch");
  expect(g.state().promised).toHaveLength(before);
  // All six: the master palm grows until the outlane, and then there is a new wheel.
  Object.assign(g.state(), { promised: [0, 1, 2, 3, 5], bonusX: 1 });
  spin();
  g.wait(260 * 4 + 50);
  g.press("launch");
  expect(g.state()).toMatchObject({ master: 0 });
  g.hit("palm1", "palm2");
  expect(g.state().master).toBeGreaterThan(0);
  g.hit("palmHold");
  expect(g.state()).toMatchObject({ master: null, hand: 1, promised: [] });
});
it("R-TROUBLE: the same row twice is not enough", () => {
  const g = game();
  g.hit("palm1", "palm2", "palm3", "palm1", "palm2", "palm3");
  expect(g.state().trouble).toBe(false);
  g.hit("chest1", "chest2", "chest3");
  expect(g.state().trouble).toBe(true);
});
it("R-TROUBLE: both banks light the inlanes; again while it runs makes four", () => {
  const g = game();
  g.hit("chest1", "chest2", "chest3", "palm1", "palm2", "palm3", "inL");
  let before = g.score();
  g.hit("pop1");
  expect(g.score() - before).toBe(30_000);
  g.state().trouble = true;
  g.hit("inR");
  before = g.score();
  g.hit("pop1");
  expect(g.score() - before).toBe(60_000);
});
/** Where each step of Gloop ends. */
const END: Record<number, string[]> = {
  1: ["house"],
  2: ["garage"],
  3: ["cryptGate"],
  4: ["chest"],
  5: ["garage"],
  6: ["cellar"],
};
it("R-MIXER and R-GLOOP: a thousand switches wake it, six steps and the cellar beat it", () => {
  const g = game();
  Object.assign(g.state(), { hits: 999, mixed: 4, filmLit: false });
  g.hit("pop1");
  expect(g.state().gloopLit).toBe(true);
  g.hit("house");
  expect(g.state().gloop?.step).toBe(1);
  const lit: number[] = [];
  for (let i = 0; i < 60 && g.state().gloop; i++) {
    g.wait(1900);
    const { lit: left, lock, step } = g.state().gloop;
    lit[step] ??= left.length;
    g.hit(...(lock ? (END[step] as string[]) : GO[left[0] as Spot]));
  }
  expect(lit.slice(1)).toEqual([0, 2, 3, 4, 5, 0]);
  expect(g.state()).toMatchObject({ mode: "frenzy", tasks: ["gloop"] });
  expect(g.r.state.ballsInPlay).toBe(6);
  expect(g.score()).toBeGreaterThan(40 * M);
});
it.each([
  [2, 1, "none"],
  [3, 2, "consolation"],
  [4, 3, "consolation"],
  [5, 4, "consolation"],
  [6, 5, "consolation"],
])("R-GLOOP: a ball lost in step %i gives a party with %i balls", (step, balls, mode) => {
  const g = game();
  g.state().gloop = { step: step - 1, lit: [], lock: true, total: M };
  g.hit(...(END[step - 1] as string[]));
  expect(g.state().gloop.step).toBe(step);
  // Even after a long time: the save never runs out here.
  g.wait(40_000);
  g.out.push(...g.r.handle([{ t: "drain" }], []));
  g.hit("shooterLane");
  expect(g.state()).toMatchObject({ mode, gloop: null });
  expect(g.r.state.ballsInPlay).toBe(balls);
  if (step === 2) {
    const before = g.score();
    for (let i = 0; i < 20; i++) g.hit("pop1");
    expect(g.score() - before).toBeGreaterThanOrEqual(5_500_000);
  }
  if (step === 3) {
    expect(g.state().jackpots).toEqual([]);
    g.hit("stoneR");
    expect(g.state().jackpots).toHaveLength(1);
  }
  if (step === 5) {
    expect(g.state().bonusShots).toHaveLength(3);
    g.hit(...GO[g.state().bonusShots[0] as Spot]);
    expect(g.state().times5).toBe(2);
  }
});
it("R-PARTY, R-TEA and R-FINAL wait at the house", () => {
  const g = game();
  Object.assign(g.state(), { partyLit: true, shotsWon: [10, 12, 8] });
  g.hit("house");
  expect(g.state()).toMatchObject({ mode: "party", value: 850_000, superOn: true });
  expect(g.r.state.ballsInPlay).toBe(4);
  const t = game();
  Object.assign(t.state(), { teaLit: true, lost: [1, 2] });
  t.hit("house");
  expect(t.state()).toMatchObject({ mode: "tea", lost: [], teaDone: true });
  expect(t.r.state.ballsInPlay).toBe(6);
  const f = game();
  Object.assign(f.state(), { reels: 4, totals: [9 * M, 8 * M, 7 * M, 6 * M] });
  f.hit("house");
  for (let i = 0; i < 40 && f.state().final; i++) {
    f.wait(1900);
    const { lit, cellar } = f.state().final;
    f.hit(...(cellar ? GO.cellar : GO[lit[0] as Spot]));
  }
  expect(f.state().finalDone).toBe(true);
  expect(f.score()).toBeGreaterThan(100 * M);
  expect(f.state().tasks).toEqual(["final"]);
});

it("R-CHEST: the first target stops the lamps, and the others keep it", () => {
  const g = game();
  g.wait(700);
  g.hit("chest2");
  const { junk } = g.state();
  g.wait(900);
  g.hit("chest1", "chest3");
  expect(g.state().junk).toBe(junk);
});
it("R-FILMS: a key opens one of four locked films", () => {
  const g = game();
  Object.assign(g.state(), { chest: [true, true, false], junk: 0 });
  g.hit("chest3", "chest");
  expect(g.state().bag).toEqual(["key"]);
  expect(g.state().room).toBeGreaterThanOrEqual(6);
});
it("R-FILMS: a film goes on during a multiball", () => {
  const g = game();
  g.hit("house");
  Object.assign(g.state(), { doorOpen: true, cars: 2 });
  g.hit("garage");
  expect(g.state()).toMatchObject({ mode: "skaters", film: 0, scene: 0 });
  g.hit("rampLMade", "rampRMade");
  expect(g.state()).toMatchObject({ film: 0, scene: 1 });
});
it("R-GARAGE: in the loft a shot is lit again after any other", () => {
  const g = game();
  Object.assign(g.state(), { doorOpen: true, cars: 2, garages: 2 });
  g.hit("garage");
  expect(g.state()).toMatchObject({ mode: "loft", tasks: ["loft"] });
  g.hit("rampLMade");
  expect(g.state().jackpots).not.toContain("rampL");
  g.hit("rampRMade");
  expect(g.state().jackpots).toContain("rampL");
});
it("R-CRYPT: every third Bonehead gives one shot with the launch button", () => {
  const g = game();
  g.state().headShot = true;
  g.hit("cryptGate");
  expect(g.r.view().launchLabel).toBe("SHOOT");
  g.wait(230);
  g.press("launch");
  expect(g.state()).toMatchObject({ headShot: true, aim: null });
  g.wait(1000);
  g.hit("cryptGate");
  g.wait(450);
  const before = g.score();
  g.press("launch");
  expect(g.score() - before).toBeGreaterThanOrEqual(10 * M);
  expect(g.state()).toMatchObject({ headShot: false, tasks: ["head"] });
});
it("R-SALE: seven tasks, the cellar, the sign, and then everybody helps with the boxes", () => {
  const g = game();
  Object.assign(g.state(), {
    tasks: ["final", "head", "phone", "gloop", "loft", "tea"],
    gauge: 2,
    stones: [true, true, true, false],
    filmLit: false,
  });
  const before = g.score();
  g.hit("stoneK");
  expect(g.score() - before).toBeGreaterThanOrEqual(35 * M);
  expect(g.state().saleLit).toBe(true);
  g.hit("cellar");
  expect(g.state().sale).toBe(true);
  g.hit("sale");
  expect(g.state()).toMatchObject({ mode: "sold", tasks: [], sale: false });
  expect(g.r.state.ballsInPlay).toBe(2);
  g.hit(...GO[g.state().bonusShots[0] as Spot]);
  expect(g.r.state.ballsInPlay).toBe(3);
});
it("R-HOUSE: with nothing upstairs the ball turns left", () => {
  const g = game();
  g.hit("stairsEnter");
  expect(g.coils()).toContain("hall.0 enable");
  g.state().filmLit = false;
  g.hit("stairsEnter", "landing");
  expect(g.coils()).toContain("hall.1 enable");
  g.wait(1300);
  expect(g.coils()).toContain("landing fire");
});

/** Drops a ball here and tells which switches it closes. */
function roll(x: number, y: number, vx: number, vy: number, coils: string[] = [], ms = 6000) {
  const w = new World(table.table, 2);
  for (const id of coils) w.apply({ t: "coil", id, action: "enable" });
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  Object.assign(w.balls[0] ?? {}, { x: x / 1000, y: y / 1000, vx, vy });
  const seen: string[] = [];
  for (let i = 0; i < ms; i++) {
    for (const e of w.advance([])) if (e.t === "switch" && e.closed) seen.push(e.id);
  }
  return seen;
}
it("every shot leads where it should", () => {
  expect(roll(62, 740, -0.55, 2.7)).toEqual(expect.arrayContaining(["orbitLLow", "orbitRLow"]));
  expect(roll(124, 740, -0.25, 2.8)).toEqual(expect.arrayContaining(["rampLMade", "inL"]));
  expect(roll(124, 740, -0.25, 2.8, ["lid"])).toContain("chest");
  expect(roll(308, 740, 0.45, 2.8)).toEqual(expect.arrayContaining(["rampRMade", "inR"]));
  expect(roll(217, 780, 0, 2.6)).toContain("house");
  expect(roll(217, 780, 0, 2.6, ["hall.1"], 2500)).toContain("landing");
  expect(roll(412, 650, 0.6, 2.8)).toEqual(expect.arrayContaining(["spinner", "orbitLLow"]));
});
it("the pull of the plunger decides: dead end, back door, or all the way round", () => {
  const launch = (hold: number) => {
    const w = new World(table.table, 2);
    w.apply({ t: "serveBall", auto: false });
    for (let i = 0; i < 300; i++) w.advance([]);
    const seen: string[] = [];
    for (let i = 0; i < 3500; i++) {
      const input: InputEdge[] =
        i === 0
          ? [{ key: "launch", down: true }]
          : i === hold
            ? [{ key: "launch", down: false }]
            : [];
      for (const e of w.advance(input)) if (e.t === "switch" && e.closed) seen.push(e.id);
    }
    return seen;
  };
  expect(launch(690)).toContain("deadEnd2");
  expect(launch(704)).toContain("deadEnd1");
  expect(launch(728)).toContain("backDoor");
  expect(launch(900)).toContain("orbitLLow");
});
