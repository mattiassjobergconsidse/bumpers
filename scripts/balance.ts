/**
 * Plays with a player that aims, to see how a table feels for people of different skill.
 * First it measures which flip hits which shot. Then it catches the ball and goes for lit arrows.
 * Usage: pnpm balance [table-id] [games]
 * The table must have arrow lamps named "<shot>Arrow" and report shots with these switches.
 */
import type { InputEdge, PartOf } from "@bumpers/format";
import { Game } from "@bumpers/game";
import { cos, Rng, rad, sin, World } from "@bumpers/sim";
import { loadTable } from "./tables";

const id = process.argv[2] ?? "black-tide";
const games = Number(process.argv[3] ?? 60);
const module = await loadTable(id);
const SHOT_OF: Record<string, Record<string, string>> = {
  "black-tide": {
    quayTop: "quay",
    trainMade: "train",
    anchor: "anchor",
    towerHole: "tower",
    marketTop: "market",
    bridgeMade: "bridge",
    breakTop: "break",
    rivalBack: "rival",
    barrier1: "rival",
    barrier2: "rival",
    barrier3: "rival",
    docks: "docks",
  },
  ravenmoor: {
    towerMade: "tower",
    loopTop: "loops",
    galleryMade: "gallery",
    stairsMade: "stairs",
    hall: "hall",
    ward: "warden",
    warden: "warden",
    library: "library",
    spinR: "clock",
    rune1: "runes",
    rune2: "runes",
    rune3: "runes",
    candle1: "candles",
    candle2: "candles",
  },
  "red-water": {
    loopTop: "loop",
    waveMade: "wave",
    bucket: "bucket",
    pierMade: "pier",
    cage: "cage",
    line: "line",
    gangwayMade: "gangway",
    channel: "channel",
    blip1: "sonar",
    blip2: "sonar",
    blip3: "sonar",
    fin: "fin",
  },
  "broken-fence": {
    corner: "corner",
    hunter: "pen",
    pen: "pen",
    bar1: "pen",
    bar2: "pen",
    fence: "pen",
    towerMade: "tower",
    trackLeft: "loop",
    trackRight: "orbit",
    queenMade: "queen",
    top: "top",
    jeep: "jeep",
    trap1: "traps",
    trap2: "traps",
    volcano: "volcano",
    spiralMade: "spiral",
    wingsMade: "wings",
    supply: "supply",
    star: "star",
  },
  "ghoul-house": {
    orbitLLow: "orbitL",
    rampLMade: "rampL",
    chest: "rampL",
    garageDoor: "garage",
    garage: "garage",
    house: "house",
    rampRMade: "rampR",
    cryptGate: "crypt",
    skull: "crypt",
    spinner: "orbitR",
  },
  "moat-mayhem": {
    loopLTop: "loopL",
    villageMade: "village",
    door: "door",
    bridge: "castle",
    gate: "castle",
    castle: "castle",
    witch: "witch",
    dragonMade: "dragon",
    loopRTop: "loopR",
    catapult: "catapult",
  },
  midvinter: {
    trailTop: "trail",
    fellMade: "fell",
    troll: "cave",
    cave: "cave",
    churchMade: "church",
    forestMade: "forest",
    roadTop: "road",
    rune1: "runes",
    rune2: "runes",
    wolf1: "wolves",
    wolf2: "wolves",
    wolf3: "wolves",
    ember1: "embers",
    ember2: "embers",
    ember3: "embers",
  },
  "saucer-siege": {
    leftLoopTop: "leftLoop",
    leftRampMade: "leftRamp",
    lockRampMade: "lockRamp",
    rightRampMade: "rightRamp",
    rightLoopTop: "rightLoop",
    shield1: "shield",
    shield2: "shield",
    shield3: "shield",
    scoop: "scoop",
  },
};
const shotOf = SHOT_OF[id] ?? {};
const flippers = module.table.parts.filter((p): p is PartOf<"flipper"> => p.type === "flipper");
const manual = module.table.parts.some((p) => p.type === "plunger" && p.mode === "manual");
const BIN = 2;
/** Flipper → spot → shot → how likely. Measured with a ball that rolls down the flipper. */
const known = new Map<string, Map<number, Map<string, number>>>();
const frame = (part: PartOf<"flipper">, x: number, y: number) => {
  const m = part.side === "left" ? 1 : -1;
  const ux = cos(rad(part.restDeg)) * m;
  const uy = sin(rad(part.restDeg));
  const dx = x * 1000 - part.pos[0];
  const dy = y * 1000 - part.pos[1];
  return { along: dx * ux + dy * uy, above: (-dx * uy + dy * ux) * m };
};
const TRIES = 8;
for (const part of flippers) {
  const m = part.side === "left" ? 1 : -1;
  const steep = part.restDeg < -50;
  const bins = new Map<number, Map<string, number>>();
  for (let bin = steep ? -4 : 6; bin * BIN < part.length + 6; bin++) {
    const shots = new Map<string, number>();
    for (let n = 0; n < TRIES; n++) {
      const w = new World(module.table, n + 1);
      const rng = new Rng(n * 97 + bin + 500);
      w.apply({ t: "flippers", on: true });
      w.apply({ t: "serveBall", auto: false });
      w.advance([]);
      const ball = w.balls[0];
      if (!ball) continue;
      // An upper flipper gets the ball straight from the launch.
      if (steep) w.apply({ t: "launch" });
      else
        Object.assign(ball, {
          x: (part.pos[0] - m * 14) / 1000,
          y: (part.pos[1] + 32) / 1000,
          vx: m * 0.1 * rng.next(),
          vy: 0,
        });
      let flipped = -1;
      for (let i = 0; i < (steep ? 8000 : 4500); i++) {
        const { along, above } = frame(part, ball.x, ball.y);
        const now = flipped < 0 && along > bin * BIN && above > 0 && above < 34;
        if (now) flipped = i;
        const inputs: InputEdge[] = now
          ? [{ key: part.side, down: true }]
          : i === flipped + 200
            ? [{ key: part.side, down: false }]
            : [];
        const hit = w
          .advance(inputs)
          .find((e) => flipped >= 0 && e.t === "switch" && e.closed && shotOf[e.id]);
        if (hit?.t === "switch") {
          const shot = shotOf[hit.id] as string;
          shots.set(shot, (shots.get(shot) ?? 0) + 1 / TRIES);
          break;
        }
        if (
          w.balls.length === 0 ||
          (flipped >= 0 && i > flipped + 300 && ball.vy < 0 && ball.y < 0.3)
        )
          break;
      }
    }
    bins.set(bin, shots);
  }
  known.set(part.id, bins);
  const best = new Map<string, [number, number]>();
  for (const [bin, shots] of bins) {
    for (const [shot, p] of shots)
      if (p > (best.get(shot)?.[0] ?? 0)) best.set(shot, [p, bin * BIN]);
  }
  const list = [...best].sort((a, b) => a[1][1] - b[1][1]);
  console.log(
    part.id,
    list.map(([k, [p, at]]) => `${k} ${(p * 100).toFixed(0)}%@${at}`).join("  "),
  );
}

