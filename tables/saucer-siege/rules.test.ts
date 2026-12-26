import type { Command, InputEdge, SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { expect, it } from "vitest";
import rules from "./rules";

const M = 1_000_000;
function game() {
  const r = new RulesRuntime(rules, 3);
  const inputs: InputEdge[] = [{ key: "start", down: true }];
  r.handle([], inputs);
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
  // biome-ignore lint/suspicious/noExplicitAny: tests look into the table's private state
  const state = () => r.state.players[0]?.state as any;
  const score = () => r.state.players[0]?.score ?? 0;
  return { r, out, hit, wait, state, score };
}

it("R-WAVE: three shield hits lower the shield; three hits and the hole win wave 1", () => {
  const g = game();
  g.hit("shield1", "shield2", "shield3");
  expect(g.out).toContainEqual({ t: "coil", id: "shield", action: "lower" });
  const before = g.score();
  g.hit("saucerL", "saucerR", "saucerDrop");
  expect(g.score() - before).toBe(150 * M);
  g.hit("saucerHole");
  expect(g.score() - before).toBe(350 * M);
  expect(g.state().wavesWon).toBe(1);
  g.wait(3000);
  expect(g.state().shieldDown).toBe(false);
});
it("R-WAVE: the hole does nothing before the saucer is open", () => {
  const g = game();
  g.hit("shield1", "shield2", "shield3", "saucerL", "saucerHole");
  expect(g.state().wavesWon).toBe(0);
});
it("R-LOCK: one lock-ramp shot lights all locks; the third lock starts multiball", () => {
  const g = game();
  g.hit("lockRampMade");
  expect(g.state().locksLit).toBe(3);
  expect(g.out).toContainEqual({ t: "coil", id: "lockDiverter", action: "enable" });
  g.hit("lockHole", "lockHole");
  expect(g.r.state.ballsInPlay).toBe(1);
  g.hit("lockHole");
  expect(g.r.state.ballsInPlay).toBe(3);
  expect(g.state().mode).toBe("multiball");
});
it("R-JACKPOT: five jackpots light the super jackpot", () => {
  const g = game();
  g.hit("lockRampMade", "lockHole", "lockHole", "lockHole");
  const before = g.score();
  g.hit("leftRampMade", "rightRampMade", "lockRampMade");
  g.hit("leftLoopLow", "leftLoopTop", "rightLoopLow", "rightLoopTop");
  expect(g.score() - before).toBe((60 + 70 + 80 + 90 + 100) * M);
  expect(g.state().superOn).toBe(0);
  g.hit("leftLoopLow", "leftLoopTop");
  expect(g.score() - before).toBe(650 * M);
  expect(g.state().goals).toContain("Super");
});
it("R-SHOT: a loop only counts from below, not when the ball is plunged", () => {
  const g = game();
  g.hit("rightLoopTop");
  expect(g.state().shots.rightLoop).toBe(0);
  g.hit("rightLoopLow", "rightLoopTop");
  expect(g.state().shots.rightLoop).toBe(1);
});
it("R-SHOT: finishing all four shots starts Full Assault with four balls", () => {
  const g = game();
  for (let i = 0; i < 3; i++) {
    g.hit("leftRampMade", "rightRampMade", "leftLoopLow", "leftLoopTop");
    g.hit("rightLoopLow", "rightLoopTop");
  }
  expect(g.state().mode).toBe("assault");
  expect(g.r.state.ballsInPlay).toBe(4);
});
it("R-INVADERS: seven letters, the scoop and four invaders start the multiball", () => {
  const g = game();
  g.hit("inv1", "inv2", "inv3", "inv4", "inv5", "inv6", "inv7", "scoop");
  expect(g.state().attack).toHaveLength(4);
  g.hit("inv2", "inv4", "inv5", "inv7");
  expect(g.r.state.ballsInPlay).toBe(2);
  expect(g.state().goals).toContain("Invaders");
});
it("R-INVADERS: the attack ends after 30 seconds", () => {
  const g = game();
  g.hit("inv1", "inv2", "inv3", "inv4", "inv5", "inv6", "inv7", "scoop");
  g.wait(30_100);
  expect(g.state().attack).toHaveLength(0);
});
it("R-JETS: 100 hits start Jet Frenzy", () => {
  const g = game();
  for (let i = 0; i < 100; i++) g.hit("jet");
  const before = g.score();
  g.hit("jet");
  expect(g.score() - before).toBe(3 * M);
});
it("R-COMBO: five quick ramps count as a five-way combo", () => {
  const g = game();
  g.hit("leftRampMade", "rightRampMade", "leftRampMade", "rightRampMade", "leftRampMade");
  expect(g.state().goals).toContain("Combo");
});
it("R-LUCK: all four bottom lanes light the scoop; flippers move the lit lanes", () => {
  const g = game();
  g.state().luck = false;
  g.hit("outL");
  g.r.handle([], [{ key: "right", down: true }]);
  expect(g.state().lanes).toEqual([false, true, false, false]);
  g.hit("outL", "inR", "outR");
  expect(g.state().luck).toBe(true);
});
it("R-FINAL: the six goals and the scoop start the final mode", () => {
  const g = game();
  g.state().goals = ["Super", "Jets", "Invaders", "Assault", "Mothership", "Combo"];
  g.hit("scoop");
  expect(g.state().mode).toBe("final");
  expect(g.r.state.ballsInPlay).toBe(4);
});
