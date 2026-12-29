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

const press = (g: ReturnType<typeof game>, key: InputEdge["key"], down = true) =>
  g.out.push(...g.r.handle([], [{ key, down }]));
/** Starts a ball with the left flipper held, and lets it come round to the flippers. */
function superSkill() {
  const g = game();
  press(g, "left");
  g.r.handle([{ t: "fire", part: "plunger", kind: "plunger" }], []);
  press(g, "left", false);
  g.hit("rightLoopTop", "leftLoopTop", "leftLoopLow");
  return g;
}
/** Makes the scoop give exactly this secret file. */
function lucky(g: ReturnType<typeof game>, name: string) {
  for (let i = 0; i < 400; i++) {
    const copy = structuredClone(g.r.state);
    g.state().luck = true;
    g.hit("scoop");
    if (g.state().luckyLast === name) return;
    g.r.state = copy;
    g.r.state.random = (i * 7919 + 11) >>> 0;
  }
  throw new Error(`${name} never came up`);
}

it("R-SKILL-2: a loop or ramp gives 50M and finishes that shot", () => {
  const g = superSkill();
  expect(g.state().superSkill).toBe(true);
  g.hit("rightRampMade");
  expect(g.score()).toBe(50 * M);
  expect(g.state().shots.rightRamp).toBe(3);
  expect(g.state().superSkill).toBe(false);
});
it("R-SKILL-2: the shield comes down at once", () => {
  const g = superSkill();
  g.hit("shield2");
  expect(g.score()).toBe(50 * M);
  expect(g.state().waveOn).toBe(true);
});
it("R-SKILL-2: another shot or five seconds ends it", () => {
  const late = superSkill();
  late.wait(5100);
  late.hit("rightRampMade");
  expect(late.score()).toBe(20 * M);
  const missed = superSkill();
  missed.hit("inv1", "rightRampMade");
  expect(missed.state().shots.rightRamp).toBe(1);
});
it("R-SKILL-2: without the flipper held it is a normal launch", () => {
  const g = game();
  g.r.handle([{ t: "fire", part: "plunger", kind: "plunger" }], []);
  expect(g.state().superSkill).toBe(false);
});
it("R-JACKPOT: a lit super jackpot stays ten seconds after multiball", () => {
  const lit = () => {
    const g = game();
    g.hit("lockRampMade", "lockHole", "lockHole", "lockHole");
    g.state().superOn = 1;
    g.wait(16_100);
    g.r.handle([{ t: "drain" }], []);
    g.r.handle([{ t: "drain" }], []);
    expect(g.state().lastChance).toBe(true);
    return g;
  };
  const won = lit();
  won.hit("leftRampMade");
  expect(won.state().goals).toContain("Super");
  expect(won.state().lastChance).toBe(false);
  const lost = lit();
  lost.wait(10_100);
  lost.hit("leftRampMade");
  expect(lost.state().goals).not.toContain("Super");
  expect(lost.state().shots.leftRamp).toBe(1);
});
it("R-ASSAULT: the lock ramp gives a jackpot that grows with the others", () => {
  const g = game();
  Object.assign(g.state().shots, { leftLoop: 3, leftRamp: 3, rightRamp: 2, rightLoop: 3 });
  g.hit("rightRampMade");
  expect(g.state().mode).toBe("assault");
  const before = g.score();
  g.hit("leftRampMade", "rightRampMade", "lockRampMade", "lockRampMade");
  expect(g.score() - before).toBe((50 + 55 + 130 + 100) * M);
});
it("R-BLACKOUT: three balls in the dark; only the shield counts", () => {
  const g = game();
  lucky(g, "BLACKOUT");
  expect(g.r.state.ballsInPlay).toBe(3);
  expect(g.r.state.lights).toBeLessThan(0.3);
  const before = g.score();
  for (let i = 0; i < 20; i++) g.hit("shield1");
  expect(g.score() - before).toBe((19 * 50 + 250) * M);
  expect(g.state().extraLit).toBe(1);
  expect(g.state().waveOn).toBe(false);
  g.wait(20_100);
  g.r.handle([{ t: "drain" }], []);
  g.r.handle([{ t: "drain" }], []);
  expect(g.state().mode).toBe("none");
  g.wait(200);
  expect(g.r.state.lights).toBe(1);
});
it("R-BLACKOUT: the light never flashes more than about once a second", () => {
  const g = game();
  lucky(g, "BLACKOUT");
  g.wait(100);
  g.out.length = 0;
  for (let i = 0; i < 100; i++) {
    g.hit("shield1");
    g.wait(100);
  }
  const flashes = g.out.filter((c) => c.t === "lights" && c.level > 0.5).length;
  expect(flashes).toBeGreaterThan(3);
  expect(flashes).toBeLessThanOrEqual(12);
});
it("R-BLACKOUT: a running saucer raid waits and comes back", () => {
  const g = game();
  g.hit("shield1", "shield2", "shield3", "saucerL");
  lucky(g, "BLACKOUT");
  expect(g.out.filter((c) => c.t === "coil" && c.id === "shield").at(-1)).toMatchObject({
    action: "raise",
  });
  g.wait(20_100);
  g.r.handle([{ t: "drain" }], []);
  g.r.handle([{ t: "drain" }], []);
  expect(g.out.filter((c) => c.t === "coil" && c.id === "shield").length).toBeGreaterThan(1);
  expect(g.state()).toMatchObject({ waveOn: true, waveHits: 1, shieldDown: true });
});
it("R-GUNNER: the ball waits in the scoop until a saucer lands", () => {
  const g = game();
  lucky(g, "ROOFTOP GUNNER");
  expect(g.r.holding).toBe(true);
  expect(g.out).toContainEqual({ t: "flippers", on: false });
  g.out.length = 0;
  g.wait(3500);
  expect(g.r.view().picture).not.toBeNull();
  expect(g.r.view().launchLabel).toBe("BOMB");
  g.wait(40_000);
  expect(g.r.holding).toBe(false);
  expect(g.out).toContainEqual({ t: "flippers", on: true });
  expect(g.out).toContainEqual({ t: "coil", id: "scoop", action: "fire" });
});
it("R-IMPOSTOR: a falling value, two bombs and a lit alert", () => {
  const g = game();
  lucky(g, "IMPOSTOR");
  const target = { figM: "inv1", figT: "inv4", figI: "inv5", figN: "inv7" }[
    g.state().impostor as "figM"
  ];
  g.wait(7500);
  const before = g.score();
  g.hit(target);
  expect(g.score() - before).toBe(76 * M);
  expect(g.state()).toMatchObject({ bombs: 2, alertReady: true, impostor: null });
});
it("R-BOMB: the launch button removes invaders during the alert only", () => {
  const g = game();
  g.state().bombs = 4;
  press(g, "launch");
  expect(g.state().bombs).toBe(4);
  g.state().alertReady = true;
  g.hit("scoop");
  for (let i = 0; i < 4; i++) press(g, "launch");
  expect(g.state()).toMatchObject({ bombs: 0, mode: "invaders" });
  expect(g.r.state.ballsInPlay).toBe(2);
});
it("R-BOMB: seven letters while the alert waits give a bomb", () => {
  const g = game();
  g.state().alertReady = true;
  g.hit("inv1", "inv2", "inv3", "inv4", "inv5", "inv6", "inv7");
  expect(g.state().bombs).toBe(1);
});
it("R-LUCK: waits while a multiball runs, and one-time awards do not repeat", () => {
  const g = game();
  g.state().mode = "multiball";
  g.hit("scoop");
  expect(g.state().luckyLast).toBe("");
  g.state().mode = "none";
  g.state().luckyGiven = ["BLACKOUT", "ROOFTOP GUNNER", "EXTRA BALL IS LIT"];
  expect(() => lucky(g, "BLACKOUT")).toThrow();
});
it("R-LUCK: bonus X can be kept for the next ball, once", () => {
  const g = game();
  g.state().bonusX = 7;
  g.state().holdBonus = true;
  const next = () => {
    g.wait(16_000);
    g.r.handle([{ t: "drain" }], []);
    g.wait(2500);
    g.r.handle([{ t: "fire", part: "plunger", kind: "plunger" }], []);
  };
  next();
  expect(g.state().bonusX).toBe(7);
  next();
  expect(g.state().bonusX).toBe(1);
});
it("R-EXTRA: ten sets of bottom lanes light an extra ball", () => {
  const g = game();
  for (let i = 0; i < 10; i++) g.hit("outL", "inL", "inR", "outR");
  expect(g.state().extraLit).toBe(1);
  g.hit("scoop");
  expect(g.r.state.players[0]?.extraBalls).toBe(1);
  expect(g.r.state.lamps["shootAgain"]).toBeDefined();
});
it("R-HURRY: a finished shot starts a hurry-up that falls until the saucer is hit", () => {
  const g = game();
  g.hit("leftRampMade", "leftRampMade", "leftRampMade");
  expect(g.state().hurry).toBe(1);
  g.wait(10_000);
  const before = g.score();
  g.hit("saucerL");
  const won = g.score() - before;
  expect(won).toBeGreaterThan(40 * M);
  expect(won).toBeLessThan(70 * M);
  expect(g.state().hurry).toBe(0);
});
it("R-MOTHERSHIP: after five saucers the hole ten times", () => {
  const g = game();
  g.state().wavesWon = 5;
  g.hit("shield1", "shield2", "shield3");
  for (let i = 0; i < 9; i++) g.hit("saucerHole");
  const before = g.score();
  g.hit("saucerHole");
  expect(g.score() - before).toBeGreaterThanOrEqual(2500 * M);
  expect(g.state().wavesWon).toBe(0);
});
it("R-BONUS: invaders and shots, times bonus X", () => {
  const g = game();
  Object.assign(g.state(), { invadersHit: 4, shotsMade: 10, bonusX: 3 });
  g.wait(16_000);
  const before = g.score();
  g.r.handle([{ t: "drain" }], []);
  expect(g.score() - before).toBe((5 * M + M + M) * 3);
});
it("the shield waits until the ball has left the saucer", () => {
  const g = game();
  g.hit("saucerHole");
  g.wait(950);
  const coils = g.out.flatMap((c) => (c.t === "coil" ? [`${c.id} ${c.action}`] : []));
  expect(coils.slice(-2)).toEqual(["shield lower", "saucerHole fire"]);
  g.wait(1400);
  expect(g.out).toContainEqual({ t: "coil", id: "shield", action: "raise" });
});
