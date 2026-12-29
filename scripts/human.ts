/**
 * Plays like a person: aims at lit lamps, is a few hundredths of a second early or late, sometimes
 * catches the ball and sometimes is too slow. Shows whether a table is fair: how long a ball lasts,
 * where balls are lost, which switches nobody hits, and how often each thing happens.
 * Usage: pnpm human [table-id] [games] [beginner|average|good] [--all]
 */
import { type InputEdge, type PartOf, switchesOf } from "@bumpers/format";
import { Game } from "@bumpers/game";
import { cos, Rng, rad, sin, World } from "@bumpers/sim";
import { loadTable } from "./tables";

const id = process.argv[2] ?? "midvinter";
const games = Number(process.argv[3] ?? 30);
const level = (process.argv[4] ?? "average") as keyof typeof LEVELS;
const everything = process.argv.includes("--all");
/** Timing error (ms, standard deviation), share of balls caught, share of balls not reacted to. */
const LEVELS = {
  beginner: { late: 26, catching: 0.08, asleep: 0.16 },
  average: { late: 14, catching: 0.35, asleep: 0.07 },
  good: { late: 8, catching: 0.7, asleep: 0.03 },
} as const;
const { late, catching, asleep } = LEVELS[level];
const module = await loadTable(id);
const { table } = module;
type Flipper = PartOf<"flipper">;
const flippers = table.parts.filter((p): p is Flipper => p.type === "flipper" && !p.deck);
const all = table.parts.filter((p): p is Flipper => p.type === "flipper");
const switches = [...new Set(table.parts.flatMap(switchesOf))];
const lamps = table.lamps.filter((l) => !l.deck);
const frame = (part: Flipper, x: number, y: number) => {
  const m = part.side === "left" ? 1 : -1;
  const ux = cos(rad(part.restDeg)) * m;
  const uy = sin(rad(part.restDeg));
  const dx = x * 1000 - part.pos[0];
  const dy = y * 1000 - part.pos[1];
  return { along: dx * ux + dy * uy, above: (-dx * uy + dy * ux) * m, ux, uy };
};
const low = (part: Flipper) => part.pos[1] < 330;

// ------------------------------------------------------------------ what each flip leads to
interface Flip {
  along: number;
  speed: number;
  switches: Set<string>;
  lamps: Set<string>;
}
const known = new Map<string, Flip[]>();
for (const part of flippers.filter(low)) {
  const list: Flip[] = [];
  const m = part.side === "left" ? 1 : -1;
  for (const start of [0.05, 0.3, 0.6, 1])
    for (let spot = 8; spot < part.length + 10; spot += 1.5) {
      const w = new World(table, list.length + 1);
      w.apply({ t: "flippers", on: true });
      w.apply({ t: "serveBall", auto: false });
      w.advance([]);
      const ball = w.balls[0];
      if (!ball) continue;
      const { ux, uy } = frame(part, 0, 0);
      const r = part.baseRadius + 13.8;
      ball.x = (part.pos[0] - uy * m * r - ux * 4) / 1000;
      ball.y = (part.pos[1] + Math.abs(ux) * r - uy * 4) / 1000;
      ball.vx = ux * start;
      ball.vy = uy * start;
      let flipped = -1;
      let speed = 0;
      const got = new Set<string>();
      const over = new Set<string>();
      for (let i = 0; i < 4200; i++) {
        const { along, above } = frame(part, ball.x, ball.y);
        const now = flipped < 0 && along >= spot && above < 40;
        if (now) {
          flipped = i;
          speed = Math.hypot(ball.vx, ball.vy);
        }
        const key = part.button ?? part.side;
        const events = w.advance(
          now
            ? [{ key, down: true }]
            : flipped >= 0 && i === flipped + 160
              ? [{ key, down: false }]
              : [],
        );
        if (w.balls.length === 0) break;
        if (flipped < 0) {
          if (i > 1200) break;
          continue;
        }
        for (const e of events) if (e.t === "switch" && e.closed) got.add(e.id);
        // Only the first way up counts as aiming at a lamp.
        if (i < flipped + 900 && ball.vy > 0 && i % 4 === 0) {
          const x = ball.x * 1000;
          const y = ball.y * 1000;
          for (const l of lamps)
            if (y > 400 && (l.pos[0] - x) ** 2 + (l.pos[1] - y) ** 2 < 22 ** 2) over.add(l.id);
        }
        if (i > flipped + 250 && ball.vy < 0 && ball.y * 1000 < part.pos[1] + 200) break;
      }
      if (flipped >= 0) list.push({ along: spot, speed, switches: got, lamps: over });
    }
  known.set(part.id, list);
}
/** Chance of each switch when this flip is meant, with a person's timing. */
function chances(list: Flip[], want: Flip): Map<string, number> {
  const out = new Map<string, number>();
  let total = 0;
  for (const f of list) {
    if (Math.abs(f.speed - want.speed) > 0.15) continue;
    const off = (f.along - want.along) / Math.max(1.5, want.speed * late);
    const p = Math.exp((-off * off) / 2);
    total += p;
    for (const s of f.switches) out.set(s, (out.get(s) ?? 0) + p);
  }
  for (const [s, p] of out) out.set(s, p / total);
  return out;
}
const reach = new Map<string, { p: number; by: string }>();
for (const [by, list] of known)
  for (const f of list)
    for (const [s, p] of chances(list, f)) if (p > (reach.get(s)?.p ?? 0)) reach.set(s, { p, by });

