/**
 * Plays whole games without graphics and checks them. Usage: pnpm sim [table-id] [games]
 * Exit code 1 when a ball is lost or leaves the table.
 */
import { switchesOf } from "@bumpers/format";
import { AutoPlayer, Game } from "@bumpers/game";
import { loadTable } from "./tables";

const module = await loadTable(process.argv[2] ?? "saucer-siege");
const games = Number(process.argv[3] ?? 50);
const { table } = module;
const hits = new Map<string, number>(table.parts.flatMap(switchesOf).map((id) => [id, 0]));
const scores: number[] = [];
const said = new Map<string, number>();
const stuck = new Map<string, number>();
let steps = 0;
let searches = 0;
let rescues = 0;
let problems = 0;
const began = performance.now();
for (let n = 0; n < games; n++) {
  const game = new Game(module, `sim-${n}`);
  const player = new AutoPlayer(game, n + 1);
  let title = "";
  let count = 0;
  for (let i = 0; i < 40 * 60 * 1000; i++) {
    const before = game.searches;
    const { events } = game.step(player.next());
    steps++;
    for (const e of events)
      if (e.t === "switch" && e.closed) hits.set(e.id, (hits.get(e.id) ?? 0) + 1);
    if (game.searches > before) {
      searches++;
      for (const b of game.world.balls) {
        const key = `${Math.round(b.x * 100) * 10},${Math.round(b.y * 100) * 10},${b.heldBy ?? b.onRamp?.ramp ?? ""}`;
        stuck.set(key, (stuck.get(key) ?? 0) + 1);
      }
    }
    const now = game.rules.state.message?.title ?? "";
    if (now !== title && now) said.set(now, (said.get(now) ?? 0) + 1);
    title = now;
    for (const b of game.world.balls) {
      const x = b.x * 1000;
      const y = b.y * 1000;
      if (!(x > -5 && x < table.playfield.width + 5 && y > -5 && y < table.playfield.length + 5)) {
        console.log(
          `game ${n}: ball outside the table at ${x.toFixed(0)}, ${y.toFixed(0)}, step ${i}`,
        );
        problems++;
      }
    }
    const { phase, ballsInPlay } = game.rules.state;
    if (phase === "playing" && ballsInPlay !== game.world.ballCount) count++;
    if (phase === "over") break;
    if (problems > 50) process.exit(1);
  }
  if (count > 0) {
    console.log(`game ${n}: rules and physics disagreed on the number of balls`);
    problems++;
  }
  if (game.rules.state.phase !== "over") {
    console.log(`game ${n}: not finished after 40 minutes`);
    problems++;
  }
  rescues += game.rescues;
  scores.push(game.rules.state.players[0]?.score ?? 0);
}
const ms = performance.now() - began;
scores.sort((a, b) => a - b);
console.log(`${table.title}: ${games} games, ${(steps / 60000 / games).toFixed(1)} min each`);
console.log(
  `score: median ${scores[games >> 1]?.toLocaleString("en")}, best ${scores.at(-1)?.toLocaleString("en")}`,
);
console.log(
  `ball searches: ${searches}   launched again: ${rescues}   problems: ${problems}   ${((ms / steps) * 1000).toFixed(1)} µs per step`,
);
console.log("\nswitch hits per game");
for (const [id, n] of hits)
  console.log(`  ${id.padEnd(18)}${(n / games).toFixed(1)}${n === 0 ? "   ← never hit" : ""}`);
if (stuck.size) console.log("\nstuck at", [...stuck].sort((a, b) => b[1] - a[1]).slice(0, 12));
if (process.argv.includes("--said"))
  console.log("\nmessages", Object.fromEntries([...said].sort((a, b) => b[1] - a[1])));
process.exit(problems > 0 ? 1 : 0);
