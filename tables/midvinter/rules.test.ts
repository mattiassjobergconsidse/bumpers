import type { Command, InputEdge, SimEvent } from "@bumpers/format";
import { RulesRuntime } from "@bumpers/rules";
import { expect, it } from "vitest";
import rules from "./rules";

const M = 1_000_000;
function game(ready = true) {
  const r = new RulesRuntime(rules, 5);
  r.handle([], [{ key: "start", down: true }]);
  const out: Command[] = [];
  const hit = (...ids: string[]) => {
    for (const id of ids)
      out.push(...r.handle([{ t: "switch", id, closed: true } as SimEvent], []));
  };
  const wait = (ms: number) => {
    for (let i = 0; i < ms; i++) out.push(...r.handle([], []));
  };
  const key = (k: InputEdge["key"], down: boolean) => out.push(...r.handle([], [{ key: k, down }]));
  const press = (k: InputEdge["key"]) => {
    key(k, true);
    key(k, false);
  };
  // biome-ignore lint/suspicious/noExplicitAny: tests look into the table's private state
  const state = () => r.state.players[0]?.state as any;
  const score = () => r.state.players[0]?.score ?? 0;
  const coils = () => out.flatMap((c) => (c.t === "coil" ? [`${c.id} ${c.action}`] : []));
  const drain = () => out.push(...r.handle([{ t: "drain" }], []));
  const launch = () => out.push(...r.handle([{ t: "fire", part: "plunger", kind: "plunger" }], []));
  if (ready) {
    launch();
    state().skill = false;
  }
  return { r, out, hit, wait, press, key, state, score, coils, drain, launch };
}
type G = ReturnType<typeof game>;
const GO: Record<string, string[]> = {
  trail: ["trail", "trailTop"],
  road: ["road", "roadTop"],
  fell: ["fellMade"],
  forest: ["forestMade"],
  church: ["churchMade"],
};
const go = (g: G, ...shots: string[]) => {
  for (const x of shots) g.hit(...(GO[x] ?? [x]));
};
/** Starts one of the six tales. */
const tell = (g: G, at: number) => {
  g.hit("troll", "cave");
  g.state().pick = at;
  g.press("launch");
  g.wait(3000);
};
/** Three balls in the mountain. */
const mountain = (g: G) => {
  Object.assign(g.state(), { taleLit: false, lockLit: true, locks: 2 });
  g.hit("cave");
};

