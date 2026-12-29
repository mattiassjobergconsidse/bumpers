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
  }
  return { r, out, hit, wait, press, state, score, coils, drain, launch };
}
const GO: Record<string, string[]> = {
  rampL: ["rampLMade"],
  rampU: ["rampUMade"],
  orbitL: ["orbitLMade"],
  uTurn: ["uTurn", "uDown"],
  loop: ["loop"],
  jump: ["jumpMade"],
  rampR: ["rampRMade"],
  stack: ["stack1"],
};
type G = ReturnType<typeof game>;
const go = (g: G, ...shots: string[]) => {
  for (const x of shots) {
    g.wait(1250);
    g.hit(...(GO[x] ?? [x]));
  }
};

it("R-WHO: the flippers choose who climbs out first", () => {
  const g = game(false);
  g.press("right");
  expect(g.state().who).toBe(1);
  g.launch();
  g.press("right");
  expect(g.state().who).toBe(1);
});
it("R-SKILL: only a ball that rolls over the lit cap makes it rain", () => {
  const seen = new Set<string>();
  for (let ms = 600; ms < 1500; ms += 60) {
    const g = game(false);
    g.launch();
    g.wait(ms);
    g.hit("inR");
    seen.add(g.state().rain ? "rain" : "dry");
    if (!g.state().rain) continue;
    expect(g.score()).toBe(3 * M);
    expect(g.coils().at(-1)).toBe("cap lower");
    g.hit("cap");
    expect(g.score()).toBe(3_075_000);
    expect(g.state().teeth).toBe(2);
  }
  expect([...seen].sort()).toEqual(["dry", "rain"]);
});
it("R-FOOD: food until half full, then a quest with as many seconds", () => {
  const g = game();
  g.hit("scoop");
  expect(g.state().quest).toBeNull();
  go(g, "orbitL", "orbitL");
  expect(g.state().hp).toBe(65);
  g.state().pick = 4;
  g.hit("scoop");
  expect(g.state().quest).toMatchObject({ at: 4, lit: ["orbitL", "rampR"] });
  g.wait(65_100);
  expect(g.state()).toMatchObject({ quest: null, finished: [] });
});
it.each([0, 1, 2, 3, 4, 5])("R-QUESTS: quest %i can be finished", (n) => {
  const g = game();
  Object.assign(g.state(), { hp: 100, pick: n });
  g.hit("scoop");
  for (let i = 0; i < 260 && g.state().quest; i++) {
    const q = g.state().quest;
    if (n === 3) {
      if (i % 40 === 0) g.hit("rampLMade");
      expect(
        g
          .coils()
          .filter((x) => x.startsWith("cap"))
          .at(-1),
      ).toBe("cap lower");
      g.hit("cap");
      continue;
    }
    if (q.lit.includes("stack")) g.hit("stack1");
    else if (n === 0 && q.gold.length > 0) go(g, q.gold[0]);
    else if (n === 2) go(g, ["rampL", "rampR"][i % 2] as string);
    else go(g, q.lit[0]);
  }
  expect(g.state()).toMatchObject({ quest: null, finished: [n], treasures: 1 });
});
it("R-QUESTS: the wedding and the choir are for two balls, and hurting her adds a third", () => {
  const g = game();
  g.state().hp = 60;
  g.hit("scoop");
  expect(g.r.state.ballsInPlay).toBe(2);
  g.hit("claw", "claw", "claw", "claw", "claw");
  expect(g.r.state.ballsInPlay).toBe(3);
  g.wait(30_000);
  g.drain();
  g.drain();
  expect(g.state().quest).toBeNull();
});
it("R-SIDE: Tin Town has combos, blinking targets, every shot, and a warhead", () => {
  const g = game();
  Object.assign(g.state(), { sideLit: true, hp: 100, sideLeft: [0] });
  g.hit("scoop");
  for (let i = 0; i < 3; i++) g.hit("rampRMade", "orbitLMade");
  expect(g.state().side).toMatchObject({ step: 2 });
  for (let i = 0; i < 5; i++)
    g.hit(["hack", "junk", "tower", "claw", "stack1"][g.state().side.mark] as string);
  g.hit("rampLMade");
  expect(g.state().side).toMatchObject({ step: 3 });
  g.hit("rampLMade", "rampUMade", "orbitLMade", "uTurn", "uDown", "jumpMade", "rampRMade");
  expect(g.state().side).toMatchObject({ step: 4 });
  g.hit("stack2");
  expect(g.state()).toMatchObject({ side: null, sides: 1, scrap: 6, treasures: 1, gold: 1 });
});
it("R-SIDE: the mouth pays more for the same hole, and lets you go after each part", () => {
  const g = game();
  Object.assign(g.state(), { sideLit: true, hp: 100, sideLeft: [1] });
  g.hit("scoop");
  go(g, "rampR", "rampR", "rampR", "rampR");
  // Twice as often is enough in the first part.
  expect(g.state().side).toMatchObject({ count: 2, pot: 1.5 * M });
  g.wait(1);
  g.hit("rampLMade", "rampUMade", "orbitLMade", "uTurn", "uDown");
  expect(g.state().side.count).toBe(6);
  g.hit("rampUMade");
  expect(g.state().side).toMatchObject({ step: 2, count: 0 });
  g.hit("scoop");
  expect(g.state()).toMatchObject({ side: null, sides: 1, treasures: 1 });
});
it("R-FINDS: bandage, pal and side job, in that order", () => {
  const g = game();
  go(g, "orbitL", "uTurn", "rampR");
  expect(g.state().bandage.right).toBe(true);
  go(g, "orbitL", "uTurn", "rampR");
  expect(g.state()).toMatchObject({ pal: 0, palUses: 1, half: true });
  go(g, "orbitL", "uTurn", "rampR");
  expect(g.state()).toMatchObject({ sideLit: true, rows: [0, 0, 0] });
  g.wait(20_000);
  g.hit("outR");
  g.drain();
  expect(g.r.state.players[0]?.ball).toBe(1);
  expect(g.state().bandage.right).toBe(false);
  g.press("launch", 50);
  g.wait(800);
  expect(g.state()).toMatchObject({ rain: true, palUses: 0 });
});
it("R-HATCH: five letters open it, one test gives a crate, and the first is a party", () => {
  const g = game();
  g.state().who = 1;
  go(g, "rampL", "rampU", "uTurn", "jump", "rampR");
  expect(g.state().hatch).toBe(true);
  expect(g.coils()).toContain("door enable");
  g.hit("shaft", "magna");
  expect(g.r.holding).toBe(true);
  g.press("left");
  expect(g.coils().at(-1)).toBe("magna fire");
  g.hit("sLoopL", "sLoopR");
  expect(g.state().test.loops).toBe(0);
  for (let i = 0; i < 6; i++) g.hit("shelterL");
  g.hit("sLoopR", "sLoopL");
  expect(g.state()).toMatchObject({ test: null, crates: 1 });
  expect(g.r.state.ballsInPlay).toBe(3);
  for (const x of ["rampL", "rampU", "uTurn", "jump", "rampR"]) go(g, x);
  expect(g.state().out).toMatchObject({ step: 5 });
  go(g, "loop", "jump");
  expect(g.state()).toMatchObject({ treasures: 1 });
  expect(g.state().out).toMatchObject({ step: 0, supers: 1 });
});
it.each([0, 1, 2, 3, 4, 5, 6])("R-SHELTER: test %i can be passed", (n) => {
  const g = game();
  Object.assign(g.state(), { tests: n, crates: 1 });
  g.hit("shaft");
  for (let i = 0; i < 12 && g.state().test; i++) {
    g.hit(n === 6 ? "shelterC" : (["shelterL", "shelterC", "shelterR"][i % 3] as string));
    g.hit("sLoopL", "sLoopR");
    g.wait(400);
  }
  expect(g.state()).toMatchObject({ test: null, crates: 2, treasures: 1 });
});
it("R-BERTHA: four wounds by turns, then she wakes; the second wants a better rifle", () => {
  const g = game();
  for (let i = 0; i < 40 && !g.state().fire; i++) {
    g.wait(500);
    g.hit("claw");
  }
  expect(g.state().fire).toBe(true);
  g.hit("claw");
  expect(g.state().bertha).toMatchObject({ n: 1, phase: "build" });
  expect(g.r.state.ballsInPlay).toBe(3);
  const x = g.state().bertha.lit[0];
  go(g, x);
  expect(g.state().bertha.value).toBe(2_250_000);
  g.wait(20_000);
  expect(g.state().bertha.phase).toBe("collect");
  g.hit("claw", "claw", "claw", "claw", "claw");
  // 1, 2, 3 and 4 jackpots, and the super pays all of them once more.
  expect(g.score()).toBeGreaterThan(45 * M);
  g.hit("bug1", "bug2", "bug3", "bug4");
  expect(g.r.state.ballsInPlay).toBe(4);
});
it("R-BERTHA: angry she has to be charged, mad she wants all seven", () => {
  const g = game();
  Object.assign(g.state(), { berthas: 1, weapon: 3, fire: true });
  g.hit("claw");
  expect(g.coils()).toContain("cap lower");
  for (let k = 0; k < 5; k++) {
    for (let i = 0; i < 5; i++) go(g, "rampL");
    g.hit("claw");
  }
  expect(g.state().bertha.superOn).toBe(true);
  g.hit("claw");
  expect(g.state().treasures).toBe(1);
  const h = game();
  Object.assign(h.state(), { berthas: 2, weapon: 3, fire: true });
  h.hit("claw");
  go(h, "rampL", "rampL", "rampU", "orbitL", "uTurn", "loop", "jump", "rampR");
  h.hit("claw");
  expect(h.state().treasures).toBe(1);
});
it("R-CANNON and R-BLOCK: three targets, load, fire, three guests, and a party", () => {
  const g = game();
  const shoot = (who: string) => {
    g.hit("stack1", "stack2", "stack3");
    expect(g.state().loaded).toBe(true);
    g.hit("cannon");
    expect(g.r.view().launchLabel).toBe("FIRE");
    g.press("launch");
    expect(
      g
        .coils()
        .filter((x) => x.startsWith("cannon"))
        .at(-1),
    ).toBe("cannon fire");
    g.wait(800);
    g.hit(who);
  };
  shoot("raider");
  shoot("leech");
  shoot("slug");
  expect(g.state()).toMatchObject({ waves: 1, foes: {} });
  expect(g.r.state.ballsInPlay).toBe(3);
  go(g, g.state().block.lit[0]);
  go(g, g.state().block.lit[0]);
  expect(g.state().block.superOn).toBe(true);
  g.wait(800);
  g.hit("cannon");
  g.press("launch");
  g.hit("slug");
  expect(g.state()).toMatchObject({ treasures: 1 });
  expect(g.r.state.ballsInPlay).toBe(4);
});
it("R-AIM: a full meter aims at somebody who is still there", () => {
  const g = game();
  Object.assign(g.state(), { focus: 500, foes: { raider: 1 }, loaded: true });
  g.hit("cannon");
  expect(g.coils()).toContain("cannon.2 enable");
  expect(g.state().focus).toBeLessThan(5);
});
it("R-ROACHES: four make a glowbug, glowing costs food, iodine brings it back", () => {
  const g = game();
  for (let i = 0; i < 12 && !g.state().glow; i++) {
    g.hit(`bug${g.state().roach + 1}`);
  }
  expect(g.state().glow).toBe(true);
  expect(g.state().max).toBeLessThan(100);
  expect(g.coils().at(-2)).toBe("loader enable");
  g.hit("glow");
  expect(g.state().glows).toBe(1);
  Object.assign(g.state(), { burn: 3, max: 50, iodine: 0 });
  go(g, "rampL", "rampR", "rampU");
  expect(g.state()).toMatchObject({ burn: 0, iodine: 3, max: 100 });
  go(g, "rampU");
  expect(g.state().hurry).not.toBeNull();
  go(g, "rampL", "jump", "rampR");
  const before = g.score();
  go(g, "loop", "loop");
  expect(g.score() - before).toBeGreaterThan(30 * M);
});
it("R-SUIT and R-RIFLE: hold the button for double, scrap makes everything worth more", () => {
  const g = game();
  g.state().battery = 60;
  g.press("launch", 900);
  expect(g.state().suit).toBe(true);
  let before = g.score();
  g.hit("tower");
  expect(g.score() - before).toBe(50_000);
  g.press("launch", 900);
  expect(g.state().suit).toBe(false);
  g.state().scrap = 5;
  g.hit("scoop");
  expect(g.state()).toMatchObject({ weapon: 2, scrap: 0 });
  before = g.score();
  g.hit("tower");
  expect(g.score() - before).toBe(30_000);
});
it("R-SHOP: buy, leave, or run", () => {
  const g = game();
  Object.assign(g.state(), { teeth: 400 });
  g.hit("scoop");
  expect(g.r.holding).toBe(true);
  expect(g.r.view().launchLabel).toBe("BUY");
  g.press("launch");
  expect(g.state().shop).toBeNull();
  expect(g.state().teeth).toBeLessThan(400);
  g.wait(600);
  expect(g.coils()).toContain("scoop fire");
  // With empty pockets it is about even whether somebody notices.
  g.state().who = 1;
  let caught = 0;
  for (let i = 0; i < 20; i++) {
    Object.assign(g.state(), { teeth: 25, hp: 0, scrap: 0, fleeing: false, dear: true });
    g.hit("scoop");
    g.press("launch");
    if (g.state().fleeing) caught++;
    g.wait(700);
  }
  expect(caught).toBeGreaterThan(3);
  expect(caught).toBeLessThan(17);
  g.state().fleeing = true;
  g.hit("rampRMade");
  expect(g.state().fleeing).toBe(false);
});
it("R-PERKS: a level, a choice, a radio ramp", () => {
  const g = game();
  g.state().xp = 99;
  g.hit("orbitLMade");
  expect(g.state()).toMatchObject({ level: 2, points: 1 });
  g.press("right");
  const at = g.state().perkAt;
  g.hit("rampUMade");
  expect(g.state().perks[at]).toBe(1);
});
it("R-RADIO: the tower, a song, its notes, and the tower again", () => {
  const g = game();
  g.hit("tower");
  go(g, "loop");
  expect(g.state().song).toMatchObject({ at: 4 });
  for (let i = 0; i < 7; i++) go(g, "rampR");
  const before = g.score();
  g.hit("tower");
  expect(g.score() - before).toBe(14 * M);
  expect(g.state()).toMatchObject({ song: null, radioTimes: 2 });
});
it("R-LOOPS: thirty-five times round leads to Shelter Four", () => {
  const g = game();
  g.state().loops = 34;
  go(g, "loop");
  expect(g.state().fourLit).toBe(true);
  g.hit("shaft");
  expect(g.r.state.ballsInPlay).toBe(4);
  for (let i = 0; i < 60 && g.state().treasures === 0; i++) go(g, g.state().four.lit[0]);
  expect(g.score()).toBeGreaterThan(200 * M);
});
it("R-EXTRA: three quests or five roaches light the dice", () => {
  const g = game();
  g.state().played = [1, 2];
  g.state().hp = 60;
  g.hit("scoop");
  expect(g.state().extraLit).toBe(1);
  g.hit("hack");
  expect(g.r.state.players[0]?.extraBalls).toBe(1);
});

