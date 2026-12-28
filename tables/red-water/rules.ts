import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";
import { drawHunt, type Hunt, type HuntEvent, newHunt, strike, wait } from "./harpoon";
import { drawEvent, drawFin, drawNews, drawPoints, type FigureName } from "./pictures";

/**
 * The rules, written from docs/tables/red-water.md. Rule names in the
 * comments (R-…) refer to that file.
 */
const M = 1_000_000;
/** The five beaches. */
const SHOTS = ["loop", "wave", "pier", "line", "gangway"] as const;
type Shot = (typeof SHOTS)[number];
const NAMES: Record<Shot, string> = {
  loop: "ROUND THE BAY",
  wave: "OVER THE WAVE",
  pier: "UNDER THE PIER",
  line: "FISHING LINE",
  gangway: "UP THE GANGWAY",
};
type Spot = Shot | "small" | "turn";
interface Attack {
  name: string;
  task: string;
  figure: FigureName;
  ms: number;
  need: number;
}
/** What happens at each beach when it comes. Then the fin shows. */
const ATTACKS: Record<Shot, Attack> = {
  loop: { name: "NIGHT PATROL", task: "FOLLOW THE LAMP", figure: "eel", ms: 50000, need: 3 },
  wave: { name: "CROWDED BEACH", task: "BAY, WAVE, PIER", figure: "blood", ms: 50000, need: 3 },
  pier: { name: "FEEDING FRENZY", task: "HIT SMALL THINGS", figure: "frenzy", ms: 40000, need: 12 },
  line: { name: "SPRING TIDE", task: "SPIN THE REEL", figure: "ring", ms: 45000, need: 16 },
  gangway: { name: "TOW IT OUT", task: "GANGWAY THEN BAY", figure: "shark", ms: 50000, need: 4 },
};
const BOUNTIES: readonly { name: string; figure: FigureName; need: number; ms: number }[] = [
  { name: "THE MORAY", figure: "eel", need: 3, ms: 60000 },
  { name: "THE STINGRAY", figure: "ray", need: 4, ms: 60000 },
  { name: "THE HAMMERHEAD", figure: "hammer", need: 5, ms: 65000 },
  { name: "THE TIGER", figure: "tiger", need: 6, ms: 70000 },
  // Only comes when the other four are gone, or when all the gear is sold.
  { name: "OLD SCAR", figure: "fin", need: 7, ms: 80000 },
];
const OLD_ONE = 4;
/** What each piece of gear does until all six are sold. */
const HELPS = [
  "LONGER PATROLS",
  "FIN IS SLOWER",
  "BLOOD DRAWS TWO",
  "BEACHES SHUT FAST",
  "ONE HIT FOR RING",
  "RICHER CATCH",
] as const;
/** R-PATHS: shots in this order score once each. */
const PATHS: readonly { name: string; shots: readonly Shot[] }[] = [
  { name: "SHORT CUT", shots: ["wave", "gangway"] },
  { name: "COAST ROAD", shots: ["loop", "pier", "gangway"] },
  { name: "ZIGZAG", shots: ["gangway", "pier"] },
  { name: "ROUND THE ISLAND", shots: ["pier", "loop", "wave"] },
];
const HURRY_MS = 20000;
const GEAR = ["ROPE", "LAMP", "FLARE", "RADIO", "KNIFE", "BARREL"] as const;
const GOALS = ["Attacks", "Shark", "Bounties", "Season", "Gear"] as const;
type Goal = (typeof GOALS)[number];
type Mode = "none" | "fin" | "dive" | "season" | "last";
const TITLES: Record<Exclude<Mode, "none">, string> = {
  fin: "IT HAS COME BACK",
  dive: "NIGHT DIVE",
  season: "REGATTA DAY",
  last: "THE LAST HUNT",
};

interface State {
  mode: Mode;
  /** Shots that still give a jackpot. */
  jackpots: Shot[];
  value: number;
  superOn: boolean;
  /** Hits on the cage towards an attack; whether the beaches wait for one. */
  cages: number;
  attacksLit: boolean;
  attack: Shot | null;
  attackHits: number;
  roam: Shot;
  toured: Shot[];
  attacksWon: Shot[];
  /** The attack is done but for the fin. */
  finale: boolean;
  /** Blood: beaches where there is some, and how many drops have been noticed. */
  blood: Shot[];
  drawn: number;
  /** Why the fin is up right now. */
  up: "none" | "bait" | "quick" | "attack" | "super";
  hooks: number;
  level: number;
  /** The hooks are on: the ramps start the multiball. */
  sharkReady: boolean;
  blips: boolean[];
  catchLit: boolean;
  catches: number;
  /** How much the harpoon multiplies, and whether it waits in the inlanes. */
  sharp: number;
  harpoonLit: boolean;
  hunt: number | null;
  huntHits: number;
  huntAt: Shot[];
  /** How much strength the bounty has left when it is on the hook, or null. */
  reel: number | null;
  /** The beach that is worth a lot after its third shot. */
  hurry: Shot | null;
  hurryTop: number;
  trail: Shot[];
  paths: number[];
  /** The lookout has helped with this attack. */
  spotted: boolean;
  gameLit: boolean;
  game: Hunt | null;
  bounties: number[];
  gangways: number;
  turns: number;
  towers: boolean[];
  towerSets: number;
  frenzy: number;
  closed: Record<Shot, number>;
  seasonDone: boolean;
  quicks: number;
  gear: number;
  gearSold: boolean;
  wheel: number;
  radios: number;
  rings: number;
  saver: boolean;
  buoy: number;
  goals: Goal[];
  extraLit: number;
  extraGiven: string[];
  combo: number;
  comboBest: number;
  lastShot: Shot | null;
  bonusX: number;
  shotsMade: number;
  launched: boolean;
  skill: "buoy" | "gate" | "blip" | null;
  show: { figure: FigureName | "points"; title: string; line: string } | null;
}
type C = Ctx<State>;
const has = (s: State, tool: number) => s.gear > tool && !s.gearSold;
const several = (s: State) => s.mode !== "none";
const busy = (s: State) => s.attack !== null || s.hunt !== null;
const needHooks = (s: State) => Math.min(3, s.level + 1);
const finalReady = (s: State) => GOALS.every((g) => s.goals.includes(g));
const allClosed = (s: State) => SHOTS.every((x) => s.closed[x] >= 3);
const seasonReady = (s: State) => allClosed(s) && !s.seasonDone;

