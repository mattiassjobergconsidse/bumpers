import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { switchesOf } from "@bumpers/format";
import { AutoPlayer, Game, replay } from "@bumpers/game";
import { describe, expect, it } from "vitest";
import { loadTable, tableIds } from "../scripts/tables";

// Every folder in tables/ is tested automatically.
// The template must work too, or nobody could start from it.
describe.each([...tableIds(), "_template"])("table %s", (id) => {
  it("only has rules for switches that exist", async () => {
    const { table, rules } = await loadTable(id);
    expect(table.id).toBe(id === "_template" ? "template" : id);
    const known = new Set(table.parts.flatMap(switchesOf));
    const used = Object.keys(rules.on)
      .filter((k) => k.startsWith("switch:"))
      .map((k) => k.slice(7));
    expect(used.filter((s) => !known.has(s))).toEqual([]);
  });
  it("has looks with pictures that exist and ids that are on the table", async () => {
    const { table, looks } = await loadTable(id);
    const parts = new Set(table.parts.map((p) => p.id));
    const lamps = new Set(table.lamps.map((l) => l.id));
    expect(new Set(looks.map((l) => l.id)).size).toBe(looks.length);
    for (const look of looks) {
      for (const url of Object.values(look.art)) expect(existsSync(new URL(url)), url).toBe(true);
      expect(Object.keys(look.parts ?? {}).filter((p) => !parts.has(p))).toEqual([]);
      expect(Object.keys(look.lamps ?? {}).filter((l) => !lamps.has(l))).toEqual([]);
      expect((look.ramps ?? []).filter((r) => !parts.has(r))).toEqual([]);
    }
  });
  it("plays whole games without losing a ball, and replays them exactly", async () => {
    const module = await loadTable(id);
    for (const seed of ["one", "two", "three"]) {
      const game = new Game(module, seed);
      const player = new AutoPlayer(game, 5);
      for (let i = 0; i < 30 * 60_000 && game.rules.state.phase !== "over"; i++) {
        game.step(player.next());
        if (game.rules.state.phase === "playing") {
          expect(game.world.ballCount).toBe(game.rules.state.ballsInPlay);
        }
      }
      expect(game.rules.state.phase).toBe("over");
      expect(JSON.parse(JSON.stringify(game.rules.state))).toEqual(game.rules.state);
      if (seed !== "one") continue;
      const again = replay(module, game.log);
      expect(again.rules.state).toEqual(game.rules.state);
      expect(again.snapshot()).toEqual(game.snapshot());
    }
  });
});
it("no display text in a table's rules is longer than the display", () => {
  for (const file of readdirSync("tables", { recursive: true, encoding: "utf8" })) {
    if (!/(^|[\\/])rules\.ts$/.test(file)) continue;
    const texts = readFileSync(join("tables", file), "utf8").matchAll(/"([A-Z0-9 ,.:+!·-]+)"/g);
    for (const [, text = ""] of texts) expect(text.length, `${file}: ${text}`).toBeLessThan(22);
  }
});
