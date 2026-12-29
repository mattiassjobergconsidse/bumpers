import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";
import { drawEvent, drawMole, drawNews, drawPoints, type FigureName } from "./pictures";

import { drawWhack, newWhack, type Whack, type WhackEvent, wait, whack } from "./whack";

/**
 * The rules, written from docs/tables/turnip-trouble.md. Rule names in the
 * comments (R-…) refer to that file.
 */
const M = 1_000_000;
/** The five flower beds. */
const SHOTS = ["loop", "slide", "swing", "hose", "plank"] as const;
type Shot = (typeof SHOTS)[number];
const NAMES: Record<Shot, string> = {
  loop: "ROUND THE POND",
  slide: "UP THE SLIDE",
  swing: "ON THE SWING",
  hose: "GARDEN HOSE",
  plank: "OVER THE PLANK",
};
type Spot = Shot | "small" | "turn";
interface Visit {
  name: string;
  task: string;
  figure: FigureName;
  ms: number;
  need: number;
}
/** What happens at each bed when a visitor comes. Then the mole pops up. */
const VISITS: Record<Shot, Visit> = {
  loop: { name: "NIGHT PATROL", task: "FOLLOW THE LAMP", figure: "snail", ms: 50000, need: 3 },
  slide: { name: "PICNIC", task: "THREE LEFT BEDS", figure: "worm", ms: 50000, need: 3 },
  swing: { name: "BEE SWARM", task: "HIT SMALL THINGS", figure: "bee", ms: 40000, need: 12 },
  hose: { name: "FLOOD", task: "SPIN THE REEL", figure: "can", ms: 45000, need: 16 },
  plank: { name: "WHEELBARROW", task: "PLANK THEN LOOP", figure: "turnip", ms: 50000, need: 4 },
};
const PESTS: readonly { name: string; figure: FigureName; need: number; ms: number }[] = [
  { name: "THE SNAIL", figure: "snail", need: 3, ms: 60000 },
  { name: "THE RABBIT", figure: "rabbit", need: 4, ms: 60000 },
  { name: "THE MAGPIE", figure: "magpie", need: 5, ms: 65000 },
  { name: "THE GOAT", figure: "goat", need: 6, ms: 70000 },
  // Only comes when the other four are gone, or when all the tools are sold.
  { name: "GRANDPA MOLE", figure: "mole", need: 7, ms: 80000 },
];
const GRANDPA = 4;
/** What each tool does until all six are sold. */
const HELPS = [
  "LONGER VISITS",
  "MOLE IS SLOWER",
  "DIGS TWO WORMS",
  "BLOOMS FASTER",
  "ONE HIT FOR RAKE",
  "RICHER HARVEST",
] as const;
/** R-PATHS: shots in this order score once each. */
const PATHS: readonly { name: string; shots: readonly Shot[] }[] = [
  { name: "SHORT CUT", shots: ["slide", "plank"] },
  { name: "SUNDAY WALK", shots: ["loop", "swing", "plank"] },
  { name: "BACK AND FORTH", shots: ["plank", "swing"] },
  { name: "GRAND TOUR", shots: ["swing", "loop", "slide"] },
];
const RAIN_MS = 20000;
const GEAR = ["BOOTS", "HAT", "SPADE", "WATERING CAN", "GLOVES", "BASKET"] as const;
const GOALS = ["Visits", "Mole", "Pests", "Fair", "Gear"] as const;
type Goal = (typeof GOALS)[number];
type Mode = "none" | "mole" | "market" | "fair" | "prize";
const TITLES: Record<Exclude<Mode, "none">, string> = {
  mole: "MOLE MULTIBALL",
  market: "NIGHT MARKET",
  fair: "SUMMER FAIR",
  prize: "PRIZE DAY",
};

interface State {
  mode: Mode;
  /** Shots that still give a jackpot. */
  jackpots: Shot[];
  value: number;
  superOn: boolean;
  /** Hits on the scarecrow towards visitors; the beds that wait for one. */
  scares: number;
  visitsLit: boolean;
  visit: Shot | null;
  visitHits: number;
  roam: Shot;
  toured: Shot[];
  visitsWon: Shot[];
  /** The visit is done but for the mole. */
  finale: boolean;
  /** Worms: beds where some lie, and how many have been dug up. */
  worms: Shot[];
  dug: number;
  /** Why the mole is up right now. */
  up: "none" | "bait" | "quick" | "visit" | "super";
  bells: number;
  level: number;
  /** The bells are on: the ramps start the multiball. */
  moleReady: boolean;
  beds: boolean[];
  harvestLit: boolean;
  harvests: number;
  /** How much the shears multiply, and whether they wait in the inlanes. */
  sharp: number;
  shearsLit: boolean;
  hunt: number | null;
  huntHits: number;
  huntAt: Shot[];
  /** How much strength the pest has left when it is on the hook, or null. */
  reel: number | null;
  /** The bed that rains money after its third shot. */
  rain: Shot | null;
  rainTop: number;
  trail: Shot[];
  paths: number[];
  /** The perch has helped with this visit. */
  spotted: boolean;
  gameLit: boolean;
  game: Whack | null;
  pests: number[];
  planks: number;
  turns: number;
  gnomes: boolean[];
  gnomeSets: number;
  frenzy: number;
  bloom: Record<Shot, number>;
  fairDone: boolean;
  quicks: number;
  gear: number;
  gearSold: boolean;
  wheel: number;
  nests: number;
  rakes: number;
  saver: boolean;
  hive: number;
  goals: Goal[];
  extraLit: number;
  extraGiven: string[];
  combo: number;
  comboBest: number;
  lastShot: Shot | null;
  bonusX: number;
  shotsMade: number;
  launched: boolean;
  skill: "hive" | "gate" | "bed" | null;
  show: { figure: FigureName | "points"; title: string; line: string } | null;
}
type C = Ctx<State>;
const has = (s: State, tool: number) => s.gear > tool && !s.gearSold;
const several = (s: State) => s.mode !== "none";
const busy = (s: State) => s.visit !== null || s.hunt !== null;
const needBells = (s: State) => Math.min(3, s.level + 1);
const finalReady = (s: State) => GOALS.every((g) => s.goals.includes(g));
const allBloom = (s: State) => SHOTS.every((x) => s.bloom[x] >= 3);
const fairReady = (s: State) => allBloom(s) && !s.fairDone;