/** Points, times the harpoon while it is ready. */
const pay = (c: C, points: number) =>
  c.score(points * (c.timeLeft("harpoon") > 0 ? c.state.sharp : 1));
function show(c: C, figure: FigureName | "points", title: string, line: string): void {
  c.state.show = { figure, title, line };
  c.after("show", 2300);
}
function settle(c: C): void {
  const s = c.state;
  for (const side of ["shieldL", "shieldR"]) c.coil(side, s.saver ? "enable" : "disable");
  c.coil("fin", s.up === "none" ? "lower" : "raise");
}
function goal(c: C, g: Goal): void {
  const s = c.state;
  if (s.goals.includes(g)) return;
  s.goals.push(g);
  if (s.goals.length === 2) lightExtra(c, "goals");
}
function lightExtra(c: C, why: string): void {
  const s = c.state;
  if (s.extraGiven.includes(why)) return;
  s.extraGiven.push(why);
  s.extraLit++;
}
/** R-GEAR: six things for the boat. */
function giveGear(c: C): void {
  const s = c.state;
  if (s.gear >= GEAR.length) return;
  const name = GEAR[s.gear++] as string;
  c.score(M);
  const help = HELPS[s.gear - 1] ?? "";
  show(c, "ring", name, s.gear === GEAR.length ? "SELL AT GANGWAY" : help);
  c.sound("award");
}

// ------------------------------------------------------------------ the fin

/** R-SHARK: it is up for a while. */
function finUp(c: C, why: Exclude<State["up"], "none">, ms: number): void {
  const s = c.state;
  s.up = why;
  if (ms > 0) c.after("finDown", has(s, 1) ? ms * 1.4 : ms);
  else c.cancel("finDown");
  settle(c);
  c.sound("alarm");
}
function finDown(c: C): void {
  const s = c.state;
  const was = s.up;
  s.up = "none";
  c.cancel("finDown");
  settle(c);
  if (was === "quick") s.quicks = 0;
}
function fin(c: C): void {
  const s = c.state;
  const why = s.up;
  s.up = "none";
  c.cancel("finDown");
  settle(c);
  c.sound("explosion");
  if (why === "attack") {
    winAttack(c);
    return;
  }
  if (why === "super") {
    superJackpot(c);
    return;
  }
  if (why === "quick") {
    s.quicks++;
    show(c, "points", "QUICK SHOT", short(pay(c, 2 * M * s.quicks)));
    c.sound("jackpot");
    if (s.quicks === 3) giveGear(c);
    if (s.quicks === 5) lightExtra(c, "quick");
    return;
  }
  if (why !== "bait") {
    pay(c, M);
    return;
  }
  s.hooks++;
  pay(c, 2 * M);
  if (s.hooks >= needHooks(s)) {
    s.sharkReady = true;
    show(c, "fin", "A HOOK IS IN IT", "RAMPS ARE LIT");
  } else show(c, "fin", "A HOOK IS IN IT", `${s.hooks} OF ${needHooks(s)}`);
  c.sound("lock");
}
/** R-BAIT: the bucket spreads blood along the beaches; shoot them to lure the fin. */
function bucket(c: C): void {
  const s = c.state;
  pay(c, 500_000);
  c.sound("target");
  if (s.skill) skillShot(c, 8 * M);
  if (s.mode === "fin" && c.timeLeft("added") <= 0 && c.ballsInPlay < 3) {
    // Once in each multiball the bucket gives a ball back.
    c.after("added", 600_000);
    c.addBalls(1);
    c.ballSave(8000);
    c.say("ONE MORE BALL");
    return;
  }
  if (several(s) || s.sharkReady || s.up === "bait") return;
  if (s.blood.length > 0) {
    smell(c, s.blood[0] as Shot);
    return;
  }
  s.blood = [...SHOTS];
  show(c, "blood", "BLOOD IN WATER", "SHOOT THE LAMPS");
  c.sound("award");
}
function smell(c: C, shot: Shot): boolean {
  const s = c.state;
  if (!s.blood.includes(shot)) return false;
  s.blood = s.blood.filter((x) => x !== shot);
  s.drawn += has(s, 2) ? 2 : 1;
  pay(c, M);
  if (s.drawn < 3 + s.level) {
    c.say("IT SMELLS BLOOD", `${3 + s.level - s.drawn} MORE DROPS`, 1500);
    c.sound("saucerHit");
    return true;
  }
  s.drawn = 0;
  s.blood = [];
  finUp(c, "bait", 25000);
  show(c, "fin", "THERE IT IS", "HIT THE FIN");
  return true;
}

// ------------------------------------------------------------------ multiballs