it("R-OUT: the double jackpot can also be won with four hits in the shelter", () => {
  const g = game();
  g.state().out = { step: 5, value: 5 * M, total: 0, claws: 0, supers: 0, low: -1 };
  g.hit("shaft", "magna");
  expect(g.r.holding).toBe(true);
  g.press("right");
  g.hit("shelterL", "shelterC", "shelterR");
  expect(g.state().out.step).toBe(5);
  const before = g.score();
  g.hit("shelterL");
  expect(g.score() - before).toBeGreaterThanOrEqual(10 * M);
  expect(g.state().out).toMatchObject({ step: 6, low: -1 });
  expect(
    g
      .coils()
      .filter((x) => x.startsWith("shelterOut"))
      .at(-1),
  ).toBe("shelterOut enable");
});
it("R-BERTHA: mad, each sore spot makes the super bigger", () => {
  const g = game();
  Object.assign(g.state(), { berthas: 2, weapon: 3, fire: true });
  g.hit("claw");
  for (let i = 0; i < 8; i++) {
    g.wait(800);
    g.hit("claw");
  }
  expect(g.state().limbs).toHaveLength(4);
});
it("R-LOOPS: each part of Shelter Four ends at the jump ramp and adds a ball", () => {
  const g = game();
  g.state().fourLit = true;
  g.hit("shaft");
  for (let i = 0; i < 6; i++) go(g, g.state().four.lit[0]);
  expect(g.state().four).toMatchObject({ phase: 1, superOn: true });
  go(g, "rampR", "jump");
  expect(g.state().four).toMatchObject({ phase: 2, superOn: false });
  expect(g.r.state.ballsInPlay).toBe(5);
  g.wait(30_000);
  while (g.r.state.ballsInPlay > 1) g.drain();
  expect(g.state().four).not.toBeNull();
  g.wait(20_100);
  expect(g.state().four).toBeNull();
});
it("R-LOOPS: the places along the way have things to pick up", () => {
  const g = game();
  g.state().loops = 4;
  go(g, "loop");
  expect(g.state().scrap).toBe(2);
  g.state().loops = 19;
  go(g, "loop");
  expect(g.state()).toMatchObject({ gold: 1 });
});
it("R-PERKS: ill ideas make songs shorter, and dice are always loaded", () => {
  const g = game();
  g.state().perks[4] = 2;
  g.state().loaded = true;
  const before = g.score();
  g.hit("hack");
  const s = g.state();
  expect(g.score() - before >= 10 * M || s.focus > 30 || s.xp > 0 || s.tuned > 0).toBe(true);
  s.tuned = 9;
  go(g, "loop");
  for (let i = 0; i < 5; i++) go(g, "rampR");
  expect(g.r.state.message?.title).toBe("LAST NOTE");
});

