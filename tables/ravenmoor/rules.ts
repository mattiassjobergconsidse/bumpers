import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";
import {
  drawBall,
  drawDoors,
  drawDuel,
  drawMatch,
  drawNight,
  drawPoints,
  drawPot,
  drawRoom,
  drawStairs,
} from "./pictures";

/**
 * The rules, written from docs/tables/ravenmoor.md. Rule names in the
 * comments (R-…) refer to that file.
 */
const M = 1_000_000;
const SHOTS = ["tower", "loopL", "gallery", "stairs", "loopR"] as const;
type Shot = (typeof SHOTS)[number];
const NAMES: Record<Shot, string> = {
  tower: "BELL TOWER",
  loopL: "CLOISTER",
  gallery: "GALLERY",
  stairs: "STAIRS",
  loopR: "CLOISTER",
};
/** Where the stairs can lead, in the order of the ramp's exits. */
const FLOORS = ["W", "E", "T", "S", "L", "C"] as const;
/** So many different floors start the multiball. */
const FLOORS_NEEDED = 4;
type Floor = (typeof FLOORS)[number];
const FLOOR_NAMES: Record<Floor, string> = {
  W: "WEST WING",
  E: "EAST WING",
  T: "THE ROOF",
  S: "THE CAULDRON",
  L: "TRAPDOOR",
  C: "HIDDEN STAIRS",
};
/** What can count during a night: a shot, the hall, the library, or a knock on something small. */
type Spot = Shot | "hall" | "library" | "knock";
interface Night {
  name: string;
  /** Told at the start. */
  task: string;
  /** Told when it is won. */
  end: string;
  ms: number;
  need: number;
}
const NIGHTS: readonly Night[] = [
  { name: "DUELLING HALL", task: "HIT ANYTHING", end: "LAST ONE STANDING", ms: 40000, need: 16 },
  { name: "THE NIGHT WATCH", task: "LOOPS IN TURNS", end: "DAWN AT LAST", ms: 60000, need: 4 },
  { name: "LOST SOULS", task: "CHASE THE LAMP", end: "LAID TO REST", ms: 55000, need: 3 },
  { name: "BROKEN SEALS", task: "CLOSE THE SEALS", end: "SEALED AGAIN", ms: 60000, need: 4 },
  { name: "FORBIDDEN BOOKS", task: "BOOKS TO HALL", end: "ALL BOOKS LOCKED", ms: 60000, need: 4 },
  { name: "FULL MOON", task: "SHOTS ADD TIME", end: "THE MOON IS DOWN", ms: 26000, need: 6 },
];
const SEALS = ["tower", "loopL", "stairs"] as const;
const LANES = ["outL", "inL", "inR", "outR"] as const;
type Mode = "none" | "floors" | "brew" | "midnight" | "cup" | "room13" | "ball" | "reckoning";
/** R-SPIRITS: each of them loves one thing in the house. */
const SPIRITS = [
  { name: "DROWNED ABBESS", likes: "LOOPS PAY MORE" },
  { name: "BLIND STARGAZER", likes: "SPIN THE CLOCK" },
  { name: "THE BELLRINGER", likes: "RING THE BELL" },
  { name: "WALLED-UP MONK", likes: "CLIMB THE RAMPS" },
] as const;
/** R-PATH: so many shots in combinations for each step. */
const TOUR = [4, 10, 18, 28] as const;
/** R-RITE: three circles, each with its own shots. */
const CIRCLES = [
  { name: "AIR", task: "FOUR LOOPS", need: 4, prize: 25 },
  { name: "FIRE", task: "FOUR RAMPS", need: 4, prize: 50 },
  { name: "BONE", task: "30 SMALL HITS", need: 30, prize: 75 },
] as const;
const PLAYED_FOR_RITE = ["floors", "brew", "midnight", "cup"] as const;
/** R-RELICS: the seven lost things. */
const TREASURE = ["floors", "brew", "midnight", "cup", "spirits", "recipe", "match"] as const;
const GIFTS = ["GOLD", "WARD", "TOME", "OMEN"] as const;
type Goal = "Nights" | "Floors" | "Brew" | "Warden" | "Roof";
const GOALS: readonly Goal[] = ["Nights", "Floors", "Brew", "Warden", "Roof"];
/** So many different nights make the goal. */
const NIGHTS_NEEDED = 3;
/** So many goals open room 13, once. */
const ROOM_AT = 3;
const ROOM_KNOCKS = 26;
const TITLES: Record<Exclude<Mode, "none">, string> = {
  floors: "THE STAIRS WAKE",
  brew: "THE BREW BOILS",
  midnight: "MIDNIGHT",
  cup: "THE RAVEN CUP",
  room13: "ROOM 13",
  ball: "THE WINTER RITE",
  reckoning: "THE RECKONING",
};
/** Where the super jackpot of each multiball waits. */
const SUPER_AT: Record<Exclude<Mode, "none">, string> = {
  floors: "THE HALL",
  brew: "THE STAIRS",
  midnight: "THE WARDEN",
  cup: "THE ROOF GOAL",
  room13: "",
  ball: "",
  reckoning: "THE HALL",
};
type Picture = {
  what: "doors" | "stairs" | "ball" | "points" | "match" | "pot";
  title: string;
  line: string;
};

interface State {
  mode: Mode;
  jackpots: Shot[];
  value: number;
  superOn: boolean;
  /** Which way the stairs lead now, and the floors that have been visited. */
  floor: Floor;
  seen: Floor[];
  floorsReady: boolean;
  /** Times up the stairs, and how many of the surprises have been met. */
  climbs: number;
  tricks: number;
  keys: boolean[];
  candles: boolean[];
  lanes: boolean[];
  /** Balls that may go into the pot, and those that are in it. */
  lockLit: number;
  locks: number;
  nightLit: boolean;
  night: number | null;
  nightHits: number;
  roam: Shot | null;
  /** The night that starts next. */
  next: number;
  /** Seals that are closed; which side circles next; carrying a book. */
  pipes: Shot[];
  circle: Shot;
  book: boolean;
  nightsWon: number[];
  spins: number;
  /** The warden: is his ward down, hits this time, duels won. */
  ward: boolean;
  duel: number | null;
  duels: number;
  /** Goals in the match against the wraiths, and what the ball has done up there this time. */
  mine: number;
  foes: number;
  onRoof: boolean;
  scored: boolean;
  gargoylesHit: number;
  /** Knocks left in room 13, and whether it has been visited. */
  room: number;
  roomDone: boolean;
  goalValue: number;
  /** The spirit who is out, who comes next, and those who have been out. */
  spirit: number | null;
  nextSpirit: number;
  spiritValue: number;
  calls: number;
  met: number[];
  /** Shots in combinations, steps of the tour, and the step that waits at the library. */
  strolls: number;
  tour: number;
  tourLit: number;
  /** All points are multiplied by this while the clock "times" runs. */
  times: number;
  words: number;
  recipe: Shot[];
  /** Multiballs that have been played, the ball itself, and the lost things. */
  played: string[];
  circle3: number;
  circleHits: number;
  ballDone: boolean;
  treasure: string[];
  gift: number;
  skills: number;
  cupLit: boolean;
  visits: number;
  goals: Goal[];
  saver: boolean;
  bell: number;
  extraLit: number;
  extraGiven: string[];
  combo: number;
  comboBest: number;
  lastShot: Shot | null;
  bonusX: number;
  shotsMade: number;
  launched: boolean;
  skill: Shot | null;
  show: Picture | null;
}
type C = Ctx<State>;
/** All points go through here, since the tour can multiply them. */
const pay = (c: C, points: number): number =>
  c.score(points * (c.timeLeft("times") > 0 ? c.state.times : 1));