function startMode(c: C, mode: Exclude<Mode, "none">, more: number, value: number): void {
  const s = c.state;
  endAttack(c);
  endHunt(c);
  s.mode = mode;
  s.jackpots = [...SHOTS];
  s.superOn = false;
  s.hurry = null;
  s.value = value;
  s.up = "none";
  c.cancel("added");
  settle(c);
  c.addBalls(more);
  c.ballSave(mode === "last" ? 25000 : 15000);
  const figure = mode === "fin" ? "fin" : mode === "season" ? "swimmer" : "shark";
  show(c, figure, TITLES[mode], mode === "last" ? "FINISH IT" : "MULTIBALL");
  c.sound("multiball");
}
function endMode(c: C): void {
  const s = c.state;
  s.mode = "none";
  s.jackpots = [];
  s.superOn = false;
  if (s.up === "super") s.up = "none";
  settle(c);
}
function jackpot(c: C, shot: Shot): boolean {
  const s = c.state;
  if (!several(s) || !s.jackpots.includes(shot)) return false;
  s.jackpots = s.jackpots.filter((x) => x !== shot);
  c.say("JACKPOT", short(pay(c, s.value)), 1800);
  c.sound("jackpot");
  // Three of the five bring the fin out for the super jackpot.
  if (s.jackpots.length > 2) return true;
  s.jackpots = [];
  s.superOn = true;
  finUp(c, "super", 0);
  c.say("SUPER JACKPOT", "HIT THE FIN", 2500);
  return true;
}
function superJackpot(c: C): void {
  const s = c.state;
  s.superOn = false;
  show(c, "points", "SUPER JACKPOT", short(pay(c, s.value * 2)));
  c.sound("super");
  s.value += M;
  s.jackpots = [...SHOTS];
  if (s.mode === "fin") goal(c, "Shark");
  if (s.mode === "season") goal(c, "Season");
  if (s.mode !== "last") return;
  // It is over. A new season begins.
  c.score(100 * M);
  lightExtra(c, `last${s.goals.length}`);
  s.goals = [];
  s.attacksWon = [];
  s.toured = [];
  s.bounties = [];
  s.gear = 0;
  s.gearSold = false;
  s.seasonDone = false;
  s.closed = { loop: 0, wave: 0, pier: 0, line: 0, gangway: 0 };
}

// ------------------------------------------------------------------ attacks

/** R-ATTACK: three hits on the cage light the next attack. */
function cage(c: C): void {
  const s = c.state;
  pay(c, 400_000);
  c.sound("target");
  if (s.skill) skillShot(c, 8 * M);
  if (pull(c, 25)) return;
  if (s.attack !== null) {
    c.after("attack", Math.min(60000, c.timeLeft("attack") + 5000));
    c.say("SHARK CAGE", "5 MORE SECONDS", 1200);
    return;
  }
  if (several(s) || s.attacksLit) return;
  s.cages++;
  if (s.cages < 3) {
    c.say("SHARK CAGE", `${3 - s.cages} MORE FOR A PATROL`, 1500);
    return;
  }
  s.cages = 0;
  s.attacksLit = true;
  show(c, "swimmer", "IT IS OUT THERE", "ANY BEACH");
  c.sound("award");
}
/** Beaches that have not been attacked yet, or all of them. */
const openBeaches = (s: State): readonly Shot[] => {
  const left = SHOTS.filter((x) => !s.toured.includes(x));
  return left.length > 0 ? left : SHOTS;
};
function startAttack(c: C, shot: Shot): void {
  const s = c.state;
  const attack = ATTACKS[shot];
  s.attacksLit = false;
  s.attack = shot;
  s.attackHits = 0;
  s.finale = false;
  s.spotted = false;
  s.roam = "wave";
  if (!s.toured.includes(shot)) s.toured.push(shot);
  c.after("attack", attack.ms + (has(s, 0) ? 10000 : 0));
  show(c, attack.figure, attack.name, attack.task);
  c.sound("wave");
}
function endAttack(c: C): void {
  const s = c.state;
  if (s.up === "attack") s.up = "none";
  s.attack = null;
  s.finale = false;
  c.cancel("attack");
  settle(c);
}
function attackSpots(s: State): readonly Spot[] {
  if (s.attack === null || s.finale) return [];
  if (s.attack === "loop") return [s.roam];
  if (s.attack === "wave")
    return (["loop", "wave", "pier"] as const).filter((_, i) => i >= s.attackHits);
  if (s.attack === "pier") return ["small"];
  if (s.attack === "line") return ["turn"];
  return [s.attackHits % 2 === 0 ? "gangway" : "loop"];
}
function onAttack(c: C, spot: Spot): boolean {
  const s = c.state;
  if (s.attack === null || !attackSpots(s).includes(spot)) return false;
  const attack = ATTACKS[s.attack];
  s.attackHits++;
  const value = pay(c, spot === "small" || spot === "turn" ? 200_000 : 2 * M);
  if (s.attackHits >= attack.need) {
    s.finale = true;
    c.after("attack", Math.max(20000, c.timeLeft("attack")));
    finUp(c, "attack", 0);
    show(c, "fin", "IT WAS THE SHARK", "HIT THE FIN");
    return true;
  }
  if (s.attack === "loop") {
    const next = SHOTS.filter((x) => x !== s.roam);
    s.roam = next[Math.floor(c.random() * next.length)] ?? "pier";
  }
  if (spot === "small" || spot === "turn") return true;
  c.say(attack.name, short(value), 1400);
  c.sound("saucerHit");
  return true;
}
function winAttack(c: C): void {
  const s = c.state;
  const shot = s.attack;
  if (shot === null) return;
  if (!s.attacksWon.includes(shot)) s.attacksWon.push(shot);
  const { figure } = ATTACKS[shot];
  endAttack(c);
  s.sharp = Math.min(5, s.sharp + 1);
  c.say("SHARPER HARPOON", `NOW ${s.sharp}X`, 5000);
  show(
    c,
    "points",
    figure === "frenzy" ? "THE FRENZY IS OVER" : "THE BEACH IS SAFE",
    short(pay(c, 12 * M)),
  );
  c.sound("super");
  if (s.attacksWon.length >= 3) goal(c, "Attacks");
}

// ------------------------------------------------------------------ bounties

