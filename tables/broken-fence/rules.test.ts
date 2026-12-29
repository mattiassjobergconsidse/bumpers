import type { Command, SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { World } from "@bumpers/sim";
import { expect, it } from "vitest";
import table from ".";
import { drawChoice, drawCrack, drawEvent, drawNews, drawPoints } from "./pictures";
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

it("R-SKILL: the flashing shot pays extra once", () => {
  const g = game();
  g.state().skill = "tower";
  g.hit("towerMade");
  expect(g.score()).toBe(10 * M);
  expect(g.state().skill).toBeNull();
});
it("R-JEEP and R-FEEDING: four hits, then the queen eats the ball", () => {
  const g = game();
  g.hit("jeep", "jeep", "jeep");
  expect(g.state()).toMatchObject({ jeep: 1, meals: 3 });
  g.hit("jeep");
  expect(g.coils()).toContain("bite enable");
  g.hit("queenMade", "mouth");
  g.wait(1800);
  expect(g.coils()).toContain("mouth fire");
  expect(g.state()).toMatchObject({ mode: "feeding", mealsFed: 1 });
  expect(g.r.state.ballsInPlay).toBe(3);
  g.hit("spiralMade", "wingsMade", "corner");
  expect(g.state().superOn).toBe(true);
  g.hit("queenMade");
  expect(g.state().goals).toEqual(["Feeding"]);
});
it("R-KEY and R-HUNT: a animal is found, trapped and caught", () => {
  const g = game();
  g.hit("wingsMade");
  expect(g.state().keyLit).toBe(true);
  g.hit("queenMade");
  expect(g.state()).toMatchObject({ hunt: 0, stage: 0 });
  const made: Record<string, string> = {
    queen: "queenMade",
    spiral: "spiralMade",
    wings: "wingsMade",
    top: "top",
  };
  for (const spot of [...g.state().need]) {
    if (spot === "orbit") g.hit("trackRight", "trackTop");
    else g.hit(made[spot] ?? "");
  }
  expect(g.state().stage).toBe(1);
  g.hit("trap1");
  expect(g.state().stage).toBe(2);
  g.state().need = ["wings"];
  g.hit("wingsMade");
  expect(g.state()).toMatchObject({ hunt: null, caught: [0], room: 1 });
});
it("R-HUNT: the jeep decides which animal comes out", () => {
  const g = game();
  g.state().keyLit = true;
  g.state().room = 2;
  g.hit("jeep", "queenMade");
  expect(g.state().hunt).toBe(5);
});
it("R-PEN: two pack stay in the pen and the third lets them out", () => {
  const g = game();
  g.hit("bar1", "bar2", "hunter", "pen");
  expect(g.out).toContainEqual({ t: "lock", id: "pen" });
  expect(g.r.state.ballsInPlay).toBe(1);
  expect(g.state()).toMatchObject({ locks: 1, fence: 2, penLit: false });
  g.hit("fence", "fence", "pen");
  expect(g.state()).toMatchObject({ locks: 2, fence: 3 });
  g.hit("fence", "fence", "fence", "pen");
  expect(g.out).toContainEqual({ t: "release", id: "pen", count: 2 });
  expect(g.state().mode).toBe("hunter");
  expect(g.r.state.ballsInPlay).toBe(3);
});
it("R-STOMP: five letters, then the volcano; the jeep's side pays double", () => {
  const g = game();
  g.state().cornerLit = false;
  // The launched ball is off the track by now.
  g.wait(6100);
  g.hit("corner", "spiralMade", "trackRight", "trackTop", "wingsMade", "queenMade");
  expect(g.state().stompLit).toBe(true);
  g.hit("volcano");
  expect(g.state().mode).toBe("stomp");
  const before = g.score();
  g.hit("corner");
  expect(g.score() - before).toBe(8 * M);
  g.hit("spiralMade", "wingsMade");
  g.hit("volcano");
  expect(g.state().superOn).toBe(false);
});
it("R-CONTROL: the player chooses, and combos fix a short circuit", () => {
  const g = game();
  g.hit("corner");
  expect(g.r.holding).toBe(true);
  g.press("right");
  g.press("launch");
  expect(g.state()).toMatchObject({ choosing: null, corner: 1 });
  g.wait(1000);
  expect(g.coils()).toContain("corner fire");
  g.hit("spiralMade", "wingsMade", "towerMade", "spiralMade");
  expect(g.state()).toMatchObject({ corner: null, cornersDone: [1] });
});
it("R-CONTROL: blackout and alarm bells can be won", () => {
  for (const n of [0, 2]) {
    const g = game();
    g.state().choosing = n;
    g.press("launch");
    for (let i = 0; i < 12 && g.state().corner !== null; i++) {
      const [spot] = g.state().cornerNeed;
      g.wait(2100);
      if (spot === "orbit") g.hit("trackRight", "trackTop");
      else if (spot === "top" || spot === "corner") g.hit(spot);
      else g.hit(`${spot}Made`);
    }
    expect(g.state().cornersDone).toEqual([n]);
  }
});
it("R-WING: the fourth slide starts an attack, the fifth collects it", () => {
  const g = game();
  g.state().keys = 0;
  for (let i = 0; i < 4; i++) g.hit("spiralMade");
  g.hit("star", "supply");
  const before = g.score();
  g.hit("spiralMade");
  expect(g.score() - before).toBe(3.3 * M);
});
it("R-SUPPLIES and R-FLARE: a present, then double points", () => {
  const g = game();
  g.hit("trap1", "trap2", "supply");
  expect(g.state().supplyLit).toBe(true);
  g.hit("supply");
  expect(g.state()).toMatchObject({ supplyLit: false, starLit: true });
  g.hit("star");
  const before = g.score();
  g.hit("trap1");
  expect(g.score() - before).toBe(500_000);
});
it("R-SHIELD: the nap target puts up the pillows, once", () => {
  const g = game();
  g.hit("lockdown");
  expect(g.state().saver).toBe(true);
  g.wait(16_000);
  g.hit("shieldL");
  g.wait(600);
  expect(g.coils()).toContain("shieldL fire");
  expect(g.state().saver).toBe(false);
});
it("R-BOAT and R-ESCAPE: the finals wait at the queen's ramp", () => {
  const g = game();
  g.state().boatLit = true;
  g.hit("queenMade");
  expect(g.state().mode).toBe("boat");
  g.hit("spiralMade", "wingsMade", "corner", "towerMade");
  expect(g.state().goals).toEqual(["Boat"]);
  const h = game();
  h.state().goals = ["Animals", "Feeding", "Hunter", "Corner", "Boat"];
  h.hit("queenMade");
  expect(h.state().mode).toBe("night");
  h.hit("spiralMade", "wingsMade", "corner", "queenMade");
  expect(h.state()).toMatchObject({ goals: [], caught: [] });
});

it("every shot leads where it should", () => {
  expect(roll({ x: 145, y: 860, vx: -0.3, vy: 2.8 })).toEqual(
    expect.arrayContaining(["queenMade", "inL"]),
  );
  expect(roll({ x: 145, y: 860, vx: -0.3, vy: 2.8 }, 2000, ["bite"])).toContain("mouth");
  expect(roll({ x: 150, y: 790, vx: -2.2, vy: 1 })).toEqual(
    expect.arrayContaining(["towerMade", "inL"]),
  );
  expect(roll({ x: 432, y: 790, vx: 0.4, vy: 2.6 })).toEqual(
    expect.arrayContaining(["trackRight", "trackTop", "trackLeft"]),
  );
  expect(roll({ x: 378, y: 760, vx: 0.4, vy: 2.8 })).toContain("spiralMade");
  expect(roll({ x: 424, y: 600, vx: 0.8, vy: 2.7 })).toEqual(
    expect.arrayContaining(["wingsMade", "inR"]),
  );
});
it("the signal turns the ball down to the vents", () => {
  const w = new World(table.table, 2);
  w.apply({ t: "coil", id: "signal", action: "raise" });
  w.apply({ t: "serveBall", auto: false });
  for (let i = 0; i < 400; i++) w.advance([]);
  Object.assign(w.balls[0] ?? {}, { x: 0.432, y: 0.79, vx: 0.4, vy: 2.6 });
  const seen: string[] = [];
  for (let i = 0; i < 4000; i++) {
    for (const e of w.advance([])) if (e.t === "switch" && e.closed) seen.push(e.id);
  }
  expect(seen).toContain("signal");
  expect(seen.some((x) => x.startsWith("vent"))).toBe(true);
});
it("keeps every picture on the display", () => {
  for (let k = 0; k <= 10; k++) {
    const t = k * 137;
    for (const d of [
      ...drawNews("spike", "THE KEY IS HERE", "THE NEST", t),
      ...drawEvent("longneck", "PUMP STATION", 1, 3, 60, t),
      ...drawChoice(["POWER GRID", "NIGHT PATROL", "PUMP STATION"], 1, t),
      ...drawCrack(k / 10),
      ...drawPoints("THREE HORNS IS CAUGHT", "1,250M"),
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
  for (const mode of ["feeding", "hunter", "stomp", "boat", "night"])
    expect(tune({ mode })).toBe(mode);
  expect(tune({ hunt: 0 })).toBe("hunt");
  expect(tune({ corner: "simon" })).toBe("games");
  for (const id of ["hunt", "games"]) expect(Object.keys(audio.music)).toContain(id);
  for (const id of [
    "feeding",
    "hunter",
    "stomp",
    "boat",
    "night",
    "waiting",
    "main",
    "bonus",
    "over",
  ]) {
    expect(Object.keys(audio.music)).toContain(id);
  }
});

const GO: Record<string, string[]> = {
  queen: ["queenMade"],
  spiral: ["spiralMade"],
  orbit: ["trackRight", "trackTop"],
  wings: ["wingsMade"],
  tower: ["towerMade"],
  top: ["top"],
  jeep: ["jeep"],
  corner: ["corner"],
};
it.each([0, 1, 2])("R-QUEEN: wish %i can be granted", (n) => {
  const g = game();
  g.wait(6100);
  Object.assign(g.state(), { mealsFed: n + 1, feedingLit: true, cornerLit: false });
  g.hit("queenMade", "mouth");
  g.wait(1800);
  expect(g.state().wish).toBe(n);
  expect(g.r.state.ballsInPlay).toBe(1);
  for (let i = 0; i < 8 && g.state().wish !== null; i++) {
    g.wait(2600);
    g.hit(...(GO[g.state().wishNeed[0]] ?? []));
  }
  expect(g.state()).toMatchObject({ wish: null, wishesDone: [n], box: [`wish${n}`] });
});
it("R-QUEEN: three wishes bring the queen back, with the super at the jeep", () => {
  const g = game();
  Object.assign(g.state(), { wishesDone: [0, 1], wish: 2, wishHits: 3, wishNeed: ["queen"] });
  g.hit("queenMade");
  expect(g.state().queenLit).toBe(true);
  g.hit("queenMade");
  expect(g.state().mode).toBe("queenday");
  g.hit("spiralMade", "wingsMade", "corner", "jeep");
  expect(g.state().box).toContain("queenday");
});
it("R-HUNT: a ranger rolls away, and the dart calls the animal", () => {
  const g = game();
  g.state().keyLit = true;
  g.hit("queenMade");
  const [first] = g.state().need;
  g.wait(14_100);
  expect(g.state().need).not.toContain(first);
  expect(g.state().perfect).toBe(false);
  g.state().darts = 1;
  g.hit("lockdown");
  expect(g.r.view().launchLabel).toBe("DART");
  g.press("launch");
  expect(g.state()).toMatchObject({ hunt: null, caught: [0], darts: 0 });
});
it("R-CONTROL: sports day comes after the three games", () => {
  const g = game();
  g.wait(6100);
  g.state().cornersDone = [0, 1, 2];
  g.hit("corner");
  expect(g.state()).toMatchObject({ corner: 3, choosing: null });
  for (let i = 0; i < 6; i++) {
    g.wait(2600);
    g.hit(...(GO[g.state().cornerNeed[0]] ?? []));
  }
  expect(g.state()).toMatchObject({ corner: null, cornersDone: [0, 1, 2, 3] });
});
it("R-TOWER and R-NOTES: twenty towers fill a place in the box", () => {
  const g = game();
  Object.assign(g.state(), { towers: 19, box: ["a", "b", "c"] });
  g.hit("towerMade");
  expect(g.state()).toMatchObject({ towers: 20, extraLit: 1 });
  expect(g.state().box).toContain("tower");
  expect(g.score()).toBeGreaterThan(20 * M);
});
it("R-WING: twelve small hits double the attack", () => {
  const g = game();
  g.state().spirals = 3;
  g.hit("spiralMade");
  for (let i = 0; i < 12; i++) g.hit("vent1");
  expect(g.state().attackX).toBe(2);
});
it("R-DART: a dart catches the hunted animal at once, and is used up", () => {
  const g = game();
  Object.assign(g.state(), { hunt: 0, stage: 0, need: ["tower"], darts: 1 });
  g.press("launch");
  expect(g.state()).toMatchObject({ darts: 0, hunt: null });
  g.press("launch");
  expect(g.state().darts).toBe(0);
});
it("R-VENTS: the vents fill the volcano, and the target empties it", () => {
  const g = game();
  for (let i = 0; i < 10; i++) g.hit("vent1", "vent2", "vent3");
  const lava = g.state().volcano;
  expect(lava).toBeGreaterThan(4 * M);
  const before = g.score();
  g.hit("volcano");
  expect(g.score() - before).toBeGreaterThanOrEqual(lava);
  expect(g.state().volcano).toBeLessThan(lava);
});