it("R-SKILL: the lit letter pays and puts wood on the fire; the flippers move it", () => {
  const g = game(false);
  g.launch();
  g.press("right");
  const at = g.state().lane;
  g.hit(`sol${at + 1}`);
  expect(g.score()).toBeGreaterThanOrEqual(750_000);
  expect(g.state()).toMatchObject({ fire: 2, skill: false });
});
it("R-SKILL: with the left button held the back gate opens, and the church pays 3M", () => {
  const g = game(false);
  g.key("left", true);
  g.launch();
  expect(g.coils().at(-1)).toBe("topGate enable");
  g.key("left", false);
  g.hit("churchMade");
  expect(g.score()).toBeGreaterThanOrEqual(3 * M);
  expect(g.coils().at(-1)).toBe("topGate disable");
});
it("R-SKILL: only one lane counts, and the matins do not wait", () => {
  const g = game(false);
  g.launch();
  g.hit(`sol${((g.state().lane + 1) % 3) + 1}`);
  expect(g.score()).toBeLessThan(100_000);
  const h = game(false);
  h.key("left", true);
  h.launch();
  h.wait(14_100);
  h.hit("churchMade");
  expect(h.score()).toBeLessThan(M);
});
it("R-FIRE: three embers make everything worth more, and the fire burns down", () => {
  const g = game();
  g.hit("ember1", "ember2", "ember3");
  expect(g.state().fire).toBe(2);
  const before = g.score();
  g.hit("rune1");
  expect(g.score() - before).toBe(30_000);
  for (let i = 0; i < 4; i++) g.hit("ember1", "ember2", "ember3");
  expect(g.state().fire).toBe(4);
  g.wait(28_100);
  expect(g.state().fire).toBe(3);
});
it("R-TROLL: he falls, the cave opens, and he takes more every time", () => {
  const g = game();
  g.hit("troll");
  expect(g.coils().at(-1)).toBe("troll lower");
  g.hit("cave");
  g.press("launch");
  g.wait(3000);
  expect(g.coils()).toContain("cave fire");
  expect(g.state().troll).toBe(2);
});
it("R-TALES: the flippers turn the page, the launch button starts", () => {
  const g = game();
  g.hit("cave");
  expect(g.r.holding).toBe(true);
  g.press("right");
  g.press("right");
  g.press("left");
  g.press("launch");
  expect(g.state()).toMatchObject({ choosing: false, taleLit: false, played: [1] });
});
it("R-TALES: a tale starts by itself after a while, and ends when the time is up", () => {
  const g = game();
  g.hit("cave");
  g.wait(9100);
  expect(g.state().tale).toMatchObject({ at: 0 });
  g.wait(50_100);
  expect(g.state()).toMatchObject({ tale: null, finished: [] });
});
it("R-TALES: a tale goes on with the next ball", () => {
  const g = game();
  tell(g, 0);
  go(g, "fell");
  g.wait(16_000);
  g.drain();
  g.wait(2300);
  expect(g.state().tale).toMatchObject({ at: 0, count: 1 });
});
it("R-NACKEN: three ramps in turn, then the lake", () => {
  const g = game();
  tell(g, 0);
  go(g, "forest");
  expect(g.state().tale.count).toBe(0);
  go(g, "fell", "forest", "fell");
  expect(g.coils().at(-1)).toMatch(/lake enable|topGate/);
  g.hit("lake");
  expect(g.state()).toMatchObject({ tale: null, finished: [0] });
  g.wait(1300);
  expect(g.coils()).toContain("lake fire");
});
it("R-SKOGSRA: she moves by herself, and four meetings end it", () => {
  const g = game();
  tell(g, 1);
  const first = g.state().tale.lit[0];
  g.wait(8100);
  expect(g.state().tale.lit[0]).not.toBe(first);
  for (let i = 0; i < 4; i++) go(g, g.state().tale.lit[0]);
  expect(g.state().finished).toEqual([1]);
});
it("R-VARGAR: the wolf on the ice counts twice, then chase them away", () => {
  const g = game();
  tell(g, 2);
  expect(g.coils()).toContain("wolf raise");
  g.hit("wolf", "wolf1", "wolf");
  expect(g.state().tale.step).toBe(1);
  go(g, "road");
  expect(g.state().finished).toEqual([2]);
});
it("R-GRIM: the church twice with the back gate open, then the mountain", () => {
  const g = game();
  tell(g, 3);
  expect(
    g
      .coils()
      .filter((x) => x.startsWith("topGate"))
      .at(-1),
  ).toBe("topGate enable");
  go(g, "church", "church");
  g.hit("cave");
  expect(g.state().finished).toEqual([3]);
});
it("R-MARA: it is dark until spinner and lights have woken you", () => {
  const g = game();
  tell(g, 4);
  expect(g.r.state.lights).toBeLessThan(0.5);
  for (let i = 0; i < 10; i++) g.hit("light1", "spinner", "spinner");
  expect(g.state().tale.step).toBe(1);
  g.hit("troll");
  expect(g.state().finished).toEqual([4]);
});
it("R-JAKT: road and trail in turn, four times, then a ramp", () => {
  const g = game();
  tell(g, 5);
  go(g, "road", "trail", "road", "trail", "forest");
  expect(g.state().finished).toEqual([5]);
});
it("R-RUNES: two runes light the next tale", () => {
  const g = game();
  g.state().taleLit = false;
  g.hit("rune1", "rune1");
  expect(g.state().taleLit).toBe(false);
  g.hit("rune2");
  expect(g.state().taleLit).toBe(true);
});
it("R-MOUNTAIN: two beacons light the lock, the third ball starts three", () => {
  const g = game();
  g.state().taleLit = false;
  go(g, "fell", "forest");
  expect(g.state().lockLit).toBe(true);
  g.hit("cave", "cave");
  expect(g.state().locks).toBe(2);
  g.hit("cave");
  expect(g.r.state.ballsInPlay).toBe(3);
  expect(g.state().multi).toMatchObject({ kind: "mountain" });
});
it("R-MOUNTAIN: three jackpots open the gate for the super", () => {
  const g = game();
  mountain(g);
  go(g, "trail", "trail", "fell", "road");
  expect(g.state().multi).toMatchObject({ count: 3, superOn: true });
  const before = g.score();
  g.hit("cave");
  expect(g.score() - before).toBeGreaterThan(4 * M);
  expect(g.state().multi).toMatchObject({ supers: 1, superOn: false });
});
it("R-MOUNTAIN: the fire gives one more ball, once", () => {
  const g = game();
  mountain(g);
  g.hit("ember1", "ember2", "ember3", "ember1", "ember2", "ember3");
  expect(g.r.state.ballsInPlay).toBe(4);
});
it("R-LIGHTS: thirty bumps, then the church; trail and road light the super there", () => {
  const g = game();
  for (let i = 0; i < 30; i++) g.hit("light2");
  expect(g.state().lightsLit).toBe(true);
  go(g, "church");
  expect(g.r.state.ballsInPlay).toBe(2);
  const value = g.state().multi.value;
  g.hit("light1", "spinner");
  expect(g.state().multi.value).toBe(value + 50_000);
  go(g, "trail", "road", "church");
  expect(g.state().multi).toMatchObject({ supers: 1, lit: ["trail", "road"] });
});
it("R-LUSSI: after three tales, six hours awake", () => {
  const g = game();
  g.state().played = [0, 1, 2];
  g.hit("cave");
  expect(g.state().multi).toMatchObject({ kind: "lussi" });
  expect(g.r.state.ballsInPlay).toBe(3);
  for (let i = 0; i < 6; i++) go(g, g.state().multi.lit[0]);
  expect(g.score()).toBeGreaterThan(30 * M);
  expect(g.state()).toMatchObject({ lussi: 1, multi: { kind: "mountain" } });
});
it("R-SUNRISE: everything done, four balls, six shots and the mountain", () => {
  const g = game();
  Object.assign(g.state(), {
    played: [0, 1, 2, 3, 4, 5],
    finished: [0, 1, 2, 3, 4, 5],
    lussi: 1,
    mountains: 1,
    lightShows: 1,
  });
  g.hit("cave");
  expect(g.state().multi).toMatchObject({ kind: "sunrise" });
  expect(g.r.state.ballsInPlay).toBe(4);
  g.wait(5000);
  go(g, "trail", "fell", "troll", "church", "forest", "road");
  expect(g.state().multi.superOn).toBe(true);
  g.hit("cave");
  expect(g.score()).toBeGreaterThan(100 * M);
  expect(g.state()).toMatchObject({ finished: [], lussi: 0 });
});
it("R-LAKE: three wolf targets thin the ice, and the player stops the bow", () => {
  const g = game();
  g.hit("wolf1", "wolf2", "wolf3");
  expect(g.coils()).toContain("lake enable");
  g.hit("lake");
  expect(g.r.holding).toBe(true);
  g.state().tune = 0;
  g.press("left");
  expect(g.state()).toMatchObject({ lockLit: true, playing: false, lakeLit: false });
  g.wait(800);
  expect(g.coils()).toContain("lake fire");
});
it.each([
  [1, { fire: 4 }],
  [2, { bonusX: 3 }],
  [3, { torch: true }],
])("R-LAKE: tune %i keeps its promise", (tune, want) => {
  const g = game();
  g.hit("wolf1", "wolf2", "wolf3", "lake");
  g.state().tune = tune;
  g.press("launch");
  expect(g.state()).toMatchObject(want);
});
it("R-TORCH: both inlanes save one ball in the outlanes", () => {
  const g = game();
  g.wait(16_000);
  g.hit("inL", "inR");
  expect(g.state().torch).toBe(true);
  g.hit("outR");
  g.drain();
  expect(g.r.state).toMatchObject({ phase: "playing", ballsInPlay: 1 });
  expect(g.state().torch).toBe(false);
});
it("R-SLEIGH: the left inlane opens the way round the back to the upper flipper", () => {
  const g = game();
  g.hit("inL");
  expect(g.coils().at(-1)).toBe("topGate enable");
  const before = g.score();
  go(g, "road");
  expect(g.score() - before).toBeGreaterThanOrEqual(310_000);
  expect(g.coils().at(-1)).toBe("topGate disable");
});
it("R-COMBO: different shots in a row; the same one twice does not count", () => {
  const g = game();
  go(g, "fell", "forest", "fell");
  expect(g.state().combo).toBe(3);
  go(g, "fell");
  expect(g.state().combo).toBe(1);
});
it("a ball that only rolls down an orbit is no shot", () => {
  const g = game();
  g.hit("trailTop", "trail");
  g.hit("road");
  g.wait(1700);
  g.hit("roadTop");
  expect(g.state().shots).toBe(0);
});
it("R-SOL: three letters raise the bonus, and the flippers move them", () => {
  const g = game();
  g.hit("sol1");
  g.press("right");
  expect(g.state().sol).toEqual([false, true, false]);
  g.hit("sol1", "sol3");
  expect(g.state().bonusX).toBe(2);
});
it("R-BELLS and R-EXTRA: four times up to the church lights one, the mountain gives it", () => {
  const g = game();
  go(g, "church", "church", "church", "church");
  expect(g.state().extraLit).toBe(1);
  g.hit("cave");
  expect(g.r.state.players[0]?.extraBalls).toBe(1);
});
it("locked balls and tales stay with the player", () => {
  const g = game();
  g.state().taleLit = false;
  go(g, "fell", "forest");
  g.hit("cave");
  g.wait(20_000);
  g.drain();
  g.wait(2300);
  expect(g.state().locks).toBe(1);
  expect(g.out).toContainEqual({ t: "stored", id: "cave", count: 1 });
});
