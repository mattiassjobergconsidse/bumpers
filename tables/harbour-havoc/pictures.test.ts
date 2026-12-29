import type { DotDrawing } from "@bumpers/format";
import { expect, it } from "vitest";
import { drawBattle, drawChoice, drawFall, drawSnap, drawWave, FACES } from "./pictures";

const right = (d: DotDrawing) =>
  d.t === "text"
    ? d.x + d.text.length * (d.big ? 12 : 6)
    : d.x + (d.t === "rect" ? d.w : Math.max(...d.rows.map((r) => r.length)));
it("keeps every picture's words and faces inside the display", () => {
  const all = [
    ...[0, 1, 2, 3].flatMap((i) => drawChoice(i, "TUNNEL MOLE", "TOWER, ANCHOR", 0)),
    ...drawBattle(1, "TUNNEL MOLE", 3, 5, 60, "1,234,567,890", 0),
    ...drawSnap("SMUGGLERS CAUGHT", "1,250M", 0.5),
  ];
  for (const d of all) {
    expect(d.x, JSON.stringify(d).slice(0, 80)).toBeGreaterThanOrEqual(0);
    expect(right(d), JSON.stringify(d).slice(0, 80)).toBeLessThanOrEqual(129);
  }
});
it("has faces of the same size", () => {
  for (const rows of FACES) {
    expect(rows.length).toBe(12);
    for (const row of rows) expect(row.length).toBe(17);
  }
});
it("draws the falling tower and the wave from start to end", () => {
  for (let t = 0; t <= 1; t += 0.05) {
    expect(drawFall(t).length).toBeGreaterThan(5);
    expect(drawWave(t).length).toBeGreaterThan(0);
  }
});