const several = (s: State) => s.mode !== "none";
const roomReady = (s: State) => s.goals.length >= ROOM_AT && !s.roomDone;
const ballReady = (s: State) =>
  PLAYED_FOR_RITE.every((m) => s.played.includes(m)) && !s.ballDone && !several(s);
const finalReady = (s: State) => GOALS.every((g) => s.goals.includes(g));

function goal(c: C, g: Goal): void {
  const s = c.state;
  if (s.goals.includes(g)) return;
  s.goals.push(g);
  s.bonusX++;
}
function lightExtra(c: C, why: string): void {
  const s = c.state;
  if (s.extraGiven.includes(why)) return;
  s.extraGiven.push(why);
  s.extraLit++;
  if (s.show) return; // Told when the picture is over.
  c.say("EXTRA BALL", "IS LIT IN THE HALL", 2500);
  c.sound("award");
}
function show(c: C, what: Picture["what"], title: string, line: string): void {
  c.state.show = { what, title, line };
  c.after("show", 2300);
  c.say("", "", 1);
}
/** R-RELICS: one of the seven lost things has been found. */
function find(c: C, thing: (typeof TREASURE)[number]): void {
  const s = c.state;
  if (s.treasure.includes(thing)) return;
  s.treasure.push(thing);
  s.bonusX++;
  if (s.treasure.length < TREASURE.length) return;
  s.treasure = [];
  c.extraBall();
  show(c, "points", "ALL SEVEN RELICS", short(pay(c, 150 * M)));
  c.sound("knocker");
}
/** Puts stairs, ward and pot where the state says they belong. */
function settle(c: C): void {
  const s = c.state;
  c.coil(`turn.${FLOORS.indexOf(s.floor)}`, "enable");
  c.coil("ward", s.ward ? "lower" : "raise");
  for (const side of ["shieldL", "shieldR"]) c.coil(side, s.saver ? "enable" : "disable");
}
/** The stairs turn to where the next ball should go. */
function turnStairs(c: C): void {
  const s = c.state;
  const free = FLOORS.filter((f) => !s.seen.includes(f));
  if (s.mode === "brew" && s.superOn) s.floor = "S";
  else if (s.mode === "cup") s.floor = "T";
  else if (several(s)) s.floor = s.floor === "W" ? "E" : "W";
  else if (s.lockLit > 0) s.floor = "S";
  else if (s.floorsReady) s.floor = s.floor === "W" ? "E" : "W";
  else s.floor = free[Math.floor(c.random() * free.length)] ?? "W";
  settle(c);
}

// ------------------------------------------------------------------ multiballs

function startMode(c: C, mode: Exclude<Mode, "none">, more: number, value: number): void {
  const s = c.state;
  endNight(c);
  s.mode = mode;
  if (!s.played.includes(mode)) s.played.push(mode);
  s.recipe = [];
  s.jackpots = [...SHOTS];
  s.superOn = false;
  s.value = value;
  c.addBalls(more);
  c.ballSave(mode === "reckoning" ? 25000 : 15000);
  show(c, "ball", TITLES[mode], mode === "reckoning" ? "NOBODY LEAVES" : "MULTIBALL");
  c.sound("multiball");
  turnStairs(c);
}
function endMode(c: C): void {
  const s = c.state;
  if (s.mode === "room13" && s.room > 0) c.say("LOCKED IN", `${s.room} KNOCKS LEFT`, 2500);
  s.mode = "none";
  s.jackpots = [];
  s.superOn = false;
  turnStairs(c);
}
function jackpot(c: C, shot: Shot): boolean {
  const s = c.state;
  if (s.mode === "room13") {
    knock(c, 2);
    c.say("KNOCK KNOCK", short(pay(c, s.value)), 1200);
    c.sound("jackpot");
    s.value += M / 2;
    return true;
  }
  if (s.mode === "ball") {
    circling(c, shot === "loopL" || shot === "loopR" ? 0 : 1);
    c.say("THE CIRCLE GROWS", short(pay(c, s.value)), 1300);
    c.sound("jackpot");
    return true;
  }
  if (!several(s) || !s.jackpots.includes(shot)) return false;
  s.jackpots = s.jackpots.filter((x) => x !== shot);
  c.say("JACKPOT", short(pay(c, s.value)), 1800);
  c.sound("jackpot");
  // Three of the five are enough.
  if (s.jackpots.length > 2 || s.mode === "none") return true;
  s.jackpots = [];
  s.superOn = true;
  c.say("SUPER JACKPOT", SUPER_AT[s.mode], 2500);
  turnStairs(c);
  return true;
}
/** Is the super jackpot waiting here? Then it is paid. */
function superJackpot(c: C, mode: Mode): boolean {
  const s = c.state;
  if (!s.superOn || s.mode !== mode || mode === "none") return false;
  const last = mode === "reckoning";
  const value = pay(c, last ? 200 * M : s.value * 4);
  s.superOn = false;
  s.jackpots = [...SHOTS];
  s.value += 2 * M;
  show(c, "points", last ? "YOU GOT OUT" : "SUPER JACKPOT", short(value));
  c.sound("super");
  if (last) {
    s.goals = [];
    s.seen = [];
    s.nightsWon = [];
    s.duels = 0;
    s.mine = HEAD_START;
    s.foes = 0;
    s.roomDone = false;
    s.played = [];
    s.ballDone = false;
  } else {
    lightExtra(c, mode);
    find(c, mode as (typeof TREASURE)[number]);
  }
  turnStairs(c);
  return true;
}