/** Points, times the shears while they are sharp. */
const pay = (c: C, points: number) =>
  c.score(points * (c.timeLeft("shears") > 0 ? c.state.sharp : 1));
function show(c: C, figure: FigureName | "points", title: string, line: string): void {
  c.state.show = { figure, title, line };
  c.after("show", 2300);
}
function settle(c: C): void {
  const s = c.state;
  for (const side of ["shieldL", "shieldR"]) c.coil(side, s.saver ? "enable" : "disable");
  c.coil("mole", s.up === "none" ? "lower" : "raise");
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
/** R-GEAR: six things a gardener needs. */
function giveGear(c: C): void {
  const s = c.state;
  if (s.gear >= GEAR.length) return;
  const name = GEAR[s.gear++] as string;
  c.score(M);
  const help = HELPS[s.gear - 1] ?? "";
  show(c, "can", name, s.gear === GEAR.length ? "SELL AT PLANK" : help);
  c.sound("award");
}

// ------------------------------------------------------------------ the mole

/** R-MOLE: it looks out for a while. */
function moleUp(c: C, why: Exclude<State["up"], "none">, ms: number): void {
  const s = c.state;
  s.up = why;
  if (ms > 0) c.after("moleDown", has(s, 1) ? ms * 1.4 : ms);
  else c.cancel("moleDown");
  settle(c);
  c.sound("alarm");
}
function moleDown(c: C): void {
  const s = c.state;
  const was = s.up;
  s.up = "none";
  c.cancel("moleDown");
  settle(c);
  if (was === "quick") s.quicks = 0;
}
function mole(c: C): void {
  const s = c.state;
  const why = s.up;
  s.up = "none";
  c.cancel("moleDown");
  settle(c);
  c.sound("explosion");
  if (why === "visit") {
    winVisit(c);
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
  s.bells++;
  pay(c, 2 * M);
  if (s.bells >= needBells(s)) {
    s.moleReady = true;
    show(c, "mole", "BELL ON ITS TAIL", "RAMPS ARE LIT");
  } else show(c, "mole", "BELL ON ITS TAIL", `${s.bells} OF ${needBells(s)}`);
  c.sound("lock");
}
/** R-WORMS: the bucket spreads worms over the beds; dig them up to lure the mole. */
function bucket(c: C): void {
  const s = c.state;
  pay(c, 500_000);
  c.sound("target");
  if (s.skill) skillShot(c, 8 * M);
  if (s.mode === "mole" && c.timeLeft("added") <= 0 && c.ballsInPlay < 3) {
    // Once in each multiball the bucket gives a ball back.
    c.after("added", 600_000);
    c.addBalls(1);
    c.ballSave(8000);
    c.say("ONE MORE BALL");
    return;
  }
  if (several(s) || s.moleReady || s.up === "bait") return;
  if (s.worms.length > 0) {
    dig(c, s.worms[0] as Shot);
    return;
  }
  s.worms = [...SHOTS];
  show(c, "worm", "WORMS EVERYWHERE", "DIG THEM UP");
  c.sound("award");
}
function dig(c: C, shot: Shot): boolean {
  const s = c.state;
  if (!s.worms.includes(shot)) return false;
  s.worms = s.worms.filter((x) => x !== shot);
  s.dug += has(s, 2) ? 2 : 1;
  pay(c, M);
  if (s.dug < 3 + s.level) {
    c.say("WORMS", `${3 + s.level - s.dug} MORE LURE IT`, 1500);
    c.sound("saucerHit");
    return true;
  }
  s.dug = 0;
  s.worms = [];
  moleUp(c, "bait", 25000);
  show(c, "mole", "THERE IT IS", "HIT THE MOLE");
  return true;
}

// ------------------------------------------------------------------ multiballs

function startMode(c: C, mode: Exclude<Mode, "none">, more: number, value: number): void {
  const s = c.state;
  endVisit(c);
  endHunt(c);
  s.mode = mode;
  s.jackpots = [...SHOTS];
  s.superOn = false;
  s.rain = null;
  s.value = value;
  s.up = "none";
  c.cancel("added");
  settle(c);
  c.addBalls(more);
  c.ballSave(mode === "prize" ? 25000 : 15000);
  const figure = mode === "mole" ? "mole" : mode === "fair" ? "flower" : "turnip";
  show(c, figure, TITLES[mode], mode === "prize" ? "SHOW THE TURNIP" : "MULTIBALL");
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
  // Three of the five bring the mole out for the super jackpot.
  if (s.jackpots.length > 2) return true;
  s.jackpots = [];
  s.superOn = true;
  moleUp(c, "super", 0);
  c.say("SUPER JACKPOT", "HIT THE MOLE", 2500);
  return true;
}
function superJackpot(c: C): void {
  const s = c.state;
  s.superOn = false;
  show(c, "points", "SUPER JACKPOT", short(pay(c, s.value * 2)));
  c.sound("super");
  s.value += M;
  s.jackpots = [...SHOTS];
  if (s.mode === "mole") goal(c, "Mole");
  if (s.mode === "fair") goal(c, "Fair");
  if (s.mode !== "prize") return;
  // The turnip won: a new year in the garden.
  c.score(100 * M);
  lightExtra(c, `prize${s.goals.length}`);
  s.goals = [];
  s.visitsWon = [];
  s.toured = [];
  s.pests = [];
  s.gear = 0;
  s.gearSold = false;
  s.fairDone = false;
  s.bloom = { loop: 0, slide: 0, swing: 0, hose: 0, plank: 0 };
}

// ------------------------------------------------------------------ visitors

/** R-VISIT: three hits on the scarecrow open the garden for visitors. */
function scare(c: C): void {
  const s = c.state;
  pay(c, 400_000);
  c.sound("target");
  if (s.skill) skillShot(c, 8 * M);
  if (pull(c, 25)) return;
  if (s.visit !== null) {
    c.after("visit", Math.min(60000, c.timeLeft("visit") + 5000));
    c.say("SCARECROW", "5 MORE SECONDS", 1200);
    return;
  }
  if (several(s) || s.visitsLit) return;
  s.scares++;
  if (s.scares < 3) {
    c.say("SCARECROW", `${3 - s.scares} MORE FOR A VISIT`, 1500);
    return;
  }
  s.scares = 0;
  s.visitsLit = true;
  show(c, "flower", "VISITORS COME", "ANY FLOWER BED");
  c.sound("award");
}
/** Beds that have not been visited yet, or all of them. */
const openBeds = (s: State): readonly Shot[] => {
  const left = SHOTS.filter((x) => !s.toured.includes(x));
  return left.length > 0 ? left : SHOTS;
};
function startVisit(c: C, shot: Shot): void {
  const s = c.state;
  const visit = VISITS[shot];
  s.visitsLit = false;
  s.visit = shot;
  s.visitHits = 0;
  s.finale = false;
  s.spotted = false;
  s.roam = "slide";
  if (!s.toured.includes(shot)) s.toured.push(shot);
  c.after("visit", visit.ms + (has(s, 0) ? 10000 : 0));
  show(c, visit.figure, visit.name, visit.task);
  c.sound("wave");
}
function endVisit(c: C): void {
  const s = c.state;
  if (s.up === "visit") s.up = "none";
  s.visit = null;
  s.finale = false;
  c.cancel("visit");
  settle(c);
}
function visitSpots(s: State): readonly Spot[] {
  if (s.visit === null || s.finale) return [];
  if (s.visit === "loop") return [s.roam];
  if (s.visit === "slide")
    return (["loop", "slide", "swing"] as const).filter((_, i) => i >= s.visitHits);
  if (s.visit === "swing") return ["small"];
  if (s.visit === "hose") return ["turn"];
  return [s.visitHits % 2 === 0 ? "plank" : "loop"];
}
function onVisit(c: C, spot: Spot): boolean {
  const s = c.state;
  if (s.visit === null || !visitSpots(s).includes(spot)) return false;
  const visit = VISITS[s.visit];
  s.visitHits++;
  const value = pay(c, spot === "small" || spot === "turn" ? 200_000 : 2 * M);
  if (s.visitHits >= visit.need) {
    s.finale = true;
    c.after("visit", Math.max(20000, c.timeLeft("visit")));
    moleUp(c, "visit", 0);
    show(c, "mole", "THE MOLE DID IT", "HIT THE MOLE");
    return true;
  }
  if (s.visit === "loop") {
    const next = SHOTS.filter((x) => x !== s.roam);
    s.roam = next[Math.floor(c.random() * next.length)] ?? "swing";
  }
  if (spot === "small" || spot === "turn") return true;
  c.say(visit.name, short(value), 1400);
  c.sound("saucerHit");
  return true;
}
function winVisit(c: C): void {
  const s = c.state;
  const shot = s.visit;
  if (shot === null) return;
  if (!s.visitsWon.includes(shot)) s.visitsWon.push(shot);
  const { figure } = VISITS[shot];
  endVisit(c);
  s.sharp = Math.min(5, s.sharp + 1);
  c.say("SHARPER SHEARS", `NOW ${s.sharp}X`, 5000);
  show(c, "points", figure === "bee" ? "BEES ARE HOME" : "THE BED IS SAVED", short(pay(c, 12 * M)));
  c.sound("super");
  if (s.visitsWon.length >= 3) goal(c, "Visits");
}

// ------------------------------------------------------------------ pests

/** R-PESTS: two trips over the plank or 30 turns of the reel start a hunt. */
function startHunt(c: C): void {
  const s = c.state;
  const n = PESTS.findIndex((_, i) => i !== GRANDPA && !s.pests.includes(i));
  const old = (s.gearSold || n < 0) && !s.pests.includes(GRANDPA);
  s.hunt = old ? GRANDPA : n < 0 ? Math.floor(c.random() * GRANDPA) : n;
  s.reel = null;
  s.huntHits = 0;
  s.huntAt = tracks(c);
  const pest = PESTS[s.hunt];
  if (!pest) return;
  c.after("hunt", pest.ms);
  show(c, pest.figure, pest.name, "FOLLOW THE TRACKS");
  c.sound("wave");
}
/** Two beds with fresh tracks. */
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
  const pest = s.hunt === null ? undefined : PESTS[s.hunt];
  if (s.reel !== null) return pull(c, 12);
  if (s.hunt === null || !pest || !s.huntAt.includes(shot)) return false;
  s.huntHits++;
  const value = pay(c, 3 * M);
  if (s.huntHits < pest.need) {
    s.huntAt = tracks(c);
    c.say(pest.name, short(value), 1400);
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
  show(c, pest.figure, "GOT IT BY THE TAIL", "SPIN THE HOSE");
  c.sound("multiball");
  return true;
}
/** The hose, the scarecrow and every shot pull the pest out of the garden. */
function pull(c: C, strength: number): boolean {
  const s = c.state;
  const pest = s.hunt === null ? undefined : PESTS[s.hunt];
  if (s.hunt === null || s.reel === null || !pest) return false;
  s.reel = Math.max(0, s.reel - (s.hunt === GRANDPA ? strength * 0.6 : strength));
  pay(c, strength * 40_000);
  if (s.reel > 0) return true;
  const n = s.hunt;
  const prize = n === GRANDPA ? 60 : 8 + 4 * n;
  if (!s.pests.includes(n)) s.pests.push(n);
  endHunt(c);
  giveGear(c);
  show(c, "points", `${pest.name} IS OUT`, short(pay(c, prize * M)));
  c.sound("super");
  if (s.pests.length >= 2) goal(c, "Pests");
  return true;
}

// ------------------------------------------------------------------ smaller things

/** R-BEDS: three vegetable beds light the harvest and sharpen the shears. */
function bed(c: C, i: number): void {
  const s = c.state;
  pay(c, 200_000);
  c.sound("target");
  small(c);
  if (s.skill === "bed") skillShot(c, 15 * M);
  s.beds[i] = true;
  if (!s.beds.every(Boolean)) return;
  s.beds = [false, false, false];
  s.shearsLit = true;
  s.harvestLit = true;
  show(c, "turnip", "HARVEST TIME", "GO TO THE GATE");
  c.sound("award");
}
function gate(c: C): void {
  const s = c.state;
  pay(c, 250_000);
  c.sound("lane");
  if (s.skill === "gate") skillShot(c, 10 * M);
  if (!s.harvestLit) return;
  s.harvestLit = false;
  if (has(s, 5)) pay(c, 5 * M);
  const awards: (() => [FigureName, string, string])[] = [
    () => {
      c.after("honey", 30000);
      return ["bee", "HONEY RUSH", "HIVE GIVES 500K"];
    },
    () => ["turnip", "BIG TURNIP", short(pay(c, 10 * M))],
    () => {
      s.saver = true;
      settle(c);
      return ["can", "RAKES ARE OUT", "LANES ARE SAFE"];
    },
    () => {
      if (several(s)) return ["turnip", "BIG TURNIP", short(pay(c, 10 * M))];
      startMode(c, "market", 1, 3 * M);
      return ["turnip", "NIGHT MARKET", "TWO BALLS"];
    },
    () => {
      giveGear(c);
      return ["can", "IN THE SHED", "ONE MORE TOOL"];
    },
    () => {
      s.gameLit = true;
      return ["mole", "MOLE GAME", "AT THE NEST"];
    },
  ];
  const [figure, title, line] = awards[s.harvests++ % awards.length]?.() ?? ["turnip", "", ""];
  show(c, figure, title, line);
  c.sound("award");
}
/** R-GNOMES: pairs of gnomes start a frenzy where every switch counts. */
function gnome(c: C, i: number): void {
  const s = c.state;
  pay(c, 400_000);
  c.sound("target");
  small(c);
  s.gnomes[i] = true;
  if (!s.gnomes.every(Boolean)) return;
  s.gnomes = [false, false];
  s.gnomeSets++;
  if (s.gnomeSets < 2) {
    c.say("GNOMES AWAKE", "ONE MORE FOR A FRENZY", 1800);
    return;
  }
  s.gnomeSets = 0;
  s.frenzy = 0;
  c.after("frenzy", 25000);
  show(c, "flower", "GNOME FRENZY", "HIT EVERYTHING");
  c.sound("wave");
}
/** Everything small: targets, hive and slingshots. */
function small(c: C): void {
  const s = c.state;
  if (c.timeLeft("frenzy") > 0) {
    s.frenzy++;
    c.score(150_000);
  }
  onVisit(c, "small");
}
/** R-CARROT: the long lane on the left makes the mole look out at once. */
function carrot(c: C): void {
  const s = c.state;
  pay(c, 400_000);
  c.sound("lane");
  if (s.up !== "none" || s.superOn) return;
  moleUp(c, "quick", 7000);
  c.say("CARROTS", `MOLE GIVES ${short(2 * M * (s.quicks + 1))}`, 1800);
}
function hose(c: C): void {
  const s = c.state;
  pay(c, 30_000);
  c.sound("spinner");
  onVisit(c, "turn");
  pull(c, 5);
  s.turns++;
  if (s.turns < 30 || busy(s) || several(s)) return;
  s.turns = 0;
  startHunt(c);
}
function hive(c: C): void {
  const s = c.state;
  if (s.skill === "hive") skillShot(c, 5 * M);
  pay(c, c.timeLeft("honey") > 0 ? 500_000 : 100_000);
  c.sound("bumper");
  small(c);
  if (++s.hive % 25 === 0) c.say("HONEY JAR", short(pay(c, 5 * M)));
}
/** R-RAKE: two hits put rakes over the side lanes. */
function rake(c: C): void {
  const s = c.state;
  pay(c, 300_000);
  c.sound("target");
  small(c);
  if (s.saver) return;
  s.rakes++;
  if (s.rakes < 3 && !has(s, 4)) {
    c.say("RAKE", `${3 - s.rakes} MORE`);
    return;
  }
  s.rakes = 0;
  s.saver = true;
  settle(c);
  show(c, "can", "RAKES ARE OUT", "LANES ARE SAFE");
  c.sound("award");
}
const shield = (side: "L" | "R") => (c: C) => {
  c.after(`shieldOut${side}`, 500);
  c.say("OUCH THE RAKE", "BACK IN PLAY", 2500);
  c.sound("save");
  if (!c.ballSaved) c.state.saver = false;
};
const shieldOut = (side: "L" | "R") => (c: C) => {
  c.coil(`shield${side}`, "fire");
  settle(c);
};
/** R-TREE: the wheel, the birds' nest and the perch in the tree house. */
function wheel(c: C): void {
  const s = c.state;
  pay(c, 50_000);
  c.sound("spinner");
  if (++s.wheel % 40 !== 0) return;
  const kind = (s.wheel / 40 - 1) % 4;
  c.sound("award");
  if (kind === 1) {
    s.shearsLit = true;
    c.say("SPINNING WHEEL", "SHEARS ARE LIT");
  } else if (kind === 2) giveGear(c);
  else if (kind === 3) c.say("SPINNING WHEEL", short(pay(c, 10 * M)));
  else {
    s.bonusX++;
    c.say("SPINNING WHEEL", `BONUS ${s.bonusX}X`);
  }
}
function nest(c: C): void {
  const s = c.state;
  c.after("nestOut", 900);
  s.nests++;
  if (s.gameLit && c.ballsInPlay === 1 && !busy(s)) {
    startGame(c);
    return;
  }
  if (s.nests % 3 === 1 && s.gear < GEAR.length) {
    giveGear(c);
    return;
  }
  show(c, "magpie", "BIRDS NEST", short(pay(c, 5 * M)));
  c.sound("award");
}
/** The perch sees everything: it makes one step of a visit, once. */
function perch(c: C): void {
  const s = c.state;
  pay(c, 500_000);
  c.sound("target");
  small(c);
  const [spot] = visitSpots(s);
  if (!spot || s.spotted) return;
  s.spotted = true;
  for (let i = 0; i < (spot === "small" || spot === "turn" ? 4 : 1); i++) onVisit(c, spot);
  if (!s.finale) c.say("A BIRD HELPS", "ONE STEP DONE", 1500);
}
// ------------------------------------------------------------------ the mole game (R-GAME)

function startGame(c: C): void {
  const s = c.state;
  s.gameLit = false;
  s.game = newWhack(c.time, c.random());
  c.cancel("nestOut");
  c.flippers(false);
  c.after("whack", 50);
  c.say("MOLE GAME", "LEFT  LAUNCH  RIGHT", 1200);
  c.sound("wave");
}
function press(c: C, hole: number): void {
  if (c.state.game) played(c, whack(c.state.game, hole, c.time, c.random()));
}
function played(c: C, what: WhackEvent): void {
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
  c.cancel("whack");
  c.flippers(true);
  c.after("nestOut", 1000);
  if (what === "won") {
    show(c, "points", "MOLE HAS HAD ENOUGH", short(pay(c, 25 * M)));
    c.sound("super");
    lightExtra(c, "game");
  } else c.say("MOLE GAME OVER", `${hits} HITS`, 2500);
}

function lane(c: C, inlane: boolean): void {
  const s = c.state;
  pay(c, 100_000);
  c.sound("lane");
  if (!inlane || !s.shearsLit) return;
  s.shearsLit = false;
  c.after("shears", 15000);
  show(c, "flower", "SHARP SHEARS", `ALL SCORES ${s.sharp}X`);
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
/** R-PATHS: four walks through the garden. */
function walk(c: C, shot: Shot): void {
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
  c.say(PATHS[i]?.name ?? "", `${short(pay(c, 5 * M))} WALK ${s.paths.length} OF 4`, 2500);
  c.sound("super");
  if (s.paths.length === PATHS.length) lightExtra(c, "paths");
}
/** R-RAIN: a bed in full bloom is worth a lot, for a while. */
const rainValue = (c: C): number =>
  Math.max(4, Math.round((c.state.rainTop * c.timeLeft("rain")) / RAIN_MS)) * M;
function takeRain(c: C, shot: Shot): boolean {
  const s = c.state;
  if (s.rain !== shot || c.timeLeft("rain") <= 0) return false;
  const value = pay(c, rainValue(c));
  s.rain = null;
  c.cancel("rain");
  show(c, "flower", "FLOWER RAIN", short(value));
  c.sound("jackpot");
  return true;
}
function shotMade(c: C, shot: Shot): void {
  countShot(c, shot);
  if (!several(c.state)) walk(c, shot);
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
  // R-BLOOM: every bed blooms after three shots.
  const young = s.bloom[shot] < 3;
  if (!young && takeRain(c, shot)) return;
  if (young) s.bloom[shot] = Math.min(3, s.bloom[shot] + (has(s, 3) ? 2 : 1));
  if (young && s.bloom[shot] === 3) {
    pay(c, 3 * M);
    if (!several(s)) {
      s.rain = shot;
      s.rainTop = 12 + 3 * SHOTS.filter((x) => s.bloom[x] >= 3).length;
      c.after("rain", RAIN_MS);
    }
    c.say("IN FULL BLOOM", several(s) ? NAMES[shot] : "SHOOT IT AGAIN", 1800);
  }
  if (jackpot(c, shot) || several(s)) return;
  if (specials(c, shot)) return;
  if (dig(c, shot) || onVisit(c, shot) || onHunt(c, shot)) return;
  if (s.visitsLit && !busy(s) && openBeds(s).includes(shot)) {
    startVisit(c, shot);
    return;
  }
  if (shot === "plank" && !busy(s) && ++s.planks >= 2) {
    s.planks = 0;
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
  if (shot === "swing") {
    if (s.extraLit > 0) {
      s.extraLit--;
      c.extraBall();
      show(c, "points", "EXTRA BALL", "+1");
      c.sound("knocker");
      return true;
    }
    if (busy(s)) return false;
    if (finalReady(s)) {
      startMode(c, "prize", 3, 20 * M);
      return true;
    }
    if (fairReady(s)) {
      s.fairDone = true;
      startMode(c, "fair", 2, 7 * M);
      return true;
    }
  }
  if (shot === "plank" && s.gear === GEAR.length && !s.gearSold) {
    s.gearSold = true;
    goal(c, "Gear");
    show(c, "points", "BEST GARDENER", short(pay(c, 25 * M)));
    c.sound("super");
    return true;
  }
  if (!s.moleReady || !["slide", "swing", "plank"].includes(shot)) return false;
  s.moleReady = false;
  s.bells = 0;
  s.level++;
  startMode(c, "mole", 2, (2 + 2 * s.level) * M);
  return true;
}
function mostBloom(s: State): number {
  return SHOTS.reduce((n, x) => n + Math.min(3, s.bloom[x]), 0);
}

export default defineRules<State>({
  ballSaveMs: 25_000,
  initial: () => ({
    mode: "none",
    jackpots: [],
    value: 0,
    superOn: false,
    scares: 0,
    visitsLit: true,
    visit: null,
    visitHits: 0,
    roam: "slide",
    toured: [],
    visitsWon: [],
    finale: false,
    worms: [],
    dug: 0,
    up: "none",
    bells: 0,
    level: 0,
    moleReady: false,
    beds: [false, false, false],
    harvestLit: false,
    harvests: 0,
    sharp: 2,
    shearsLit: false,
    hunt: null,
    huntHits: 0,
    huntAt: [],
    reel: null,
    rain: null,
    rainTop: 0,
    trail: [],
    paths: [],
    spotted: false,
    gameLit: false,
    game: null,
    pests: [],
    planks: 0,
    turns: 0,
    gnomes: [false, false],
    gnomeSets: 0,
    frenzy: 0,
    bloom: { loop: 0, slide: 0, swing: 0, hose: 0, plank: 0 },
    fairDone: false,
    quicks: 0,
    gear: 0,
    gearSold: false,
    wheel: 0,
    nests: 0,
    rakes: 0,
    saver: false,
    hive: 0,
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
    // A visit that was cut short can be tried again at once.
    if (s.visit !== null) {
      s.toured = s.toured.filter((x) => x !== s.visit);
      s.visitsLit = true;
    }
    endVisit(c);
    endHunt(c);
    s.up = "none";
    s.rain = null;
    if (s.game) s.gameLit = true;
    s.game = null;
    s.combo = 0;
    s.launched = false;
    s.show = null;
    s.skill = (["hive", "gate", "bed"] as const)[Math.floor(c.random() * 3)] ?? "hive";
    settle(c);
  },
  onMultiballEnd: (c) => {
    if (several(c.state)) endMode(c);
  },
  bonus: (c) => {
    const s = c.state;
    const total =
      (s.shotsMade * 300_000 + s.visitsWon.length * 4 * M + mostBloom(s) * 400_000) * s.bonusX;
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
    "switch:slideMade": (c) => shotMade(c, "slide"),
    "switch:swingMade": (c) => shotMade(c, "swing"),
    "switch:plankMade": (c) => shotMade(c, "plank"),
    "switch:hose": (c) => {
      if (c.timeLeft("hoseDone") <= 0) shotMade(c, "hose");
      c.after("hoseDone", 2500);
      hose(c);
    },
    "switch:bucket": bucket,
    "switch:scare": scare,
    "switch:mole": mole,
    "switch:carrot": carrot,
    "switch:bed1": (c) => bed(c, 0),
    "switch:bed2": (c) => bed(c, 1),
    "switch:bed3": (c) => bed(c, 2),
    "switch:gnome1": (c) => gnome(c, 0),
    "switch:gnome2": (c) => gnome(c, 1),
    "switch:hive": hive,
    "switch:gate": gate,
    "switch:rake": rake,
    "switch:wheel": wheel,
    "switch:nest": nest,
    "switch:perch": perch,
    "input:left": (c) => press(c, 0),
    "input:launch": (c) => press(c, 1),
    "input:right": (c) => press(c, 2),
    "timer:whack": (c) => {
      if (!c.state.game) return;
      c.after("whack", 50);
      played(c, wait(c.state.game, c.time, c.random()));
    },
    "timer:rain": (c) => {
      c.state.rain = null;
    },
    "switch:shieldL": shield("L"),
    "switch:shieldR": shield("R"),
    "timer:shieldOutL": shieldOut("L"),
    "timer:shieldOutR": shieldOut("R"),
    "timer:nestOut": (c) => c.coil("nest", "fire"),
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
    "timer:moleDown": (c) => {
      const s = c.state;
      const was = s.up;
      moleDown(c);
      if (was !== "bait") return;
      s.worms = [...SHOTS];
      s.dug = 2 + s.level;
      c.say("IT GOT AWAY", "ONE WORM BRINGS IT", 2000);
    },
    "timer:visit": (c) => {
      endVisit(c);
      c.say("THE VISIT IS OVER", "ASK THE SCARECROW", 2200);
      c.sound("drain");
    },
    "timer:hunt": (c) => {
      endHunt(c);
      c.say("IT RAN AWAY", "", 2000);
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
      if (s.extraLit > 0) c.say("EXTRA BALL", "IS LIT AT THE SWING", 2200);
      else if (finalReady(s)) c.say("PRIZE DAY", "GO TO THE SWING", 2500);
      else if (fairReady(s)) c.say("SUMMER FAIR", "GO TO THE SWING", 2500);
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
    if (s.visit !== null) {
      return ["visit", s.visitHits * 2 >= VISITS[s.visit].need ? 1 : 0];
    }
    if (s.hunt !== null) return ["hunt", s.huntHits >= 2 ? 1 : 0];
    if (c.timeLeft("frenzy") > 0) return ["hunt", 1];
    const progress = s.goals.length + s.gear / 3 + s.visitsWon.length + s.bells / 2;
    return ["main", progress >= 3 ? 2 : progress >= 1 ? 1 : 0];
  },
  picture: (c) => {
    const s = c.state;
    if (s.game) return drawWhack(s.game, c.time);
    if (s.show) {
      const { figure, title, line } = s.show;
      return figure === "points" ? drawPoints(title, line) : drawNews(figure, title, line, c.time);
    }
    if (s.up === "bait") return drawMole("TIE A BELL ON", c.timeLeft("moleDown") / 25000, c.time);
    if (s.visit !== null) {
      const visit = VISITS[s.visit];
      if (s.finale) return drawMole("SAVE THE BED", c.timeLeft("visit") / 20000, c.time);
      const seconds = Math.ceil(c.timeLeft("visit") / 1000);
      return drawEvent(visit.figure, visit.name, s.visitHits, visit.need, seconds, c.time);
    }
    const pest = s.hunt === null ? undefined : PESTS[s.hunt];
    if (pest) {
      const seconds = Math.ceil(c.timeLeft("hunt") / 1000);
      if (s.reel !== null) {
        const pulled = Math.floor((100 - s.reel) / 10);
        return drawEvent(pest.figure, "PULL IT OUT", pulled, 10, seconds, c.time);
      }
      return drawEvent(pest.figure, pest.name, s.huntHits, pest.need, seconds, c.time);
    }
    return null;
  },
  status: (c) => {
    const s = c.state;
    if (!s.launched || s.skill) {
      return s.skill === "hive"
        ? "SKILL: BEEHIVE 5M"
        : s.skill === "gate"
          ? "SKILL: GATE 10M"
          : "SKILL: RED BEDS 15M";
    }
    if (s.superOn) return "SUPER: HIT THE MOLE";
    if (s.mode !== "none") return TITLES[s.mode];
    if (c.timeLeft("frenzy") > 0) return `FRENZY: ${s.frenzy} HITS`;
    if (finalReady(s)) return "PRIZE DAY AT SWING";
    if (s.rain) return `RAIN: ${s.rain.toUpperCase()} ${short(rainValue(c))}`;
    if (s.gameLit) return "MOLE GAME AT THE NEST";
    if (s.moleReady) return "MULTIBALL AT RAMPS";
    if (s.worms.length > 0) return "DIG UP THE WORMS";
    if (s.harvestLit) return "HARVEST AT THE GATE";
    if (s.visitsLit) return "VISIT ANY FLOWER BED";
    return "HIT THE WORM BUCKET";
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
    if (s.shearsLit) {
      l["inLLamp"] = "blink";
      l["inRLamp"] = "blink";
    } else if (c.timeLeft("shears") > 0) {
      l["inLLamp"] = "on";
      l["inRLamp"] = "on";
    }
    for (const shot of SHOTS) {
      const lamp = `bloom${shot[0]?.toUpperCase()}${shot.slice(1)}`;
      if (s.bloom[shot] >= 3) l[lamp] = "on";
      else if (s.bloom[shot] > 0) l[lamp] = "blink";
    }
    for (let i = 0; i < 3; i++) l[`bed${i + 1}Lamp`] = s.beds[i] ? "on" : "off";
    for (let i = 0; i < 2; i++) l[`gnome${i + 1}Lamp`] = s.gnomes[i] ? "on" : "off";
    for (let i = 0; i < s.bells; i++) l[`bell${i + 1}`] = "on";
    for (const i of s.pests) if (i !== GRANDPA) l[`pest${i + 1}`] = "on";
    if (s.hunt === GRANDPA) for (let i = 1; i <= GRANDPA; i++) l[`pest${i}`] = "fast";
    else if (s.hunt !== null) l[`pest${s.hunt + 1}`] = "fast";
    for (const g of s.goals) l[`goal${g}`] = "on";
    for (let i = 0; i < s.gear; i++) l[`gear${i + 1}`] = "on";
    if (s.harvestLit) l["harvest"] = "blink";
    if (s.rakes > 0) l["rakeLamp"] = "blink";
    if (s.worms.length > 0) l["wormLamp"] = "blink";
    if (s.extraLit > 0) l["extraLit"] = "blink";
    if (finalReady(s)) l["prize"] = "fast";
    else if (fairReady(s)) l["prize"] = "blink";
    for (const lamp of ["nestLamp", "perchLamp", "wheelLamp"]) l[lamp] = "on";
    if (s.gameLit) l["nestLamp"] = "blink";
    if (s.visit !== null && !s.finale && !s.spotted) l["perchLamp"] = "blink";
    if (s.up !== "none") arrow("mole", "fast");
    if (several(s)) {
      for (const shot of s.jackpots) arrow(shot, "blink");
      return l;
    }
    if (s.skill === "bed") for (let i = 0; i < 3; i++) l[`bed${i + 1}Lamp`] = "fast";
    if (s.skill === "gate") l["harvest"] = "fast";
    arrow("scare", s.visitsLit || busy(s) ? "on" : "blink");
    if (!s.moleReady && s.up !== "bait" && s.worms.length === 0) arrow("bucket", "blink");
    arrow("carrot", "on");
    if (s.worms.length > 0) for (const shot of s.worms) arrow(shot, "blink");
    else if (s.visit !== null) {
      for (const spot of visitSpots(s)) arrow(spot === "turn" ? "hose" : spot, "blink");
    } else if (s.reel !== null) {
      arrow("hose", "fast");
      arrow("scare", "blink");
    } else if (s.hunt !== null) for (const shot of s.huntAt) arrow(shot, "blink");
    else {
      for (const shot of SHOTS) arrow(shot, "on");
      if (s.visitsLit) for (const shot of openBeds(s)) arrow(shot, "blink");
    }
    if (s.rain) arrow(s.rain, "fast");
    if (s.moleReady) for (const shot of ["slide", "swing", "plank"]) arrow(shot, "fast");
    if (s.extraLit > 0 || (!busy(s) && (finalReady(s) || fairReady(s)))) arrow("swing", "fast");
    if (s.gear === GEAR.length && !s.gearSold) arrow("plank", "fast");
    delete l["smallArrow"];
    return l;
  },
});