// ------------------------------------------------------------------ whole games
interface Tally {
  score: number;
  balls: number[];
  hits: Map<string, number>;
  said: Set<string>;
  lost: Map<string, number>;
  /** Drains that no flipper could stop: what the ball touched last. */
  unfair: Map<string, number>;
}
function play(seed: number): Tally {
  const game = new Game(module, `human-${seed}`);
  const rng = new Rng(seed);
  const gauss = () => (rng.next() + rng.next() + rng.next() + rng.next() - 2) * 1.73;
  const out: Tally = {
    score: 0,
    balls: [],
    hits: new Map(),
    said: new Set(),
    lost: new Map(),
    unfair: new Map(),
  };
  const hands = all.map((part) => ({
    part,
    up: 0,
    held: 0,
    ready: 0,
    spot: Number.NaN,
    flipAt: 0,
    skip: false,
  }));
  let release = 0;
  let press = 0;
  let title = "";
  let inPlay = 0;
  let ball = 0;
  let lastLow = "";
  let lastHit = "";
  let lastFlip = 0;
  const aim = (part: Flipper, speed: number, along: number): number => {
    const list = known.get(part.id);
    if (!list) return part.length * (0.25 + rng.next() * 0.6);
    const lit = game.rules.state.lamps;
    let best = 0;
    let spot = part.length * (0.3 + rng.next() * 0.6);
    for (const f of list) {
      if (f.along < along || Math.abs(f.speed - speed) > 0.2) continue;
      let wish = rng.next() * 0.9;
      for (const l of f.lamps) {
        const mode = lit[l];
        if (!mode || mode === "off") continue;
        const arrow = lamps.find((x) => x.id === l)?.shape === "arrow";
        wish += (mode === "on" ? 0.35 : 1) * (arrow ? 1.6 : 0.7);
      }
      if (wish > best) {
        best = wish;
        spot = f.along;
      }
    }
    return spot;
  };
  for (let i = 0; i < 45 * 60_000; i++) {
    const inputs: InputEdge[] = [];
    const { state } = game.rules;
    if (state.phase === "attract" && i % 500 === 1)
      inputs.push({ key: "start", down: true }, { key: "start", down: false });
    if (i === release) inputs.push({ key: "launch", down: false });
    if (i > press && game.world.waitingForLaunch) {
      inputs.push({ key: "launch", down: true });
      release = i + 560 + Math.floor(rng.next() * 440);
      press = i + 3200;
    } else if (i > press && game.rules.holding) {
      if (rng.next() < 0.5) {
        const key = rng.next() < 0.5 ? "left" : "right";
        inputs.push({ key, down: true }, { key, down: false });
        press = i + 700;
      } else {
        inputs.push({ key: "launch", down: true }, { key: "launch", down: false });
        press = i + 1400;
      }
    } else if (i > press && i % 400 === 0 && game.view().launchLabel) {
      inputs.push({ key: "launch", down: true }, { key: "launch", down: false });
      press = i + 5000;
    }
    for (const hand of hands) {
      const { part } = hand;
      const key = part.button ?? part.side;
      if (hand.held > 0) {
        const near = game.world.balls.map((b) => ({ b, ...frame(part, b.x, b.y) }));
        const calm = near.some(
          ({ b, along }) => along > -40 && along < 80 && Math.hypot(b.vx, b.vy) < 0.1,
        );
        if ((calm && i - hand.held > 600) || i - hand.held > 1800) {
          inputs.push({ key, down: false });
          hand.held = 0;
          hand.ready = i + 40;
          hand.spot = Number.NaN;
        }
        continue;
      }
      if (hand.up > 0) {
        if (i < hand.up) continue;
        inputs.push({ key, down: false });
        hand.up = 0;
        hand.ready = i + 90;
        hand.spot = Number.NaN;
        continue;
      }
      if (i < hand.ready) continue;
      const near = game.world.balls
        .filter((b) => !b.onRamp && !b.heldBy && (part.deck ? b.z < 0 : b.z < 0.03 && b.z > -0.01))
        .map((b) => ({ b, ...frame(part, b.x, b.y) }))
        .find(
          ({ along, above }) => above > 0 && above < 60 && along > -30 && along < part.length + 16,
        );
      if (!near) {
        hand.spot = Number.NaN;
        hand.flipAt = 0;
        continue;
      }
      const { b, along, above, ux, uy } = near;
      const roll = (b.vx * ux + b.vy * uy) * 1000;
      if (Number.isNaN(hand.spot)) {
        const speed = Math.hypot(b.vx, b.vy);
        hand.skip = rng.next() < asleep;
        // A slow ball from the inlane can be caught on the raised flipper.
        if (low(part) && along < 25 && speed < 1.5 && rng.next() < catching && !hand.skip) {
          inputs.push({ key, down: true });
          hand.held = i;
          continue;
        }
        hand.spot = aim(part, Math.min(1.1, speed), Math.max(0, along));
        hand.flipAt = 0;
      }
      if (hand.skip || above > 40) continue;
      // The finger starts moving before the ball is there, and is early or late.
      if (
        hand.flipAt === 0 &&
        (along + Math.max(0, roll) * 0.045 >= hand.spot || along > part.length)
      )
        hand.flipAt = i + Math.max(1, Math.round((roll > 60 ? 45 : 5) + gauss() * late));
      if (hand.flipAt > 0 && i >= hand.flipAt) {
        inputs.push({ key, down: true });
        lastFlip = i;
        hand.up = i + 120 + Math.floor(rng.next() * 80);
      }
    }
    const { events } = game.step(inputs);
    for (const e of events) {
      if (e.t === "switch" && e.closed) {
        out.hits.set(e.id, (out.hits.get(e.id) ?? 0) + 1);
        if (!/^(in|out)[LR]?/i.test(e.id)) lastHit = `${i}|${e.id}`;
        const part = table.parts.find((p) => p.type === "rollover" && p.switch === e.id);
        if (part?.type === "rollover" && !part.deck && part.pos[1] < 400) lastLow = `${i}|${e.id}`;
      }
      if (e.t === "drain") {
        const [at, where = ""] = lastLow.split("|");
        const side = i - Number(at) < 1800 && /out/i.test(where) ? where : "middle";
        const [hitAt, hit = "?"] = lastHit.split("|");
        if (side === "middle" && game.world.ballCount === 0 && lastFlip < Number(hitAt) + 250)
          out.unfair.set(hit, (out.unfair.get(hit) ?? 0) + 1);
        out.lost.set(side, (out.lost.get(side) ?? 0) + 1);
      }
    }
    const inside = state.players[0]?.state as { show?: { title: string } | null } | undefined;
    const now = inside?.show?.title || (state.message?.title ?? "");
    if (now !== title && now) out.said.add(now);
    title = now;
    const turn = (state.players[0]?.ball ?? 0) * 10 + (state.players[0]?.extraBalls ?? 0);
    if (state.phase === "playing" && !game.world.waitingForLaunch) inPlay++;
    if (state.phase !== "playing" && inPlay > 0) {
      out.balls.push(inPlay / 1000);
      inPlay = 0;
      ball = turn;
    }
    if (state.phase === "over") break;
  }
  void ball;
  out.score = game.rules.state.players[0]?.score ?? 0;
  return out;
}
const list = Array.from({ length: games }, (_, n) => play(500 + n));
const at = (a: number[], f: number) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * f)] ?? 0;
const balls = list.flatMap((r) => r.balls);
const scores = list.map((r) => r.score);
const lost = new Map<string, number>();
for (const r of list) for (const [k, v] of r.lost) lost.set(k, (lost.get(k) ?? 0) + v);
const drains = [...lost.values()].reduce((a, b) => a + b, 0);
const M = (n: number) => `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)}M`;
console.log(
  `${table.title} (${level}, ${games} games)\n  ball: ${at(balls, 0.1).toFixed(0)} / ${at(balls, 0.5).toFixed(0)} / ${at(balls, 0.9).toFixed(0)} s   under 15 s: ${((balls.filter((b) => b < 15).length / balls.length) * 100).toFixed(0)}%   score: ${M(at(scores, 0.1))} / ${M(at(scores, 0.5))} / ${M(at(scores, 0.9))}`,
);
console.log(
  `  lost: ${[...lost]
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k} ${((v / drains) * 100).toFixed(0)}%`)
    .join("  ")}`,
);
const unfair = new Map<string, number>();
for (const r of list) for (const [k, v] of r.unfair) unfair.set(k, (unfair.get(k) ?? 0) + v);
console.log(
  `  straight down the middle after: ${[...unfair]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 9)
    .map(([k, v]) => `${k} ${((v / drains) * 100).toFixed(0)}%`)
    .join("  ")}`,
);
const rows = switches.map((s) => ({
  s,
  per: list.reduce((n, r) => n + (r.hits.get(s) ?? 0), 0) / games,
  share: list.filter((r) => r.hits.has(s)).length / games,
  reach: reach.get(s),
}));
const show = (r: (typeof rows)[number]) =>
  `${r.s} ${r.per.toFixed(1)}/game, in ${(r.share * 100).toFixed(0)}% of games${r.reach ? `, aim ${(r.reach.p * 100).toFixed(0)}% (${r.reach.by})` : ""}`;
if (everything) for (const r of rows) console.log(`    ${show(r)}`);
else {
  const rare = rows.filter((r) => r.share < 0.35);
  console.log(`  rarely hit (${rare.length} of ${rows.length}):`);
  for (const r of rare) console.log(`    ${show(r)}`);
}
const said = new Map<string, number>();
for (const r of list) for (const t of r.said) said.set(t, (said.get(t) ?? 0) + 1);
console.log(
  `  happened: ${[...said]
    .filter(([t]) => !/^BONUS \d|^\d+ |COMBO|LEFT$|GAME OVER|BALL SAVED/.test(t))
    .sort((a, b) => b[1] - a[1])
    .map(([t, n]) => `${t} ${((n / games) * 100).toFixed(0)}%`)
    .join(" | ")}`,
);