// ------------------------------------------------------------------ nights (R-NIGHTS)

/** The next night that has not been won, counted from this one. */
function nextNight(s: State, from: number): number {
  for (let k = 0; k < NIGHTS.length; k++) {
    const n = (from + k) % NIGHTS.length;
    if (!s.nightsWon.includes(n)) return n;
  }
  return from % NIGHTS.length;
}
function startNight(c: C): void {
  const s = c.state;
  const night = NIGHTS[s.next] as Night;
  s.night = s.next;
  s.nightLit = false;
  s.nightHits = 0;
  s.pipes = [];
  s.book = false;
  s.circle = "loopL";
  c.after("night", night.ms);
  roam(c);
  show(c, "doors", night.name, night.task);
  c.sound("wave");
}
/** The lost soul, or the next book, moves to another shot. */
function roam(c: C): void {
  const s = c.state;
  if (s.night !== 2 && s.night !== 4) {
    s.roam = null;
    return;
  }
  const next = SHOTS.filter((x) => x !== s.roam);
  s.roam = next[Math.floor(c.random() * next.length)] ?? "stairs";
  // Books lie still for longer than souls wander.
  c.after("roam", s.night === 2 ? 9000 : 15000);
}
function endNight(c: C): void {
  const s = c.state;
  s.night = null;
  s.roam = null;
  c.cancel("night");
  c.cancel("roam");
}
/** Everything that counts right now. */
function nightSpots(s: State): readonly Spot[] {
  if (s.night === 0) return ["knock", ...SHOTS];
  if (s.night === 1) return [s.circle];
  if (s.night === 3) {
    const left = SEALS.filter((p) => !s.pipes.includes(p));
    return left.length > 0 ? left : ["library"];
  }
  if (s.night === 4 && s.book) return ["hall"];
  if (s.night === 5) return SHOTS;
  return s.night !== null && s.roam ? [s.roam] : [];
}
/** Does this count tonight? Then it is paid, and the night may be won. */
function tonight(c: C, spot: Spot): boolean {
  const s = c.state;
  if (s.night === null || !nightSpots(s).includes(spot)) return false;
  const night = NIGHTS[s.night] as Night;
  // In the duelling hall a real shot counts for three.
  s.nightHits = Math.min(night.need, s.nightHits + (s.night === 0 && spot !== "knock" ? 3 : 1));
  const left = night.need - s.nightHits;
  const value = pay(c, spot === "knock" ? M / 2 : (3 + 2 * Math.min(4, s.nightHits)) * M);
  if (left === 0) {
    winNight(c, night, value);
    return true;
  }
  let line = short(value);
  if (s.night === 1) s.circle = s.circle === "loopL" ? "loopR" : "loopL";
  else if (s.night === 2) roam(c);
  else if (s.night === 3 && spot !== "library") {
    s.pipes.push(spot as Shot);
    if (left === 1) line = "NOW TO THE LIBRARY";
  } else if (s.night === 4) {
    s.book = !s.book;
    c.cancel("roam");
    if (s.book) line = "TAKE IT TO THE HALL";
    else roam(c);
  } else if (s.night === 5) c.after("night", Math.min(40000, c.timeLeft("night") + 8000));
  if (spot === "knock") return true;
  c.say(night.name, line, 1400);
  c.sound("saucerHit");
  return true;
}
function winNight(c: C, night: Night, value: number): void {
  const s = c.state;
  const n = s.night ?? 0;
  if (!s.nightsWon.includes(n)) s.nightsWon.push(n);
  endNight(c);
  let points = value + pay(c, 20 * M);
  // Every night leaves something behind.
  if (n === 0 || n === 3) lightLock(c, night.end);
  else if (n === 1) s.bonusX += 2;
  else if (n === 2) {
    s.saver = true;
    settle(c);
  } else if (n === 4) s.goalValue = Math.max(s.goalValue, 10 * M);
  else points += pay(c, 15 * M);
  s.next = nextNight(s, n + 1);
  show(c, "points", night.end, short(points));
  c.sound("super");
  if (s.nightsWon.length >= NIGHTS_NEEDED) goal(c, "Nights");
  if (s.nightsWon.length === 2) lightExtra(c, "nights");
}
/** Small things: targets, bumper and slingshots. They only matter now and then. */
function knock(c: C, count = 1): void {
  const s = c.state;
  if (c.timeLeft("party") > 0) pay(c, 150_000);
  if (s.mode === "ball") circling(c, 2, count);
  if (s.mode !== "room13") {
    tonight(c, "knock");
    return;
  }
  if (s.room <= 0) return;
  s.room = Math.max(0, s.room - count);
  if (s.room > 0) return;
  s.bonusX += 3;
  show(c, "points", "THE DOOR OPENS", short(pay(c, 60 * M)));
  c.sound("super");
  lightExtra(c, "room13");
}
/** The clock lane: 25 turns light the next night. */
function spin(c: C): void {
  const s = c.state;
  pay(c, 50_000);
  c.sound("spinner");
  delight(c, 1);
  if (s.night !== null && s.night !== 5) {
    // Turning the clock back gives a little more time.
    c.after("night", Math.min(NIGHTS[s.night]?.ms ?? 0, c.timeLeft("night") + 400));
    return;
  }
  if (s.night !== null || s.nightLit || several(s) || ++s.spins % 25 !== 0) return;
  s.nightLit = true;
  c.say("A TRIAL AWAITS", "GO TO THE LIBRARY", 2500);
  c.sound("award");
}
function library(c: C): void {
  const s = c.state;
  c.after("libraryOut", 1100);
  pay(c, 500_000);
  if (tonight(c, "library")) return;
  if (s.tourLit > 0) {
    tourStep(c);
    return;
  }
  if (s.nightLit && !several(s) && s.night === null && s.duel === null) {
    startNight(c);
    return;
  }
  knock(c, 2);
  c.sound("lock");
  if (!several(s) && s.night === null) c.say("THE LIBRARY", "SPIN THE CLOCK FIRST");
}

// ------------------------------------------------------------------ spirits, tour and the ball

