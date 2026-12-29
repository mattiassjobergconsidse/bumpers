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
 * The rules, written from docs/tables/hotel-hullabaloo.md. Rule names in the
 * comments (R-…) refer to that file.
 */
const M = 1_000_000;
const SHOTS = ["lift", "loopL", "balcony", "stairs", "loopR"] as const;
type Shot = (typeof SHOTS)[number];
const NAMES: Record<Shot, string> = {
  lift: "GOING UP",
  loopL: "LONG CORRIDOR",
  balcony: "BALCONY",
  stairs: "STAIRS",
  loopR: "LONG CORRIDOR",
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
  S: "THE KITCHEN",
  L: "LAUNDRY CHUTE",
  C: "BACK STAIRS",
};
/** What can count during a night: a shot, the lobby, the desk, or a knock on something small. */
type Spot = Shot | "lobby" | "desk" | "knock";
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
  { name: "PILLOW FIGHT", task: "HIT ANYTHING", end: "FEATHERS EVERYWHERE", ms: 40000, need: 16 },
  { name: "BALLROOM", task: "LOOPS IN TURNS", end: "THE LAST WALTZ", ms: 60000, need: 4 },
  { name: "SLEEPWALKERS", task: "CHASE THE LAMP", end: "SOUND ASLEEP", ms: 55000, need: 3 },
  { name: "NOISY PIPES", task: "SHUT THE PIPES", end: "SILENCE AT LAST", ms: 60000, need: 4 },
  { name: "LOST LUGGAGE", task: "BAGS TO LOBBY", end: "ALL BAGS FOUND", ms: 60000, need: 4 },
  { name: "FULL MOON", task: "SHOTS ADD TIME", end: "THE MOON IS DOWN", ms: 26000, need: 6 },
];
const PIPES = ["lift", "loopL", "stairs"] as const;
const LANES = ["outL", "inL", "inR", "outR"] as const;
type Mode = "none" | "floors" | "soup" | "midnight" | "cup" | "room13" | "ball" | "checkout";
/** R-GUESTS: each of them loves one thing in the house. */
const GUESTS = [
  { name: "LADY LOOPS", likes: "LOOPS PAY MORE" },
  { name: "DOCTOR TWIST", likes: "SPIN THE CLOCK" },
  { name: "MAJOR DINGDONG", likes: "RING THE GONG" },
  { name: "MISS STEPS", likes: "CLIMB THE RAMPS" },
] as const;
/** R-TOUR: so many shots in combinations for each step. */
const TOUR = [4, 10, 18, 28] as const;
/** R-GRANDBALL: three dances, each with its own shots. */
const DANCES = [
  { name: "WALTZ", task: "FOUR LOOPS", need: 4, prize: 25 },
  { name: "TANGO", task: "FOUR RAMPS", need: 4, prize: 50 },
  { name: "POLKA", task: "30 SMALL HITS", need: 30, prize: 75 },
] as const;
const BALLS_FOR_DANCE = ["floors", "soup", "midnight", "cup"] as const;
/** R-TREASURE: the seven lost things. */
const TREASURE = ["floors", "soup", "midnight", "cup", "guests", "recipe", "match"] as const;
const GIFTS = ["TOWELS", "PORTER", "BREAKFAST", "WAKE-UP"] as const;
type Goal = "Nights" | "Floors" | "Soup" | "Waiter" | "Roof";
const GOALS: readonly Goal[] = ["Nights", "Floors", "Soup", "Waiter", "Roof"];
/** So many different nights make the goal. */
const NIGHTS_NEEDED = 3;
/** So many goals open room 13, once. */
const ROOM_AT = 3;
const ROOM_KNOCKS = 26;
const TITLES: Record<Exclude<Mode, "none">, string> = {
  floors: "ALL FLOORS",
  soup: "SOUP IS SERVED",
  midnight: "MIDNIGHT",
  cup: "ROOFTOP CUP",
  room13: "ROOM 13",
  ball: "THE GRAND BALL",
  checkout: "CHECKOUT",
};
/** Where the super jackpot of each multiball waits. */
const SUPER_AT: Record<Exclude<Mode, "none">, string> = {
  floors: "THE LOBBY",
  soup: "THE STAIRS",
  midnight: "THE COUNT",
  cup: "THE ROOF GOAL",
  room13: "",
  ball: "",
  checkout: "THE LOBBY",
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
  bells: boolean[];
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
  /** Pipes that are quiet; which side dances next; carrying a bag. */
  pipes: Shot[];
  dance: Shot;
  bag: boolean;
  nightsWon: number[];
  spins: number;
  /** The count: is his tray on the floor, hits this time, duels won. */
  tray: boolean;
  duel: number | null;
  duels: number;
  /** Goals in the match against the ghosts, and what the ball has done up there this time. */
  mine: number;
  foes: number;
  onRoof: boolean;
  scored: boolean;
  batsHit: number;
  /** Knocks left in room 13, and whether it has been visited. */
  room: number;
  roomDone: boolean;
  goalValue: number;
  /** The guest who is out, who comes next, and those who have been out. */
  guest: number | null;
  nextGuest: number;
  guestValue: number;
  calls: number;
  met: number[];
  /** Shots in combinations, steps of the tour, and the step that waits at the desk. */
  strolls: number;
  tour: number;
  tourLit: number;
  /** All points are multiplied by this while the clock "times" runs. */
  times: number;
  words: number;
  recipe: Shot[];
  /** Multiballs that have been played, the ball itself, and the lost things. */
  played: string[];
  dance3: number;
  danceHits: number;
  ballDone: boolean;
  treasure: string[];
  gift: number;
  skills: number;
  cupLit: boolean;
  visits: number;
  goals: Goal[];
  saver: boolean;
  gong: number;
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
  BALLS_FOR_DANCE.every((m) => s.played.includes(m)) && !s.ballDone && !several(s);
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
  c.say("EXTRA BALL", "IS LIT IN THE LOBBY", 2500);
  c.sound("award");
}
function show(c: C, what: Picture["what"], title: string, line: string): void {
  c.state.show = { what, title, line };
  c.after("show", 2300);
  c.say("", "", 1);
}
/** R-TREASURE: one of the seven lost things has been found. */
function find(c: C, thing: (typeof TREASURE)[number]): void {
  const s = c.state;
  if (s.treasure.includes(thing)) return;
  s.treasure.push(thing);
  s.bonusX++;
  if (s.treasure.length < TREASURE.length) return;
  s.treasure = [];
  c.extraBall();
  show(c, "points", "ALL TREASURES", short(pay(c, 150 * M)));
  c.sound("knocker");
}
/** Puts stairs, tray and pot where the state says they belong. */
function settle(c: C): void {
  const s = c.state;
  c.coil(`turn.${FLOORS.indexOf(s.floor)}`, "enable");
  c.coil("tray", s.tray ? "lower" : "raise");
  for (const side of ["shieldL", "shieldR"]) c.coil(side, s.saver ? "enable" : "disable");
}
/** The stairs turn to where the next ball should go. */
function turnStairs(c: C): void {
  const s = c.state;
  const free = FLOORS.filter((f) => !s.seen.includes(f));
  if (s.mode === "soup" && s.superOn) s.floor = "S";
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
  c.ballSave(mode === "checkout" ? 25000 : 15000);
  show(c, "ball", TITLES[mode], mode === "checkout" ? "EVERYBODY OUT" : "MULTIBALL");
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
    dancing(c, shot === "loopL" || shot === "loopR" ? 0 : 1);
    c.say("ON THE FLOOR", short(pay(c, s.value)), 1300);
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
  const last = mode === "checkout";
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
  s.bag = false;
  s.dance = "loopL";
  c.after("night", night.ms);
  roam(c);
  show(c, "doors", night.name, night.task);
  c.sound("wave");
}
/** The sleepwalker, or the next lost bag, moves to another shot. */
function roam(c: C): void {
  const s = c.state;
  if (s.night !== 2 && s.night !== 4) {
    s.roam = null;
    return;
  }
  const next = SHOTS.filter((x) => x !== s.roam);
  s.roam = next[Math.floor(c.random() * next.length)] ?? "stairs";
  // Bags lie still for longer than people walk.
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
  if (s.night === 1) return [s.dance];
  if (s.night === 3) {
    const left = PIPES.filter((p) => !s.pipes.includes(p));
    return left.length > 0 ? left : ["desk"];
  }
  if (s.night === 4 && s.bag) return ["lobby"];
  if (s.night === 5) return SHOTS;
  return s.night !== null && s.roam ? [s.roam] : [];
}
/** Does this count tonight? Then it is paid, and the night may be won. */
function tonight(c: C, spot: Spot): boolean {
  const s = c.state;
  if (s.night === null || !nightSpots(s).includes(spot)) return false;
  const night = NIGHTS[s.night] as Night;
  // In a pillow fight a real shot counts for three.
  s.nightHits = Math.min(night.need, s.nightHits + (s.night === 0 && spot !== "knock" ? 3 : 1));
  const left = night.need - s.nightHits;
  const value = pay(c, spot === "knock" ? M / 2 : (3 + 2 * Math.min(4, s.nightHits)) * M);
  if (left === 0) {
    winNight(c, night, value);
    return true;
  }
  let line = short(value);
  if (s.night === 1) s.dance = s.dance === "loopL" ? "loopR" : "loopL";
  else if (s.night === 2) roam(c);
  else if (s.night === 3 && spot !== "desk") {
    s.pipes.push(spot as Shot);
    if (left === 1) line = "NOW TO THE DESK";
  } else if (s.night === 4) {
    s.bag = !s.bag;
    c.cancel("roam");
    if (s.bag) line = "CARRY IT TO THE LOBBY";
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
  if (s.mode === "ball") dancing(c, 2, count);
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
  c.say("NIGHT IS FALLING", "GO TO THE FRONT DESK", 2500);
  c.sound("award");
}
function desk(c: C): void {
  const s = c.state;
  c.after("deskOut", 1100);
  pay(c, 500_000);
  if (tonight(c, "desk")) return;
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
  if (!several(s) && s.night === null) c.say("FRONT DESK", "SPIN THE CLOCK FIRST");
}

// ------------------------------------------------------------------ guests, tour and the ball

/** R-GUESTS: three hits on the clock wake a guest who loves one part of the house. */
function callGuest(c: C): void {
  const s = c.state;
  if (s.guest !== null || several(s) || ++s.calls < 3) return;
  s.calls = 0;
  s.guest = s.nextGuest;
  s.nextGuest = (s.nextGuest + 1) % GUESTS.length;
  s.guestValue = [3 * M, 250_000, 500_000, 3 * M][s.guest] ?? M;
  c.after("guest", 30000);
  show(c, "doors", GUESTS[s.guest]?.name ?? "", GUESTS[s.guest]?.likes ?? "");
  c.sound("wave");
}
/** 0 loop, 1 turn of the clock, 2 gong, 3 ramp. */
function delight(c: C, what: number): void {
  const s = c.state;
  if (s.guest !== what) return;
  pay(c, s.guestValue);
  if (what === 0 || what === 3) s.guestValue += M;
  if (what === 2) s.guestValue += 50_000;
}
function guestLeaves(c: C): void {
  const s = c.state;
  if (s.guest !== null && !s.met.includes(s.guest)) s.met.push(s.guest);
  s.guest = null;
  c.cancel("guest");
  if (s.met.length === GUESTS.length) find(c, "guests");
}
/** R-TOUR: shots in combinations take you round the house. The desk pays each step. */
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
  show(c, "doors", `GRAND TOUR ${s.tour}`, line);
  c.sound(s.tour === 2 ? "knocker" : "super");
}
/** R-GRANDBALL: each dance that is finished brings one more ball. */
function dancing(c: C, dance: number, count = 1): void {
  const s = c.state;
  const now = DANCES[s.dance3];
  if (!now || dance !== s.dance3) return;
  s.danceHits += count;
  if (s.danceHits < now.need) return;
  s.danceHits = 0;
  s.dance3++;
  const value = short(pay(c, now.prize * M));
  const next = DANCES[s.dance3];
  c.sound("super");
  if (!next) {
    s.value = 10 * M;
    show(c, "points", "BEST DANCERS", value);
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
  s.dance3 = 0;
  s.danceHits = 0;
  startMode(c, "ball", 1, 3 * M);
  show(c, "ball", "THE GRAND BALL", `${DANCES[0].name} ${DANCES[0].task}`);
}
/** R-RECIPE: the cook needs two things from the house. */
function cook(c: C, shot: Shot): void {
  const s = c.state;
  if (!s.recipe.includes(shot)) return;
  s.recipe = s.recipe.filter((x) => x !== shot);
  if (s.recipe.length > 0) {
    c.say("ONE THING FOUND", "ONE MORE FOR THE COOK", 1800);
    return;
  }
  c.cancel("recipe");
  show(c, "pot", "SECRET RECIPE", short(pay(c, 15 * M)));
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
/** The staircase plays tricks on the guests. */
function surprise(c: C): void {
  const s = c.state;
  const tricks: (() => [string, string])[] = [
    () => ["PICTURE WINKS", short(pay(c, 5 * M))],
    () => {
      const hidden = FLOORS.find((f) => !s.seen.includes(f));
      if (!hidden || s.floorsReady) return ["A CREAKY STEP", short(pay(c, 4 * M))];
      visit(c, hidden);
      return ["SECRET DOOR", s.floorsReady ? "STAIRS START" : FLOOR_NAMES[hidden]];
    },
    () => {
      s.bonusX++;
      return ["OLD CHANDELIER", `BONUS ${s.bonusX}X`];
    },
    () => {
      s.saver = true;
      settle(c);
      return ["A HELPING HAND", "LANES ARE SAFE"];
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
    else if (floor === "C") c.say("BACK STAIRS", "NEXT SHOT IS DOUBLE", 2200);
  }
  // The ball must be through before the stairs turn.
  c.after("turnNext", 1500);
}

// ------------------------------------------------------------------ the pot (R-SOUP)

/** Keys, bells and lanes each light one ball for the pot. */
function lightLock(c: C, what: string): void {
  const s = c.state;
  pay(c, 3 * M);
  if (s.lockLit + s.locks >= 3 || several(s)) {
    c.say(what, "3M");
  } else {
    s.lockLit++;
    c.say(what, "STAIRS TO THE KITCHEN", 2500);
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
  lightLock(c, "ALL THE KEYS");
}
function bell(c: C, i: number): void {
  const s = c.state;
  pay(c, 250_000);
  c.sound("target");
  knock(c);
  s.bells[i] = true;
  if (!s.bells.every(Boolean)) return;
  s.bells = [false, false];
  lightLock(c, "ROOM SERVICE");
}
function kettle(c: C): void {
  const s = c.state;
  c.after("potOut", 1300);
  c.after("potHit", 900);
  if (superJackpot(c, "soup")) return;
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
      goal(c, "Soup");
      startMode(c, "soup", 0, 9 * M);
      c.releaseBalls("kettle", 2);
      return;
    }
    // This ball stays in the pot; another one is put in play.
    c.cancel("potOut");
    c.lockBall("kettle");
    c.ballSave(8000);
    turnStairs(c);
    show(c, "pot", "INTO THE POT", `${3 - s.locks} MORE`);
    return;
  }
  const soups: (() => [string, string])[] = [
    () => ["TOMATO SOUP", short(pay(c, 5 * M))],
    () => {
      s.bonusX++;
      return ["ONION SOUP", `BONUS ${s.bonusX}X`];
    },
    () => {
      s.saver = true;
      settle(c);
      return ["CHICKEN SOUP", "LANES ARE SAFE"];
    },
    () => ["EYEBALL SOUP", short(pay(c, 10 * M))],
  ];
  const [title, line] = soups[Math.floor(c.random() * soups.length)]?.() ?? ["", ""];
  show(c, "doors", title, line);
  c.sound("award");
  if (s.night !== null || s.recipe.length > 0) return;
  const from = Math.floor(c.random() * SHOTS.length);
  s.recipe = [SHOTS[from] as Shot, SHOTS[(from + 2) % SHOTS.length] as Shot];
  c.after("recipe", 45000);
}

// ------------------------------------------------------------------ the count (R-COUNT)

function tray(c: C): void {
  const s = c.state;
  pay(c, M);
  c.sound("saucerHit");
  c.after("countHit", 700);
  s.tray = true;
  if (several(s) || s.night !== null) {
    c.after("trayBack", 12000);
    settle(c);
    return;
  }
  s.duel = 2;
  c.after("duel", 35000);
  c.say("THE TRAY FALLS", "SHOOT THE COUNT", 2200);
  c.sound("alarm");
  settle(c);
}
function count(c: C): void {
  const s = c.state;
  c.after("countOut", 1000);
  c.after("countHit", 900);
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
  c.after("trayBack", 1800);
  if (s.duels % 2 === 0) {
    goal(c, "Waiter");
    startMode(c, "midnight", 2, 10 * M);
    return;
  }
  show(c, "points", "COUNT IS BEATEN", short(pay(c, 15 * M)));
  c.sound("super");
}
function endDuel(c: C): void {
  const s = c.state;
  s.duel = null;
  s.tray = false;
  c.cancel("duel");
  c.cancel("trayBack");
}

// ------------------------------------------------------------------ the roof (R-ROOF)

/** A match against the ghosts: first to three, and the guests start one up. One ball only. */
const HEAD_START = 1;
const matchOn = (s: State) => !several(s) && !s.cupLit;
function toRoof(c: C): void {
  const s = c.state;
  s.onRoof = true;
  s.scored = false;
  s.batsHit = 0;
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
  show(c, "points", "MATCH WON CUP IS LIT", "LIFT");
}
/** The ball leaves the roof. Without a goal the ghosts take over, unless the bats scared them. */
function leaveRoof(c: C): void {
  const s = c.state;
  if (!s.onRoof) return;
  s.onRoof = false;
  if (s.scored || !matchOn(s)) return;
  if (c.random() < Math.min(0.75, 0.3 + 0.15 * s.batsHit)) {
    show(c, "match", "THE GHOSTS MISS", "");
    return;
  }
  s.foes++;
  c.sound("alarm");
  if (s.foes < 3) {
    show(c, "match", "THE GHOSTS SCORE", "");
    return;
  }
  s.mine = HEAD_START;
  s.foes = 0;
  s.goalValue = 3 * M;
  c.say("THE GHOSTS WIN", "PLAY AGAIN", 2500);
}
function bat(c: C): void {
  const s = c.state;
  pay(c, 200_000);
  c.sound("target");
  s.batsHit++;
  s.goalValue = Math.min(15 * M, s.goalValue + M);
  c.say("BAT", `GOAL IS ${short(s.goalValue)}`, 1200);
  knock(c);
}

// ------------------------------------------------------------------ lobby (R-LOBBY)

function lobby(c: C): void {
  const s = c.state;
  c.after("lobbyOut", 1200);
  if (superJackpot(c, "floors") || superJackpot(c, "checkout")) return;
  pay(c, M);
  if (tonight(c, "lobby")) return;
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
    startMode(c, "checkout", 3, 20 * M);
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
    c.say("RING THE BELL", `${3 - (s.visits % 3)} MORE`);
    c.sound("shot");
    return;
  }
  const gifts: (() => [string, string])[] = [
    () => ["FRESH TOWELS", short(pay(c, 10 * M))],
    () => {
      s.saver = true;
      settle(c);
      return ["NIGHT PORTER", "LANES ARE SAFE"];
    },
    () => {
      s.bonusX += 2;
      return ["BREAKFAST", `BONUS ${s.bonusX}X`];
    },
    () => {
      s.nightLit = true;
      return ["WAKE-UP CALL", "NIGHT IS LIT"];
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
  c.say("PRESENT", GIFTS[s.gift], 1200);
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
/** The balcony leads to the roof as well, so that floor is done. */
function balcony(c: C): void {
  const s = c.state;
  shotMade(c, "balcony");
  toRoof(c);
  if (several(s)) return;
  visit(c, "T");
  if (s.floor === "T") turnStairs(c);
}
function lift(c: C): void {
  const s = c.state;
  shotMade(c, "lift");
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

// ------------------------------------------------------------------ lanes and gong

/** R-ROOM: the four letters light a lock and guard the side lanes once. */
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
  lightLock(c, "R-O-O-M");
  // R-PARTY: every third time the whole floor joins in.
  if (++s.words % 3 !== 0) return;
  c.after("party", 30000);
  show(c, "ball", "HOUSE PARTY", "EVERY HIT COUNTS");
  c.sound("wave");
}
/** The sign swung out and caught the ball: it hops over the rail to the flippers. */
const shield = (side: "L" | "R") => (c: C) => {
  const s = c.state;
  c.after(`shieldOut${side}`, 500);
  c.say("DO NOT DISTURB", "BACK IN PLAY", 2500);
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
function gong(c: C): void {
  const s = c.state;
  pay(c, 100_000);
  c.sound("bumper");
  delight(c, 2);
  knock(c);
  if (++s.gong % 20 !== 0) return;
  c.say("DINNER IS READY", short(pay(c, 5 * M)));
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
  ballSaveMs: 25_000,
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
    bells: [false, false],
    lanes: [false, false, false, false],
    lockLit: 0,
    locks: 0,
    nightLit: true,
    night: null,
    nightHits: 0,
    roam: null,
    next: 0,
    pipes: [],
    dance: "loopL",
    bag: false,
    nightsWon: [],
    spins: 0,
    tray: false,
    duel: null,
    duels: 0,
    mine: HEAD_START,
    foes: 0,
    onRoof: false,
    scored: false,
    batsHit: 0,
    room: 0,
    roomDone: false,
    goalValue: 3 * M,
    guest: null,
    nextGuest: 0,
    guestValue: 0,
    calls: 0,
    met: [],
    strolls: 0,
    tour: 0,
    tourLit: 0,
    times: 2,
    words: 0,
    recipe: [],
    played: [],
    dance3: 0,
    danceHits: 0,
    ballDone: false,
    treasure: [],
    gift: 0,
    skills: 0,
    cupLit: false,
    visits: 0,
    goals: [],
    saver: false,
    gong: 0,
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
    guestLeaves(c);
    s.recipe = [];
    s.combo = 0;
    s.launched = false;
    s.show = null;
    s.skill = SHOTS[Math.floor(c.random() * SHOTS.length)] ?? "stairs";
    s.onRoof = false;
    c.showLocked("kettle", s.locks);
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
    "timer:guest": (c) => {
      guestLeaves(c);
      if (!c.state.show) c.say("THANK YOU", "SAYS THE GUEST", 1800);
    },
    "timer:recipe": (c) => {
      c.state.recipe = [];
    },
    "switch:loopLLow": arm("loopL"),
    "switch:loopRLow": arm("loopR"),
    "switch:loopTop": overTop,
    "switch:liftMade": lift,
    "switch:balconyMade": balcony,
    "switch:stairsMade": stairs,
    "switch:kettle": kettle,
    "switch:tray": tray,
    "switch:waiter": count,
    "switch:lobby": lobby,
    "switch:desk": desk,
    "switch:spinR": spin,
    "switch:clock": (c) => {
      pay(c, M);
      c.sound("target");
      for (let i = 0; i < 3; i++) spin(c);
      callGuest(c);
    },
    "switch:key1": (c) => key(c, 0),
    "switch:key2": (c) => key(c, 1),
    "switch:key3": (c) => key(c, 2),
    "switch:bell1": (c) => bell(c, 0),
    "switch:bell2": (c) => bell(c, 1),
    "switch:goal": roofGoal,
    "switch:pipe": leaveRoof,
    "switch:shieldL": shield("L"),
    "switch:shieldR": shield("R"),
    "timer:shieldOutL": shieldOut("L"),
    "timer:shieldOutR": shieldOut("R"),
    "switch:bat1": bat,
    "switch:bat2": bat,
    "switch:vane": (c) => {
      pay(c, 100_000);
      c.sound("spinner");
    },
    "switch:gong": gong,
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
    "timer:deskOut": (c) => c.coil("desk", "fire"),
    "timer:lobbyOut": (c) => c.coil("lobby", "fire"),
    "timer:potOut": (c) => c.coil("kettle", "fire"),
    "timer:countOut": (c) => c.coil("waiter", "fire"),
    "timer:goalOut": (c) => c.coil("goal", "fire"),
    "timer:trayBack": (c) => {
      const s = c.state;
      if (s.duel !== null) return;
      // In Midnight the way to the count stays open.
      s.tray = s.mode === "midnight";
      if (s.tray) c.after("trayBack", 3000);
      settle(c);
    },
    "timer:duel": (c) => {
      endDuel(c);
      settle(c);
      c.say("HE PICKS IT UP AGAIN");
    },
    "timer:night": (c) => {
      endNight(c);
      c.say("THE NIGHT IS OVER", "SPIN THE CLOCK AGAIN", 2200);
      c.sound("drain");
    },
    "timer:show": (c) => {
      const s = c.state;
      s.show = null;
      if (s.extraLit > 0) c.say("EXTRA BALL", "IS LIT IN THE LOBBY", 2200);
      else if (several(s)) return;
      else if (finalReady(s)) c.say("TIME TO CHECK OUT", "GO TO THE LOBBY", 2500);
      else if (ballReady(s)) c.say("THE GRAND BALL", "GO TO THE LOBBY", 2500);
      else if (roomReady(s)) c.say("ROOM 13 IS OPEN", "GO TO THE LOBBY", 2500);
    },
  },
  music: (c) => {
    const s = c.state;
    if (!s.launched) return ["waiting", 0];
    if (s.mode === "room13") return ["room13", s.room <= ROOM_KNOCKS / 2 ? 1 : 0];
    if (s.mode === "ball") return ["night", s.dance3 >= 1 ? 1 : 0];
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
      const dance = DANCES[s.dance3];
      return dance ? `${dance.name}: ${dance.need - s.danceHits} MORE` : "DANCE ALL NIGHT";
    }
    if (s.superOn && s.mode !== "none") return `SUPER AT ${SUPER_AT[s.mode]}`.slice(0, 21);
    if (s.mode !== "none") return TITLES[s.mode];
    if (finalReady(s)) return "CHECKOUT IN THE LOBBY";
    if (ballReady(s)) return "BALL IN THE LOBBY";
    if (roomReady(s)) return "ROOM 13 IN THE LOBBY";
    if (s.floorsReady) return "STAIRS ARE READY";
    if (s.cupLit) return "CUP AT THE LIFT";
    if (s.tourLit > 0) return "GRAND TOUR AT DESK";
    if (s.guest !== null)
      return `${GUESTS[s.guest]?.name} ${Math.ceil(c.timeLeft("guest") / 1000)}`;
    if (s.recipe.length > 0) return "FIND FOOD: BLINKING";
    if (c.timeLeft("times") > 0) return `ALL SCORES ${s.times}X`;
    if (s.nightLit) return `DESK: ${NIGHTS[s.next]?.name}`;
    if (s.lockLit > 0) return "STAIRS TO THE KITCHEN";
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
    for (let i = 0; i < 2; i++) l[`bell${i + 1}Lamp`] = s.bells[i] ? "on" : "off";
    for (const f of FLOORS) if (s.seen.includes(f)) l[`floor${f}`] = "on";
    l[`floor${s.floor}`] = "blink";
    for (const i of s.nightsWon) l[`night${i + 1}`] = "on";
    if (s.night !== null) l[`night${s.night + 1}`] = "fast";
    else if (s.nightLit && !several(s)) l[`night${s.next + 1}`] = "blink";
    for (const g of s.goals) l[`goal${g}`] = "on";
    for (let i = 0; i < s.duels % 2; i++) l[`duel${i + 1}`] = "on";
    if (c.timeLeft("countHit") > 0) l["countHit"] = "on";
    if (c.timeLeft("potHit") > 0) l["potHit"] = "on";
    if (s.lockLit > 0) l["lockLit"] = "blink";
    else if (s.locks > 0) l["lockLit"] = "on";
    if (s.extraLit > 0) {
      l["extraLit"] = "blink";
      arrow("lobby", "blink");
    }
    if (finalReady(s)) l["checkout"] = "fast";
    else if (roomReady(s) || ballReady(s)) l["checkout"] = "blink";
    l["goalArrow"] = s.superOn && s.mode === "cup" ? "fast" : "on";
    l["batLamp"] = "on";
    l["vaneLamp"] = "on";
    if (s.mode === "room13") for (const shot of SHOTS) arrow(shot, "blink");
    if (s.mode === "ball") {
      for (const [i, shot] of SHOTS.entries()) {
        if (s.dance3 > 2 || s.dance3 === (i === 1 || i === 4 ? 0 : 1)) arrow(shot, "blink");
      }
      return l;
    }
    if (several(s)) {
      for (const shot of s.jackpots) arrow(shot, "blink");
      if (!s.superOn) return l;
      if (s.mode === "soup" || s.mode === "cup") arrow("stairs", "fast");
      if (s.mode === "cup") arrow("balcony", "fast");
      if (s.mode === "midnight") arrow("waiter", "fast");
      if (s.mode === "floors" || s.mode === "checkout") arrow("lobby", "fast");
      return l;
    }
    if (s.night !== null) {
      for (const spot of nightSpots(s)) if (spot !== "knock") arrow(spot, "blink");
    } else for (const shot of SHOTS) arrow(shot, s.recipe.includes(shot) ? "blink" : "on");
    if (s.duel !== null) arrow("waiter", "fast");
    else arrow("waiter", "on");
    if (s.cupLit) arrow("lift", "fast");
    if (s.floorsReady) arrow("stairs", "fast");
    if (finalReady(s) || roomReady(s) || ballReady(s)) arrow("lobby", "fast");
    else l["lobbyArrow"] ??= "on";
    if (s.nightLit && s.night === null) {
      l["nightLit"] = "blink";
      arrow("desk", "fast");
    } else if (s.night === null) arrow("clock", "on");
    if (s.tourLit > 0) arrow("desk", "fast");
    if (s.skill) arrow(s.skill, "fast");
    return l;
  },
});