/** R-BOUNTIES: two trips over the gangway or 30 turns of the reel start a hunt. */
function startHunt(c: C): void {
  const s = c.state;
  const n = BOUNTIES.findIndex((_, i) => i !== OLD_ONE && !s.bounties.includes(i));
  const old = (s.gearSold || n < 0) && !s.bounties.includes(OLD_ONE);
  s.hunt = old ? OLD_ONE : n < 0 ? Math.floor(c.random() * OLD_ONE) : n;
  s.reel = null;
  s.huntHits = 0;
  s.huntAt = tracks(c);
  const bounty = BOUNTIES[s.hunt];
  if (!bounty) return;
  c.after("hunt", bounty.ms);
  show(c, bounty.figure, bounty.name, "FOLLOW THE WAKE");
  c.sound("wave");
}
/** Two beaches with a fresh wake. */
function tracks(c: C): Shot[] {
  const first = Math.floor(c.random() * SHOTS.length);
  const second = (first + 1 + Math.floor(c.random() * (SHOTS.length - 1))) % SHOTS.length;
  return [SHOTS[first] as Shot, SHOTS[second] as Shot];
}
function endHunt(c: C): void {
  c.state.hunt = null;
  c.state.reel = null;
  c.cancel("hunt");
}
function onHunt(c: C, shot: Shot): boolean {
  const s = c.state;
  const bounty = s.hunt === null ? undefined : BOUNTIES[s.hunt];
  if (s.reel !== null) return pull(c, 12);
  if (s.hunt === null || !bounty || !s.huntAt.includes(shot)) return false;
  s.huntHits++;
  const value = pay(c, 3 * M);
  if (s.huntHits < bounty.need) {
    s.huntAt = tracks(c);
    c.say(bounty.name, short(value), 1400);
    c.sound("saucerHit");
    return true;
  }
  // Now it has to be pulled out, with one more ball to help.
  s.reel = 100;
  c.after("hunt", 45000);
  if (c.ballsInPlay === 1) {
    c.addBalls(1);
    c.ballSave(10000);
  }
  show(c, bounty.figure, "IT TOOK THE BAIT", "REEL IT IN");
  c.sound("multiball");
  return true;
}
/** The line, the cage and every shot pull the catch in. */
function pull(c: C, strength: number): boolean {
  const s = c.state;
  const bounty = s.hunt === null ? undefined : BOUNTIES[s.hunt];
  if (s.hunt === null || s.reel === null || !bounty) return false;
  s.reel = Math.max(0, s.reel - (s.hunt === OLD_ONE ? strength * 0.6 : strength));
  pay(c, strength * 40_000);
  if (s.reel > 0) return true;
  const n = s.hunt;
  const last = n === OLD_ONE ? 60 : 8 + 4 * n;
  if (!s.bounties.includes(n)) s.bounties.push(n);
  endHunt(c);
  giveGear(c);
  show(c, "points", `${bounty.name} IS OUT`, short(pay(c, last * M)));
  c.sound("super");
  if (s.bounties.length >= 2) goal(c, "Bounties");
  return true;
}

// ------------------------------------------------------------------ smaller things

/** R-SONAR: three blips light the catch and ready the harpoon. */
function blip(c: C, i: number): void {
  const s = c.state;
  pay(c, 200_000);
  c.sound("target");
  small(c);
  if (s.skill === "blip") skillShot(c, 15 * M);
  s.blips[i] = true;
  if (!s.blips.every(Boolean)) return;
  s.blips = [false, false, false];
  s.harpoonLit = true;
  s.catchLit = true;
  show(c, "shark", "ON THE SONAR", "GO TO THE GATE");
  c.sound("award");
}
function gate(c: C): void {
  const s = c.state;
  pay(c, 250_000);
  c.sound("lane");
  if (s.skill === "gate") skillShot(c, 10 * M);
  if (!s.catchLit) return;
  s.catchLit = false;
  if (has(s, 5)) pay(c, 5 * M);
  const awards: (() => [FigureName, string, string])[] = [
    () => {
      c.after("rush", 30000);
      return ["frenzy", "STORM BUOY", "BUOY GIVES 500K"];
    },
    () => ["shark", "BIG CATCH", short(pay(c, 10 * M))],
    () => {
      s.saver = true;
      settle(c);
      return ["ring", "RINGS ARE OUT", "LANES ARE SAFE"];
    },
    () => {
      if (several(s)) return ["shark", "BIG CATCH", short(pay(c, 10 * M))];
      startMode(c, "dive", 1, 3 * M);
      return ["shark", "NIGHT DIVE", "TWO BALLS"];
    },
    () => {
      giveGear(c);
      return ["ring", "IN THE BOAT SHED", "MORE GEAR"];
    },
    () => {
      s.gameLit = true;
      return ["fin", "HARPOON GAME", "AT THE RADIO"];
    },
  ];
  const [figure, title, line] = awards[s.catches++ % awards.length]?.() ?? ["shark", "", ""];
  show(c, figure, title, line);
  c.sound("award");
}
/** R-TOWERS: pairs of lifeguard towers start a frenzy where every switch counts. */
function tower(c: C, i: number): void {
  const s = c.state;
  pay(c, 400_000);
  c.sound("target");
  small(c);
  s.towers[i] = true;
  if (!s.towers.every(Boolean)) return;
  s.towers = [false, false];
  s.towerSets++;
  if (s.towerSets < 2) {
    c.say("GUARDS ON WATCH", "ONE MORE FOR A FRENZY", 1800);
    return;
  }
  s.towerSets = 0;
  s.frenzy = 0;
  c.after("frenzy", 25000);
  show(c, "swimmer", "BEACH PANIC", "HIT EVERYTHING");
  c.sound("wave");
}
/** Everything small: targets, buoy and slingshots. */
function small(c: C): void {
  const s = c.state;
  if (c.timeLeft("frenzy") > 0) {
    s.frenzy++;
    c.score(150_000);
  }
  onAttack(c, "small");
}
/** R-CHANNEL: the long lane on the left brings the fin up at once. */
function channel(c: C): void {
  const s = c.state;
  pay(c, 400_000);
  c.sound("lane");
  if (s.up !== "none" || s.superOn) return;
  finUp(c, "quick", 7000);
  c.say("THE CHANNEL", `FIN GIVES ${short(2 * M * (s.quicks + 1))}`, 1800);
}
function line(c: C): void {
  const s = c.state;
  pay(c, 30_000);
  c.sound("spinner");
  onAttack(c, "turn");
  pull(c, 5);
  s.turns++;
  if (s.turns < 30 || busy(s) || several(s)) return;
  s.turns = 0;
  startHunt(c);
}
function buoy(c: C): void {
  const s = c.state;
  if (s.skill === "buoy") skillShot(c, 5 * M);
  pay(c, c.timeLeft("rush") > 0 ? 500_000 : 100_000);
  c.sound("bumper");
  small(c);
  if (++s.buoy % 25 === 0) c.say("BUOY BELL", short(pay(c, 5 * M)));
}
/** R-RING: two hits put rings over the side lanes. */
function ring(c: C): void {
  const s = c.state;
  pay(c, 300_000);
  c.sound("target");
  small(c);
  if (s.saver) return;
  s.rings++;
  if (s.rings < 3 && !has(s, 4)) {
    c.say("LIFE RING", `${3 - s.rings} MORE`);
    return;
  }
  s.rings = 0;
  s.saver = true;
  settle(c);
  show(c, "ring", "RINGS ARE OUT", "LANES ARE SAFE");
  c.sound("award");
}
const shield = (side: "L" | "R") => (c: C) => {
  c.after(`shieldOut${side}`, 500);
  c.say("THE RING HELD", "BACK IN PLAY", 2500);
  c.sound("save");
  if (!c.ballSaved) c.state.saver = false;
};
const shieldOut = (side: "L" | "R") => (c: C) => {
  c.coil(`shield${side}`, "fire");
  settle(c);
};
/** R-BOAT: the wheel, the radio and the lookout on the boat. */
function wheel(c: C): void {
  const s = c.state;
  pay(c, 50_000);
  c.sound("spinner");
  if (++s.wheel % 40 !== 0) return;
  const kind = (s.wheel / 40 - 1) % 4;
  c.sound("award");
  if (kind === 1) {
    s.harpoonLit = true;
    c.say("SHIPS WHEEL", "HARPOON IS LIT");
  } else if (kind === 2) giveGear(c);
  else if (kind === 3) c.say("SHIPS WHEEL", short(pay(c, 10 * M)));
  else {
    s.bonusX++;
    c.say("SHIPS WHEEL", `BONUS ${s.bonusX}X`);
  }
}
function radio(c: C): void {
  const s = c.state;
  c.after("radioOut", 900);
  s.radios++;
  if (s.gameLit && c.ballsInPlay === 1 && !busy(s)) {
    startGame(c);
    return;
  }
  if (s.radios % 3 === 1 && s.gear < GEAR.length) {
    giveGear(c);
    return;
  }
  show(c, "hammer", "RADIO ROOM", short(pay(c, 5 * M)));
  c.sound("award");
}
/** The lookout sees everything: it makes one step of an attack, once. */
function lookout(c: C): void {
  const s = c.state;
  pay(c, 500_000);
  c.sound("target");
  small(c);
  const [spot] = attackSpots(s);
  if (!spot || s.spotted) return;
  s.spotted = true;
  for (let i = 0; i < (spot === "small" || spot === "turn" ? 4 : 1); i++) onAttack(c, spot);
  if (!s.finale) c.say("THE LOOKOUT SAW IT", "ONE STEP DONE", 1500);
}
// ------------------------------------------------------------------ the fin game (R-GAME)