/** R-SPIRITS: three hits on the clock wake a spirit who loves one part of the house. */
function callSpirit(c: C): void {
  const s = c.state;
  if (s.spirit !== null || several(s) || ++s.calls < 3) return;
  s.calls = 0;
  s.spirit = s.nextSpirit;
  s.nextSpirit = (s.nextSpirit + 1) % SPIRITS.length;
  s.spiritValue = [3 * M, 250_000, 500_000, 3 * M][s.spirit] ?? M;
  c.after("spirit", 30000);
  show(c, "doors", SPIRITS[s.spirit]?.name ?? "", SPIRITS[s.spirit]?.likes ?? "");
  c.sound("wave");
}
/** 0 loop, 1 turn of the clock, 2 bell, 3 ramp. */
function delight(c: C, what: number): void {
  const s = c.state;
  if (s.spirit !== what) return;
  pay(c, s.spiritValue);
  if (what === 0 || what === 3) s.spiritValue += M;
  if (what === 2) s.spiritValue += 50_000;
}
function spiritLeaves(c: C): void {
  const s = c.state;
  if (s.spirit !== null && !s.met.includes(s.spirit)) s.met.push(s.spirit);
  s.spirit = null;
  c.cancel("spirit");
  if (s.met.length === SPIRITS.length) find(c, "spirits");
}
/** R-PATH: shots in combinations take you round the house. The library pays each step. */
function stroll(c: C): void {
  const s = c.state;
  s.strolls++;
  const need = TOUR[s.tour + s.tourLit] ?? 28 + 12 * (s.tour + s.tourLit - 3);
  if (s.strolls >= need) s.tourLit++;
}
function tourStep(c: C): void {
  const s = c.state;
  s.tourLit--;
  s.tour++;
  let line = "";
  if (s.tour === 2) {
    c.extraBall();
    line = "EXTRA BALL";
  } else {
    s.times = s.tour === 1 ? 2 : s.tour <= 4 ? 3 : 4;
    c.after("times", 30000);
    line = `ALL SCORES ${s.times}X`;
  }
  show(c, "doors", `DARK PATH ${s.tour}`, line);
  c.sound(s.tour === 2 ? "knocker" : "super");
}
/** R-RITE: each circle that is finished brings one more ball. */
function circling(c: C, circle: number, count = 1): void {
  const s = c.state;
  const now = CIRCLES[s.circle3];
  if (!now || circle !== s.circle3) return;
  s.circleHits += count;
  if (s.circleHits < now.need) return;
  s.circleHits = 0;
  s.circle3++;
  const value = short(pay(c, now.prize * M));
  const next = CIRCLES[s.circle3];
  c.sound("super");
  if (!next) {
    s.value = 10 * M;
    show(c, "points", "THE RITE IS DONE", value);
    lightExtra(c, "ball");
    return;
  }
  c.addBalls(1);
  c.ballSave(10000);
  show(c, "ball", `${now.name} ${value}`, `${next.name} ${next.task}`);
}
function startBall(c: C): void {
  const s = c.state;
  s.ballDone = true;
  s.circle3 = 0;
  s.circleHits = 0;
  startMode(c, "ball", 1, 3 * M);
  show(c, "ball", "THE WINTER RITE", `${CIRCLES[0].name} ${CIRCLES[0].task}`);
}
/** R-RECIPE: the cook needs two things from the house. */
function cook(c: C, shot: Shot): void {
  const s = c.state;
  if (!s.recipe.includes(shot)) return;
  s.recipe = s.recipe.filter((x) => x !== shot);
  if (s.recipe.length > 0) {
    c.say("ONE THING FOUND", "ONE MORE FOR THE BREW", 1800);
    return;
  }
  c.cancel("recipe");
  show(c, "pot", "THE OLD RECIPE", short(pay(c, 15 * M)));
  c.sound("super");
  find(c, "recipe");
}

// ------------------------------------------------------------------ stairs (R-FLOORS)

/** A floor has been seen. True when there was something to tell. */
function visit(c: C, floor: Floor): boolean {
  const s = c.state;
  if (s.seen.includes(floor) || s.floorsReady) return false;
  s.seen.push(floor);
  pay(c, 4 * M);
  if (s.seen.length >= FLOORS_NEEDED) {
    s.floorsReady = true;
    show(c, "stairs", "THAT IS ENOUGH", "STAIRS START");
    return true;
  }
  if (s.night !== null) return false;
  const line = floor === "C" ? "DOUBLE SHOT" : `${s.seen.length} OF ${FLOORS_NEEDED}`;
  show(c, "stairs", FLOOR_NAMES[floor], line);
  return floor !== "W" && floor !== "E";
}
/** The staircase plays tricks on the spirits. */
function surprise(c: C): void {
  const s = c.state;
  const tricks: (() => [string, string])[] = [
    () => ["PORTRAIT WHISPERS", short(pay(c, 5 * M))],
    () => {
      const hidden = FLOORS.find((f) => !s.seen.includes(f));
      if (!hidden || s.floorsReady) return ["A CREAKY STEP", short(pay(c, 4 * M))];
      visit(c, hidden);
      return ["SECRET DOOR", s.floorsReady ? "STAIRS START" : FLOOR_NAMES[hidden]];
    },
    () => {
      s.bonusX++;
      return ["A FALLING CANDLE", `BONUS ${s.bonusX}X`];
    },
    () => {
      s.saver = true;
      settle(c);
      return ["A HAND FROM THE WALL", "LANES ARE SAFE"];
    },
  ];
  const [title, line] = tricks[s.tricks++ % tricks.length]?.() ?? ["", ""];
  show(c, "stairs", title, line);
  c.sound("award");
}
function stairs(c: C): void {
  const s = c.state;
  shotMade(c, "stairs");
  if (several(s)) {
    c.after("turnNext", 1500);
    return;
  }
  if (s.floorsReady) {
    s.floorsReady = false;
    s.seen = [];
    goal(c, "Floors");
    startMode(c, "floors", 2, 8 * M);
    return;
  }
  const floor = s.floor;
  if (floor === "T") toRoof(c);
  if (floor === "C") c.after("back", 7000);
  s.climbs++;
  if (!visit(c, floor) && s.night === null) {
    if (s.climbs % 2 === 0) surprise(c);
    else if (floor === "C") c.say("HIDDEN STAIRS", "NEXT SHOT IS DOUBLE", 2200);
  }
  // The ball must be through before the stairs turn.
  c.after("turnNext", 1500);
}

// ------------------------------------------------------------------ the pot (R-BREW)

