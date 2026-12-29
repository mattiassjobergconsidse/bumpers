import type { Command, InputEdge, SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { World } from "@bumpers/sim";
import { expect, it } from "vitest";
import table from ".";
import {
  drawBall,
  drawDoors,
  drawDuel,
  drawMatch,
  drawNight,
  drawPoints,
  drawPot,
  drawRoom,
  drawStairs,
} from "./pictures";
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
  state().skill = null;
  const score = () => r.state.players[0]?.score ?? 0;
  const coils = () => out.flatMap((c) => (c.t === "coil" ? [`${c.id} ${c.action}`] : []));
  return { r, out, hit, wait, press, state, score, coils };
}
const loopL = ["loopLLow", "loopTop"];
const loopR = ["loopRLow", "loopTop"];

it("R-SKILL: the flashing shot pays extra once", () => {
  const g = game();
  g.state().skill = "tower";
  g.hit("towerMade");
  expect(g.score()).toBe(10 * M);
  expect(g.state().skill).toBeNull();
});
/** Starts this night at the library, with the first news out of the way. */
function night(n: number) {
  const g = game();
  g.state().next = n;
  g.hit("library");
  expect(g.state()).toMatchObject({ night: n, nightLit: false });
  return g;
}
const PATH: Record<string, string[]> = {
  tower: ["towerMade"],
  loopL,
  gallery: ["galleryMade"],
  stairs: ["stairsMade"],
  loopR,
};
it("R-NIGHTS: a pillow fight is won with small hits, and shots count for three", () => {
  const g = night(0);
  for (let i = 0; i < 10; i++) g.hit("bell");
  expect(g.state().nightHits).toBe(10);
  g.hit("towerMade", "towerMade");
  expect(g.state()).toMatchObject({ night: null, nightsWon: [0], lockLit: 1 });
});
it("R-NIGHTS: in the ballroom the loops take turns", () => {
  const g = night(1);
  g.hit(...loopL, ...loopL);
  expect(g.state().nightHits).toBe(1);
  g.hit(...loopR, ...loopL, ...loopR);
  expect(g.state()).toMatchObject({ nightsWon: [1], bonusX: 3 });
});
it("R-NIGHTS: sleepwalkers move on, and leave the shield up", () => {
  const g = night(2);
  const first = g.state().roam;
  g.wait(9100);
  expect(g.state().roam).not.toBe(first);
  for (let i = 0; i < 3; i++) g.hit(...(PATH[g.state().roam] ?? []));
  expect(g.state()).toMatchObject({ nightsWon: [2], saver: true });
  expect(g.coils()).toContain("shieldL enable");
});
it("R-NIGHTS: three pipes once each, then the library", () => {
  const g = night(3);
  g.hit("towerMade", "towerMade", "library");
  expect(g.state().nightHits).toBe(1);
  g.hit(...loopL, "stairsMade", "library");
  expect(g.state().nightsWon).toEqual([3]);
});
it("R-NIGHTS: bags are found and carried to the hall", () => {
  const g = night(4);
  g.hit("hall");
  expect(g.state().nightHits).toBe(0);
  for (let i = 0; i < 2; i++) g.hit(...(PATH[g.state().roam] ?? []), "hall");
  expect(g.state()).toMatchObject({ nightsWon: [4], goalValue: 10 * M });
});
it("R-NIGHTS: under a full moon every shot adds time", () => {
  const g = night(5);
  g.wait(20_000);
  g.hit("towerMade");
  g.wait(10_000);
  expect(g.state().night).toBe(5);
  g.wait(4_100);
  expect(g.state().night).toBeNull();
});
it("R-NIGHTS: 25 turns of the clock light the next one, and the slingshots choose it", () => {
  const g = night(0);
  g.wait(40_100);
  expect(g.state().night).toBeNull();
  for (let i = 0; i < 25; i++) g.hit("spinR");
  expect(g.state().nightLit).toBe(true);
  g.state().nightsWon = [1];
  g.hit("slingL");
  expect(g.state().next).toBe(2);
});
it("R-FLOORS: four different floors light the multiball", () => {
  const g = game();
  for (let i = 0; i < 4; i++) {
    g.hit("stairsMade");
    expect(g.state().seen).toHaveLength(i + 1);
    g.wait(1600);
  }
  expect(g.state().floorsReady).toBe(true);
  g.hit("stairsMade");
  expect(g.state().mode).toBe("floors");
  expect(g.r.state.ballsInPlay).toBe(3);
  g.hit(...loopL, ...loopR, "towerMade");
  expect(g.state().superOn).toBe(true);
  const before = g.score();
  g.hit("hall");
  expect(g.score() - before).toBe(32 * M);
});
it("R-FLOORS: the back stairs double the next shot", () => {
  const g = game();
  g.state().floor = "C";
  g.hit("stairsMade");
  const before = g.score();
  g.wait(5100);
  g.hit("towerMade");
  expect(g.score() - before).toBe(2 * M);
});
it("R-BREW: keys, candles and lanes light the pot; three balls start the multiball", () => {
  const g = game();
  g.hit("rune1", "rune2", "rune3", "candle1", "candle2", "outL", "inL", "inR", "outR");
  expect(g.state()).toMatchObject({ lockLit: 3, floor: "S", saver: true });
  expect(g.coils()).toContain("turn.3 enable");
  g.out.length = 0;
  g.hit("cauldron");
  // The ball stays in the pot and another one takes its place.
  expect(g.out).toContainEqual({ t: "lock", id: "cauldron" });
  expect(g.r.state.ballsInPlay).toBe(1);
  g.wait(1500);
  expect(g.coils()).not.toContain("cauldron fire");
  g.hit("cauldron", "cauldron");
  expect(g.out).toContainEqual({ t: "release", id: "cauldron", count: 2 });
  expect(g.r.state.ballsInPlay).toBe(3);
  expect(g.state()).toMatchObject({ mode: "brew", locks: 0, lockLit: 0 });
  expect(g.state().goals).toContain("Brew");
});
it("R-WARDEN: the ward falls, two hits win; every second duel starts Midnight", () => {
  const g = game();
  g.hit("ward");
  expect(
    g
      .coils()
      .filter((x) => x.startsWith("ward"))
      .at(-1),
  ).toBe("ward lower");
  g.hit("warden", "warden");
  expect(g.state()).toMatchObject({ duels: 1, duel: null });
  g.wait(1900);
  expect(
    g
      .coils()
      .filter((x) => x.startsWith("ward"))
      .at(-1),
  ).toBe("ward raise");
  g.hit("ward", "warden", "warden");
  expect(g.state().mode).toBe("midnight");
});
it("R-WARDEN: he picks up the ward after 35 seconds", () => {
  const g = game();
  g.hit("ward");
  g.wait(35_100);
  expect(g.state()).toMatchObject({ duel: null, ward: false });
});
it("R-ROOF: bats raise the goal, and three goals win the match", () => {
  const g = game();
  g.hit("galleryMade", "gargoyle1", "gargoyle2");
  const before = g.score();
  g.hit("goal");
  expect(g.score() - before).toBe(5 * M);
  g.hit("pipe");
  expect(g.state()).toMatchObject({ mine: 2, foes: 0 });
  g.hit("goal");
  expect(g.state().cupLit).toBe(true);
  g.hit("towerMade");
  expect(g.state().mode).toBe("cup");
});
it("R-ROOF: the wraiths score when the ball leaves without a goal", () => {
  const g = game();
  g.state().mine = 2;
  let most = 0;
  for (let i = 0; i < 12 && g.state().mine === 2; i++) {
    g.hit("galleryMade", "pipe");
    most = Math.max(most, g.state().foes);
  }
  expect(most).toBe(2);
  expect(g.state()).toMatchObject({ mine: 1, foes: 0, cupLit: false });
});
it("R-SHIELD: the sign throws the ball back once", () => {
  const g = game();
  g.wait(16_000);
  g.state().saver = true;
  g.hit("shieldL");
  g.wait(600);
  expect(g.coils()).toContain("shieldL fire");
  expect(g.coils().at(-1)).toBe("shieldR disable");
  expect(g.state().saver).toBe(false);
});
it("R-CELL: three goals open it, and 26 knocks get you out", () => {
  const g = game();
  g.state().goals = ["Nights", "Floors", "Brew"];
  g.hit("hall");
  expect(g.state()).toMatchObject({ mode: "room13", room: 26, roomDone: true });
  for (let i = 0; i < 12; i++) g.hit("towerMade");
  g.hit("bell");
  expect(g.state().room).toBe(1);
  const before = g.score();
  g.hit("rune1");
  expect(g.score() - before).toBeGreaterThan(60 * M);
});
it("R-HALL: every third visit gives a present; an extra ball comes first", () => {
  const g = game();
  g.hit("hall", "hall");
  const before = g.score();
  g.hit("hall");
  expect(g.score() - before).toBe(11 * M);
  g.state().extraLit = 1;
  g.hit("hall");
  expect(g.r.state.players[0]?.extraBalls).toBe(1);
});
it("R-RECKONING: all five goals open the last multiball in the hall", () => {
  const g = game();
  g.state().goals = ["Nights", "Floors", "Brew", "Warden", "Roof"];
  g.hit("hall");
  expect(g.state().mode).toBe("reckoning");
  expect(g.r.state.ballsInPlay).toBe(4);
  g.hit("towerMade", "galleryMade", ...loopL);
  const before = g.score();
  g.hit("hall");
  expect(g.score() - before).toBe(200 * M);
  expect(g.state().goals).toEqual([]);
});
it("keeps every picture on the display", () => {
  for (let t = 0; t <= 1; t += 0.05) {
    const all = [
      ...drawDoors(t, "FORBIDDEN BOOKS", "LANES ARE SAFE"),
      ...drawStairs(t, "THE CAULDRON", "STAIRS START"),
      ...drawBall(t, "THE BREW BOILS", "MULTIBALL"),
      ...drawPoints("LAST ONE STANDING", "1,250M"),
      ...drawMatch(2, 2, "THE WRAITHS SCORE", t * 1000),
      ...drawPot(2, "IN THE CAULDRON", "2 MORE", t),
      ...drawRoom(Math.round(26 - t * 26), 26, t * 1000),
      ...drawDuel(1, 35, t * 1000),
      ...drawNight(6, "FORBIDDEN BOOKS", 2, 16, 50, t * 9000),
    ];
    for (const d of all) {
      const right = d.t === "text" ? d.x + d.text.length * (d.big ? 12 : 6) : d.x;
      expect(d.x, JSON.stringify(d)).toBeGreaterThanOrEqual(0);
      expect(right, JSON.stringify(d)).toBeLessThanOrEqual(130);
    }
  }
});

