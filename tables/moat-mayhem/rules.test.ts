import type { Command, InputEdge, SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { expect, it } from "vitest";
import { drawCastleFall, drawCrocs, drawFeast, drawThrow } from "./pictures";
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
  const coil = (id: string) =>
    out.filter((c): c is Extract<Command, { t: "coil" }> => c.t === "coil" && c.id === id).at(-1)
      ?.action;
  return { r, out, hit, wait, press, state, score, coil };
}
const loopL = ["loopLLow", "loopLTop"];
const loopR = ["loopRLow", "loopRTop"];

it("R-SKILL: the flashing shot pays extra once", () => {
  const g = game();
  g.state().skill = "village";
  g.hit("villageMade");
  expect(g.score()).toBe(10 * M);
  expect(g.state().skill).toBeNull();
});
it("R-CASTLE: drawbridge, gate, castle, and the next one is stronger", () => {
  const g = game();
  g.hit("bridge");
  expect(g.state().stage).toBe("bridge");
  g.hit("bridge");
  expect(g.coil("bridge")).toBe("lower");
  g.hit("gate");
  expect(g.coil("gate")).toBe("lower");
  g.hit("castle");
  expect(g.state()).toMatchObject({ castles: 1, stage: "fallen", bonusX: 2 });
  g.wait(1600);
  expect(g.coil("castle")).toBe("fire");
  g.wait(4000);
  expect(g.coil("bridge")).toBe("raise");
  g.hit("bridge", "bridge");
  expect(g.state().stage).toBe("bridge");
  g.hit("bridge");
  expect(g.state().stage).toBe("gate");
});
it("R-CASTLE: a ball that gets in by accident is let out through an open gate", () => {
  const g = game();
  g.hit("castle");
  expect(g.coil("gate")).toBe("lower");
  g.wait(1600);
  expect(g.coil("castle")).toBe("fire");
  g.wait(2000);
  expect(g.coil("gate")).toBe("raise");
  expect(g.state().castles).toBe(0);
});
it("R-DUNGEON: three balls in the side door, four jackpots, one super", () => {
  const g = game();
  g.hit("door", "door", "door");
  expect(g.state().mode).toBe("dungeon");
  expect(g.r.state.ballsInPlay).toBe(3);
  g.hit(...loopL, "villageMade", "dragonMade");
  expect(g.state().superOn).toBe(false);
  g.hit(...loopR);
  expect(g.state().superOn).toBe(true);
  const before = g.score();
  g.hit("door");
  expect(g.score() - before).toBe(32 * M);
  expect(g.state().jackpots).toHaveLength(4);
});
it("R-FEATS: three steps light a trouble at the witch; several start together", () => {
  const g = game();
  g.hit("villageMade", "villageMade", "villageMade");
  expect(g.state().lit).toEqual(["village"]);
  g.hit("dragonMade", "dragonMade", "dragonMade", "witch");
  expect(g.state()).toMatchObject({ mode: "mayhem", lit: [], value: 12 * M });
  expect(g.r.state.ballsInPlay).toBe(3);
});
it("R-FEAST: all five troubles played light the feast", () => {
  const g = game();
  g.state().played = ["village", "dragon", "loop", "catapult", "croc"];
  g.hit("witch");
  expect(g.state().mode).toBe("feast");
  expect(g.r.state.ballsInPlay).toBe(1);
  const before = g.score();
  g.hit("villageMade", "villageMade");
  expect(g.score() - before).toBe(20 * M);
  g.hit(...loopL, ...loopL, ...loopR, ...loopR, "dragonMade", "dragonMade", "catapult");
  expect(g.state().mode).toBe("feast");
  g.hit("door");
  expect(g.state()).toMatchObject({ mode: "none", feast: null });
  expect(g.r.state.players[0]?.extraBalls).toBe(1);
});
it("R-FEAST: it ends when nothing is served for half a minute", () => {
  const g = game();
  g.state().played = ["village", "dragon", "loop", "catapult", "croc"];
  g.hit("witch");
  g.wait(30_100);
  expect(g.state().mode).toBe("none");
});
it("R-CATAPULT: the load counts as a blow against the castle", () => {
  const g = game();
  g.hit("catapult");
  expect(g.state()).toMatchObject({ hits: 1, throws: 1 });
  g.wait(5);
  expect(g.r.view().picture).not.toBeNull();
  g.wait(1200);
  expect(g.coil("catapult")).toBe("fire");
});
it("R-CROCS: both targets, the witch, then two hits on each", () => {
  const g = game();
  g.hit("baitL", "baitR", "witch");
  g.wait(2100);
  expect(g.coil("crocL")).toBe("raise");
  g.hit("crocL", "crocL");
  expect(g.coil("crocL")).toBe("lower");
  g.hit("crocR", "crocR");
  expect(g.state().crocs).toBeNull();
  expect(g.state().goals).toContain("croc");
  expect(g.state().lit).toContain("croc");
});
it("R-CROCS: they swim away after 40 seconds", () => {
  const g = game();
  g.hit("baitL", "baitR", "witch");
  g.wait(42_200);
  expect(g.state().crocs).toBeNull();
  expect(g.coil("crocR")).toBe("lower");
});
it("R-LANES: the letters move with the flippers and guard the side lanes once", () => {
  const g = game();
  g.hit("outL");
  g.press("right");
  expect(g.state().lanes).toEqual([false, true, false, false]);
  g.state().lanes = [false, true, true, true];
  g.hit("outL");
  expect(g.state()).toMatchObject({ saver: true, bonusX: 2 });
  g.hit("outR");
  expect(g.state().saver).toBe(false);
});
it("R-CROWN: all goals open the castle; four shots, then three hits win", () => {
  const g = game();
  g.state().goals = ["village", "dragon", "loop", "catapult", "croc", "castle"];
  g.hit("castle");
  expect(g.state().mode).toBe("crown");
  expect(g.r.state.ballsInPlay).toBe(4);
  g.hit("castle");
  expect(g.state().crownLeft).toBe(0);
  g.hit(...loopL, ...loopR, "villageMade", "dragonMade");
  expect(g.state().crownLeft).toBe(3);
  const before = g.score();
  g.hit("castle", "castle", "castle");
  expect(g.score() - before).toBe(260 * M);
  expect(g.state()).toMatchObject({ goals: [], castles: 0, mode: "feast" });
});
it("keeps every picture on the display from start to end", () => {
  for (let t = 0; t <= 1; t += 0.02) {
    const all = [
      ...drawCastleFall(t, "SIR HUGO TOLL FALLS", "50M"),
      ...drawThrow(t, 3, "TAX COLLECTOR AWAY", "5M"),
      ...drawFeast("4 TROUBLES AT ONCE", "MAYHEM MULTIBALL", t),
      ...drawCrocs([2, 1], 40, t * 1000),
    ];
    for (const d of all) {
      const right = d.t === "text" ? d.x + d.text.length * (d.big ? 12 : 6) : d.x;
      expect(d.x).toBeGreaterThanOrEqual(-1);
      expect(right).toBeLessThanOrEqual(129);
    }
  }
});