/** Keys, candles and lanes each light one ball for the pot. */
function lightLock(c: C, what: string): void {
  const s = c.state;
  pay(c, 3 * M);
  if (s.lockLit + s.locks >= 3 || several(s)) {
    c.say(what, "3M");
  } else {
    s.lockLit++;
    c.say(what, "STAIRS TO THE BREW", 2500);
    turnStairs(c);
  }
  c.sound("award");
}
function key(c: C, i: number): void {
  const s = c.state;
  pay(c, 250_000);
  c.sound("target");
  knock(c);
  s.keys[i] = true;
  if (!s.keys.every(Boolean)) return;
  s.keys = [false, false, false];
  lightLock(c, "ALL THE RUNES");
}
function candle(c: C, i: number): void {
  const s = c.state;
  pay(c, 250_000);
  c.sound("target");
  knock(c);
  s.candles[i] = true;
  if (!s.candles.every(Boolean)) return;
  s.candles = [false, false];
  lightLock(c, "THE CANDLES BURN");
}
function cauldron(c: C): void {
  const s = c.state;
  c.after("potOut", 1300);
  c.after("potHit", 900);
  if (superJackpot(c, "brew")) return;
  if (several(s)) {
    pay(c, M);
    c.sound("lock");
    return;
  }
  if (s.lockLit > 0) {
    s.lockLit--;
    s.locks++;
    pay(c, 5 * M);
    c.sound("lock");
    if (s.locks >= 3) {
      s.locks = 0;
      goal(c, "Brew");
      startMode(c, "brew", 0, 9 * M);
      c.releaseBalls("cauldron", 2);
      return;
    }
    // This ball stays in the pot; another one is put in play.
    c.cancel("potOut");
    c.lockBall("cauldron");
    c.ballSave(8000);
    turnStairs(c);
    show(c, "pot", "IN THE CAULDRON", `${3 - s.locks} MORE`);
    return;
  }
  const brews: (() => [string, string])[] = [
    () => ["NIGHTSHADE", short(pay(c, 5 * M))],
    () => {
      s.bonusX++;
      return ["WOLFSBANE", `BONUS ${s.bonusX}X`];
    },
    () => {
      s.saver = true;
      settle(c);
      return ["ROWAN BARK", "LANES ARE SAFE"];
    },
    () => ["RAVEN'S BLOOD", short(pay(c, 10 * M))],
  ];
  const [title, line] = brews[Math.floor(c.random() * brews.length)]?.() ?? ["", ""];
  show(c, "doors", title, line);
  c.sound("award");
  if (s.night !== null || s.recipe.length > 0) return;
  const from = Math.floor(c.random() * SHOTS.length);
  s.recipe = [SHOTS[from] as Shot, SHOTS[(from + 2) % SHOTS.length] as Shot];
  c.after("recipe", 45000);
}

// ------------------------------------------------------------------ the warden (R-WARDEN)

function ward(c: C): void {
  const s = c.state;
  pay(c, M);
  c.sound("saucerHit");
  c.after("wardenHit", 700);
  s.ward = true;
  if (several(s) || s.night !== null) {
    c.after("wardBack", 12000);
    settle(c);
    return;
  }
  s.duel = 2;
  c.after("duel", 35000);
  c.say("HIS WARD BREAKS", "SHOOT THE WARDEN", 2200);
  c.sound("alarm");
  settle(c);
}
function count(c: C): void {
  const s = c.state;
  c.after("countOut", 1000);
  c.after("wardenHit", 900);
  if (superJackpot(c, "midnight")) return;
  pay(c, 2 * M);
  c.sound("explosion");
  knock(c, 2);
  if (s.duel === null || several(s)) return;
  s.duel--;
  if (s.duel > 0) {
    c.after("duel", c.timeLeft("duel") + 8000);
    return;
  }
  s.duel = null;
  s.duels++;
  c.cancel("duel");
  c.after("wardBack", 1800);
  if (s.duels % 2 === 0) {
    goal(c, "Warden");
    startMode(c, "midnight", 2, 10 * M);
    return;
  }
  show(c, "points", "THE WARDEN FALLS", short(pay(c, 15 * M)));
  c.sound("super");
}
function endDuel(c: C): void {
  const s = c.state;
  s.duel = null;
  s.ward = false;
  c.cancel("duel");
  c.cancel("wardBack");
}

// ------------------------------------------------------------------ the roof (R-ROOF)

/** A match against the wraiths: first to three, and the spirits start one up. One ball only. */
const HEAD_START = 1;
const matchOn = (s: State) => !several(s) && !s.cupLit;
function toRoof(c: C): void {
  const s = c.state;
  s.onRoof = true;
  s.scored = false;
  s.gargoylesHit = 0;
}
function roofGoal(c: C): void {
  const s = c.state;
  c.after("goalOut", 900);
  if (superJackpot(c, "cup")) return;
  s.scored = true;
  const value = pay(c, s.goalValue);
  c.sound("jackpot");
  if (!matchOn(s)) {
    c.say("GOAL", short(value), 1800);
    return;
  }
  s.mine++;
  if (s.mine < 3) {
    show(c, "match", `GOAL ${short(value)}`, "");
    return;
  }
  s.mine = HEAD_START;
  s.foes = 0;
  s.cupLit = true;
  find(c, "match");
  show(c, "points", "MATCH WON CUP IS LIT", "BELL TOWER");
}
/** The ball leaves the roof. Without a goal the wraiths take over, unless the gargoyles scared them. */
function leaveRoof(c: C): void {
  const s = c.state;
  if (!s.onRoof) return;
  s.onRoof = false;
  if (s.scored || !matchOn(s)) return;
  if (c.random() < Math.min(0.75, 0.3 + 0.15 * s.gargoylesHit)) {
    show(c, "match", "THE WRAITHS MISS", "");
    return;
  }
  s.foes++;
  c.sound("alarm");
  if (s.foes < 3) {
    show(c, "match", "THE WRAITHS SCORE", "");
    return;
  }
  s.mine = HEAD_START;
  s.foes = 0;
  s.goalValue = 3 * M;
  c.say("THE WRAITHS WIN", "PLAY AGAIN", 2500);
}
function gargoyle(c: C): void {
  const s = c.state;
  pay(c, 200_000);
  c.sound("target");
  s.gargoylesHit++;
  s.goalValue = Math.min(15 * M, s.goalValue + M);
  c.say("GARGOYLE", `GOAL IS ${short(s.goalValue)}`, 1200);
  knock(c);
}

// ------------------------------------------------------------------ hall (R-HALL)

