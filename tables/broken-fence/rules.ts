import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";
import {
  drawChoice,
  drawCrack,
  drawEvent,
  drawNews,
  drawPoints,
  type FigureName,
} from "./pictures";

/**
 * The rules, written from docs/tables/broken-fence.md. Rule names in the
 * comments (R-…) refer to that file.
 */
const M = 1_000_000;
/** The five shots that spell S-T-O-M-P, from left to right. */
const SHOTS = ["corner", "queen", "spiral", "orbit", "wings"] as const;
type Shot = (typeof SHOTS)[number];
/** Two more, for the upper flipper, and the spinning top. */
type Spot = Shot | "tower" | "loop" | "top" | "traps";
const LETTERS: Record<Shot, string> = {
  corner: "S",
  queen: "T",
  spiral: "O",
  orbit: "M",
  wings: "P",
};
const NAMES: Record<Spot, string> = {
  corner: "CONTROL ROOM",
  queen: "THE NEST",
  spiral: "LONGNECK VALLEY",
  orbit: "PERIMETER ROAD",
  wings: "CLIFF ROAD",
  tower: "WATCHTOWER",
  loop: "PERIMETER ROAD",
  top: "DYNAMO",
  traps: "TRAPS",
};
/** Two animals in each of the four rooms. */
const ANIMALS: readonly { name: string; figure: FigureName }[] = [
  { name: "THREE HORNS", figure: "trike" },
  { name: "SPIKE TAIL", figure: "spike" },
  { name: "LONGNECK", figure: "longneck" },
  { name: "DOME HEAD", figure: "dome" },
  { name: "DUCKBILL", figure: "duckbill" },
  { name: "SKIN WING", figure: "wing2" },
  { name: "CLUB TAIL", figure: "club" },
  { name: "YOUNG REX", figure: "rex" },
];
const HUNT_MS = 60000;
const CORNERS = ["POWER GRID", "NIGHT PATROL", "PUMP STATION", "FULL LOCKDOWN"] as const;
/** Sports day comes when the other three games are won: these shots, in this order. */
const SPORTS = 3;
const RACE: readonly Spot[] = ["tower", "wings", "spiral", "queen", "top", "corner"];
/** R-QUEEN: what the queen wants after her first feeding. Then feeding comes round again. */
const WISHES = [
  { name: "THE CHASE", task: "LAMP THEN JEEP", need: 6, ms: 55000 },
  { name: "RIVER CROSSING", task: "THREE ANIMALS", need: 3, ms: 50000 },
  { name: "THE RAMPAGE", task: "RAMPS THEN NEST", need: 4, ms: 60000 },
] as const;
/** R-TOWER: so many tower shots give something. */
const TOWERS: Record<number, string> = {
  5: "3M",
  10: "CONTROLS ARE LIT",
  15: "15M",
  20: "EXTRA BALL",
};
/** R-NOTES: so many things in the memory box give something. */
const BOX_FULL = 12;
const GOALS = ["Animals", "Feeding", "Hunter", "Corner", "Boat"] as const;
type Goal = (typeof GOALS)[number];
type Mode = "none" | "feeding" | "hunter" | "stomp" | "queenday" | "boat" | "night";
const TITLES: Record<Exclude<Mode, "none">, string> = {
  feeding: "THE QUEEN IS OUT",
  hunter: "THE PACK IS LOOSE",
  stomp: "STAMPEDE",
  queenday: "THE QUEEN RETURNS",
  boat: "THE LAST BOAT",
  night: "ESCAPE THE ISLAND",
};
const SUPER_AT: Record<Exclude<Mode, "none">, Spot | "volcano" | "jeep"> = {
  feeding: "queen",
  hunter: "loop",
  stomp: "volcano",
  queenday: "jeep",
  boat: "tower",
  night: "queen",
};

interface State {
  mode: Mode;
  /** Shots that still give a jackpot. */
  jackpots: Shot[];
  value: number;
  superOn: boolean;
  /** Which way the jeep points: 0 left, 1 right. */
  jeep: number;
  meals: number;
  feedingLit: boolean;
  mealsFed: number;
  /** The mother's wish that runs now. */
  wish: number | null;
  wishHits: number;
  wishNeed: (Spot | "jeep")[];
  wishesDone: number[];
  queenLit: boolean;
  towers: number;
  rangers: number;
  darts: number;
  /** No ranger has rolled away in this hunt. */
  perfect: boolean;
  box: string[];
  attackHits: number;
  attackX: number;
  /** Letters of K-E-Y; the key opens the next room at the queen's ramp. */
  keys: number;
  keyLit: boolean;
  room: number;
  hunt: number | null;
  /** 0 find the dolls, 1 set the traps, 2 catch it. */
  stage: number;
  need: Spot[];
  trapped: boolean[];
  caught: number[];
  boatLit: boolean;
  /** The playpen. */
  bars: boolean[];
  fence: number;
  locks: number;
  penLit: boolean;
  stomp: Shot[];
  stompLit: boolean;
  /** The corner box. */
  cornerLit: boolean;
  choosing: number | null;
  corner: number | null;
  cornerHits: number;
  cornerNeed: Spot[];
  cornersDone: number[];
  spirals: number;
  attack: number;
  supplys: boolean[];
  supplyLit: boolean;
  supplysGiven: number;
  starLit: boolean;
  stars: number;
  vents: number;
  volcano: number;
  /** The signal turns the next ball on the track down to the vents. */
  signal: boolean;
  saver: boolean;
  goals: Goal[];
  extraLit: number;
  extraGiven: string[];
  combo: number;
  comboBest: number;
  lastShot: Spot | null;
  bonusX: number;
  shotsMade: number;
  launched: boolean;
  skill: Spot | null;
  show: { figure: FigureName | "points" | "crack"; title: string; line: string } | null;
}
type C = Ctx<State>;
const several = (s: State) => s.mode !== "none";
const busy = (s: State) =>
  s.hunt !== null || s.corner !== null || s.choosing !== null || s.wish !== null;