it("R-DUNGEON: every second round pays double", () => {
  const g = game();
  g.hit("door", "door", "door", ...loopL, ...loopR, "villageMade", "dragonMade", "door");
  expect(g.state()).toMatchObject({ twice: true, value: 8 * M });
  const before = g.score();
  g.hit("villageMade");
  expect(g.score() - before).toBe(16 * M);
});
it("R-BREACH: a feat done again makes the castle worth more, and rushes add up", () => {
  const g = game();
  g.state().played = ["village", "dragon"];
  g.hit("villageMade", "villageMade", "villageMade");
  expect(g.state().rush).toBe(1);
  g.hit("dragonMade", "dragonMade", "dragonMade");
  expect(g.state().rush).toBe(2);
  const before = g.score();
  g.hit("bridge");
  expect(g.score() - before).toBeGreaterThan(20 * M);
  expect(g.state()).toMatchObject({ rush: 0, rushes: 1 });
});
it("R-CROCS: the launch button throws meat", () => {
  const g = game();
  g.hit("baitL", "baitR", "witch");
  g.wait(2100);
  expect(g.r.view().launchLabel).toBe("MEAT × 1");
  g.press("launch");
  expect(g.state()).toMatchObject({ crocs: [1, 2], meat: 0 });
  for (let i = 0; i < 6; i++) g.hit("baitL");
  expect(g.state().meat).toBe(1);
});
it("R-RATS: four words light it; the right button chases each rat", () => {
  const g = game();
  g.state().moats = 3;
  g.hit("outL", "inL", "inR", "outR", "witch");
  expect(g.r.holding).toBe(true);
  for (let i = 0; i < 15; i++) {
    g.wait(i ? 700 : 1300);
    g.press(g.state().rats?.side === 0 ? "left" : "right");
  }
  expect(g.state()).toMatchObject({ rats: null, ratsLit: false });
  expect(g.score()).toBeGreaterThan(35 * M);
  g.wait(1300);
  expect(g.coil("witch")).toBe("fire");
});
it("R-RATS: three lost sacks end it, and the ball comes out", () => {
  const g = game();
  g.state().ratsLit = true;
  g.hit("witch");
  g.wait(9_000);
  expect(g.state().rats).toBeNull();
  g.wait(1300);
  expect(g.coil("witch")).toBe("fire");
});
it("R-SKILL: a held left flipper lights all shots and starts a rush", () => {
  const r = new RulesRuntime(rules, 3);
  r.handle([], [{ key: "start", down: true }]);
  r.handle([], [{ key: "left", down: true }]);
  r.handle([{ t: "fire", part: "plunger", kind: "plunger" }], []);
  r.handle([{ t: "switch", id: "dragonMade", closed: true }], []);
  expect(r.state.players[0]?.state).toMatchObject({ rush: 1, bold: false, skill: null });
});
it("R-JETS: forty hits pay 5M and make the forge hotter, up to 200,000", () => {
  const g = game();
  for (let i = 0; i < 40; i++) g.hit("jet");
  expect(g.score()).toBe(40 * 50_000 + 5 * M);
  expect(g.state().jetValue).toBe(75_000);
  for (let i = 0; i < 400; i++) g.hit("jet");
  expect(g.state().jetValue).toBe(200_000);
});
it("R-WITCH: she always has something to say, and lets the ball go", () => {
  const g = game();
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    g.hit("witch");
    seen.add(`${g.r.view().title} ${g.r.view().sub}`);
    g.wait(3000);
    Object.assign(g.state(), { mode: "none", crocsReady: false, crocs: false, locks: 0 });
    g.state().extraLit = 0;
  }
  expect(seen.size).toBeGreaterThan(4);
  expect(g.coil("witch")).toBe("fire");
});