function hall(c: C): void {
  const s = c.state;
  c.after("hallOut", 1200);
  if (superJackpot(c, "floors") || superJackpot(c, "reckoning")) return;
  pay(c, M);
  if (tonight(c, "hall")) return;
  if (s.extraLit > 0) {
    s.extraLit--;
    c.extraBall();
    c.say("EXTRA BALL", "", 3000);
    c.sound("knocker");
    return;
  }
  if (several(s)) {
    knock(c, 2);
    c.sound("lock");
    return;
  }
  if (finalReady(s) && s.night === null && s.duel === null) {
    startMode(c, "reckoning", 3, 20 * M);
    return;
  }
  if (ballReady(s) && s.night === null && s.duel === null) {
    startBall(c);
    return;
  }
  if (roomReady(s) && s.night === null && s.duel === null) {
    s.roomDone = true;
    s.room = ROOM_KNOCKS;
    startMode(c, "room13", 1, 3 * M);
    return;
  }
  s.visits++;
  if (s.visits % 3 !== 0) {
    c.say("KNOCK THREE TIMES", `${3 - (s.visits % 3)} MORE`);
    c.sound("shot");
    return;
  }
  const gifts: (() => [string, string])[] = [
    () => ["A PURSE OF GOLD", short(pay(c, 10 * M))],
    () => {
      s.saver = true;
      settle(c);
      return ["A WARD", "LANES ARE SAFE"];
    },
    () => {
      s.bonusX += 2;
      return ["AN OLD TOME", `BONUS ${s.bonusX}X`];
    },
    () => {
      s.nightLit = true;
      return ["AN OMEN", "A TRIAL IS LIT"];
    },
  ];
  const [title, line] = gifts[s.gift % gifts.length]?.() ?? ["", ""];
  s.gift = (s.gift + 1) % gifts.length;
  show(c, "doors", title, line);
  c.sound("award");
}
/** The launch button chooses the present. */
const choosing = (s: State) => s.launched && !several(s) && s.visits % 3 === 2;
function otherGift(c: C): void {
  const s = c.state;
  if (!choosing(s)) return;
  s.gift = (s.gift + 1) % GIFTS.length;
  c.say("AN OFFER", GIFTS[s.gift], 1200);
  c.sound("lane");
}

// ------------------------------------------------------------------ shots

function shotMade(c: C, shot: Shot): void {
  const s = c.state;
  s.shotsMade++;
  if (s.skill) {
    const hit = s.skill === shot;
    s.skill = null;
    c.cancel("skill");
    if (hit) {
      // Each one is worth more, and the second and third bring something along.
      s.skills++;
      const value = short(pay(c, (5 + 5 * Math.min(5, s.skills)) * M));
      c.say("SKILL SHOT", value, 2500);
      c.sound("super");
      if (s.skills === 2) {
        s.saver = true;
        settle(c);
      }
      if (s.skills === 3) lightLock(c, `SKILL SHOT ${value}`);
      return;
    }
  }
  const chained = c.timeLeft("combo") > 0 && s.lastShot !== shot;
  s.combo = chained ? Math.min(9, s.combo + 1) : 1;
  s.comboBest = Math.max(s.comboBest, s.combo);
  s.lastShot = shot;
  c.after("combo", 5000);
  if (chained) stroll(c);
  delight(c, shot === "loopL" || shot === "loopR" ? 0 : 3);
  if (c.timeLeft("party") > 0) pay(c, M / 2);
  if (jackpot(c, shot)) return;
  cook(c, shot);
  const twice = c.timeLeft("back") > 0 && shot !== "stairs" ? 2 : 1;
  if (twice === 2) c.cancel("back");
  if (tonight(c, shot)) return;
  const value = pay(c, (chained ? s.combo : 1) * M * twice);
  if (chained) {
    c.say(`${s.combo}-WAY COMBO`, short(value));
    c.sound(`combo+${s.combo - 2}`);
    if (s.combo === 5) lightExtra(c, "combo");
  } else {
    c.say(twice === 2 ? "DOUBLE SHOT" : NAMES[shot], short(value));
    c.sound("shot");
  }
}
/** The gallery leads to the roof as well, so that floor is done. */
function gallery(c: C): void {
  const s = c.state;
  shotMade(c, "gallery");
  toRoof(c);
  if (several(s)) return;
  visit(c, "T");
  if (s.floor === "T") turnStairs(c);
}
function tower(c: C): void {
  const s = c.state;
  shotMade(c, "tower");
  if (!s.cupLit || several(s)) return;
  s.cupLit = false;
  goal(c, "Roof");
  startMode(c, "cup", 2, 8 * M);
}
/** Loops count when the ball goes up one side and over the top. */
function overTop(c: C): void {
  for (const shot of ["loopL", "loopR"] as const) {
    if (c.timeLeft(`arm-${shot}`) <= 0) continue;
    c.cancel(`arm-${shot}`);
    shotMade(c, shot);
    return;
  }
}

// ------------------------------------------------------------------ lanes and bell

/** R-MOOR: the four letters light a lock and guard the side lanes once. */
function lane(c: C, i: number): void {
  const s = c.state;
  pay(c, 250_000);
  c.sound("lane");
  s.lanes[i] = true;
  if (!s.lanes.every(Boolean)) return;
  s.lanes = [false, false, false, false];
  s.bonusX++;
  s.saver = true;
  settle(c);
  lightLock(c, "M-O-O-R");
  // R-HOUR: every third time the whole floor joins in.
  if (++s.words % 3 !== 0) return;
  c.after("party", 30000);
  show(c, "ball", "THE WITCHING HOUR", "EVERY HIT COUNTS");
  c.sound("wave");
}
/** The sign swung out and caught the ball: it hops over the rail to the flippers. */
const shield = (side: "L" | "R") => (c: C) => {
  const s = c.state;
  c.after(`shieldOut${side}`, 500);
  c.say("THE WARD HOLDS", "BACK IN PLAY", 2500);
  c.sound("save");
  // Nothing is used up while lost balls come back anyway.
  if (!c.ballSaved) s.saver = false;
};
const shieldOut = (side: "L" | "R") => (c: C) => {
  c.coil(`shield${side}`, "fire");
  settle(c);
};
function turnLanes(c: C, by: number): void {
  const old = c.state.lanes;
  c.state.lanes = old.map((_, i) => old[(i - by + 4) % 4] ?? false);
}
function bell(c: C): void {
  const s = c.state;
  pay(c, 100_000);
  c.sound("bumper");
  delight(c, 2);
  knock(c);
  if (++s.bell % 20 !== 0) return;
  c.say("THE GREAT BELL", short(pay(c, 5 * M)));
}
/** The slingshots also choose which night comes next. */
function sling(c: C): void {
  const s = c.state;
  pay(c, 50_000);
  c.sound("sling");
  knock(c);
  if (s.night === null) s.next = nextNight(s, s.next + 1);
}
const arm = (shot: Shot) => (c: C) => c.after(`arm-${shot}`, 2500);