function startGame(c: C): void {
  const s = c.state;
  s.gameLit = false;
  s.game = newHunt(c.time, c.random());
  c.cancel("radioOut");
  c.flippers(false);
  c.after("strike", 50);
  c.say("HARPOON GAME", "LEFT  LAUNCH  RIGHT", 1200);
  c.sound("wave");
}
function press(c: C, hole: number): void {
  if (c.state.game) played(c, strike(c.state.game, hole, c.time, c.random()));
}
function played(c: C, what: HuntEvent): void {
  const s = c.state;
  if (what === "none" || !s.game) return;
  if (what === "hit" || what === "won") pay(c, M);
  if (what === "hit" || what === "miss") {
    if (what === "hit") c.sound("combo");
    else c.sound("drain");
    return;
  }
  const { hits } = s.game;
  s.game = null;
  c.cancel("strike");
  c.flippers(true);
  c.after("radioOut", 1000);
  if (what === "won") {
    show(c, "points", "IT TURNS AWAY", short(pay(c, 25 * M)));
    c.sound("super");
    lightExtra(c, "game");
  } else c.say("IT GOT AWAY", `${hits} HITS`, 2500);
}

function lane(c: C, inlane: boolean): void {
  const s = c.state;
  pay(c, 100_000);
  c.sound("lane");
  if (!inlane || !s.harpoonLit) return;
  s.harpoonLit = false;
  c.after("harpoon", 15000);
  show(c, "swimmer", "HARPOON READY", `ALL SCORES ${s.sharp}X`);
  c.sound("award");
}

// ------------------------------------------------------------------ shots

function skillShot(c: C, points: number): void {
  c.state.skill = null;
  c.cancel("skill");
  show(c, "points", "SKILL SHOT", short(c.score(points)));
  c.sound("super");
  giveGear(c);
}
/** R-PATHS: four routes round the island. */
function course(c: C, shot: Shot): void {
  const s = c.state;
  if (c.timeLeft("trail") <= 0) s.trail = [];
  s.trail = [...s.trail, shot].slice(-3);
  c.after("trail", 7000);
  const i = PATHS.findIndex(
    ({ shots }, n) =>
      !s.paths.includes(n) &&
      s.trail.length >= shots.length &&
      shots.every((x, k) => s.trail[s.trail.length - shots.length + k] === x),
  );
  if (i < 0) return;
  s.paths.push(i);
  s.bonusX++;
  c.say(PATHS[i]?.name ?? "", `${short(pay(c, 5 * M))} ROUTE ${s.paths.length} OF 4`, 2500);
  c.sound("super");
  if (s.paths.length === PATHS.length) lightExtra(c, "paths");
}
/** R-HURRY: a beach that has just closed is worth a lot, for a while. */
const hurryValue = (c: C): number =>
  Math.max(4, Math.round((c.state.hurryTop * c.timeLeft("hurry")) / HURRY_MS)) * M;
