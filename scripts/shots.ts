/**
 * Shot map: rolls a ball down each flipper, fires at different moments and prints what the ball
 * hits first. Shows whether every shot can be made. Usage: pnpm shots [table-id]
 */
import { World } from "@bumpers/sim";
import { loadTable } from "./tables";

const { table } = await loadTable(process.argv[2] ?? "saucer-siege");
const ignore = /sling|^in[LR]$|^out[LR]$|shooter|Low$|Enter$/;
for (const side of ["left", "right"] as const) {
  console.log(`\n${side} flipper: release delay (ms) → angle, speed, switches hit`);
  let last = "";
  for (let delay = 0; delay <= 420; delay += 4) {
    const w = new World(table, 1);
    w.apply({ t: "flippers", on: true });
    w.apply({ t: "serveBall", auto: false });
    w.advance([]);
    const ball = w.balls[0];
    if (!ball) throw new Error("no ball");
    const f = table.parts.find((p) => p.type === "flipper" && p.side === side);
    if (f?.type !== "flipper") throw new Error("no flipper");
    // Start the ball on the inlane guide just above the pivot, rolling slowly.
    const m = side === "left" ? 1 : -1;
    ball.x = (f.pos[0] - m * 25) / 1000;
    ball.y = (f.pos[1] + 45) / 1000;
    ball.vx = m * 0.45;
    ball.vy = -0.26;
    const got: string[] = [];
    let angle = 0;
    let speed = 0;
    for (let t = 0; t < 4200; t++) {
      const events = w.advance(
        t === 100 + delay
          ? [{ key: side, down: true }]
          : t === 400 + delay
            ? [{ key: side, down: false }]
            : [],
      );
      if (t === 160 + delay) {
        angle = (Math.atan2(ball.vx, ball.vy) * 180) / Math.PI;
        speed = Math.hypot(ball.vx, ball.vy);
      }
      if (t > 100 + delay)
        for (const e of events) {
          if (e.t === "switch" && e.closed && !ignore.test(e.id) && !got.includes(e.id))
            got.push(e.id);
        }
      if (w.balls.length === 0 || (t > 160 + delay && ball.y < 0.25)) break;
    }
    const line = `${angle.toFixed(0).padStart(4)}° ${speed.toFixed(1)} m/s  ${got.slice(0, 4).join(" → ") || "—"}`;
    if (line !== last) console.log(`${String(delay).padStart(4)}  ${line}`);
    last = line;
  }
}