interface Result {
  score: number;
  seconds: number;
  said: Map<string, number>;
  shots: Map<string, number>;
  flips: number;
  hits: number;
}
function play(seed: number, error: number, catching: number): Result {
  const game = new Game(module, `balance-${seed}`);
  const rng = new Rng(seed * 31 + 7);
  const hands = flippers.map((part) => ({
    part,
    steep: part.restDeg < -50,
    up: 0,
    ready: 0,
    spot: 40,
    aim: "",
    /** Holding a ball since this step. */
    held: 0,
    tryCatch: rng.next() < catching,
  }));
  let pending: { aim: string; until: number } | null = null;
  const out: Result = {
    score: 0,
    seconds: 0,
    said: new Map(),
    shots: new Map(),
    flips: 0,
    hits: 0,
  };
  let title = "";
  let playing = 0;
  let press = 0;
  let release = 0;
  const choose = (hand: (typeof hands)[number]) => {
    const lamps = game.rules.state.lamps;
    const lit = Object.keys(lamps)
      .filter((l) => l.endsWith("Arrow") && lamps[l] !== "off")
      .sort((a, b) => Number(lamps[b] === "fast") - Number(lamps[a] === "fast"))
      .map((l) => l.slice(0, -5));
    let best = 0;
    hand.spot = 18 + rng.next() * 45;
    hand.aim = "";
    for (const [bin, shots] of known.get(hand.part.id) ?? []) {
      for (const [shot, p] of shots) {
        const wish = lit.includes(shot) ? 1.6 - lit.indexOf(shot) * 0.06 : 0.3 + rng.next() * 0.3;
        if (p * wish > best) {
          best = p * wish;
          hand.spot = bin * BIN;
          hand.aim = shot;
        }
      }
    }
    hand.spot += rng.spread() * error;
    hand.tryCatch = rng.next() < catching;
  };
  for (const h of hands) choose(h);
  for (let i = 0; i < 25 * 60_000; i++) {
    const inputs: InputEdge[] = [];
    const { state } = game.rules;
    if (state.phase === "attract" && i % 500 === 1) {
      inputs.push({ key: "start", down: true }, { key: "start", down: false });
    }
    if (i === release) inputs.push({ key: "launch", down: false });
    if (i > press && manual && game.world.waitingForLaunch) {
      // Hold the button for about as long as a player who aims for the back door.
      inputs.push({ key: "launch", down: true });
      release = i + 640 + Math.floor(rng.next() * 200);
      press = i + 3000;
    } else if (i > press && (game.world.waitingForLaunch || game.rules.holding)) {
      inputs.push({ key: "launch", down: true }, { key: "launch", down: false });
      press = i + 1600;
    } else if (i > press && i % 500 === 0 && game.view().launchLabel) {
      inputs.push({ key: "launch", down: true }, { key: "launch", down: false });
      press = i + 6000;
    }
    for (const hand of hands) {
      const { part } = hand;
      if (hand.held > 0) {
        // Wait until the ball lies still, then let it roll down.
        const calm = game.world.balls.some((b) => {
          const { along } = frame(part, b.x, b.y);
          return along > -40 && along < 80 && Math.hypot(b.vx, b.vy) < 0.12;
        });
        if ((calm && i - hand.held > 500) || i - hand.held > 1500) {
          inputs.push({ key: part.side, down: false });
          hand.held = 0;
          hand.ready = i + 60;
          choose(hand);
          hand.tryCatch = false;
        }
        continue;
      }
      if (hand.up > 0) {
        if (i < hand.up) continue;
        inputs.push({ key: part.side, down: false });
        hand.up = 0;
        hand.ready = i + 110;
        choose(hand);
        continue;
      }
      if (i < hand.ready) continue;
      for (const b of game.world.balls) {
        if (b.z > 0.03 || b.onRamp || b.heldBy) continue;
        const { along, above } = frame(part, b.x, b.y);
        if (hand.tryCatch && !hand.steep) {
          const speed = Math.hypot(b.vx, b.vy);
          if (above > 45 && above < 95 && along > -15 && along < 45 && b.vy < 0 && speed < 1.9) {
            inputs.push({ key: part.side, down: true });
            hand.held = i;
            break;
          }
        }
        if (along <= hand.spot || along > part.length + 14 || above <= 0 || above > 34) continue;
        inputs.push({ key: part.side, down: true });
        hand.up = i + 150;
        out.flips++;
        pending = { aim: hand.aim, until: i + 2600 };
        break;
      }
    }
    const { events } = game.step(inputs);
    for (const e of events) {
      if (e.t !== "switch" || !e.closed) continue;
      const shot = shotOf[e.id];
      if (!shot) continue;
      out.shots.set(shot, (out.shots.get(shot) ?? 0) + 1);
      if (pending && i <= pending.until && pending.aim === shot) out.hits++;
      pending = null;
    }
    // Some tables tell big news as a moving picture instead.
    const inside = state.players[0]?.state as { show?: { title: string } | null } | undefined;
    const now = inside?.show?.title || (state.message?.title ?? "");
    if (now !== title && now) out.said.set(now, (out.said.get(now) ?? 0) + 1);
    title = now;
    if (state.phase === "playing") playing++;
    if (state.phase === "over") break;
  }
  out.score = game.rules.state.players[0]?.score ?? 0;
  out.seconds = playing / 1000;
  return out;
}
const every = new Set<string>();
const rows: { name: string; said: Map<string, number>; n: number }[] = [];
for (const [name, error, catching] of [
  ["beginner", 12, 0.15],
  ["average", 5, 0.5],
  ["good", 2, 0.85],
] as const) {
  const list = Array.from({ length: games }, (_, n) => play(1000 + n, error, catching));
  const scores = list.map((r) => r.score).sort((a, b) => a - b);
  const at = (f: number) => ((scores[Math.floor((games - 1) * f)] ?? 0) / 1e6).toFixed(0);
  const mean = (f: (r: Result) => number) => list.reduce((n, r) => n + f(r), 0) / games;
  const said = new Map<string, number>();
  for (const r of list) for (const t of r.said.keys()) said.set(t, (said.get(t) ?? 0) + 1);
  for (const t of said.keys()) if (!/^BONUS \d|COMBO$|LEFT/.test(t)) every.add(t);
  rows.push({ name, said, n: games });
  const shots = new Map<string, number>();
  for (const r of list) for (const [k, v] of r.shots) shots.set(k, (shots.get(k) ?? 0) + v / games);
  console.log(
    `${name.padEnd(9)} score ${at(0.1)} / ${at(0.5)} / ${at(0.9)} M   ${(mean((r) => r.seconds) / 60).toFixed(1)} min   aimed hits ${((mean((r) => r.hits) / mean((r) => r.flips)) * 100).toFixed(0)}%`,
  );
  console.log(
    "          shots per game:",
    [...shots]
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k} ${v.toFixed(1)}`)
      .join("  "),
  );
}
console.log("\nshare of games where it happened".padEnd(40), rows.map((r) => r.name).join("  "));
for (const t of [...every].sort(
  (a, b) => (rows[2]?.said.get(b) ?? 0) - (rows[2]?.said.get(a) ?? 0),
)) {
  console.log(
    t.padEnd(26),
    rows.map((r) => `${(((r.said.get(t) ?? 0) / r.n) * 100).toFixed(0)}%`.padStart(8)).join(""),
  );
}