function takeHurry(c: C, shot: Shot): boolean {
  const s = c.state;
  if (s.hurry !== shot || c.timeLeft("hurry") <= 0) return false;
  const value = pay(c, hurryValue(c));
  s.hurry = null;
  c.cancel("hurry");
  show(c, "swimmer", "SWIMMERS SAVED", short(value));
  c.sound("jackpot");
  return true;
}
function shotMade(c: C, shot: Shot): void {
  countShot(c, shot);
  if (!several(c.state)) course(c, shot);
}
function countShot(c: C, shot: Shot): void {
  const s = c.state;
  s.shotsMade++;
  s.skill = null;
  const chained = c.timeLeft("combo") > 0 && s.lastShot !== shot;
  s.combo = chained ? s.combo + 1 : 1;
  s.comboBest = Math.max(s.comboBest, s.combo);
  s.lastShot = shot;
  c.after("combo", 5000);
  // R-CLOSED: every beach closes after three shots.
  const young = s.closed[shot] < 3;
  if (!young && takeHurry(c, shot)) return;
  if (young) s.closed[shot] = Math.min(3, s.closed[shot] + (has(s, 3) ? 2 : 1));
  if (young && s.closed[shot] === 3) {
    pay(c, 3 * M);
    if (!several(s)) {
      s.hurry = shot;
      s.hurryTop = 12 + 3 * SHOTS.filter((x) => s.closed[x] >= 3).length;
      c.after("hurry", HURRY_MS);
    }
    c.say("BEACH CLOSED", several(s) ? NAMES[shot] : "SAVE THE SWIMMERS", 1800);
  }
  if (jackpot(c, shot) || several(s)) return;
  if (specials(c, shot)) return;
  if (smell(c, shot) || onAttack(c, shot) || onHunt(c, shot)) return;
  if (s.attacksLit && !busy(s) && openBeaches(s).includes(shot)) {
    startAttack(c, shot);
    return;
  }
  if (shot === "gangway" && !busy(s) && ++s.gangways >= 2) {
    s.gangways = 0;
    startHunt(c);
    return;
  }
  const value = pay(c, (chained ? s.combo : 1) * M);
  if (chained) {
    c.say(`${s.combo}-WAY COMBO`, short(value), 1500);
    c.sound(`combo${Math.min(4, s.combo)}`);
  } else {
    c.say(NAMES[shot], short(value));
    c.sound("shot");
  }
}
/** Things that wait at the ramps. */
function specials(c: C, shot: Shot): boolean {
  const s = c.state;
  if (shot === "pier") {
    if (s.extraLit > 0) {
      s.extraLit--;
      c.extraBall();
      show(c, "points", "EXTRA BALL", "+1");
      c.sound("knocker");
      return true;
    }
    if (busy(s)) return false;
    if (finalReady(s)) {
      startMode(c, "last", 3, 20 * M);
      return true;
    }
    if (seasonReady(s)) {
      s.seasonDone = true;
      startMode(c, "season", 2, 7 * M);
      return true;
    }
  }
  if (shot === "gangway" && s.gear === GEAR.length && !s.gearSold) {
    s.gearSold = true;
    goal(c, "Gear");
    show(c, "points", "OLD SALT", short(pay(c, 25 * M)));
    c.sound("super");
    return true;
  }
  if (!s.sharkReady || !["wave", "pier", "gangway"].includes(shot)) return false;
  s.sharkReady = false;
  s.hooks = 0;
  s.level++;
  startMode(c, "fin", 2, (2 + 2 * s.level) * M);
  return true;
}
function mostClosed(s: State): number {
  return SHOTS.reduce((n, x) => n + Math.min(3, s.closed[x]), 0);
}