/** Sends a ball up the stairs and tells which switches it closes. */
function climb(floor: number): string[] {
  const w = new World(table.table, 1);
  w.apply({ t: "coil", id: `turn.${floor}`, action: "enable" });
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  const ball = w.balls[0];
  if (!ball) throw new Error("no ball");
  Object.assign(ball, { x: 0.33, y: 0.8, vx: 0, vy: 2.6 });
  const seen: string[] = [];
  for (let i = 0; i < 6000; i++) {
    for (const e of w.advance([])) if (e.t === "switch" && e.closed) seen.push(e.id);
  }
  return seen;
}
it("the stairs lead to the inlanes, the roof and the pot", () => {
  expect(climb(0)).toContain("inL");
  expect(climb(1)).toContain("inR");
  expect(climb(2)).toContain("pipe");
  expect(climb(3)).toContain("cauldron");
  expect(climb(4)).toContain("hall");
  expect(climb(5)).toContain("loopRLow");
});

/** A ball rolls down a side lane with the shield up. */
it("the shield lifts the ball over the rail to the inlane", () => {
  for (const [side, x] of [
    ["L", 0.021],
    ["R", 0.45],
  ] as const) {
    const w = new World(table.table, 1);
    w.apply({ t: "coil", id: `shield${side}`, action: "enable" });
    w.apply({ t: "serveBall", auto: false });
    w.advance([]);
    const ball = w.balls[0];
    if (!ball) throw new Error("no ball");
    Object.assign(ball, { x, y: 0.4, vx: 0, vy: -0.8 });
    for (let i = 0; i < 1500; i++) w.advance([]);
    expect(ball.heldBy).toBe(`shield${side}`);
    w.apply({ t: "coil", id: `shield${side}`, action: "fire" });
    for (let i = 0; i < 400; i++) w.advance([]);
    expect(side === "L" ? ball.x > 0.04 : ball.x < 0.425).toBe(true);
  }
});
it("a locked ball stays in the pot until it is let out", () => {
  const w = new World(table.table, 1);
  w.apply({ t: "coil", id: "turn.3", action: "enable" });
  w.apply({ t: "serveBall", auto: false });
  w.advance([]);
  Object.assign(w.balls[0] ?? {}, { x: 0.33, y: 0.8, vx: 0, vy: 2.6 });
  for (let i = 0; i < 4000; i++) w.advance([]);
  w.apply({ t: "lock", id: "cauldron" });
  expect(w.balls).toHaveLength(0);
  expect(w.snapshot().parts["cauldron.balls"]).toBe(1);
  // One is in the pot; the other has to come from the plunger.
  w.apply({ t: "release", id: "cauldron", count: 2 });
  let most = 0;
  for (let i = 0; i < 2500; i++) {
    w.advance([]);
    most = Math.max(most, w.balls.length);
  }
  expect(most).toBe(2);
  expect(w.snapshot().parts["cauldron.balls"]).toBe(0);
});