export default defineRules<State>({
  ballSaveMs: 15000,
  initial: () => ({
    mode: "none",
    jackpots: [],
    value: 0,
    superOn: false,
    floor: "T",
    seen: [],
    floorsReady: false,
    climbs: 0,
    tricks: 0,
    keys: [false, false, false],
    candles: [false, false],
    lanes: [false, false, false, false],
    lockLit: 0,
    locks: 0,
    nightLit: true,
    night: null,
    nightHits: 0,
    roam: null,
    next: 0,
    pipes: [],
    circle: "loopL",
    book: false,
    nightsWon: [],
    spins: 0,
    ward: false,
    duel: null,
    duels: 0,
    mine: HEAD_START,
    foes: 0,
    onRoof: false,
    scored: false,
    gargoylesHit: 0,
    room: 0,
    roomDone: false,
    goalValue: 3 * M,
    spirit: null,
    nextSpirit: 0,
    spiritValue: 0,
    calls: 0,
    met: [],
    strolls: 0,
    tour: 0,
    tourLit: 0,
    times: 2,
    words: 0,
    recipe: [],
    played: [],
    circle3: 0,
    circleHits: 0,
    ballDone: false,
    treasure: [],
    gift: 0,
    skills: 0,
    cupLit: false,
    visits: 0,
    goals: [],
    saver: false,
    bell: 0,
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
    // A night that was cut short can be tried again at once.
    if (s.night !== null) s.nightLit = true;
    endNight(c);
    endDuel(c);
    spiritLeaves(c);
    s.recipe = [];
    s.combo = 0;
    s.launched = false;
    s.show = null;
    s.skill = SHOTS[Math.floor(c.random() * SHOTS.length)] ?? "stairs";
    s.onRoof = false;
    c.showLocked("cauldron", s.locks);
    turnStairs(c);
  },
  onMultiballEnd: (c) => {
    if (several(c.state)) endMode(c);
  },
  bonus: (c) => {
    const s = c.state;
    const nights = s.nightsWon.length * 4 * M;
    const total = (s.shotsMade * 300_000 + nights + s.comboBest * M) * s.bonusX;
    s.bonusX = 1;
    return total;
  },
  on: {
    launched: (c) => {
      const s = c.state;
      if (s.launched) return;
      s.launched = true;
      c.after("skill", 15000);
    },
    "input:left": (c) => turnLanes(c, -1),
    "input:right": (c) => turnLanes(c, 1),
    "input:launch": otherGift,
    "timer:spirit": (c) => {
      spiritLeaves(c);
      if (!c.state.show) c.say("AT PEACE", "THE SPIRIT FADES", 1800);
    },
    "timer:recipe": (c) => {
      c.state.recipe = [];
    },
    "switch:loopLLow": arm("loopL"),
    "switch:loopRLow": arm("loopR"),
    "switch:loopTop": overTop,
    "switch:towerMade": tower,
    "switch:galleryMade": gallery,
    "switch:stairsMade": stairs,
    "switch:cauldron": cauldron,
    "switch:ward": ward,
    "switch:warden": count,
    "switch:hall": hall,
    "switch:library": library,
    "switch:spinR": spin,
    "switch:clock": (c) => {
      pay(c, M);
      c.sound("target");
      for (let i = 0; i < 3; i++) spin(c);
      callSpirit(c);
    },
    "switch:rune1": (c) => key(c, 0),
    "switch:rune2": (c) => key(c, 1),
    "switch:rune3": (c) => key(c, 2),
    "switch:candle1": (c) => candle(c, 0),
    "switch:candle2": (c) => candle(c, 1),
    "switch:goal": roofGoal,
    "switch:pipe": leaveRoof,
    "switch:shieldL": shield("L"),
    "switch:shieldR": shield("R"),
    "timer:shieldOutL": shieldOut("L"),
    "timer:shieldOutR": shieldOut("R"),
    "switch:gargoyle1": gargoyle,
    "switch:gargoyle2": gargoyle,
    "switch:vane": (c) => {
      pay(c, 100_000);
      c.sound("spinner");
    },
    "switch:bell": bell,
    "switch:outL": (c) => lane(c, 0),
    "switch:inL": (c) => lane(c, 1),
    "switch:inR": (c) => lane(c, 2),
    "switch:outR": (c) => lane(c, 3),
    "switch:slingL": (c) => {
      sling(c);
    },
    "switch:slingR": (c) => {
      sling(c);
    },
    "timer:skill": (c) => {
      c.state.skill = null;
    },
    "timer:turnNext": turnStairs,
    "timer:roam": roam,
    "timer:libraryOut": (c) => c.coil("library", "fire"),
    "timer:hallOut": (c) => c.coil("hall", "fire"),
    "timer:potOut": (c) => c.coil("cauldron", "fire"),
    "timer:countOut": (c) => c.coil("warden", "fire"),
    "timer:goalOut": (c) => c.coil("goal", "fire"),
    "timer:wardBack": (c) => {
      const s = c.state;
      if (s.duel !== null) return;
      // In Midnight the way to the warden stays open.
      s.ward = s.mode === "midnight";
      if (s.ward) c.after("wardBack", 3000);
      settle(c);
    },
    "timer:duel": (c) => {
      endDuel(c);
      settle(c);
      c.say("HE RAISES IT AGAIN");
    },
    "timer:night": (c) => {
      endNight(c);
      c.say("THE TRIAL IS OVER", "SPIN THE CLOCK AGAIN", 2200);
      c.sound("drain");
    },
    "timer:show": (c) => {
      const s = c.state;
      s.show = null;
      if (s.extraLit > 0) c.say("EXTRA BALL", "IS LIT IN THE HALL", 2200);
      else if (several(s)) return;
      else if (finalReady(s)) c.say("THE RECKONING", "GO TO THE HALL", 2500);
      else if (ballReady(s)) c.say("THE WINTER RITE", "GO TO THE HALL", 2500);
      else if (roomReady(s)) c.say("ROOM 13 IS OPEN", "GO TO THE HALL", 2500);
    },
  },
  music: (c) => {
    const s = c.state;
    if (!s.launched) return ["waiting", 0];
    if (s.mode === "room13") return ["room13", s.room <= ROOM_KNOCKS / 2 ? 1 : 0];
    if (s.mode === "ball") return ["night", s.circle3 >= 1 ? 1 : 0];
    if (s.mode !== "none") return [s.mode, s.superOn ? 2 : s.jackpots.length <= 3 ? 1 : 0];
    if (s.duel !== null) return ["duel", s.duel === 1 ? 1 : 0];
    if (s.night !== null) return ["night", s.nightHits * 2 >= (NIGHTS[s.night]?.need ?? 0) ? 1 : 0];
    const progress = s.goals.length + s.nightsWon.length + s.seen.length / 2 + s.locks / 2;
    return ["main", progress >= 4 ? 2 : progress >= 1.5 ? 1 : 0];
  },
  launchLabel: (c) => (choosing(c.state) ? (GIFTS[c.state.gift] ?? "") : ""),
  picture: (c) => {
    const s = c.state;
    if (s.show) {
      const t = 1 - c.timeLeft("show") / 2300;
      const { what, title, line } = s.show;
      if (what === "doors") return drawDoors(t, title, line);
      if (what === "stairs") return drawStairs(t, title, line);
      if (what === "match") return drawMatch(s.mine, s.foes, title, c.time);
      if (what === "pot") return drawPot(s.locks, title, line, t);
      if (what === "ball") return drawBall(t, title, line);
      return drawPoints(title, line);
    }
    if (s.night !== null) {
      const seconds = Math.ceil(c.timeLeft("night") / 1000);
      const night = NIGHTS[s.night] as Night;
      return drawNight(s.night + 1, night.name, s.nightHits, night.need, seconds, c.time);
    }
    if (s.mode === "room13") return drawRoom(s.room, ROOM_KNOCKS, c.time);
    if (s.duel !== null) return drawDuel(s.duel, Math.ceil(c.timeLeft("duel") / 1000), c.time);
    return null;
  },
  status: (c) => {
    const s = c.state;
    if (!s.launched) return "SHOOT THE LIT ARROW";
    if (s.mode === "ball") {
      const circle = CIRCLES[s.circle3];
      return circle ? `${circle.name}: ${circle.need - s.circleHits} MORE` : "HOLD THE CIRCLE";
    }
    if (s.superOn && s.mode !== "none") return `SUPER AT ${SUPER_AT[s.mode]}`.slice(0, 21);
    if (s.mode !== "none") return TITLES[s.mode];
    if (finalReady(s)) return "RECKONING IN THE HALL";
    if (ballReady(s)) return "RITE IN THE HALL";
    if (roomReady(s)) return "ROOM 13 IN THE HALL";
    if (s.floorsReady) return "STAIRS ARE READY";
    if (s.cupLit) return "CUP IN THE TOWER";
    if (s.tourLit > 0) return "DARK PATH AT LIBRARY";
    if (s.spirit !== null)
      return `${SPIRITS[s.spirit]?.name} ${Math.ceil(c.timeLeft("spirit") / 1000)}`;
    if (s.recipe.length > 0) return "FIND HERBS: BLINKING";
    if (c.timeLeft("times") > 0) return `ALL SCORES ${s.times}X`;
    if (s.nightLit) return `NEXT: ${NIGHTS[s.next]?.name}`;
    if (s.lockLit > 0) return "STAIRS TO THE BREW";
    return `STAIRS: ${FLOOR_NAMES[s.floor]}`;
  },
  lamps: (c) => {
    const s = c.state;
    const l: Lamps = {};
    const arrow = (shot: string, how: "on" | "blink" | "fast") => {
      l[`${shot}Arrow`] = how;
    };
    if (c.ballSaved) l["shootAgain"] = "blink";
    else if (c.extraBalls > 0) l["shootAgain"] = "on";
    for (const [i, id] of LANES.entries()) if (s.lanes[i]) l[`${id}Lamp`] = "on";
    if (s.saver) {
      l["outLLamp"] = "blink";
      l["outRLamp"] = "blink";
    }
    for (let i = 0; i < 3; i++) l[`key${i + 1}Lamp`] = s.keys[i] ? "on" : "off";
    for (let i = 0; i < 2; i++) l[`candle${i + 1}Lamp`] = s.candles[i] ? "on" : "off";
    for (const f of FLOORS) if (s.seen.includes(f)) l[`floor${f}`] = "on";
    l[`floor${s.floor}`] = "blink";
    for (const i of s.nightsWon) l[`night${i + 1}`] = "on";
    if (s.night !== null) l[`night${s.night + 1}`] = "fast";
    else if (s.nightLit && !several(s)) l[`night${s.next + 1}`] = "blink";
    for (const g of s.goals) l[`goal${g}`] = "on";
    for (let i = 0; i < s.duels % 2; i++) l[`duel${i + 1}`] = "on";
    if (c.timeLeft("wardenHit") > 0) l["wardenHit"] = "on";
    if (c.timeLeft("potHit") > 0) l["potHit"] = "on";
    if (s.lockLit > 0) l["lockLit"] = "blink";
    else if (s.locks > 0) l["lockLit"] = "on";
    if (s.extraLit > 0) {
      l["extraLit"] = "blink";
      arrow("hall", "blink");
    }
    if (finalReady(s)) l["reckoning"] = "fast";
    else if (roomReady(s) || ballReady(s)) l["reckoning"] = "blink";
    l["goalArrow"] = s.superOn && s.mode === "cup" ? "fast" : "on";
    l["gargoyleLamp"] = "on";
    l["vaneLamp"] = "on";
    if (s.mode === "room13") for (const shot of SHOTS) arrow(shot, "blink");
    if (s.mode === "ball") {
      for (const [i, shot] of SHOTS.entries()) {
        if (s.circle3 > 2 || s.circle3 === (i === 1 || i === 4 ? 0 : 1)) arrow(shot, "blink");
      }
      return l;
    }
    if (several(s)) {
      for (const shot of s.jackpots) arrow(shot, "blink");
      if (!s.superOn) return l;
      if (s.mode === "brew" || s.mode === "cup") arrow("stairs", "fast");
      if (s.mode === "cup") arrow("gallery", "fast");
      if (s.mode === "midnight") arrow("warden", "fast");
      if (s.mode === "floors" || s.mode === "reckoning") arrow("hall", "fast");
      return l;
    }
    if (s.night !== null) {
      for (const spot of nightSpots(s)) if (spot !== "knock") arrow(spot, "blink");
    } else for (const shot of SHOTS) arrow(shot, s.recipe.includes(shot) ? "blink" : "on");
    if (s.duel !== null) arrow("warden", "fast");
    else arrow("warden", "on");
    if (s.cupLit) arrow("tower", "fast");
    if (s.floorsReady) arrow("stairs", "fast");
    if (finalReady(s) || roomReady(s) || ballReady(s)) arrow("hall", "fast");
    else l["hallArrow"] ??= "on";
    if (s.nightLit && s.night === null) {
      l["nightLit"] = "blink";
      arrow("library", "fast");
    } else if (s.night === null) arrow("clock", "on");
    if (s.tourLit > 0) arrow("library", "fast");
    if (s.skill) arrow(s.skill, "fast");
    return l;
  },
});