export default defineRules<State>({
  ballSaveMs: 15000,
  initial: () => ({
    mode: "none",
    jackpots: [],
    value: 0,
    superOn: false,
    cages: 0,
    attacksLit: true,
    attack: null,
    attackHits: 0,
    roam: "wave",
    toured: [],
    attacksWon: [],
    finale: false,
    blood: [],
    drawn: 0,
    up: "none",
    hooks: 0,
    level: 0,
    sharkReady: false,
    blips: [false, false, false],
    catchLit: false,
    catches: 0,
    sharp: 2,
    harpoonLit: false,
    hunt: null,
    huntHits: 0,
    huntAt: [],
    reel: null,
    hurry: null,
    hurryTop: 0,
    trail: [],
    paths: [],
    spotted: false,
    gameLit: false,
    game: null,
    bounties: [],
    gangways: 0,
    turns: 0,
    towers: [false, false],
    towerSets: 0,
    frenzy: 0,
    closed: { loop: 0, wave: 0, pier: 0, line: 0, gangway: 0 },
    seasonDone: false,
    quicks: 0,
    gear: 0,
    gearSold: false,
    wheel: 0,
    radios: 0,
    rings: 0,
    saver: false,
    buoy: 0,
    goals: [],
    extraLit: 0,
    extraGiven: [],
    combo: 0,
    comboBest: 0,
    lastShot: null,
    bonusX: 1,
    shotsMade: 0,
    launched: false,
    skill: null,
    show: null,
  }),
  onBallStart: (c) => {
    const s = c.state;
    if (several(s)) endMode(c);
    // An attack that was cut short can be tried again at once.
    if (s.attack !== null) {
      s.toured = s.toured.filter((x) => x !== s.attack);
      s.attacksLit = true;
    }
    endAttack(c);
    endHunt(c);
    s.up = "none";
    s.hurry = null;
    if (s.game) s.gameLit = true;
    s.game = null;
    s.combo = 0;
    s.launched = false;
    s.show = null;
    s.skill = (["buoy", "gate", "blip"] as const)[Math.floor(c.random() * 3)] ?? "buoy";
    settle(c);
  },
  onMultiballEnd: (c) => {
    if (several(c.state)) endMode(c);
  },
  bonus: (c) => {
    const s = c.state;
    const total =
      (s.shotsMade * 300_000 + s.attacksWon.length * 4 * M + mostClosed(s) * 400_000) * s.bonusX;
    s.bonusX = 1;
    return total;
  },
  on: {
    launched: (c) => {
      const s = c.state;
      if (s.launched) return;
      s.launched = true;
      c.after("skill", 9000);
    },
    "switch:loopTop": (c) => {
      // The small flipper can send a ball in here without going round.
      if (c.timeLeft("loopDone") > 0) return;
      c.after("loopDone", 1500);
      shotMade(c, "loop");
    },
    "switch:spinL": (c) => {
      pay(c, 100_000);
      c.sound("spinner");
    },
    "switch:waveMade": (c) => shotMade(c, "wave"),
    "switch:pierMade": (c) => shotMade(c, "pier"),
    "switch:gangwayMade": (c) => shotMade(c, "gangway"),
    "switch:line": (c) => {
      if (c.timeLeft("lineDone") <= 0) shotMade(c, "line");
      c.after("lineDone", 2500);
      line(c);
    },
    "switch:bucket": bucket,
    "switch:cage": cage,
    "switch:fin": fin,
    "switch:channel": channel,
    "switch:blip1": (c) => blip(c, 0),
    "switch:blip2": (c) => blip(c, 1),
    "switch:blip3": (c) => blip(c, 2),
    "switch:tower1": (c) => tower(c, 0),
    "switch:tower2": (c) => tower(c, 1),
    "switch:buoy": buoy,
    "switch:gate": gate,
    "switch:ring": ring,
    "switch:wheel": wheel,
    "switch:radio": radio,
    "switch:lookout": lookout,
    "input:left": (c) => press(c, 0),
    "input:launch": (c) => press(c, 1),
    "input:right": (c) => press(c, 2),
    "timer:strike": (c) => {
      if (!c.state.game) return;
      c.after("strike", 50);
      played(c, wait(c.state.game, c.time, c.random()));
    },
    "timer:hurry": (c) => {
      c.state.hurry = null;
    },
    "switch:shieldL": shield("L"),
    "switch:shieldR": shield("R"),
    "timer:shieldOutL": shieldOut("L"),
    "timer:shieldOutR": shieldOut("R"),
    "timer:radioOut": (c) => c.coil("radio", "fire"),
    "switch:inL": (c) => lane(c, true),
    "switch:inR": (c) => lane(c, true),
    "switch:outL": (c) => lane(c, false),
    "switch:outR": (c) => lane(c, false),
    "switch:slingL": (c) => {
      pay(c, 50_000);
      c.sound("sling");
      small(c);
    },
    "switch:slingR": (c) => {
      pay(c, 50_000);
      c.sound("sling");
      small(c);
    },
    "timer:skill": (c) => {
      c.state.skill = null;
    },
    "timer:finDown": (c) => {
      const s = c.state;
      const was = s.up;
      finDown(c);
      if (was !== "bait") return;
      s.blood = [...SHOTS];
      s.drawn = 2 + s.level;
      c.say("IT IS GONE", "ONE DROP BRINGS IT", 2000);
    },
    "timer:attack": (c) => {
      endAttack(c);
      c.say("THE SEA IS CALM", "USE THE CAGE", 2200);
      c.sound("drain");
    },
    "timer:hunt": (c) => {
      endHunt(c);
      c.say("THE LINE BROKE", "", 2000);
      c.sound("drain");
    },
    "timer:frenzy": (c) => {
      const s = c.state;
      show(c, "points", "FRENZY TOTAL", short(c.score(s.frenzy * 200_000)));
      c.sound("award");
      if (s.frenzy >= 20) giveGear(c);
    },
    "timer:show": (c) => {
      const s = c.state;
      s.show = null;
      if (several(s) || busy(s)) return;
      if (s.extraLit > 0) c.say("EXTRA BALL", "IS LIT AT THE PIER", 2200);
      else if (finalReady(s)) c.say("THE LAST HUNT", "GO TO THE PIER", 2500);
      else if (seasonReady(s)) c.say("REGATTA DAY", "GO TO THE PIER", 2500);
    },
  },
  holding: (c) => c.state.game !== null,
  launchLabel: (c) => (c.state.game ? "MIDDLE" : ""),
  music: (c) => {
    const s = c.state;
    if (!s.launched) return ["waiting", 0];
    if (s.game) return ["bait", 0];
    if (s.mode !== "none") return [s.mode, s.superOn ? 2 : s.jackpots.length <= 3 ? 1 : 0];
    if (s.up === "bait" || s.finale) return ["bait", 0];
    if (s.attack !== null) {
      return ["attack", s.attackHits * 2 >= ATTACKS[s.attack].need ? 1 : 0];
    }
    if (s.hunt !== null) return ["hunt", s.huntHits >= 2 ? 1 : 0];
    if (c.timeLeft("frenzy") > 0) return ["hunt", 1];
    const progress = s.goals.length + s.gear / 3 + s.attacksWon.length + s.hooks / 2;
    return ["main", progress >= 3 ? 2 : progress >= 1 ? 1 : 0];
  },
  picture: (c) => {
    const s = c.state;
    if (s.game) return drawHunt(s.game, c.time);
    if (s.show) {
      const { figure, title, line } = s.show;
      return figure === "points" ? drawPoints(title, line) : drawNews(figure, title, line, c.time);
    }
    if (s.up === "bait") return drawFin("SET A HOOK", c.timeLeft("finDown") / 25000, c.time);
    if (s.attack !== null) {
      const attack = ATTACKS[s.attack];
      if (s.finale) return drawFin("SAVE THE BEACH", c.timeLeft("attack") / 20000, c.time);
      const seconds = Math.ceil(c.timeLeft("attack") / 1000);
      return drawEvent(attack.figure, attack.name, s.attackHits, attack.need, seconds, c.time);
    }
    const bounty = s.hunt === null ? undefined : BOUNTIES[s.hunt];
    if (bounty) {
      const seconds = Math.ceil(c.timeLeft("hunt") / 1000);
      if (s.reel !== null) {
        const pulled = Math.floor((100 - s.reel) / 10);
        return drawEvent(bounty.figure, "REEL IT IN", pulled, 10, seconds, c.time);
      }
      return drawEvent(bounty.figure, bounty.name, s.huntHits, bounty.need, seconds, c.time);
    }
    return null;
  },
  status: (c) => {
    const s = c.state;
    if (!s.launched || s.skill) {
      return s.skill === "buoy"
        ? "SKILL: BEEHIVE 5M"
        : s.skill === "gate"
          ? "SKILL: GATE 10M"
          : "SKILL: SONAR 15M";
    }
    if (s.superOn) return "SUPER: HIT THE FIN";
    if (s.mode !== "none") return TITLES[s.mode];
    if (c.timeLeft("frenzy") > 0) return `FRENZY: ${s.frenzy} HITS`;
    if (finalReady(s)) return "LAST HUNT AT PIER";
    if (s.hurry) return `RAIN: ${s.hurry.toUpperCase()} ${short(hurryValue(c))}`;
    if (s.gameLit) return "HARPOON GAME: RADIO";
    if (s.sharkReady) return "MULTIBALL AT RAMPS";
    if (s.blood.length > 0) return "SHOOT THE LAMPS";
    if (s.catchLit) return "CATCH AT THE GATE";
    if (s.attacksLit) return "SHOOT ANY BEACH";
    return "HIT THE BAIT BUCKET";
  },
  lamps: (c) => {
    const s = c.state;
    const l: Lamps = {};
    const arrow = (shot: string, how: "on" | "blink" | "fast") => {
      l[`${shot}Arrow`] = how;
    };
    if (c.ballSaved) l["shootAgain"] = "blink";
    else if (c.extraBalls > 0) l["shootAgain"] = "on";
    if (s.saver) {
      l["outLLamp"] = "blink";
      l["outRLamp"] = "blink";
    }
    if (s.harpoonLit) {
      l["inLLamp"] = "blink";
      l["inRLamp"] = "blink";
    } else if (c.timeLeft("harpoon") > 0) {
      l["inLLamp"] = "on";
      l["inRLamp"] = "on";
    }
    for (const shot of SHOTS) {
      const lamp = `closed${shot[0]?.toUpperCase()}${shot.slice(1)}`;
      if (s.closed[shot] >= 3) l[lamp] = "on";
      else if (s.closed[shot] > 0) l[lamp] = "blink";
    }
    for (let i = 0; i < 3; i++) l[`blip${i + 1}Lamp`] = s.blips[i] ? "on" : "off";
    for (let i = 0; i < 2; i++) l[`tower${i + 1}Lamp`] = s.towers[i] ? "on" : "off";
    for (let i = 0; i < s.hooks; i++) l[`hook${i + 1}`] = "on";
    for (const i of s.bounties) if (i !== OLD_ONE) l[`bounty${i + 1}`] = "on";
    if (s.hunt === OLD_ONE) for (let i = 1; i <= OLD_ONE; i++) l[`bounty${i}`] = "fast";
    else if (s.hunt !== null) l[`bounty${s.hunt + 1}`] = "fast";
    for (const g of s.goals) l[`goal${g}`] = "on";
    for (let i = 0; i < s.gear; i++) l[`gear${i + 1}`] = "on";
    if (s.catchLit) l["catch"] = "blink";
    if (s.rings > 0) l["ringLamp"] = "blink";
    if (s.blood.length > 0) l["bloodLamp"] = "blink";
    if (s.extraLit > 0) l["extraLit"] = "blink";
    if (finalReady(s)) l["last"] = "fast";
    else if (seasonReady(s)) l["last"] = "blink";
    for (const lamp of ["radioLamp", "lookoutLamp", "wheelLamp"]) l[lamp] = "on";
    if (s.gameLit) l["radioLamp"] = "blink";
    if (s.attack !== null && !s.finale && !s.spotted) l["lookoutLamp"] = "blink";
    if (s.up !== "none") arrow("fin", "fast");
    if (several(s)) {
      for (const shot of s.jackpots) arrow(shot, "blink");
      return l;
    }
    if (s.skill === "blip") for (let i = 0; i < 3; i++) l[`blip${i + 1}Lamp`] = "fast";
    if (s.skill === "gate") l["catch"] = "fast";
    arrow("cage", s.attacksLit || busy(s) ? "on" : "blink");
    if (!s.sharkReady && s.up !== "bait" && s.blood.length === 0) arrow("bucket", "blink");
    arrow("channel", "on");
    if (s.blood.length > 0) for (const shot of s.blood) arrow(shot, "blink");
    else if (s.attack !== null) {
      for (const spot of attackSpots(s)) arrow(spot === "turn" ? "line" : spot, "blink");
    } else if (s.reel !== null) {
      arrow("line", "fast");
      arrow("cage", "blink");
    } else if (s.hunt !== null) for (const shot of s.huntAt) arrow(shot, "blink");
    else {
      for (const shot of SHOTS) arrow(shot, "on");
      if (s.attacksLit) for (const shot of openBeaches(s)) arrow(shot, "blink");
    }
    if (s.hurry) arrow(s.hurry, "fast");
    if (s.sharkReady) for (const shot of ["wave", "pier", "gangway"]) arrow(shot, "fast");
    if (s.extraLit > 0 || (!busy(s) && (finalReady(s) || seasonReady(s)))) arrow("pier", "fast");
    if (s.gear === GEAR.length && !s.gearSold) arrow("gangway", "fast");
    delete l["smallArrow"];
    return l;
  },
});