it("has a tune for every multiball", async () => {
  const { audio } = await import("./music");
  const rules = (await import("./rules")).default;
  for (const mode of ["floors", "brew", "midnight", "cup", "room13", "reckoning"]) {
    const state = { launched: true, mode, superOn: false, jackpots: [], room: 1 };
    // Only the state is read before the tune is chosen.
    const [tune, level] = rules.music?.({ state } as never) ?? [];
    expect(Object.keys(audio.music)).toContain(tune);
    expect(level).toBe(1);
  }
});

it("R-SKILL: the second one puts the shield up and pays more", () => {
  const g = game();
  Object.assign(g.state(), { skill: "tower", skills: 1 });
  g.hit("towerMade");
  expect(g.score()).toBe(15 * M);
  expect(g.state().saver).toBe(true);
});
it("R-SPIRITS: three hits on the clock bring a spirit who loves loops", () => {
  const g = game();
  g.hit("clock", "clock", "clock");
  expect(g.state().spirit).toBe(0);
  const before = g.score();
  g.hit(...loopL);
  g.wait(5100);
  g.hit(...loopR);
  expect(g.score() - before).toBe(9 * M);
  g.wait(30_100);
  expect(g.state()).toMatchObject({ spirit: null, met: [0], nextSpirit: 1 });
});
it("R-PATH: four shots in combinations double all scores at the library", () => {
  const g = game();
  g.state().nightLit = false;
  g.hit("towerMade", "galleryMade", "towerMade", "galleryMade", "towerMade");
  expect(g.state().tourLit).toBe(1);
  g.hit("library");
  expect(g.state()).toMatchObject({ tour: 1, tourLit: 0 });
  const before = g.score();
  g.hit("bell");
  expect(g.score() - before).toBe(200_000);
});
it("R-HOUR: every third M-O-O-R makes small hits count", () => {
  const g = game();
  g.state().words = 2;
  g.hit("outL", "inL", "inR", "outR");
  const before = g.score();
  g.hit("bell");
  expect(g.score() - before).toBe(250_000);
});
it("R-RECIPE: the cook asks for two things", () => {
  const g = game();
  g.hit("cauldron");
  expect(g.state().recipe).toHaveLength(2);
  g.state().recipe = ["tower", "gallery"];
  g.hit("towerMade", "galleryMade");
  expect(g.state()).toMatchObject({ recipe: [], treasure: ["recipe"] });
});
it("R-RITE: four multiballs open it; each circle brings a ball", () => {
  const g = game();
  Object.assign(g.state(), { played: ["floors", "brew", "midnight", "cup"], nightLit: false });
  g.hit("hall");
  expect(g.state()).toMatchObject({ mode: "ball", ballDone: true });
  expect(g.r.state.ballsInPlay).toBe(2);
  g.hit("towerMade", ...loopL, ...loopR, ...loopL, ...loopR);
  expect(g.state().circle3).toBe(1);
  g.hit("towerMade", "stairsMade", "galleryMade", "towerMade");
  expect(g.r.state.ballsInPlay).toBe(4);
  for (let i = 0; i < 30; i++) g.hit("bell");
  expect(g.state().circle3).toBe(3);
});
it("R-HALL: the launch button chooses the present", () => {
  const g = game();
  g.hit("hall", "hall");
  expect(g.r.view().launchLabel).toBe("GOLD");
  g.press("launch");
  g.press("launch");
  g.hit("hall");
  expect(g.state().bonusX).toBe(3);
});
it("R-RELICS: seven lost things give an extra ball", () => {
  const g = game();
  Object.assign(g.state(), {
    treasure: ["floors", "brew", "midnight", "cup", "spirits", "match"],
    recipe: ["tower"],
  });
  g.hit("towerMade");
  expect(g.r.state.players[0]?.extraBalls).toBe(1);
  expect(g.score()).toBeGreaterThan(160 * M);
});
it("R-BELL: twenty hits on the bell score 5M", () => {
  const g = game();
  for (let i = 0; i < 19; i++) g.hit("bell");
  const before = g.score();
  g.hit("bell");
  expect(g.score() - before).toBeGreaterThanOrEqual(5 * M);
});
it("R-MOOR: four letters raise the bonus and put up the ward; the flippers move them", () => {
  const g = game();
  g.hit("outL");
  g.press("right");
  expect(g.state().lanes).toEqual([false, true, false, false]);
  g.hit("outL", "inR", "outR");
  expect(g.state()).toMatchObject({ bonusX: 2, saver: true });
});
