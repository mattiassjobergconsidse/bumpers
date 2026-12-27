import type { Command, InputEdge, SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { expect, it } from "vitest";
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
  const drain = (n: number) => {
    for (let i = 0; i < n; i++) out.push(...r.handle([{ t: "drain" }], []));
  };
  // biome-ignore lint/suspicious/noExplicitAny: tests look into the table's private state
  const state = () => r.state.players[0]?.state as any;
  const score = () => r.state.players[0]?.score ?? 0;
  return { r, out, hit, wait, press, drain, state, score };
}
const last = (g: ReturnType<typeof game>, id: string) =>
  g.out.filter((c) => c.t === "coil" && c.id === id).at(-1);

it("R-SKILL: the first shot after the launch has gone round is worth more", () => {
  const g = game();
  g.hit("breakTop", "quayTop", "quayLow");
  expect(g.score()).toBe(0);
  g.hit("breakLow", "breakTop");
  expect(g.score()).toBe(16 * M);
  const late = game();
  late.hit("breakTop", "quayTop", "quayLow");
  late.wait(5100);
  late.hit("breakLow", "breakTop");
  expect(late.score()).toBe(M);
});
it("a loop only counts from below", () => {
  const g = game();
  g.hit("quayLow");
  g.wait(5100);
  g.hit("marketTop", "marketLow");
  g.wait(2000);
  g.hit("quayTop");
  expect(g.state().shotsMade).toBe(0);
  g.hit("marketLow", "marketTop");
  expect(g.state().shotsMade).toBe(1);
});
it("R-TOWER: eight windows, then three balls, six jackpots and a super", () => {
  const g = game();
  g.hit("towerHole", "towerHole", "towerHole", "tramMade", "bridgeMade");
  expect(g.r.state.lamps["towerLit"]).toBe("blink");
  g.hit("towerHole");
  expect(g.state().mode).toBe("tower");
  expect(g.r.state.ballsInPlay).toBe(3);
  // The first time through is the launch, not a shot.
  g.hit(
    "quayLow",
    "quayLow",
    "quayTop",
    "tramMade",
    "anchor",
    "marketLow",
    "marketTop",
    "bridgeMade",
  );
  expect(g.state().superOn).toBe(false);
  g.hit("breakLow", "breakTop");
  expect(g.state().superOn).toBe(true);
  const before = g.score();
  g.hit("towerHole");
  expect(g.score() - before).toBe((5 + 6 + 7 + 8 + 9 + 10) * M);
  g.wait(15_100);
  g.drain(2);
  expect(g.state()).toMatchObject({ mode: "none", damage: 0 });
});
it("R-IRON: spin, hit the gate, then the ramps and the tower", () => {
  const g = game();
  for (let i = 0; i < 20; i++) g.hit("spinR");
  expect(last(g, "barrier")).toMatchObject({ action: "raise" });
  g.hit("barrier1", "barrier1", "barrier2");
  expect(g.state().gate).toBe("up");
  g.hit("barrier3");
  expect(last(g, "barrier")).toMatchObject({ action: "lower" });
  g.hit("spinR", "rivalBack");
  expect(g.state().mode).toBe("iron");
  g.hit("tramMade", "bridgeMade", "towerHole");
  expect(g.state().superOn).toBe(true);
  const before = g.score();
  g.hit("spinR", "rivalBack");
  expect(g.score() - before).toBeGreaterThan(72 * M);
});
it("R-IRON: a ball behind the raised gate is let out", () => {
  const g = game();
  for (let i = 0; i < 20; i++) g.hit("spinR");
  g.hit("spinR");
  expect(last(g, "barrier")).toMatchObject({ action: "lower" });
  g.wait(2600);
  expect(last(g, "barrier")).toMatchObject({ action: "raise" });
});
it("R-RIVALS: choose with the flippers, win with five shots, keep progress", () => {
  const g = game();
  g.hit("tramMade", "tramMade", "bridgeMade", "bridgeMade", "docks");
  expect(g.r.holding).toBe(true);
  g.wait(1600);
  expect(g.r.view().picture).not.toBeNull();
  g.press("right");
  expect(g.state().choosing).toBe(1);
  g.press("launch");
  expect(g.state().battle).toBe(1);
  expect(g.r.holding).toBe(false);
  g.hit("tramMade", "bridgeMade");
  g.wait(61_000);
  expect(g.state().battle).toBeNull();
  expect(g.state().progress[1]).toBe(2);
  g.hit("docks");
  g.press("right");
  g.press("launch");
  g.hit("tramMade", "bridgeMade", "tramMade");
  expect(g.state().progress[1]).toBe(5);
  expect(g.r.state.lamps["rival2"]).toBe("on");
});
it("R-RIVALS: the ball does not wait for ever in the docks", () => {
  const g = game();
  g.hit("tramMade", "tramMade", "bridgeMade", "bridgeMade", "docks");
  g.wait(14_000);
  expect(g.state().battle).toBe(0);
  expect(last(g, "docks")).toMatchObject({ action: "fire" });
});
it("R-ANCHOR: three hits light a falling value on the bridge", () => {
  const g = game();
  g.hit("anchor", "anchor", "anchor");
  g.wait(10_000);
  const before = g.score();
  g.hit("bridgeMade");
  expect(g.score() - before).toBe(21 * M);
  expect(g.state().goals).toEqual(["Anchor"]);
});
it("R-POWER: the magnet holds a loop until the flipper drops it, then shots count three times", () => {
  const g = game();
  g.hit("power1", "power2", "power3");
  expect(last(g, "magnet")).toMatchObject({ action: "enable" });
  g.hit("magnet");
  g.press("left");
  expect(g.out).toContainEqual({ t: "coil", id: "magnet", action: "fire" });
  const before = g.score();
  g.hit("tramMade");
  expect(g.score() - before).toBe(3 * M);
});
it("combos need different shots", () => {
  const g = game();
  g.hit("tramMade", "tramMade", "tramMade");
  expect(g.state().combo).toBe(1);
  g.hit("bridgeMade", "tramMade");
  expect(g.state().combo).toBe(3);
});
it("the lifeboat saves a ball in a side lane once", () => {
  const g = game();
  g.wait(11_000);
  g.hit("cannon", "cannon", "cannon", "outL");
  expect(g.state().saver).toBe(false);
  g.drain(1);
  expect(g.r.state.players[0]?.ball).toBe(1);
  expect(g.r.state.ballsInPlay).toBe(1);
});
it("R-FINAL: four rivals and five goals start King Tide with four balls", () => {
  const g = game();
  g.state().progress = [5, 5, 5, 5];
  g.state().goals = ["Tower", "Iron", "Anchor", "Power", "Loops"];
  g.hit("docks");
  expect(g.r.state.ballsInPlay).toBe(4);
  const before = g.score();
  g.hit("tramMade", "tramMade");
  expect(g.score() - before).toBe(41 * M);
  g.wait(25_100);
  g.drain(3);
  expect(g.state()).toMatchObject({ mode: "none", goals: [], progress: [0, 0, 0, 0] });
});
