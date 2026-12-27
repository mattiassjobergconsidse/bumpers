import { readFileSync } from "node:fs";
import { join } from "node:path";
import { effectIds } from "@bumpers/audio/effects";
import { STANDARD } from "@bumpers/audio/standard";
import { render, songBars } from "@bumpers/audio/synth";
import { AutoPlayer, Game } from "@bumpers/game";
import { describe, expect, it } from "vitest";
import { loadTable, tableIds } from "../scripts/tables";

describe.each(tableIds())("sound of %s", (id) => {
  it("only asks for sounds that exist", async () => {
    const { audio } = await loadTable(id);
    const known = new Set([
      ...effectIds(),
      ...Object.keys(STANDARD),
      ...Object.keys(audio?.sounds ?? {}),
      // Told by the "over" tune.
      "over",
    ]);
    for (const file of [join("tables", id, "rules.ts"), "packages/rules/src/index.ts"]) {
      const text = readFileSync(file, "utf8");
      const asked = [...text.matchAll(/\.sound\(([^;]*)\)|t: "sound", id: ("[a-z]+")/gi)];
      for (const [, a = "", b = ""] of asked) {
        for (const [, name = ""] of `${a}${b}`.matchAll(/["`]([a-zA-Z]+)/g)) {
          expect(known.has(name), `${file}: ${name}`).toBe(true);
        }
      }
    }
  });
  it("has tunes whose parts are equally long and that can be played", async () => {
    const { audio } = await loadTable(id);
    for (const [name, song] of Object.entries(audio?.music ?? {})) {
      const bars = songBars(song);
      for (const t of [...song.tracks, ...(song.drums ?? [])])
        expect(t.bars.length, name).toBe(bars);
      // A low rate is enough to find mistakes in the notes.
      const { layers } = render(song, 8000);
      for (const [l, r] of layers)
        expect(l.every(Number.isFinite) && r.every(Number.isFinite)).toBe(true);
    }
  });
  it("only plays music that exists, in whole games", async () => {
    const module = await loadTable(id);
    const heard = new Set<string>();
    for (let n = 0; n < 6; n++) {
      const game = new Game(module, `music-${n}`);
      const player = new AutoPlayer(game, n);
      for (let i = 0; i < 400_000 && game.rules.state.phase !== "over"; i++) {
        for (const c of game.step(player.next()).commands)
          if (c.t === "music" && c.id) heard.add(c.id);
      }
    }
    heard.delete("over");
    heard.delete("bonus");
    if (!module.audio) expect([...heard]).toEqual([]);
    for (const name of heard) expect(Object.keys(module.audio?.music ?? {})).toContain(name);
  });
});
