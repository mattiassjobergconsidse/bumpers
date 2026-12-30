import type { InputKey } from "@bumpers/format";
import { expect, it } from "vitest";
import { FONT } from "../apps/web/src/dotDisplay";
import { InitialsEntry, type Winner } from "../apps/web/src/initials";
import { allScores, newest, PLACES, rank, readScores, signed } from "../apps/web/src/scores";
import { loadTable, tableIds } from "../scripts/tables";

// ------------------------------------------------------------------ the list

it("keeps the scores that were saved before there were names", () => {
  const list = readScores([500, 900, { score: 700, name: "MAT", at: 5 }]);
  expect(list.map((s) => [signed(s), s.score])).toEqual([
    ["---", 900],
    ["MAT", 700],
    ["---", 500],
  ]);
});
it("survives nonsense in the storage", () => {
  expect(readScores(null)).toEqual([]);
  expect(readScores("x")).toEqual([]);
  expect(readScores([null, "x", {}, -4, Number.NaN, { score: "9" }, { score: 9 }])).toEqual([
    { score: 9, name: "" },
  ]);
});
it("holds ten scores, and the older one stays ahead when two are equal", () => {
  const list = rank([
    { score: 100, name: "NEW", at: 9 },
    { score: 100, name: "OLD", at: 3 },
    ...Array.from({ length: 12 }, (_, i) => ({ score: 50 - i, name: "" })),
  ]);
  expect(list).toHaveLength(PLACES);
  expect(list.slice(0, 2).map((s) => s.name)).toEqual(["OLD", "NEW"]);
  expect(newest(list)?.name).toBe("NEW");
});
it("made-up scores fill the list and are pushed out by real ones", () => {
  const startScores = Array.from({ length: 10 }, (_, i) => ({ name: "BOO", score: 1000 - i }));
  expect(allScores([], { startScores })).toHaveLength(10);
  const list = allScores([5000, 1], { startScores });
  expect(list[0]?.score).toBe(5000);
  expect(list.filter((s) => s.name === "BOO")).toHaveLength(9);
});
it("only the tables for kids start with made-up scores, all below a million", async () => {
  for (const id of tableIds()) {
    const { kids, startScores } = (await loadTable(id)).table;
    expect(startScores.length, id).toBe(kids ? 10 : 0);
    for (const s of startScores) {
      expect(s.score, id).toBeLessThan(1_000_000);
      for (const c of s.name) expect(FONT[c], `${id} ${c}`).toBeDefined();
    }
  }
});

// ------------------------------------------------------------------ writing initials

const words = { first: "NEW RECORD", place: (n: number) => `PLACE ${n}`, player: "PLAYER" };
function start(...winners: Partial<Winner>[]) {
  const names: [number, string][] = [];
  const sounds: string[] = [];
  const entry = new InitialsEntry(
    winners.map((w, i) => ({ player: i + 1, place: 1, score: 1_234_567, name: "", ...w })),
    {
      several: winners.length > 1,
      words: { ...words, hint: "ENTER TAKES IT" },
      done: (w, name) => names.push([w.player, name]),
      sound: (id) => sounds.push(id),
    },
  );
  const wait = (ms: number) => {
    for (let i = 0; i < ms; i += 10) entry.tick(10);
  };
  const press = (key: InputKey, ms = 50) => {
    entry.input({ key, down: true });
    wait(ms);
    entry.input({ key, down: false });
    wait(20);
  };
  return { entry, names, sounds, wait, press };
}

it("the flippers choose and launch takes the letter", () => {
  const g = start({});
  g.wait(4500);
  g.press("right"); // B
  g.press("launch");
  g.press("left"); // From A backwards: the sign for one step back
  g.press("left"); // A space
  g.press("start");
  g.press("right");
  g.press("right"); // C
  g.press("launch");
  expect(g.names).toEqual([[1, "B C"]]);
  expect(g.sounds[0]).toBe("first");
  g.wait(2100);
  expect(g.entry.over).toBe(true);
});
it("frantic flipping at the end of the game picks nothing", () => {
  const g = start({ name: "MAT" });
  for (let i = 0; i < 12; i++) g.press(i % 2 ? "left" : "launch", 80);
  expect(g.names).toEqual([]);
  g.wait(4500);
  for (let i = 0; i < 3; i++) g.press("launch");
  expect(g.names).toEqual([[1, "MAT"]]);
});
it("a held flipper runs through the letters", () => {
  const g = start({});
  g.wait(4500);
  g.press("right", 1500);
  g.press("launch");
  g.press("launch");
  g.press("launch");
  expect(g.names[0]?.[1][0]).toMatch(/[K-P]/);
});
it("a letter can be corrected, with the sign or with backspace", () => {
  const g = start({});
  g.wait(4500);
  g.entry.write("x");
  g.press("left");
  g.press("launch"); // The arrow: back to the first letter
  g.entry.write("m");
  g.entry.write("e");
  g.entry.back();
  g.entry.write("å");
  expect(g.entry.write("%")).toBe(false);
  g.entry.write("t");
  expect(g.names).toEqual([[1, "MÅT"]]);
});
it("takes the letters that are showing when nobody does anything, or when somebody leaves", () => {
  const g = start({ name: "MAT" });
  g.wait(36_000);
  expect(g.names).toEqual([[1, "MAT"]]);
  const two = start({ name: "ANN" }, { name: "BO", place: 4 });
  two.wait(4500);
  two.entry.write("e");
  two.entry.finish();
  expect(two.names).toEqual([
    [1, "ENN"],
    [2, "BO"],
  ]);
  expect(two.entry.over).toBe(true);
});
it("every player in the list has a turn", () => {
  const g = start({ name: "ANN" }, { name: "BOB", place: 4, player: 3 });
  g.wait(4500);
  for (let i = 0; i < 3; i++) g.press("launch");
  g.wait(2100);
  g.wait(3200);
  expect(g.sounds).toContain("listed");
  for (let i = 0; i < 3; i++) g.press("launch");
  expect(g.names).toEqual([
    [1, "ANN"],
    [3, "BOB"],
  ]);
});
it("never draws outside the display, and has every sign", () => {
  const g = start({ score: 1_234_567_890, place: 10 }, { place: 1 });
  const look = () => {
    for (const d of g.entry.dots() ?? []) {
      if (d.t !== "text") continue;
      expect(d.x ?? 0, d.text).toBeGreaterThanOrEqual(0);
      expect((d.x ?? 0) + d.text.length * (d.big ? 12 : 6), d.text).toBeLessThanOrEqual(129);
      for (const c of d.text) if (c !== " ") expect(FONT[c], c).toBeDefined();
    }
  };
  for (let i = 0; i < 400; i++) {
    g.wait(100);
    if (i > 45 && i % 3 === 0) g.press(i % 40 === 0 ? "launch" : "right");
    look();
  }
});
