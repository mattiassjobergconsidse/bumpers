import type { Command, SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { World } from "@bumpers/sim";
import { expect, it } from "vitest";
import table from ".";
import { drawEvent, drawFin, drawNews, drawPoints } from "./pictures";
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
it("R-WORMS and R-FIN: blood lure the fin, a bell lights the ramps", () => {
  const g = game();
  g.state().attacksLit = false;
  g.hit("bucket");
  expect(g.state().blood).toHaveLength(5);
  g.hit("loopTop", "waveMade", "pierMade");
  expect(g.state().up).toBe("bait");
  expect(g.coils()).toContain("fin raise");
  g.hit("fin");
  expect(g.state()).toMatchObject({ hooks: 1, sharkReady: true });
  g.hit("waveMade");
  expect(g.state()).toMatchObject({ mode: "fin", level: 1 });
  expect(g.r.state.ballsInPlay).toBe(3);
  g.wait(1600);
  g.hit("loopTop", "pierMade", "gangwayMade");
  expect(g.state()).toMatchObject({ superOn: true, up: "super" });
  g.hit("fin");
  expect(g.state().goals).toEqual(["Shark"]);
});
it("R-FIN: it gets away, and one blood brings it back", () => {
  const g = game();
  g.state().attacksLit = false;
  g.hit("bucket", "loopTop", "waveMade", "pierMade");
  g.wait(25_100);
  expect(g.state().up).toBe("none");
  g.hit("gangwayMade");
  expect(g.state().up).toBe("bait");
});
it("R-CARROT: quick shots grow", () => {
  const g = game();
  g.hit("channel", "fin", "channel");
  const before = g.score();
  g.hit("fin");
  expect(g.score() - before).toBe(4 * M);
  g.hit("channel");
  g.wait(7100);
  expect(g.state().quicks).toBe(0);
});
const ATTACKS: [string, string, string[]][] = [
  ["wave", "waveMade", ["loopTop", "waveMade", "pierMade"]],
  ["pier", "pierMade", Array(12).fill("buoy")],
  ["line", "line", Array(16).fill("line")],
  ["gangway", "gangwayMade", ["gangwayMade", "loopTop", "gangwayMade"]],
];
it.each(ATTACKS)("R-VISIT: %s ends with the fin and sharper harpoon", (shot, start, steps) => {
  const g = game();
  g.hit(start);
  expect(g.state().attack).toBe(shot);
  for (const id of steps) {
    g.hit(id);
    g.wait(1600);
  }
  if (shot === "gangway") g.hit("loopTop");
  expect(g.state()).toMatchObject({ finale: true, up: "attack" });
  g.hit("fin");
  expect(g.state()).toMatchObject({ attack: null, attacksWon: [shot], sharp: 3 });
});
it("R-VISIT: the night patrol moves after each hit; the cageDecor opens the garden again", () => {
  const switches: Record<string, string> = {
    loop: "loopTop",
    wave: "waveMade",
    pier: "pierMade",
    line: "line",
    gangway: "gangwayMade",
  };
  const g = game();
  g.hit("loopTop");
  for (let i = 0; i < 3; i++) {
    g.wait(2600);
    g.hit(switches[g.state().roam] ?? "");
  }
  expect(g.state().finale).toBe(true);
  g.hit("fin", "cage", "cage", "cage");
  expect(g.state().attacksLit).toBe(true);
});
it("R-BOUNTIES: two gangways start a hunt, and tracks lead to the snail", () => {
  const g = game();
  g.state().attacksLit = false;
  g.hit("gangwayMade", "gangwayMade");
  expect(g.state().hunt).toBe(0);
  for (let i = 0; i < 3; i++) {
    g.state().huntAt = ["pier"];
    g.hit("pierMade");
  }
  // One more ball helps to pull it out.
  expect(g.state()).toMatchObject({ hunt: 0, reel: 100 });
  expect(g.r.state.ballsInPlay).toBe(2);
  g.hit("cage", "cage", "cage");
  for (let i = 0; i < 5; i++) g.hit("line");
  expect(g.state()).toMatchObject({ hunt: null, bounties: [0], gear: 1 });
});
it("R-BEDS and R-GEAR: catch, harpoon and the sale of the tools", () => {
  const g = game();
  g.hit("blip1", "blip2", "blip3");
  expect(g.state()).toMatchObject({ catchLit: true, harpoonLit: true });
  g.hit("gate", "inL");
  expect(g.state().catchLit).toBe(false);
  const before = g.score();
  g.hit("lookout");
  expect(g.score() - before).toBe(M);
  g.state().attacksLit = false;
  g.state().gear = 6;
  g.hit("gangwayMade");
  expect(g.state().goals).toContain("Gear");
});
it("R-GNOMES: two pairs start a frenzy", () => {
  const g = game();
  g.hit("tower1", "tower2", "tower1", "tower2");
  for (let i = 0; i < 20; i++) g.hit("buoy");
  g.wait(25_100);
  expect(g.state()).toMatchObject({ frenzy: 20, gear: 1 });
});
it("R-RAKE: three hits guard the side lanes, once", () => {
  const g = game();
  g.hit("ring", "ring", "ring");
  expect(g.state().saver).toBe(true);
  g.wait(16_000);
  g.hit("shieldR");
  g.wait(600);
  expect(g.coils()).toContain("shieldR fire");
  expect(g.state().saver).toBe(false);
});
it("R-BLOOM and R-PRIZE: the season and the final wait at the pier", () => {
  const g = game();
  Object.assign(g.state(), {
    attacksLit: false,
    closed: { loop: 3, wave: 3, pier: 3, line: 3, gangway: 3 },
  });
  g.hit("pierMade");
  expect(g.state()).toMatchObject({ mode: "season", seasonDone: true });
  const h = game();
  h.state().attacksLit = false;
  h.state().goals = ["Attacks", "Shark", "Bounties", "Season", "Gear"];
  h.hit("pierMade");
  expect(h.state().mode).toBe("last");
  h.hit("loopTop", "waveMade", "gangwayMade", "fin");
  expect(h.state().goals).toEqual([]);
  expect(h.score()).toBeGreaterThan(100 * M);
});

it("every shot leads where it should", () => {
  expect(roll({ x: 92, y: 740, vx: -0.3, vy: 2.6 })).toEqual(
    expect.arrayContaining(["loopTop", "channel", "inL"]),
  );
  expect(roll({ x: 145, y: 800, vx: -0.7, vy: 2.6 }, 7000)).toEqual(
    expect.arrayContaining(["waveMade", "wheel"]),
  );
  expect(roll({ x: 214, y: 860, vx: 0.4, vy: 2.7 })).toEqual(
    expect.arrayContaining(["pierMade", "inL"]),
  );
  expect(roll({ x: 428, y: 850, vx: 0.3, vy: 2.8 })).toEqual(
    expect.arrayContaining(["gangwayMade", "inR"]),
  );
  expect(
    roll({ x: 366, y: 800, vx: 0, vy: 2.4 }).filter((x) => x === "line").length,
  ).toBeGreaterThan(5);
  // Behind the bucket a hidden tunnel brings the ball back.
  expect(roll({ x: 168, y: 900, vx: 0, vy: 0 })).toEqual(
    expect.arrayContaining(["lost2", "channel"]),
  );
});
it("the fin ducks when it is hit", () => {
  const w = new World(table.table, 1);
  w.apply({ t: "coil", id: "fin", action: "raise" });
  w.apply({ t: "serveBall", auto: false });
  for (let i = 0; i < 400; i++) w.advance([]);
  const { parts } = w.snapshot();
  expect(parts["fin"]).toBe(0);
  Object.assign(w.balls[0] ?? {}, {
    x: (parts["fin.x"] ?? 0) / 1000,
    y: (parts["fin.y"] ?? 0) / 1000 - 0.06,
    vx: 0,
    vy: 1.5,
  });
  const seen: string[] = [];
  for (let i = 0; i < 300; i++)
    for (const e of w.advance([])) if (e.t === "switch") seen.push(e.id);
  expect(seen).toContain("fin");
  expect(w.snapshot().parts["fin"]).toBe(1);
});
it("keeps every picture on the display", () => {
  for (let k = 0; k <= 10; k++) {
    const t = k * 137;
    for (const d of [
      ...drawNews("fin", "A HOOK IS IN IT", "BLOOD IN WATER", t),
      ...drawEvent("tiger", "NIGHT PATROL", 5, 16, 60, t),
      ...drawFin("SET A HOOK", k / 10, t),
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
  for (const mode of ["fin", "dive", "season", "last"]) expect(tune({ mode })).toBe(mode);
  expect(tune({ hunt: 0 })).toBe("hunt");
  expect(tune({ attack: "loop" })).toBe("attack");
  expect(tune({ up: "bait" })).toBe("bait");
  for (const id of ["hunt", "attack", "bait"]) expect(Object.keys(audio.music)).toContain(id);
  for (const id of ["fin", "dive", "season", "last", "waiting", "main", "bonus", "over"]) {
    expect(Object.keys(audio.music)).toContain(id);
  }
});

it("R-BOUNTIES: when all four are gone their grandfather comes", () => {
  const g = game();
  Object.assign(g.state(), { attacksLit: false, bounties: [0, 1, 2, 3], gangways: 1 });
  g.hit("gangwayMade");
  expect(g.state().hunt).toBe(4);
});
it("R-RAIN: a blip in full closed pays when it is shot again", () => {
  const g = game();
  g.state().attacksLit = false;
  g.hit("pierMade", "pierMade", "pierMade");
  expect(g.state().hurry).toBe("pier");
  const before = g.score();
  g.hit("pierMade");
  expect(g.score() - before).toBe(15 * M);
  expect(g.state().hurry).toBeNull();
});
it("R-PATHS: a walk scores once", () => {
  const g = game();
  g.state().attacksLit = false;
  g.hit("waveMade", "gangwayMade");
  expect(g.state()).toMatchObject({ paths: [0], bonusX: 2 });
  g.hit("waveMade");
  expect(g.state().paths).toEqual([0]);
});
it("R-GEAR: the tools help until they are sold", () => {
  const g = game();
  Object.assign(g.state(), { attacksLit: false, gear: 5 });
  g.hit("ring");
  expect(g.state().saver).toBe(true);
  g.hit("bucket", "loopTop");
  expect(g.state().drawn).toBe(2);
  expect(g.state().closed.loop).toBe(2);
});
it("R-TREE: the lookout makes one step of a attack", () => {
  const g = game();
  g.hit("pierMade", "lookout", "lookout");
  // Two small hits, and four from the bird.
  expect(g.state().attackHits).toBe(6);
});
it("R-GAME: hit the right hole fourteen times", () => {
  const g = game();
  Object.assign(g.state(), { gameLit: true, attacksLit: false });
  g.hit("radio");
  expect(g.r.holding).toBe(true);
  for (let i = 0; i < 14; i++) {
    g.wait(i ? 700 : 1400);
    g.press((["left", "launch", "right"] as const)[g.state().game?.hole ?? 0] ?? "left");
  }
  expect(g.state()).toMatchObject({ game: null, extraLit: 1 });
  g.wait(1100);
  expect(g.coils()).toContain("radio fire");
});