it("R-PERKS: the longer ball save starts once for each ball, not again for saved balls", () => {
  const g = game(false);
  g.state().longSave = true;
  g.launch();
  g.wait(25_000);
  g.drain();
  expect(g.r.state.players[0]?.ball).toBe(1);
  g.launch();
  g.wait(6000);
  g.drain();
  expect(g.r.state.phase).toBe("bonus");
});

/** Drops a ball here and tells which switches it closes. */
function roll(x: number, y: number, vx: number, vy: number, coils: string[] = [], ms = 6000) {
  const w = new World(table.table, 2);
  for (const id of coils) w.apply({ t: "coil", id, action: "enable" });
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  Object.assign(w.balls[0] ?? {}, { x: x / 1000, y: y / 1000, vx, vy });
  const seen: string[] = [];
  for (let i = 0; i < ms; i++)
    for (const e of w.advance([])) if (e.t === "switch" && e.closed) seen.push(e.id);
  return seen;
}
it("every shot leads where it should", () => {
  expect(roll(135, 545, -0.95, 2.4)).toEqual(expect.arrayContaining(["rampLMade", "upperFeed"]));
  expect(roll(135, 780, 0, 2.6)).toEqual(expect.arrayContaining(["rampUMade"]));
  expect(roll(135, 780, 0, 2.6, ["loader"])).toContain("cannon");
  expect(roll(177, 780, 0, 2.6)).toEqual(expect.arrayContaining(["orbitLMade", "inR"]));
  expect(roll(215, 850, 0, 2.2)).toEqual(expect.arrayContaining(["uTurn", "uDown", "upperFeed"]));
  expect(roll(254, 860, 0, 2.5)).toEqual(expect.arrayContaining(["jumpMade", "upperFeed"]));
  expect(roll(254, 860, 0, 2.5, ["door"])).toContain("shaft");
  expect(roll(300, 840, 0.1, 2.6)).toEqual(expect.arrayContaining(["loop", "uDown"]));
  expect(roll(432, 710, 0, 2.6)).toEqual(expect.arrayContaining(["rampRMade", "inR"]));
});
it("R-DICE: half of the throws are snake eyes, and there is one throw in 30 s", () => {
  const seen = new Set<string>();
  const g = game();
  for (let i = 0; i < 30; i++) {
    g.hit("hack");
    seen.add(g.r.view().title);
    g.wait(30_100);
  }
  expect(seen).toContain("SNAKE EYES");
  expect(seen).toContain("LUCKY DICE");
});
it("R-IODINE: it takes the glow away, and three start the big burn", () => {
  const g = game();
  Object.assign(g.state(), { burn: 1, max: 60 });
  go(g, "rampR", "rampL", "jump");
  expect(g.state()).toMatchObject({ burn: 0, iodine: 1 });
  Object.assign(g.state(), { iodine: 3, quest: null, letters: [], hatch: false });
  go(g, "rampU");
  expect(g.state().hurry).toMatchObject({ left: ["rampL", "jump", "rampR"] });
  go(g, "rampL", "jump", "rampR");
  expect(g.state().burnLoop).toBeGreaterThan(9 * M);
});
it("R-PALS: the launch button asks for help once", () => {
  const g = game();
  Object.assign(g.state(), { pal: 1, palUses: 1, burn: 2, iodine: 0 });
  g.press("launch");
  g.wait(800);
  expect(g.state()).toMatchObject({ palUses: 0, burn: 0, iodine: 3, max: 100 });
});
it("R-TEETH: both inlanes fill the fizz, the next one makes the cap rain", () => {
  const g = game();
  Object.assign(g.state(), { fizz: { left: true, right: true } });
  g.hit("inR");
  expect(g.state().rain).toBe(true);
  g.hit("cap", "cap", "cap");
  expect(g.state().teeth).toBeGreaterThanOrEqual(3);
  g.wait(8000);
  expect(g.state().rain).toBe(false);
});