const finalReady = (s: State) => GOALS.every((g) => s.goals.includes(g));

/** Points, doubled while the star shines. */
const pay = (c: C, points: number) => c.score(points * (c.timeLeft("star") > 0 ? 2 : 1));
type Figure = FigureName | "points" | "crack";
function show(c: C, figure: Figure, title: string, line: string): void {
  c.state.show = { figure, title, line };
  c.after("show", 2300);
}
/** Puts everything that moves where it belongs. */
function settle(c: C): void {
  const s = c.state;
  for (const side of ["shieldL", "shieldR"]) c.coil(side, s.saver ? "enable" : "disable");
  c.coil(`jeepTurn.${s.jeep}`, "enable");
  c.coil("bite", s.feedingLit && !several(s) ? "enable" : "disable");
  c.coil("fence", s.fence > 0 && !several(s) ? "raise" : "lower");
  c.coil("pen", s.penLit && s.fence === 0 && !several(s) ? "enable" : "disable");
  c.coil("signal", s.signal && s.launched ? "raise" : "lower");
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
/** R-NOTES: a small thing for the memory box from everything you do for the first time. */
function keep(c: C, thing: string): void {
  const s = c.state;
  if (s.box.includes(thing)) return;
  s.box.push(thing);
  const n = s.box.length;
  if (n === 4) c.say("FIELD NOTES", `4 FINDS ${short(pay(c, 20 * M))}`, 4500);
  if (n === 8) lightExtra(c, "box");
  if (n === BOX_FULL) c.say("BOOK IS FULL", short(pay(c, 100 * M)), 5000);
}

// ------------------------------------------------------------------ multiballs

function startMode(c: C, mode: Exclude<Mode, "none">, more: number, value: number): void {
  const s = c.state;
  endHunt(c);
  endCorner(c);
  endWish(c);
  s.mode = mode;
  s.jackpots = [...SHOTS];
  s.superOn = false;
  s.value = value;
  c.addBalls(more);
  c.ballSave(mode === "night" ? 25000 : 15000);
  const figure: Figure =
    mode === "feeding" ? "queen" : mode === "hunter" ? "hunter" : mode === "stomp" ? "rex" : "moon";
  show(c, figure, TITLES[mode], mode === "night" ? "EVERYBODY RUN" : "MULTIBALL");
  c.sound("multiball");
  settle(c);
}
function endMode(c: C): void {
  const s = c.state;
  s.mode = "none";
  s.jackpots = [];
  s.superOn = false;
  settle(c);
}
function jackpot(c: C, shot: Spot): boolean {
  const s = c.state;
  if (s.mode === "none") return false;
  if (s.superOn && SUPER_AT[s.mode] === shot) {
    superJackpot(c);
    return true;
  }
  const at = s.jackpots.indexOf(shot as Shot);
  if (at < 0) return false;
  // R-STOMP: the jeep points at the side that pays double.
  const twice = s.mode === "stomp" && (at < 2 ? 0 : 1) === s.jeep ? 2 : 1;
  s.jackpots = s.jackpots.filter((x) => x !== shot);
  c.say(twice === 2 ? "DOUBLE JACKPOT" : "JACKPOT", short(pay(c, s.value * twice)), 1800);
  c.sound("jackpot");
  // Three of the five are enough.
  if (s.jackpots.length > 2) return true;
  s.jackpots = [];
  s.superOn = true;
  const where = SUPER_AT[s.mode];
  c.say("SUPER JACKPOT", placeName(where), 2500);
  return true;
}
const placeName = (x: Spot | "volcano" | "jeep"): string =>
  x === "volcano" ? "THE VOLCANO" : x === "jeep" ? "THE JEEP" : NAMES[x];
function superJackpot(c: C): void {
  const s = c.state;
  s.superOn = false;
  show(c, "points", "SUPER JACKPOT", short(pay(c, s.value * 3)));
  c.sound("super");
  s.value += M;
  s.jackpots = [...SHOTS];
  keep(c, s.mode);
  if (s.mode === "feeding") goal(c, "Feeding");
  if (s.mode === "hunter") goal(c, "Hunter");
  if (s.mode === "boat") goal(c, "Boat");
  if (s.mode !== "night") return;
  // Every animal is in bed; tomorrow they will try again.
  c.score(100 * M);
  lightExtra(c, `night${s.shotsMade}`);
  s.goals = [];
  s.caught = [];
  s.room = 0;
  s.cornersDone = [];
  s.wishesDone = [];
}

// ------------------------------------------------------------------ the jeep and the queen

/** R-JEEP: each hit turns the jeep round and gives a letter of R-O-A-R. */
function jeep(c: C): void {
  const s = c.state;
  s.jeep = 1 - s.jeep;
  pay(c, 500_000);
  c.sound("target");
  settle(c);
  if (s.mode === "queenday" && s.superOn) {
    superJackpot(c);
    return;
  }
  if (onWish(c, "jeep")) return;
  if (s.mode === "feeding" && c.timeLeft("added") <= 0 && c.ballsInPlay < 3) {
    c.after("added", 600_000);
    c.addBalls(1);
    c.ballSave(8000);
    c.say("ONE MORE BALL");
    return;
  }
  if (several(s) || s.feedingLit || s.wish !== null) return;
  s.meals++;
  if (s.meals < 4) {
    c.say("ROAR".slice(0, s.meals), "HIT THE JEEP", 1300);
    return;
  }
  s.meals = 0;
  s.feedingLit = true;
  settle(c);
  show(c, "queen", "THE QUEEN IS NEAR", "GO TO THE NEST");
  c.sound("alarm");
}
/** R-FEEDING: it eats the ball, thinks for a while and spits out three. */
function mouth(c: C): void {
  const s = c.state;
  c.after("spit", 1700);
  c.after("chew", 1500);
  c.sound("lock");
  s.feedingLit = false;
  c.coil("bite", "disable");
  show(c, "crack", "", "");
}
function spit(c: C): void {
  const s = c.state;
  c.coil("mouth", "fire");
  if (several(s)) return;
  const kind = s.mealsFed++ % 4;
  if (kind > 0) {
    startWish(c, kind - 1);
    return;
  }
  c.cancel("added");
  startMode(c, "feeding", 2, Math.min(12, 4 + s.mealsFed) * M);
}

// ------------------------------------------------------------------ the queen's wishes (R-QUEEN)

function startWish(c: C, n: number): void {
  const s = c.state;
  const wish = WISHES[n];
  if (!wish) return;
  // A hunt or a game that was running waits for its turn.
  if (s.hunt !== null) s.keyLit = true;
  if (s.corner !== null) s.cornerLit = true;
  endHunt(c);
  endCorner(c);
  s.wish = n;
  s.wishHits = 0;
  s.wishNeed = n === 0 ? pick(c, 1) : n === 1 ? pick(c, 3) : ["spiral", "wings", "tower"];
  c.after("wish", wish.ms);
  show(c, "queen", wish.name, wish.task);
  c.sound("wave");
}
function endWish(c: C): void {
  c.state.wish = null;
  c.cancel("wish");
}
function onWish(c: C, spot: Spot | "jeep"): boolean {
  const s = c.state;
  const wish = s.wish === null ? undefined : WISHES[s.wish];
  if (s.wish === null || !wish || !s.wishNeed.includes(spot)) return false;
  s.wishHits++;
  const value = pay(c, (2 + s.wishHits) * M);
  if (s.wishHits < wish.need) {
    if (s.wish === 0) s.wishNeed = spot === "jeep" ? pick(c, 1) : ["jeep"];
    else s.wishNeed = s.wishNeed.filter((x) => x !== spot);
    if (s.wishNeed.length === 0) s.wishNeed = ["queen"];
    c.say(wish.name, short(value), 1400);
    c.sound("saucerHit");
    return true;
  }
  const n = s.wish;
  const seconds = Math.ceil(c.timeLeft("wish") / 1000);
  endWish(c);
  show(c, "points", "SHE LETS YOU GO", short(pay(c, (15 + seconds) * M)));
  c.sound("super");
  keep(c, `wish${n}`);
  if (!s.wishesDone.includes(n)) s.wishesDone.push(n);
  if (s.wishesDone.length < WISHES.length) return true;
  s.wishesDone = [];
  s.queenLit = true;
  return true;
}

// ------------------------------------------------------------------ hunting animals

/** R-KEY: any three of the white arrows spell K-E-Y. The first one is free. */
function key(c: C): void {
  const s = c.state;
  if (s.keyLit || busy(s) || several(s) || s.caught.length >= ANIMALS.length) return;
  s.keys += s.caught.length === 0 && s.room === 0 ? 3 : 1;
  if (s.keys < 3) return;
  s.keys = 0;
  s.keyLit = true;
  show(c, "key", "THE KEY IS HERE", "THE NEST");
  c.sound("award");
}
/** R-HUNT: the way the jeep points decides which animal on the room comes out. */
function startHunt(c: C): void {
  const s = c.state;
  const side = s.room * 2 + s.jeep;
  const animal = s.caught.includes(side) ? s.room * 2 + 1 - s.jeep : side;
  s.keyLit = false;
  s.hunt = animal;
  s.stage = 0;
  s.perfect = true;
  c.after("stray", 14000);
  s.trapped = [false, false];
  s.need = pick(c, 1 + Math.min(2, s.room));
  c.after("hunt", HUNT_MS);
  const t = ANIMALS[animal];
  if (t) show(c, t.figure, t.name, "FIND THE RANGER");
  c.sound("wave");
}
/** So many different shots, not counting the one just made. */
function pick(c: C, count: number): Spot[] {
  const from: Spot[] = (["queen", "spiral", "orbit", "wings", "top"] as const).filter(
    (x) => x !== c.state.lastShot,
  );
  const out: Spot[] = [];
  while (out.length < count && from.length > 0) {
    const [one] = from.splice(Math.floor(c.random() * from.length), 1);
    if (one) out.push(one);
  }
  return out;
}
/** Teddies do not lie still: one that waits too long rolls to another shot. */
function stray(c: C): void {
  const s = c.state;
  if (s.hunt === null || s.stage !== 0) return;
  c.after("stray", 14000);
  const [next] = pick(c, 5).filter((x) => !s.need.includes(x));
  if (!next) return;
  s.perfect = false;
  s.need = [...s.need.slice(1), next];
  c.say("A RANGER MOVED ON", `NOW ${NAMES[next]}`.slice(0, 21), 1500);
}
/** R-DART: the launch button calls the animal, or takes one step of anything else. */
const dartUseful = (s: State) =>
  s.darts > 0 && (s.hunt !== null || (s.wish !== null && !s.wishNeed.includes("jeep")));
function dart(c: C): void {
  const s = c.state;
  if (!dartUseful(s)) return;
  s.darts--;
  const animal = s.hunt === null ? undefined : ANIMALS[s.hunt];
  if (s.hunt !== null && animal) catchAnimal(c, s.hunt, animal);
  else if (s.wishNeed[0]) onWish(c, s.wishNeed[0]);
}
function endHunt(c: C): void {
  c.state.hunt = null;
  c.cancel("stray");
  c.cancel("hunt");
}
function onHunt(c: C, spot: Spot, trap = -1): boolean {
  const s = c.state;
  const animal = s.hunt === null ? undefined : ANIMALS[s.hunt];
  if (s.hunt === null || !animal) return false;
  if (s.stage === 1) {
    if (spot !== "traps" || s.trapped[trap]) return false;
    s.trapped[trap] = true;
    pay(c, 2 * M);
    c.sound("saucerHit");
    // On the low rooms one trap is enough.
    if (s.room >= 2 && !s.trapped.every(Boolean)) {
      c.say("ONE TRAP SET", "ONE MORE", 1500);
      return true;
    }
    s.stage = 2;
    s.need = pick(c, 2);
    show(c, animal.figure, "TRAPS ARE SET", "CATCH THE ANIMAL");
    return true;
  }
  if (!s.need.includes(spot)) return false;
  if (s.stage === 2) {
    catchAnimal(c, s.hunt, animal);
    return true;
  }
  s.need = s.need.filter((x) => x !== spot);
  const value = pay(c, 2 * M);
  c.sound("saucerHit");
  if (++s.rangers % 5 === 0) s.darts++;
  c.after("stray", 14000);
  if (s.need.length > 0) {
    c.say("A RANGER FOUND", short(value), 1400);
    return true;
  }
  s.stage = 1;
  show(c, animal.figure, "RANGER IS SAFE", "SET THE TRAPS");
  return true;
}
function catchAnimal(c: C, n: number, animal: { name: string; figure: FigureName }): void {
  const s = c.state;
  s.caught.push(n);
  endHunt(c);
  const prize = pay(c, (8 + 4 * s.room + (s.perfect ? 5 : 0)) * M);
  show(c, "points", s.perfect ? "CLEAN CAPTURE" : `${animal.name} IS CAUGHT`, short(prize));
  c.sound("super");
  // Something good comes with every animal.
  if (n % 4 === 0) s.bonusX++;
  else if (n % 4 === 1) s.cornerLit = true;
  else if (n % 4 === 2) s.saver = true;
  else s.starLit = true;
  if (s.room < 3) s.room++;
  else {
    s.boatLit = !s.goals.includes("Boat");
    // Go back for the animals that were passed by.
    const left = ANIMALS.findIndex((_, i) => !s.caught.includes(i));
    if (left >= 0) s.room = Math.floor(left / 2);
  }
  if (s.caught.length >= 2) goal(c, "Animals");
  if (s.caught.length === 3) lightExtra(c, "animals");
  settle(c);
}

// ------------------------------------------------------------------ the playpen

/** R-PEN: bars and hunter light the pen; two pack stay there, the third one lets all out. */
function bar(c: C, i: number): void {
  const s = c.state;
  pay(c, 200_000);
  c.sound("target");
  if (several(s) || s.penLit) return;
  s.bars[i] = true;
  if (!s.bars.every(Boolean)) return;
  s.bars = [false, false, false];
  s.penLit = true;
  settle(c);
  show(c, "hunter", "THE PEN IS OPEN", "LURE ONE INSIDE");
  c.sound("award");
}
function fence(c: C): void {
  const s = c.state;
  pay(c, 300_000);
  c.sound("target");
  if (s.fence <= 0) return;
  s.fence--;
  if (s.fence > 0) {
    c.say("THE FENCE", `${s.fence} MORE HITS`, 1200);
    return;
  }
  s.penLit = true;
  settle(c);
  show(c, "hunter", "THE FENCE FALLS", "LURE ONE INSIDE");
  c.sound("explosion");
}
function pen(c: C): void {
  const s = c.state;
  if (several(s)) {
    c.after("penOut", 800);
    return;
  }
  s.penLit = false;
  if (s.locks >= 2) {
    s.locks = 0;
    c.after("penOut", 1500);
    startMode(c, "hunter", 0, 5 * M);
    c.releaseBalls("pen", 2);
    return;
  }
  s.locks++;
  pay(c, 4 * M);
  c.lockBall("pen");
  c.ballSave(8000);
  s.fence = 1 + s.locks;
  show(c, "hunter", "HUNTER IN THE PEN", `${3 - s.locks} MORE`);
  c.sound("lock");
  settle(c);
}

// ------------------------------------------------------------------ the corner box

/** R-CONTROL: a game of the player's choice. */
function corner(c: C): void {
  const s = c.state;
  if (!s.cornerLit || busy(s) || several(s)) {
    c.after("cornerOut", 700);
    if ((s.corner ?? 0) >= 2 && s.cornerNeed[0] === "corner") onCorner(c, "corner");
    else shotMade(c, "corner");
    return;
  }
  s.cornerLit = false;
  spell(c, "corner");
  if ([0, 1, 2].every((i) => s.cornersDone.includes(i)) && !s.cornersDone.includes(SPORTS)) {
    s.choosing = SPORTS;
    chosen(c);
    return;
  }
  const open = [0, 1, 2].find((i) => !s.cornersDone.includes(i));
  s.choosing = open ?? 0;
  c.after("choose", 7000);
  c.sound("lock");
}
function turnChoice(c: C, by: number): void {
  const s = c.state;
  if (s.choosing === null) return;
  s.choosing = (s.choosing + by + 3) % 3;
  c.sound("lane");
}
function chosen(c: C): void {
  const s = c.state;
  if (s.choosing === null) return;
  s.corner = s.choosing;
  s.choosing = null;
  c.cancel("choose");
  s.cornerHits = 0;
  s.cornerNeed =
    s.corner === 0
      ? ["top"]
      : s.corner === 1
        ? ["queen", "spiral", "orbit", "wings", "loop", "tower"]
        : s.corner === SPORTS
          ? [RACE[0] as Spot]
          : pick(c, 1);
  c.after("cornerTime", 50000);
  c.after("cornerOut", 900);
  const tasks = ["SPIN THE DYNAMO", "MAKE COMBOS", "LAMP THEN CONTROL", "SIX IN A ROW"];
  const task = tasks[s.corner] ?? "";
  if (s.corner === SPORTS) c.after("cornerTime", 75000);
  show(c, "ball", CORNERS[s.corner] ?? "", task);
  c.sound("wave");
}
const CORNER_NEED = [5, 3, 6, 6] as const;
function onCorner(c: C, spot: Spot, chained = false): boolean {
  const s = c.state;
  if (s.corner === null || !s.cornerNeed.includes(spot)) return false;
  // Short circuit: only shots right after another shot count.
  if (s.corner === 1 && !chained) return false;
  s.cornerHits++;
  const value = pay(c, (s.corner === SPORTS ? 3 * s.cornerHits : 2) * M);
  if (s.cornerHits >= (CORNER_NEED[s.corner] ?? 3)) {
    const done = s.corner;
    if (!s.cornersDone.includes(done)) s.cornersDone.push(done);
    endCorner(c);
    const prize = short(pay(c, (done === SPORTS ? 45 : 12) * M));
    show(c, "points", done === SPORTS ? "POWER IS BACK" : "SYSTEMS RESTORED", prize);
    keep(c, `game${done}`);
    c.sound("super");
    if (s.cornersDone.length >= 2) goal(c, "Corner");
    return true;
  }
  // Blackout: the top finds the light, then the shots are lit one by one.
  if (s.corner === 0)
    s.cornerNeed = spot === "top" ? pick(c, 2).filter((x) => x !== "top") : ["top"];
  if (s.corner === 0 && s.cornerNeed.length === 0) s.cornerNeed = ["queen"];
  if (s.corner === SPORTS) s.cornerNeed = [RACE[s.cornerHits] ?? "corner"];
  if (s.corner === 2) s.cornerNeed = spot === "corner" ? pick(c, 1) : ["corner"];
  c.say(CORNERS[s.corner] ?? "", short(value), 1400);
  c.sound("saucerHit");
  return true;
}
function endCorner(c: C): void {
  c.state.corner = null;
  c.cancel("cornerTime");
}

// ------------------------------------------------------------------ smaller things

/** R-STOMP: five letters light the volcano. */
function spell(c: C, shot: Shot): void {
  const s = c.state;
  if (several(s) || s.stompLit || s.stomp.includes(shot)) return;
  s.stomp.push(shot);
  if (s.stomp.length < SHOTS.length) return;
  s.stomp = [];
  s.stompLit = true;
  show(c, "rex", "S-T-O-M-P", "HIT THE VOLCANO");
  c.sound("award");
}
/** R-VENTS: the vents fill the jar; the target between them empties it. */
function vent(c: C): void {
  const s = c.state;
  s.vents++;
  s.volcano = Math.min(20 * M, s.volcano + 150_000);
  pay(c, 80_000);
  c.sound("bumper");
  buzz(c);
}
function volcano(c: C): void {
  const s = c.state;
  c.sound("target");
  if (s.superOn && s.mode === "stomp") {
    superJackpot(c);
    return;
  }
  if (s.stompLit && !several(s)) {
    s.stompLit = false;
    startMode(c, "stomp", 2, 4 * M);
    return;
  }
  if (c.timeLeft("jar") > 0) return;
  c.after("jar", 3000);
  c.say("HOT LAVA", short(pay(c, s.volcano)), 1600);
  s.volcano = M;
  c.sound("award");
}
/** R-SUPPLIES: both traps and the present, then the present is opened. */
function trap(c: C, i: number): void {
  const s = c.state;
  pay(c, 250_000);
  c.sound("target");
  buzz(c);
  if (onHunt(c, "traps", i)) return;
  s.supplys[i] = true;
  allSupplys(c);
}
function allSupplys(c: C): void {
  const s = c.state;
  if (s.supplyLit || !s.supplys.every(Boolean)) return;
  s.supplys = [false, false, false];
  s.supplyLit = true;
  c.say("SUPPLIES ARE LIT", "UPPER FLIPPER", 1800);
}
function supply(c: C): void {
  const s = c.state;
  pay(c, 400_000);
  c.sound("target");
  buzz(c);
  if (!s.supplyLit) {
    s.supplys[2] = true;
    allSupplys(c);
    return;
  }
  s.supplyLit = false;
  s.starLit = true;
  const awards: (() => [Figure, string])[] = [
    () => ["supply", short(pay(c, 8 * M))],
    () => {
      s.cornerLit = true;
      return ["ball", "CONTROLS ARE LIT"];
    },
    () => {
      s.bonusX += 2;
      return ["supply", `BONUS ${s.bonusX}X`];
    },
    () => {
      if (!several(s) && s.fence === 0) s.penLit = true;
      settle(c);
      return ["hunter", "PEN IS OPEN"];
    },
    () => {
      s.saver = true;
      settle(c);
      return ["moon", "LANES ARE SAFE"];
    },
  ];
  const [figure, line] = awards[s.supplysGiven++ % awards.length]?.() ?? ["supply", ""];
  show(c, figure, "SUPPLIES", line);
  c.sound("award");
}
/** R-FLARE: double points for a while. Otherwise three hits put up the pillows. */
function star(c: C): void {
  const s = c.state;
  pay(c, 250_000);
  c.sound("target");
  buzz(c);
  if (s.starLit) {
    s.starLit = false;
    c.after("star", 25000);
    show(c, "moon", "FLARE", "ALL SCORES 2X");
    c.sound("award");
    return;
  }
  if (++s.stars % 3 !== 0 || s.saver) return;
  pillows(c);
}
function pillows(c: C): void {
  c.state.saver = true;
  settle(c);
  show(c, "moon", "GATES ARE SHUT", "LANES ARE SAFE");
  c.sound("award");
}
const shield = (side: "L" | "R") => (c: C) => {
  c.after(`shieldOut${side}`, 500);
  c.say("THE GATE HOLDS", "BACK IN PLAY", 2500);
  c.sound("save");
  if (!c.ballSaved) c.state.saver = false;
};
const shieldOut = (side: "L" | "R") => (c: C) => {
  c.coil(`shield${side}`, "fire");
  settle(c);
};
/** R-WING: small hits build up the attack; the spiral collects it. */
function buzz(c: C): void {
  const s = c.state;
  if (c.timeLeft("attack") <= 0) return;
  s.attack += 150_000;
  // Every twelfth hit multiplies it, and that stays until the ball is lost.
  if (++s.attackHits % 12 === 0) s.attackX++;
}

// ------------------------------------------------------------------ shots

/** What the queen's ramp starts, when something waits there. */
function atQueen(c: C): boolean {
  const s = c.state;
  if (s.extraLit > 0) {
    s.extraLit--;
    c.extraBall();
    show(c, "points", "EXTRA BALL", "+1");
    c.sound("knocker");
    return true;
  }
  if (busy(s) || several(s)) return false;
  if (finalReady(s)) {
    startMode(c, "night", 3, 15 * M);
    return true;
  }
  if (s.queenLit) {
    s.queenLit = false;
    startMode(c, "queenday", 2, 7 * M);
    return true;
  }
  if (s.boatLit) {
    s.boatLit = false;
    startMode(c, "boat", 2, 6 * M);
    return true;
  }
  if (!s.keyLit) return false;
  startHunt(c);
  return true;
}
function shotMade(c: C, shot: Spot): void {
  const s = c.state;
  s.shotsMade++;
  const lucky = s.skill === shot;
  s.skill = null;
  const chained = c.timeLeft("combo") > 0 && s.lastShot !== shot;
  s.combo = chained ? s.combo + 1 : 1;
  s.comboBest = Math.max(s.comboBest, s.combo);
  const before = s.lastShot;
  s.lastShot = shot;
  c.after("combo", 5000);
  if (s.combo === 6) {
    keep(c, "combo");
    lightExtra(c, "combo");
  }
  if (lucky) {
    show(c, "points", "SKILL SHOT", short(c.score(10 * M)));
    c.sound("super");
    return;
  }
  if (jackpot(c, shot) || several(s)) return;
  if ((SHOTS as readonly Spot[]).includes(shot)) spell(c, shot as Shot);
  if (shot === "queen" && atQueen(c)) return;
  if (shot === "spiral" && spiral(c)) return;
  if (onHunt(c, shot) || onWish(c, shot) || onCorner(c, shot, chained)) return;
  if (before !== shot) key(c);
  const value = pay(c, (chained ? s.combo : 1) * M);
  if (chained) {
    c.say(`${s.combo}-WAY COMBO`, short(value), 1500);
    c.sound(`combo${Math.min(4, s.combo)}`);
  } else {
    c.say(NAMES[shot], short(value));
    c.sound("shot");
  }
}
function spiral(c: C): boolean {
  const s = c.state;
  if (c.timeLeft("attack") > 0) {
    c.cancel("attack");
    const value = pay(c, s.attack * s.attackX);
    show(c, "points", s.attackX > 1 ? `WING ATTACK ${s.attackX}X` : "WING ATTACK", short(value));
    if (value >= 10 * M) keep(c, "attack");
    c.sound("jackpot");
    return true;
  }
  if (++s.spirals % 4 !== 0) return false;
  s.attack = 3 * M;
  c.after("attack", 25000);
  show(c, "wing", "WING ATTACK", "COLLECT IN VALLEY");
  c.sound("alarm");
  return true;
}
/** R-TOWER: every fifth trip up the block tower. */
function tower(c: C): void {
  const s = c.state;
  shotMade(c, "tower");
  const line = TOWERS[++s.towers] ?? (s.towers % 10 === 0 ? "15M" : "");
  if (!line) return;
  if (s.towers === 10) s.cornerLit = true;
  else if (s.towers === 20) {
    lightExtra(c, "tower");
    keep(c, "tower");
  } else pay(c, (s.towers === 5 ? 3 : 15) * M);
  if (!s.show) show(c, "supply", `${s.towers} CLIMBS`, line);
  c.sound("award");
}
function lane(c: C): void {
  pay(c, 100_000);
  c.sound("lane");
}
const arm = (shot: "loop" | "orbit") => (c: C) => {
  // The ball comes down here as well after a trip from the other side.
  if (c.timeLeft("overTop") <= 0) c.after(`arm-${shot}`, 2500);
};
function overTop(c: C): void {
  for (const shot of ["loop", "orbit"] as const) {
    if (c.timeLeft(`arm-${shot}`) <= 0) continue;
    c.cancel(`arm-${shot}`);
    c.after("overTop", 2500);
    trackMade(c, shot);
    return;
  }
}
function trackMade(c: C, shot: "loop" | "orbit"): void {
  const s = c.state;
  s.signal = !s.signal && !several(s);
  settle(c);
  shotMade(c, shot);
}

export default defineRules<State>({
  ballSaveMs: 15000,
  initial: () => ({
    mode: "none",
    jackpots: [],
    value: 0,
    superOn: false,
    jeep: 0,
    meals: 0,
    feedingLit: false,
    mealsFed: 0,
    wish: null,
    wishHits: 0,
    wishNeed: [],
    wishesDone: [],
    queenLit: false,
    towers: 0,
    rangers: 0,
    darts: 0,
    perfect: false,
    box: [],
    attackHits: 0,
    attackX: 1,
    keys: 0,
    keyLit: false,
    room: 0,
    hunt: null,
    stage: 0,
    need: [],
    trapped: [false, false],
    caught: [],
    boatLit: false,
    bars: [false, false, false],
    fence: 0,
    locks: 0,
    penLit: false,
    stomp: [],
    stompLit: false,
    cornerLit: true,
    choosing: null,
    corner: null,
    cornerHits: 0,
    cornerNeed: [],
    cornersDone: [],
    spirals: 0,
    attack: 0,
    supplys: [false, false, false],
    supplyLit: false,
    supplysGiven: 0,
    starLit: false,
    stars: 0,
    vents: 0,
    volcano: M,
    signal: false,
    saver: false,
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
    // What was cut short can be tried again at once.
    if (s.hunt !== null) s.keyLit = true;
    if (s.corner !== null || s.choosing !== null) s.cornerLit = true;
    s.choosing = null;
    // A wish that was cut short comes back with the next meal.
    if (s.wish !== null) s.mealsFed--;
    endHunt(c);
    endCorner(c);
    endWish(c);
    s.attackX = 1;
    s.combo = 0;
    s.launched = false;
    s.signal = false;
    s.show = null;
    s.skill = (["tower", "loop", "wings"] as const)[Math.floor(c.random() * 3)] ?? "tower";
    c.showLocked("pen", s.locks);
    settle(c);
  },
  onMultiballEnd: (c) => {
    if (several(c.state)) endMode(c);
  },
  bonus: (c) => {
    const s = c.state;
    const total = (s.shotsMade * 300_000 + s.caught.length * 5 * M + s.comboBest * M) * s.bonusX;
    s.bonusX = 1;
    return total;
  },
  on: {
    launched: (c) => {
      const s = c.state;
      if (s.launched) return;
      s.launched = true;
      c.after("skill", 12000);
      // The launched ball goes round the track without counting.
      c.after("overTop", 6000);
    },
    "input:left": (c) => turnChoice(c, -1),
    "input:right": (c) => turnChoice(c, 1),
    "input:launch": (c) => (c.state.choosing !== null ? chosen(c) : dart(c)),
    "timer:stray": stray,
    "timer:wish": (c) => {
      endWish(c);
      c.state.mealsFed--;
      c.say("SHE WALKS AWAY", "TRY THE NEST AGAIN", 2200);
      c.sound("drain");
    },
    "timer:choose": chosen,
    "switch:corner": corner,
    "timer:cornerOut": (c) => c.coil("corner", "fire"),
    "switch:queenMade": (c) => {
      // A bite is not a shot: the ball never comes out of the ramp.
      if (!(c.state.feedingLit && !several(c.state))) shotMade(c, "queen");
      else spell(c, "queen");
    },
    "switch:mouth": mouth,
    "timer:spit": spit,
    "switch:spiralMade": (c) => shotMade(c, "spiral"),
    "switch:wingsMade": (c) => shotMade(c, "wings"),
    "switch:towerMade": tower,
    "switch:trackLeft": arm("loop"),
    "switch:trackRight": arm("orbit"),
    "switch:trackTop": overTop,
    "switch:signal": (c) => {
      for (const shot of ["loop", "orbit"] as const) {
        if (c.timeLeft(`arm-${shot}`) <= 0) continue;
        c.cancel(`arm-${shot}`);
        trackMade(c, shot);
      }
      c.say("SIGNAL SWITCHED", "TO THE VENTS", 1500);
    },
    "switch:top": (c) => {
      pay(c, 100_000);
      c.sound("spinner");
      if (c.timeLeft("topDone") <= 0) shotMade(c, "top");
      c.after("topDone", 2000);
    },
    "switch:jeep": jeep,
    "switch:trap1": (c) => trap(c, 0),
    "switch:trap2": (c) => trap(c, 1),
    "switch:supply": supply,
    "switch:star": star,
    "switch:lockdown": (c) => {
      pay(c, 300_000);
      c.sound("target");
      if (!c.state.saver) pillows(c);
    },
    "switch:volcano": volcano,
    "switch:vent1": vent,
    "switch:vent2": vent,
    "switch:vent3": vent,
    "switch:bar1": (c) => bar(c, 0),
    "switch:bar2": (c) => bar(c, 1),
    "switch:hunter": (c) => bar(c, 2),
    "switch:fence": fence,
    "switch:pen": pen,
    "timer:penOut": (c) => c.coil("pen", "fire"),
    "switch:shieldL": shield("L"),
    "switch:shieldR": shield("R"),
    "timer:shieldOutL": shieldOut("L"),
    "timer:shieldOutR": shieldOut("R"),
    "switch:inL": lane,
    "switch:inR": lane,
    "switch:outL": lane,
    "switch:outR": lane,
    "switch:slingL": (c) => {
      pay(c, 50_000);
      c.sound("sling");
      buzz(c);
    },
    "switch:slingR": (c) => {
      pay(c, 50_000);
      c.sound("sling");
      buzz(c);
    },
    "timer:skill": (c) => {
      c.state.skill = null;
    },
    "timer:hunt": (c) => {
      const s = c.state;
      endHunt(c);
      s.keys = 2;
      c.say("IT GOT AWAY", "", 2000);
      c.sound("drain");
    },
    "timer:cornerTime": (c) => {
      endCorner(c);
      c.state.cornerLit = true;
      c.say("TIME IS UP", "TRY IT AGAIN", 2000);
      c.sound("drain");
    },
    "timer:show": (c) => {
      const s = c.state;
      s.show = null;
      if (several(s) || busy(s)) return;
      if (s.extraLit > 0) c.say("EXTRA BALL", "AT THE NEST", 2200);
      else if (finalReady(s)) c.say("ESCAPE THE ISLAND", "AT THE NEST", 2500);
      else if (s.queenLit) c.say("THE QUEEN RETURNS", "AT THE NEST", 2500);
      else if (s.boatLit) c.say("THE LAST BOAT", "AT THE NEST", 2500);
    },
  },
  music: (c) => {
    const s = c.state;
    if (!s.launched) return ["waiting", 0];
    if (s.mode === "queenday") return ["boat", s.superOn ? 1 : 0];
    if (s.mode !== "none") return [s.mode, s.superOn ? 2 : s.jackpots.length <= 3 ? 1 : 0];
    if (s.hunt !== null) return ["hunt", s.stage >= 1 ? 1 : 0];
    if (s.wish !== null) return ["games", s.wishHits >= 2 ? 1 : 0];
    if (s.corner !== null || s.choosing !== null) return ["games", s.cornerHits >= 2 ? 1 : 0];
    if (c.timeLeft("attack") > 0) return ["hunt", 1];
    const progress = s.goals.length + s.caught.length + s.locks / 2;
    return ["main", progress >= 3 ? 2 : progress >= 1 ? 1 : 0];
  },
  holding: (c) => c.state.choosing !== null,
  launchLabel: (c) => {
    if (c.state.choosing !== null) return "CHOOSE";
    return dartUseful(c.state) ? "DART" : "";
  },
  picture: (c) => {
    const s = c.state;
    if (s.choosing !== null) return drawChoice(CORNERS.slice(0, 3), s.choosing, c.time);
    if (s.show) {
      const { figure, title, line } = s.show;
      if (figure === "crack") return drawCrack(1 - c.timeLeft("show") / 2300);
      return figure === "points" ? drawPoints(title, line) : drawNews(figure, title, line, c.time);
    }
    const animal = s.hunt === null ? undefined : ANIMALS[s.hunt];
    if (animal) {
      const seconds = Math.ceil(c.timeLeft("hunt") / 1000);
      return drawEvent(animal.figure, animal.name, s.stage, 3, seconds, c.time);
    }
    const wish = s.wish === null ? undefined : WISHES[s.wish];
    if (wish) {
      const seconds = Math.ceil(c.timeLeft("wish") / 1000);
      return drawEvent("queen", wish.name, s.wishHits, wish.need, seconds, c.time);
    }
    if (s.corner !== null) {
      const seconds = Math.ceil(c.timeLeft("cornerTime") / 1000);
      const need = CORNER_NEED[s.corner] ?? 3;
      return drawEvent("ball", CORNERS[s.corner] ?? "", s.cornerHits, need, seconds, c.time);
    }
    return null;
  },
  status: (c) => {
    const s = c.state;
    if (s.skill) return `SKILL: ${NAMES[s.skill]}`;
    if (s.superOn && s.mode !== "none") {
      return `SUPER: ${placeName(SUPER_AT[s.mode])}`.slice(0, 21);
    }
    if (s.mode !== "none") return TITLES[s.mode];
    if (c.timeLeft("attack") > 0) return `VALLEY: ${short(s.attack)} × ${s.attackX}`;
    if (finalReady(s)) return "GET OFF THE ISLAND";
    if (s.feedingLit) return "GO TO THE NEST";
    if (s.stompLit) return "STOMP AT THE VOLCANO";
    if (s.keyLit) return "OPEN GATE AT NEST";
    if (s.penLit) return "LURE ONE INSIDE";
    if (s.cornerLit) return "CONTROLS ARE LIT";
    return "WHITE ARROWS GIVE KEY";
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
    } else l["lockdownLamp"] = "blink";
    for (const shot of SHOTS) {
      if (s.stompLit) l[`stomp${LETTERS[shot]}`] = "blink";
      else if (s.stomp.includes(shot)) l[`stomp${LETTERS[shot]}`] = "on";
    }
    for (let i = 0; i < 4; i++) {
      if (s.feedingLit) l[`feeding${i + 1}`] = "fast";
      else if (i < s.meals) l[`feeding${i + 1}`] = "on";
    }
    l[s.jeep === 0 ? "turnL" : "turnR"] = "on";
    for (let i = 0; i < 3; i++) {
      if (s.keyLit) l[`key${i + 1}`] = "blink";
      else if (i < s.keys) l[`key${i + 1}`] = "on";
    }
    for (const i of s.caught) l[`animal${i + 1}`] = "on";
    if (s.hunt !== null) l[`animal${s.hunt + 1}`] = "fast";
    else if (!s.caught.includes(s.room * 2 + s.jeep))
      l[`animal${s.room * 2 + s.jeep + 1}`] = "blink";
    for (const g of s.goals) l[`goal${g}`] = "on";
    if (s.supplyLit) l["supplyLamp"] = "blink";
    else if (s.supplys[2]) l["supplyLamp"] = "on";
    for (let i = 0; i < 2; i++) if (s.supplys[i]) l[`trap${i + 1}Lamp`] = "on";
    if (s.hunt !== null && s.stage === 1) {
      for (let i = 0; i < 2; i++) if (!s.trapped[i]) l[`trap${i + 1}Lamp`] = "fast";
    }
    l["volcanoLamp"] = s.stompLit || (s.superOn && s.mode === "stomp") ? "fast" : "on";
    if (s.starLit) l["starLamp"] = "blink";
    else if (c.timeLeft("star") > 0) l["starLamp"] = "on";
    if (s.penLit) l["lockLamp"] = "blink";
    else if (s.locks > 0) l["lockLamp"] = "on";
    if (s.extraLit > 0) l["extraLit"] = "blink";
    if (finalReady(s)) l["night"] = "fast";
    else if (s.boatLit) l["night"] = "blink";
    if (c.timeLeft("chew") > 0) l["chew"] = "on";
    if (several(s)) {
      for (const shot of s.jackpots) arrow(shot, "blink");
      if (s.superOn && s.mode !== "none") arrow(SUPER_AT[s.mode], "fast");
      return l;
    }
    if (s.fence > 0 || s.penLit) arrow("pen", "blink");
    else arrow("pen", "on");
    arrow("jeep", s.feedingLit ? "on" : "blink");
    arrow("tower", "on");
    arrow("loop", "on");
    const need =
      s.wish !== null
        ? s.wishNeed
        : s.hunt !== null
          ? s.need
          : s.corner !== null
            ? s.cornerNeed
            : null;
    if (need && !(s.hunt !== null && s.stage === 1)) for (const shot of need) arrow(shot, "blink");
    else if (!need) {
      for (const shot of ["queen", "spiral", "orbit", "wings", "top"]) arrow(shot, "on");
      if (s.cornerLit) arrow("corner", "blink");
    }
    if (c.timeLeft("attack") > 0) arrow("spiral", "fast");
    if (s.stompLit) arrow("volcano", "fast");
    if (s.feedingLit || s.extraLit > 0) arrow("queen", "fast");
    if (!busy(s) && (s.keyLit || s.boatLit || s.queenLit || finalReady(s))) arrow("queen", "fast");
    if (s.skill) arrow(s.skill, "fast");
    return l;
  },
});
