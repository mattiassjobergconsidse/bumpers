import { type Ctx, defineRules, type Lamps, type Rules, short } from "@bumpers/rules";
import { BIG, FILMS, NAMES, type Scene, SHOTS, type Shot, type Spot } from "./films";
import { drawFilm, drawNews, drawPoints, drawWheel, type FigureName } from "./pictures";

/**
 * The rules, written from docs/tables/ghoul-house.md. Rule names in the
 * comments (R-…) refer to that file.
 */
const K = 1000;
const M = 1_000_000;
const LOOPS: readonly Shot[] = ["orbitL", "orbitR"];
const RAMPS: readonly Shot[] = ["rampL", "rampR"];
const STONES = ["R", "O", "C", "K"] as const;
const JUNK = ["key", "lab", "dagger", "ray"] as const;
type Junk = (typeof JUNK)[number];
const JUNK_NEWS: Record<Junk, readonly [string, string]> = {
  key: ["SKELETON KEY", "OPENS A ROOM"],
  lab: ["LAB TEST", "BIG JACKPOTS"],
  dagger: ["RUSTY DAGGER", "FILM ENDS BIGGER"],
  ray: ["TOY RAY GUN", "LAUNCH FIRES IT"],
};
/** R-GARAGE: three multiballs, one after the other. */
const PARTIES = ["skaters", "zombies", "loft"] as const;
type Mode =
  | "none"
  | (typeof PARTIES)[number]
  | "chest"
  | "phone"
  | "party"
  | "tea"
  | "frenzy"
  | "consolation"
  | "sold";
const TITLES: Record<Exclude<Mode, "none">, string> = {
  skaters: "ROLLER GHOULS",
  zombies: "ZOMBIE PILE",
  loft: "LOFT PANIC",
  chest: "CHEST MULTIBALL",
  phone: "DIAL A GHOUL",
  party: "HOUSE WARMING",
  tea: "THEY CAME FOR TEA",
  frenzy: "GLOOP GOES POP",
  consolation: "GLOOP WON",
  sold: "MOVING OUT",
};
/** R-MIXER: switch hits for each level, and what it pays. */
const MIX = [150, 325, 525, 750, 1000] as const;
/** R-GLOOP: the shots of each step, where it ends, and what a lost ball gives instead. */
const STEPS: readonly { shots: readonly Shot[]; end: Shot | "cellar" | "chest"; line: string }[] = [
  { shots: [], end: "house", line: "THE HOUSE" },
  { shots: RAMPS, end: "garage", line: "THE GARAGE" },
  { shots: ["orbitL", "house", "orbitR"], end: "crypt", line: "THE CRYPT" },
  { shots: ["rampL", "house", "rampR", "crypt"], end: "chest", line: "THE CHEST" },
  { shots: ["orbitL", "rampL", "house", "rampR", "orbitR"], end: "garage", line: "THE GARAGE" },
  { shots: [], end: "cellar", line: "THE CELLAR" },
];
const CONSOLATION = ["", "SLIME BATH", "JELLY DISCO", "BOUNCY CELLAR", "GOO FIGHT", "GLOOP HUGS"];
/** R-PALM: what the hand can promise, on three wheels after each other. */
const PALM = [
  ["BALL SAVED", "GARAGE EXTRA", "CHEST EXTRA", "5 MILLION", "2 MILLION", "DOUBLE BONUS"],
  ["EXTRA BALL", "10 MILLION", "5 MILLION", "2 MILLION", "DOUBLE BONUS", "GARAGE EXTRA"],
  ["5 MILLION", "2 MILLION", "DOUBLE BONUS", "5 MILLION", "2 MILLION", "CHEST EXTRA"],
] as const;
/** R-CRYPT: where the super head shot can land. */
const AIM = ["THE EAR", "THE HAT", "BULLSEYE", "THE TEETH", "THE WALL"] as const;
/** R-SALE: everything that has to be done before the house can be sold. */
const TASKS = {
  final: "FINAL REEL",
  head: "SUPER HEAD SHOT",
  phone: "DIAL A GHOUL",
  gloop: "GLOOP GOES POP",
  rock: "GARGOYLES ROCK",
  loft: "LOFT PANIC",
  tea: "THEY CAME FOR TEA",
} as const;
type Task = keyof typeof TASKS;
const FILM_MS = 45000;

interface State {
  // Films
  /** Shots up the stairs since the last film, and whether the next one starts it. */
  knocks: number;
  filmLit: boolean;
  pick: number;
  film: number | null;
  scene: number;
  /** What is lit now, and how many hits are left in this scene. */
  lit: Spot[];
  left: number;
  base: number;
  last: number;
  filmTotal: number;
  /** One hit of a switch or bumper in the films where they matter. */
  small: number;
  filmShots: number;
  won: number[];
  lost: number[];
  /** Points and shots of films that have been won, for later. */
  shotsWon: number[];
  wolf: { on: boolean; combo: number; changes: number };
  /** Share of the last film in the hurry-up, in quarters. */
  caravan: { total: number; share: number; ramps: Shot[] } | null;
  reels: number;
  finalDone: boolean;
  /** What each finished film was worth; the final reel shows them again. */
  totals: number[];
  final: { round: number; lit: Shot[]; cellar: boolean } | null;
  partyLit: boolean;
  teaLit: boolean;
  teaDone: boolean;
  phase: number;
  // Multiballs
  mode: Mode;
  jackpots: Shot[];
  value: number;
  pot: number;
  count: number;
  superOn: boolean;
  added: boolean;
  /** Shots that raise or bring something else than a jackpot. */
  bonusShots: Shot[];
  times5: number;
  /** The step that Gloop won. */
  fall: number;
  /** Bumper hits at the slime bath, or null. */
  bath: { hits: number; value: number } | null;
  // Garage
  doorHits: number;
  doorOpen: boolean;
  cars: number;
  garages: number;
  // Chest
  chest: boolean[];
  lid: boolean;
  junk: number;
  inChest: number;
  bag: Junk[];
  ever: Junk[];
  found: Record<Junk, number>;
  /** The film behind the locked door, while there is a key for it. */
  room: number | null;
  // Crypt
  tomb: { gate: number; skull: number; open: boolean; done: boolean };
  heads: number;
  returnLit: boolean;
  headShot: boolean;
  aim: number | null;
  // Side modes
  stones: boolean[];
  gauge: number;
  rocks: number;
  rampCount: number;
  orders: number;
  loopCount: number;
  races: number;
  side: { what: "rock" | "orders" | "race"; value: number; total: number } | null;
  // Palm
  palms: boolean[];
  spinLit: boolean;
  promised: number[];
  hand: number;
  wheel: number | null;
  master: number | null;
  // Mixer
  hits: number;
  mixed: number;
  gloopLit: boolean;
  gloop: { step: number; lit: Shot[]; lock: boolean; total: number } | null;
  // The rest
  banks: string[];
  trouble: boolean;
  times: number;
  tasks: Task[];
  saleLit: boolean;
  sale: boolean;
  skills: number;
  doors: number;
  skill: boolean;
  launched: boolean;
  bonusX: number;
  extraLit: number;
  extraGiven: string[];
  show: { figure: FigureName | "points"; title: string; line: string } | null;
}
type C = Ctx<State>;
const several = (s: State) => s.mode !== "none";
const rank = (s: State) => s.won.length;

/** Points, twice or four times while there is double trouble. */
const pay = (c: C, points: number) =>
  c.score(Math.round(points * (c.timeLeft("times") > 0 ? c.state.times : 1)));
function show(c: C, figure: FigureName | "points", title: string, line: string): void {
  c.state.show = { figure, title, line };
  c.after("show", 2300);
}
function settle(c: C): void {
  const s = c.state;
  const free = several(s);
  c.coil("garageDoor", s.doorOpen || free || s.gloop ? "lower" : "raise");
  const end = s.gloop?.lock ? STEPS[s.gloop.step - 1]?.end : undefined;
  c.coil("lid", (s.lid && !free) || end === "chest" ? "enable" : "disable");
  c.coil("cryptGate", s.tomb.open || free || end === "crypt" ? "lower" : "raise");
  c.coil("palmHold", s.spinLit || s.master !== null ? "enable" : "disable");
}
function lightExtra(c: C, why: string): void {
  const s = c.state;
  if (s.extraGiven.includes(why)) return;
  s.extraGiven.push(why);
  s.extraLit++;
}
const one = <T>(c: C, from: readonly T[]): T => from[Math.floor(c.random() * from.length)] as T;
function some<T>(c: C, from: readonly T[], count: number): T[] {
  const left = [...from];
  const out: T[] = [];
  while (out.length < count && left.length > 0) {
    out.push(...left.splice(Math.floor(c.random() * left.length), 1));
  }
  return out;
}

// ------------------------------------------------------------------ films (R-FILMS)

/** A key opens the locked room for one of the last four films, never the same twice. */
function unlock(c: C): void {
  const s = c.state;
  if (s.room !== null || !s.bag.includes("key")) return;
  const left = [6, 7, 8, 9].filter((i) => !s.won.includes(i) && !s.lost.includes(i));
  if (left.length > 0) s.room = one(c, left);
}
/** Films that can be chosen now. */
function open(s: State): number[] {
  const free = (i: number) => !s.won.includes(i) && !s.lost.includes(i);
  return FILMS.map((_, i) => i).filter((i) => free(i) && (i < BIG || i === s.room));
}
function choose(c: C, by: number): void {
  const s = c.state;
  if (!s.filmLit || s.film !== null) return;
  const list = open(s);
  if (list.length === 0) return;
  const at = list.indexOf(s.pick);
  s.pick = list[(at + by + list.length) % list.length] ?? s.pick;
}
function lightFilm(c: C): void {
  const s = c.state;
  const list = open(s);
  if (list.length === 0) return;
  s.knocks = 0;
  s.filmLit = true;
  if (!list.includes(s.pick)) s.pick = list[0] ?? 0;
  show(c, "granny", "FILM IS READY", "HOUSE STARTS IT");
  c.sound("award");
}
function startFilm(c: C): void {
  const s = c.state;
  const film = FILMS[s.pick];
  if (!film) return;
  if (s.pick >= BIG) {
    s.bag.splice(s.bag.indexOf("key"), 1);
    s.room = null;
  }
  s.filmLit = false;
  s.film = s.pick;
  s.base = (film.base ?? 500) * K;
  s.small = film.switches ? 10 * K : 100 * K;
  s.last = 2 * M;
  s.filmTotal = 0;
  s.filmShots = 0;
  s.wolf = { on: false, combo: 0, changes: 0 };
  c.after("film", FILM_MS);
  scene(c, 0);
  show(c, film.figure, film.name, film.scenes[0]?.line ?? "");
  c.sound("wave");
}
const nowPlaying = (s: State): Scene | undefined =>
  s.film === null ? undefined : FILMS[s.film]?.scenes[s.scene];
function scene(c: C, n: number): void {
  const s = c.state;
  s.scene = n;
  const now = nowPlaying(s);
  if (!now) return;
  s.lit = now.one ? [one(c, now.spots)] : now.flips ? some(c, now.spots, 3) : [...now.spots];
  s.left = now.one ? 1 : (now.count ?? now.spots.length) + (now.grows ? Math.min(4, rank(s)) : 0);
}
/** The value and the clock after each shot that counts. */
function earn(c: C, adds: number): number {
  const s = c.state;
  const value = pay(c, s.base);
  s.filmTotal += value;
  s.filmShots++;
  s.base += adds * K;
  s.last += adds * K;
  if (c.timeLeft("film") < 15000) c.after("film", 15000);
  return value;
}
function onFilm(c: C, spot: Spot): boolean {
  const s = c.state;
  const now = nowPlaying(s);
  if (s.film === null || !now) return false;
  if (s.film === 5 && s.wolf.on) return howl(c, spot);
  if (!s.lit.includes(spot)) return onTheSide(c, now, spot);
  if (s.scene === (FILMS[s.film]?.scenes.length ?? 0) - 1) {
    winFilm(c);
    return true;
  }
  const small = spot === "spin" || spot === "pop" || spot === "stone";
  // The saucer pays one per cent of the last shot for each turn as well.
  const value = small
    ? pay(c, spot === "spin" ? s.base + s.last / 100 : s.small)
    : earn(c, now.adds);
  if (small) s.filmTotal += value;
  s.left--;
  if (now.count === undefined || now.flips) s.lit = s.lit.filter((x) => x !== spot);
  if (now.flips && s.lit.length === 0) {
    s.last += 2 * M;
    show(c, "snail", "ALL OF THEM RED", "LAST SHOT +2M");
  }
  if (s.film === 5) {
    // R-WOLF: the change. Now every lit shot must follow within seven seconds.
    s.wolf = { on: true, combo: 0, changes: s.wolf.changes + 1 };
    s.lit = ["orbitL", "rampL", "rampR", "orbitR", "house", "garage", "crypt"];
    c.after("howl", 9000);
    show(c, "wolf", "HE IS A WOLF", "COMBOS IN 7 S");
    c.sound("alarm");
    return true;
  }
  if (s.left > 0) {
    if (!small) c.say(FILMS[s.film]?.name ?? "", `${short(value)}  ${s.left} LEFT`, 1500);
    if (!small) c.sound("saucerHit");
    return true;
  }
  scene(c, s.scene + 1);
  show(c, FILMS[s.film]?.figure ?? "granny", FILMS[s.film]?.name ?? "", nowPlaying(s)?.line ?? "");
  c.sound("award");
  return true;
}
/** Shots that do not end the scene, but still do something in some films. */
function onTheSide(c: C, now: Scene, spot: Spot): boolean {
  const s = c.state;
  if (now.build && (SHOTS as readonly Spot[]).includes(spot)) {
    s.base += now.build * K;
    if (c.timeLeft("film") < 15000) c.after("film", 15000);
    c.say("VALUE GROWS", short(s.base), 1500);
    c.sound("shot");
    return true;
  }
  if (now.also?.includes(spot)) {
    c.say("ONE MORE", short(earn(c, 100)), 1500);
    c.sound("saucerHit");
    return true;
  }
  if (now.boost && (LOOPS as readonly Spot[]).concat(RAMPS).includes(spot)) {
    s.small += 50 * K;
    c.say("BUMPERS GROW", short(earn(c, 100)), 1500);
    c.sound("saucerHit");
    return true;
  }
  if (now.flips && now.spots.includes(spot)) {
    s.lit.push(spot);
    c.say("GREEN AGAIN", "SHOOT IT", 1500);
    c.sound("lane");
    return true;
  }
  return false;
}
/** R-WOLF: shot number n in a row pays 125K × (n² − n) more. Garage and crypt end it. */
function howl(c: C, spot: Spot): boolean {
  const s = c.state;
  if (!s.lit.includes(spot)) return false;
  if (spot === "garage" || spot === "crypt") {
    calm(c);
    return true;
  }
  const n = ++s.wolf.combo;
  const value = pay(c, s.base + 125 * K * (n * n - n));
  s.filmTotal += value;
  s.filmShots++;
  // A ramp goes out until something else has been made.
  const all: Spot[] = ["orbitL", "rampL", "rampR", "orbitR", "house", "garage", "crypt"];
  s.lit = all.filter((x) => x !== spot || !RAMPS.includes(spot as Shot));
  c.after("howl", 7000);
  c.after("film", Math.max(15000, c.timeLeft("film")));
  c.say(`HOWL ${n}`, short(value), 1400);
  c.sound(`combo+${Math.min(6, n - 1)}`);
  return true;
}
function calm(c: C): void {
  const s = c.state;
  if (!s.wolf.on) return;
  s.wolf.on = false;
  c.cancel("howl");
  s.base += 125 * K;
  scene(c, s.wolf.changes);
  c.say("A MAN AGAIN", nowPlaying(s)?.line ?? "", 2000);
}
function winFilm(c: C): void {
  const s = c.state;
  const n = s.film;
  if (n === null) return;
  const dagger = s.bag.includes("dagger");
  if (dagger) s.bag.splice(s.bag.indexOf("dagger"), 1);
  const value = pay(c, s.last * (dagger ? 1.5 : 1));
  s.filmTotal += value;
  s.filmShots++;
  s.won.push(n);
  s.shotsWon.push(s.filmShots);
  s.totals.push(s.filmTotal);
  endFilm(c);
  s.reels++;
  pay(c, (500 + 500 * s.reels) * K);
  show(c, "points", "THE END", short(s.filmTotal));
  c.sound("super");
  if (rank(s) === 2) lightExtra(c, "films");
  if (rank(s) === 3) s.partyLit = true;
  if (s.won.filter((x) => x < BIG).length >= BIG || rank(s) >= 6) s.teaLit = !s.teaDone;
  s.caravan = { total: s.filmTotal, share: 2, ramps: [] };
  c.after("caravan", 30000);
}
function endFilm(c: C): void {
  const s = c.state;
  s.film = null;
  s.lit = [];
  s.wolf.on = false;
  c.cancel("film");
  c.cancel("howl");
}
/** Time is up or the ball is lost: this film stays shut until they have come for tea. */
function loseFilm(c: C): void {
  const s = c.state;
  if (s.film === null) return;
  s.lost.push(s.film);
  endFilm(c);
  // Never lock the player out.
  if (open(s).length === 0) s.lost = [];
}

// ------------------------------------------------------------------ after the films

/** R-CARAVAN: a share of the last film. One ramp makes it three quarters, both all of it. */
const caravanValue = (c: C): number => {
  const v = c.state.caravan;
  return v ? (v.total * v.share * (0.4 + (0.6 * c.timeLeft("caravan")) / 30000)) / 4 : 0;
};
/** R-FINAL: four rounds with the scenes that were cut out, for 100M. */
function startFinal(c: C): void {
  const s = c.state;
  s.reels = 0;
  s.final = { round: 1, lit: some(c, SHOTS, 4), cellar: false };
  show(c, "granny", "THE FINAL REEL", "4 BLUE SHOTS");
  c.sound("wave");
}
function onFinal(c: C, spot: Spot): boolean {
  const s = c.state;
  const f = s.final;
  if (!f) return false;
  if (f.cellar && spot === "cellar") {
    // The film itself, once more.
    const again = pay(c, s.totals.at(-f.round) ?? 2 * M);
    f.round++;
    f.cellar = false;
    if (f.round <= 4) {
      f.lit = some(c, SHOTS, 4);
      show(c, "granny", `REEL ${f.round} OF 4`, short(again));
      c.sound("award");
      return true;
    }
    s.final = null;
    s.finalDone = true;
    done(c, "final");
    show(c, "points", "FINAL REEL", short(pay(c, 100 * M)));
    c.sound("super");
    return true;
  }
  if (!f.lit.includes(spot as Shot)) return false;
  f.lit = f.lit.filter((x) => x !== spot);
  const value = short(pay(c, M));
  if (f.lit.length === 0) f.cellar = true;
  c.say(`REEL ${f.round} OF 4`, f.cellar ? "TO THE CELLAR" : `${value}  ${f.lit.length} LEFT`);
  c.sound("saucerHit");
  return true;
}
/** R-SALE: seven tasks, each worth 5M more than the one before. Then the cellar has a sign. */
function done(c: C, task: Task): void {
  const s = c.state;
  if (s.tasks.includes(task)) return;
  s.tasks.push(task);
  const n = s.tasks.length;
  const value = short(pay(c, 5 * M * n));
  if (n < Object.keys(TASKS).length) {
    c.say(`${n} OF 7 FOR THE SALE`, value, 2200);
    return;
  }
  s.saleLit = true;
  show(c, "granny", "HOUSE FOR SALE", "START IN CELLAR");
}
/** All seven tasks together, falling to a quarter in 30 seconds. */
const saleValue = (c: C) => (35 + Math.round((105 * c.timeLeft("sale")) / 30000)) * M;
function sell(c: C): void {
  const s = c.state;
  c.sound("target");
  if (!s.sale) {
    pay(c, 50 * K);
    return;
  }
  const price = pay(c, saleValue(c));
  s.sale = false;
  s.tasks = [];
  s.finalDone = false;
  s.teaDone = false;
  c.cancel("sale");
  // The van is here: two balls, and more if you find the white arrow.
  startMode(c, "sold", 1, price / 10);
  show(c, "points", "SOLD", short(price));
  c.sound("super");
}

// ------------------------------------------------------------------ multiballs

function startMode(c: C, mode: Exclude<Mode, "none">, more: number, value: number): void {
  const s = c.state;
  s.mode = mode;
  s.value = Math.round(value * (s.bag.includes("lab") ? 1.5 : 1));
  if (s.bag.includes("lab")) s.bag.splice(s.bag.indexOf("lab"), 1);
  s.count = 0;
  s.pot = 0;
  s.superOn = false;
  s.added = false;
  s.bonusShots = [];
  s.times5 = 1;
  s.side = null;
  c.cancel("side");
  if (more > 0) c.addBalls(more);
  c.ballSave(mode === "tea" || mode === "frenzy" ? 25000 : 15000);
  if (mode === "loft" || mode === "phone" || mode === "tea") done(c, mode);
  c.sound("multiball");
  relight(c);
  settle(c);
  c.after("title", 50);
}
/** Which shots hold a jackpot when the round begins. */
function relight(c: C): void {
  const s = c.state;
  const not = (x: Shot) => SHOTS.filter((y) => y !== x);
  if (s.mode === "skaters") s.jackpots = s.count >= 6 ? [...LOOPS] : not("garage");
  else if (s.mode === "zombies") s.jackpots = ["orbitL", "house", "crypt", "orbitR"];
  else if (s.mode === "chest") s.jackpots = some(c, not("house"), 2);
  else if (s.mode === "phone") s.jackpots = [];
  else if (s.mode === "none") s.jackpots = [];
  else if (s.mode === "party") {
    s.jackpots = not("house");
    s.superOn = true;
  } else if (s.mode === "sold") {
    s.jackpots = [...SHOTS];
    if (c.ballsInPlay < 5) s.bonusShots = [one(c, not("house"))];
  } else if (s.mode === "consolation") fallen(c);
  else s.jackpots = [...SHOTS];
}
/** What is lit after Gloop has won, depending on how far you came. */
function fallen(c: C): void {
  const s = c.state;
  if (s.fall === 3) s.jackpots = [];
  else if (s.fall === 4) s.jackpots = ["rampL", "house", "crypt"];
  else if (s.fall === 5) {
    const [first, ...rest] = some(c, SHOTS, 4);
    s.jackpots = first ? [first] : [];
    s.bonusShots = rest;
  } else s.jackpots = ["orbitL", "rampL", "house", "rampR", "orbitR"];
}
function endMode(c: C): void {
  const s = c.state;
  if (s.mode === "phone") {
    // The bill: everything found so far, and once more for each ray gun.
    const { key, lab, dagger, ray } = s.found;
    const bill = pay(c, 100 * K * (key + lab + dagger) * (1 + ray));
    s.found.ray = 0;
    c.say("TELEPHONE BILL", short(bill), 2500);
  }
  s.bonusShots = [];
  s.mode = "none";
  s.jackpots = [];
  s.superOn = false;
  c.cancel("ring");
  settle(c);
}
function pot(c: C, name: string, value: number): void {
  const s = c.state;
  const got = pay(c, value);
  if (name === "JACKPOT") s.pot += got;
  c.say(name, short(got), 1700);
  if (name === "JACKPOT") c.sound("jackpot");
  else c.sound("super");
}
function jackpot(c: C, shot: Shot): boolean {
  const s = c.state;
  if (!several(s)) return false;
  const left = s.mode === "chest" || s.mode === "phone";
  if (s.superOn && shot === "house" && !left) {
    superJackpot(c);
    return true;
  }
  if (s.mode === "chest" && s.superOn && shot === "rampL") {
    s.superOn = false;
    for (const x of some(c, JUNK, 1 + Math.floor(c.random() * 3))) giveJunk(c, x);
    pot(c, "SUPER JACKPOT", 1.5 * M + s.pot / 2);
    relight(c);
    return true;
  }
  if (s.mode === "phone" && s.superOn && shot === "rampL") {
    s.superOn = false;
    pot(c, "JACKPOT", s.value);
    s.value += 500 * K;
    s.jackpots = [...LOOPS, ...RAMPS];
    c.after("ring", 20000);
    return true;
  }
  if (s.mode === "zombies" && shot === "garage") {
    s.jackpots.push(one(c, SHOTS));
    c.say("ONE MORE ZOMBIE", "JACKPOT ADDED", 1500);
    return true;
  }
  if (s.bonusShots.includes(shot)) {
    s.bonusShots = s.bonusShots.filter((x) => x !== shot);
    if (s.mode === "sold") {
      c.addBalls(1);
      c.ballSave(8000);
      c.say("ONE MORE BOX", "BALL ADDED", 1800);
    } else {
      s.times5 = Math.min(6, s.times5 + 1);
      c.say(`JACKPOT ${s.times5}X`, "FIND IT", 1500);
    }
    c.sound("award");
    if (!s.jackpots.includes(shot)) return true;
  }
  if (!s.jackpots.includes(shot)) return false;
  pot(c, "JACKPOT", s.value * s.times5 * (s.mode === "sold" ? c.ballsInPlay : 1));
  s.count++;
  if (s.mode === "consolation") {
    if (s.fall === 3) s.jackpots.splice(s.jackpots.indexOf(shot), 1);
    if (s.fall === 5) {
      s.times5 = 1;
      fallen(c);
    }
    return true;
  }
  if (s.mode === "phone") return true;
  if (s.mode === "party" || s.mode === "sold") {
    // The value stays. A shot is lit again as soon as another one has been made.
    relight(c);
    s.jackpots = s.jackpots.filter((x) => x !== shot);
    if (s.mode === "sold" && s.count % 5 === 0) s.superOn = true;
    return true;
  }
  s.value += 25 * K;
  if (s.mode === "loft" || s.mode === "tea" || s.mode === "frenzy")
    s.jackpots = SHOTS.filter((x) => x !== shot);
  else s.jackpots.splice(s.jackpots.indexOf(shot), 1);
  if (s.mode === "chest") {
    s.jackpots = some(c, ["orbitL", "garage", "rampR", "crypt", "orbitR"], 2);
    return true;
  }
  // Five of them light the big one at the house.
  if (s.mode === "skaters" && s.count > 5) {
    if (s.jackpots.length === 0) {
      s.count = 0;
      relight(c);
    }
    return true;
  }
  if (s.count % 5 === 0 && s.mode !== "zombies") {
    s.superOn = true;
    if (s.mode === "skaters") s.jackpots = [];
    c.say("SUPER JACKPOT", "UP THE STAIRS", 2200);
  }
  if (s.jackpots.length === 0 && !s.superOn) relight(c);
  return true;
}
function superJackpot(c: C): void {
  const s = c.state;
  s.superOn = false;
  s.count++;
  if (s.mode === "tea") {
    pot(c, "SUPER JACKPOT", Math.max(M, s.pot));
    s.phase++;
    s.count = 0;
    relight(c);
    if (s.phase <= 6) return;
    s.phase = 1;
    show(c, "points", "THEY WENT HOME", short(pay(c, 100 * M)));
    return;
  }
  if (s.mode === "party") {
    // Everything once more, and one more ball the first time.
    pot(c, "SUPER PARTY", Math.max(M, s.pot));
    if (!s.added) {
      s.added = true;
      c.addBalls(1);
      c.ballSave(8000);
    }
  } else if (s.mode === "skaters") {
    pot(c, "SUPER JACKPOT", M);
    s.value = 800 * K;
  } else if (s.mode === "sold") pot(c, "DOUBLE JACKPOT", s.value * 2 * c.ballsInPlay);
  else pot(c, "SUPER JACKPOT", Math.max(M, s.pot));
  if (s.mode !== "skaters") s.count = 0;
  relight(c);
}

// ------------------------------------------------------------------ garage (R-GARAGE)

/** So many hits on the door for one more car. */
const doorNeed = (s: State) => Math.max(1, Math.min(2, s.garages));
function door(c: C): void {
  const s = c.state;
  pay(c, 50 * K);
  c.sound("target");
  if (s.doorOpen || several(s)) return;
  s.doorHits++;
  if (s.doorHits < doorNeed(s)) {
    c.say("GARAGE DOOR", "ONE MORE HIT");
    return;
  }
  s.doorHits = 0;
  s.doorOpen = true;
  c.say("GARAGE IS OPEN", "PARK A BALL", 2000);
  c.sound("award");
  settle(c);
}
function garage(c: C): void {
  const s = c.state;
  c.after("garageOut", 1300);
  if (onGloopLock(c, "garage")) return;
  shotMade(c, "garage");
  if (!s.doorOpen || several(s)) return;
  s.cars++;
  if (s.cars < 3) {
    // The first multiball needs one hit for all three cars.
    if (s.garages > 0) s.doorOpen = false;
    c.cancel("garageOut");
    c.lockBall("garage");
    c.ballSave(8000);
    show(c, "zombie", `CAR ${s.cars} IS IN`, `${3 - s.cars} MORE`);
    c.sound("lock");
    settle(c);
    return;
  }
  s.cars = 0;
  s.doorOpen = false;
  const which = PARTIES[s.garages % PARTIES.length] ?? "skaters";
  s.garages++;
  const value = which === "skaters" ? 350 * K : 500 * K;
  startMode(c, which, 0, value);
  c.releaseBalls("garage", 2);
}

// ------------------------------------------------------------------ chest (R-CHEST)

function chestTarget(c: C, i: number): void {
  const s = c.state;
  pay(c, 25 * K);
  c.sound("target");
  if (s.mode === "chest") relight(c);
  // The lamps run until the first target stops them.
  if (!s.lid && !s.chest.some(Boolean)) s.junk = running(c);
  s.chest[i] = true;
  if (!s.chest.every(Boolean)) return;
  s.chest = [false, false, false];
  bank(c, "chest");
  if (s.mode === "chest" || s.mode === "phone") {
    s.superOn = true;
    c.say(TITLES[s.mode], "LEFT RAMP IS LIT", 1800);
    return;
  }
  if (several(s) || s.lid) return;
  s.lid = true;
  settle(c);
  show(c, "chest", "CHEST IS OPEN", "LEFT RAMP");
  c.sound("award");
}
const running = (c: C) => Math.floor(c.time / 350) % JUNK.length;
function giveJunk(c: C, junk: Junk): void {
  const s = c.state;
  s.bag.push(junk);
  s.found[junk]++;
  unlock(c);
  if (!s.ever.includes(junk)) s.ever.push(junk);
  const [title, line] = JUNK_NEWS[junk];
  show(c, "chest", title, line);
}
function chest(c: C): void {
  const s = c.state;
  c.after("chestOut", 1500);
  if (onGloopLock(c, "chest")) return;
  s.lid = false;
  giveJunk(c, JUNK[s.junk] ?? "key");
  pay(c, 500 * K);
  c.sound("lock");
  s.inChest++;
  if (s.inChest < 2) {
    c.cancel("chestOut");
    c.lockBall("chest");
    c.ballSave(8000);
    settle(c);
    return;
  }
  s.inChest = 0;
  const all = JUNK.every((x) => s.ever.includes(x));
  if (all) s.ever = [];
  startMode(c, all ? "phone" : "chest", 0, all ? M : 500 * K);
  c.releaseBalls("chest", 1);
}
/** R-RAY: the launch button makes one lit shot. */
function fireRay(c: C): void {
  const s = c.state;
  if (!rayUseful(s)) return;
  s.bag.splice(s.bag.indexOf("ray"), 1);
  c.sound("explosion");
  const [lit] = s.lit;
  if (s.film !== null && lit) onFilm(c, lit);
  else if (s.jackpots[0]) jackpot(c, s.jackpots[0]);
  else if (s.gloop?.lit[0]) onGloop(c, s.gloop.lit[0]);
  else if (s.caravan) shotMade(c, s.caravan.ramps.includes("rampL") ? "rampR" : "rampL");
  else if (s.final?.lit[0]) onFinal(c, s.final.lit[0]);
}
const rayUseful = (s: State) =>
  s.bag.includes("ray") &&
  (s.film !== null ||
    s.jackpots.length > 0 ||
    (s.gloop?.lit.length ?? 0) > 0 ||
    (s.caravan !== null && s.caravan.ramps.length < 2) ||
    (s.final?.lit.length ?? 0) > 0);

// ------------------------------------------------------------------ crypt (R-CRYPT)

function cryptGate(c: C): void {
  const s = c.state;
  pay(c, 50 * K);
  c.sound("target");
  shotOnce(c, "crypt");
  if (s.tomb.open || several(s)) return;
  s.tomb.gate--;
  if (s.tomb.gate > 0) {
    c.say("THE CRYPT", `${s.tomb.gate} MORE HITS`);
    return;
  }
  s.tomb.open = true;
  settle(c);
  show(c, "skull", "CRYPT IS OPEN", "BASH THE HEAD");
  c.sound("alarm");
}
function skull(c: C): void {
  const s = c.state;
  pay(c, 100 * K);
  c.sound("saucerHit");
  shotOnce(c, "crypt");
  if (!s.tomb.open || several(s)) return;
  if (s.tomb.skull > 0) {
    s.tomb.skull--;
    const left = s.tomb.skull;
    c.say(left > 0 ? "OUCH" : "HE IS DIZZY", left > 0 ? `${left} MORE HITS` : "ONE MORE SHOT");
    return;
  }
  s.heads++;
  s.returnLit = true;
  s.tomb = { gate: 1 + s.heads, skull: 3 + 2 * s.heads, open: false, done: false };
  show(c, "skull", `BONEHEAD ${s.heads}`, short(pay(c, (500 + 250 * s.heads) * K)));
  c.sound("super");
  c.after("gateShut", 1200);
  if (s.heads === 2) lightExtra(c, "heads");
  if (s.heads % 3 === 0) s.headShot = true;
}

// ------------------------------------------------------------------ gargoyles, orders and race

function stone(c: C, i: number): void {
  const s = c.state;
  c.sound("target");
  if (onFilm(c, "stone")) return;
  if (s.mode === "consolation" && s.fall === 3) {
    const dark = SHOTS.filter((x) => !s.jackpots.includes(x));
    if (dark.length > 0) s.jackpots.push(one(c, dark));
    c.say("LET'S DANCE", "JACKPOT ADDED", 1400);
  }
  if (s.side?.what === "rock") {
    sideHit(c, 50 * K, 10 * K);
    s.stones[i] = true;
    if (s.stones.every(Boolean)) {
      s.stones = [false, false, false, false];
      sideHit(c, 150 * K, 25 * K);
    }
    return;
  }
  pay(c, 50 * K);
  s.stones[i] = true;
  if (!s.stones.every(Boolean)) return;
  s.stones = [false, false, false, false];
  s.gauge++;
  const need = Math.min(4, 2 + s.rocks);
  if (s.gauge <= need || several(s) || s.side) {
    s.gauge = Math.min(s.gauge, need);
    c.say("R-O-C-K", `${need + 1 - s.gauge} MORE TIMES`, 1800);
    c.sound("award");
    return;
  }
  s.gauge = 0;
  s.rocks++;
  done(c, "rock");
  startSide(c, "rock", 150 * K, "GARGOYLES ROCK", "STONES + DRIVES", "stone");
}
function startSide(
  c: C,
  what: "rock" | "orders" | "race",
  value: number,
  title: string,
  line: string,
  figure: FigureName,
): void {
  c.state.side = { what, value, total: 0 };
  c.after("side", 30000);
  show(c, figure, title, line);
  c.sound("wave");
}
function sideHit(c: C, value: number, adds: number): void {
  const { side } = c.state;
  if (!side) return;
  side.total += pay(c, value + side.value - (side.what === "rock" ? 150 * K : 0));
  side.value += adds;
  if (side.what === "rock" && c.timeLeft("side") < 15000) c.after("side", 15000);
}
/** R-ORDERS and R-RACE: five of them, and two more each time, start half a minute. */
function sideShot(c: C, shot: Shot): void {
  const s = c.state;
  const ramp = RAMPS.includes(shot);
  if (!ramp && !LOOPS.includes(shot)) return;
  if (s.side) {
    if (s.side.what === "orders" && ramp) sideHit(c, 0, 25 * K);
    if (s.side.what === "race" && !ramp) sideHit(c, 0, 25 * K);
    if (s.side.what === "rock" && !ramp) sideHit(c, 150 * K, 150 * K);
    return;
  }
  if (several(s) || s.gloop) return;
  if (ramp && ++s.rampCount >= 5 + 2 * s.orders) {
    s.rampCount = 0;
    s.orders++;
    startSide(c, "orders", 350 * K, "LAST ORDERS", "SHOOT THE RAMPS", "granny");
  }
  if (!ramp && ++s.loopCount >= 5 + 2 * s.races) {
    s.loopCount = 0;
    s.races++;
    startSide(c, "race", 300 * K, "HEARSE RACE", "ROUND THE HOUSE", "skull");
  }
}

// ------------------------------------------------------------------ palm reader (R-PALM)

const MASTER = [250, 500, 1000, 2000, 3000, 5000] as const;
function palm(c: C, i: number): void {
  const s = c.state;
  pay(c, 25 * K);
  c.sound("target");
  if (s.master !== null) {
    s.master += one(c, MASTER) * K;
    c.say("THE HAND HOLDS", short(s.master), 1500);
    return;
  }
  s.palms[i] = true;
  if (!s.palms.every(Boolean)) return;
  s.palms = [false, false, false];
  bank(c, "palm");
  if (s.spinLit) return;
  s.spinLit = true;
  settle(c);
  show(c, "hand", "PALM READER", "LEFT OUTLANE");
  c.sound("award");
}
/** The ball rests in the left outlane while the wheel spins. */
function palmHold(c: C): void {
  const s = c.state;
  if (s.master !== null) {
    show(c, "points", "MASTER PALM", short(pay(c, s.master)));
    nextHand(s);
    c.after("palmOut", 1500);
    c.sound("super");
    settle(c);
    return;
  }
  s.wheel = 0;
  c.after("wheel", 6000);
  c.after("tick", 260);
  c.say("THE HAND TURNS", "LAUNCH STOPS IT", 900);
  c.sound("wave");
}
function nextHand(s: State): void {
  s.master = null;
  s.promised = [];
  s.hand = Math.min(PALM.length - 1, s.hand + 1);
}
const wheelOf = (s: State): readonly string[] => PALM[s.hand] ?? PALM[0];
/** Too late, or a promise that has been given before: nothing. */
function stopWheel(c: C, late = false): void {
  const s = c.state;
  if (s.wheel === null) return;
  const list = wheelOf(s);
  const i = s.wheel % list.length;
  const name = list[i] ?? "";
  s.wheel = null;
  s.spinLit = false;
  c.cancel("wheel");
  c.cancel("tick");
  c.after("palmOut", 900);
  if (late || s.promised.includes(i)) {
    show(c, "hand", late ? "TOO LATE" : name, late ? "SAYS THE HAND" : "GIVEN BEFORE");
    c.sound("drain");
    settle(c);
    return;
  }
  s.promised.push(i);
  if (name === "BALL SAVED") c.ballSave(6000);
  if (name === "GARAGE EXTRA" && !several(s)) s.doorOpen = true;
  if (name === "CHEST EXTRA") s.lid = !several(s);
  if (name.endsWith("MILLION")) pay(c, Number.parseInt(name, 10) * M);
  if (name === "DOUBLE BONUS") s.bonusX *= 2;
  if (name === "EXTRA BALL") {
    c.extraBall();
    c.sound("knocker");
  }
  if (s.promised.length === list.length) s.master = 0;
  show(c, "hand", name, s.master === null ? "SAYS THE HAND" : "MASTER IS NEXT");
  c.sound("super");
  settle(c);
}

// ------------------------------------------------------------------ super head shot (R-CRYPT)

function takeAim(c: C): void {
  const s = c.state;
  if (s.aim !== null) return;
  s.aim = 0;
  c.after("aim", 220);
  c.after("aimEnd", 6000);
  c.say("SUPER HEAD SHOT", "LAUNCH FIRES", 1500);
  c.sound("alarm");
}
function fireAim(c: C): void {
  const s = c.state;
  if (s.aim === null) return;
  const name = AIM[s.aim % AIM.length] ?? "";
  s.aim = null;
  c.cancel("aim");
  c.cancel("aimEnd");
  if (name !== "BULLSEYE") {
    show(c, "skull", name, short(pay(c, 2.5 * M)));
    c.sound("saucerHit");
    return;
  }
  s.headShot = false;
  show(c, "points", "SUPER HEAD SHOT", short(pay(c, 10 * M)));
  c.sound("super");
  done(c, "head");
}

// ------------------------------------------------------------------ double trouble (R-TROUBLE)

/** Both banks of targets light it; an inlane starts it, and starts it again for four times. */
function bank(c: C, which: "chest" | "palm"): void {
  const s = c.state;
  if (c.timeLeft("times") > 0) c.after("times", c.timeLeft("times") + 10000);
  if (!s.banks.includes(which)) s.banks.push(which);
  if (s.banks.length < 2) return;
  s.banks = [];
  s.trouble = true;
}
function inlane(c: C): void {
  const s = c.state;
  pay(c, 10 * K);
  c.sound("lane");
  if (!s.trouble) return;
  s.trouble = false;
  s.times = c.timeLeft("times") > 0 ? 4 : 2;
  c.after("times", 30000);
  show(c, "hand", "DOUBLE TROUBLE", `ALL SCORES ${s.times}X`);
  c.sound("award");
}

// ------------------------------------------------------------------ mixer and Gloop

/** R-MIXER: every switch on the table counts. */
function mix(c: C): void {
  const s = c.state;
  if (s.film !== null && FILMS[s.film]?.switches) {
    s.filmTotal += pay(c, s.small);
    s.last += s.small;
    s.small += K;
  }
  if (s.gloop) s.gloop.total += 10 * K;
  if (s.gloop || s.mixed >= MIX.length) return;
  s.hits++;
  if (s.hits < (MIX[s.mixed] ?? 0)) return;
  s.mixed++;
  const value = short(pay(c, (500 + 500 * s.mixed) * K));
  if (s.mixed < MIX.length) {
    show(c, "gloop", `MIXER LEVEL ${s.mixed}`, value);
    c.sound("award");
    return;
  }
  s.gloopLit = true;
  show(c, "gloop", "GLOOP WAKES UP", "HOUSE STARTS IT");
  c.sound("alarm");
}
/** R-GLOOP: six steps with one ball. Each ends in its own place, the last one in the cellar. */
function startGloop(c: C): void {
  const s = c.state;
  s.gloopLit = false;
  s.gloop = { step: 1, lit: [], lock: true, total: 0 };
  c.ballSave(5000);
  show(c, "gloop", "GLOOP IS LOOSE", "HOUSE AGAIN");
  c.sound("alarm");
  settle(c);
}
function onGloop(c: C, shot: Shot): boolean {
  const s = c.state;
  const g = s.gloop;
  if (g?.lock && (shot === "house" || shot === "crypt") && onGloopLock(c, shot)) return true;
  if (!g?.lit.includes(shot)) return false;
  const now = STEPS[g.step - 1];
  if (!now) return false;
  g.lit = g.lit.filter((x) => x !== shot);
  const value = pay(c, 500 * K * g.step + 25 * K * (now.shots.length - g.lit.length));
  g.total += value;
  c.sound("saucerHit");
  if (g.lit.length > 0) {
    c.say(`GLOOP STEP ${g.step}`, `${short(value)}  ${g.lit.length} LEFT`, 1600);
    return true;
  }
  g.lock = true;
  settle(c);
  c.say(`GLOOP STEP ${g.step}`, `TO ${now.line}`, 2200);
  return true;
}
function onGloopLock(c: C, place: Shot | "cellar" | "chest"): boolean {
  const s = c.state;
  const g = s.gloop;
  if (!g?.lock || STEPS[g.step - 1]?.end !== place) return false;
  g.lock = false;
  g.step++;
  if (g.step <= 6) {
    const next = STEPS[g.step - 1];
    g.lit = [...(next?.shots ?? [])];
    g.lock = g.lit.length === 0;
    // From here on a lost ball is not the end, but another party.
    keep(c);
    settle(c);
    show(c, "gloop", `STEP ${g.step} OF 6`, g.lock ? `TO ${next?.line}` : "LIT SHOTS");
    c.sound("award");
    return true;
  }
  const { total } = g;
  c.cancel("keep");
  s.gloop = null;
  s.hits = 0;
  s.mixed = 0;
  done(c, "gloop");
  startMode(c, "frenzy", 5, 2 * M);
  show(c, "points", "GLOOP GOES POP", short(pay(c, total)));
  c.sound("super");
  return true;
}
const keep = (c: C) => {
  c.ballSave(9000);
  c.after("keep", 6000);
};
/** A ball that is lost after the first step comes back, and the further you came, the more. */
function loseGloop(c: C): void {
  const s = c.state;
  const g = s.gloop;
  if (!g) return;
  s.gloop = null;
  s.hits = 0;
  s.mixed = 0;
  c.cancel("keep");
  s.fall = g.step;
  const value = 250 * K * g.step + Math.round(g.total / 20);
  if (g.step === 2) {
    s.bath = { hits: 0, value };
    settle(c);
    show(c, "gloop", CONSOLATION[1] ?? "", "BUMPERS 250K");
    return;
  }
  startMode(c, "consolation", g.step - 2, value);
  show(c, "gloop", CONSOLATION[g.step - 1] ?? "", g.step === 3 ? "HIT GARGOYLES" : "LIT SHOTS");
}

// ------------------------------------------------------------------ shots

/** The gate and the head behind it are one shot. */
function shotOnce(c: C, shot: Shot): void {
  if (c.timeLeft("once") > 0) return;
  c.after("once", 900);
  const s = c.state;
  if (shot === "crypt" && s.headShot && !several(s)) {
    takeAim(c);
  }
  shotMade(c, shot);
}
function shotMade(c: C, shot: Shot): void {
  const s = c.state;
  s.skill = false;
  sideShot(c, shot);
  if (s.caravan && RAMPS.includes(shot) && !s.caravan.ramps.includes(shot)) {
    s.caravan.ramps.push(shot);
    s.caravan.share++;
  }
  // A film goes on while the garage or the chest has its multiball.
  const hit = jackpot(c, shot);
  if (several(s)) {
    if (s.film !== null) onFilm(c, shot);
    return;
  }
  if (hit || onGloop(c, shot) || onFilm(c, shot) || onFinal(c, shot)) return;
  if (s.side) return;
  const chained = c.timeLeft("combo") > 0;
  c.after("combo", 5000);
  const value = pay(c, chained ? 250 * K : 100 * K);
  if (shot === "house") return;
  c.say(chained ? "TRAILER BIT" : NAMES[shot], short(value), 1300);
  c.sound(chained ? "combo" : "shot");
}
/** Is there anything to do at the top of the stairs? */
const waiting = (s: State) =>
  s.filmLit ||
  s.partyLit ||
  s.teaLit ||
  s.gloopLit ||
  s.extraLit > 0 ||
  s.caravan !== null ||
  (s.reels >= 4 && !s.finalDone);
const expected = (s: State) =>
  waiting(s) || several(s) || s.film !== null || s.gloop !== null || s.final !== null;
/** R-HOUSE: what waits at the top of the stairs, the most important first. */
function house(c: C): void {
  const s = c.state;
  c.after("houseOut", 1500);
  c.after("landingOut", 1200);
  const busy = several(s) || s.film !== null || s.gloop !== null || s.final !== null;
  // The shot that ends a film does not collect its caravan as well.
  const parked = s.caravan !== null;
  shotMade(c, "house");
  if (parked) {
    const value = pay(c, caravanValue(c));
    s.caravan = null;
    c.cancel("caravan");
    show(c, "points", "CARAVAN CHAOS", short(value));
    c.sound("super");
    return;
  }
  if (busy) return;
  if (s.extraLit > 0) {
    s.extraLit--;
    c.extraBall();
    show(c, "points", "EXTRA BALL", "+1");
    c.sound("knocker");
  } else if (s.gloopLit) startGloop(c);
  else if (s.teaLit) {
    s.teaLit = false;
    s.teaDone = true;
    s.phase = 1;
    s.lost = [];
    s.won = [];
    unlock(c);
    startMode(c, "tea", 5, M);
  } else if (s.partyLit) {
    s.partyLit = false;
    const shots = s.shotsWon.slice(-3).reduce((a, b) => a + b, 0);
    startMode(c, "party", 3, 100 * K + 25 * K * shots);
  } else if (s.reels >= 4 && !s.finalDone) startFinal(c);
  else if (s.filmLit) startFilm(c);
  else if (++s.knocks > Math.min(2, rank(s))) lightFilm(c);
  else {
    c.say("KNOCK KNOCK", `${Math.min(2, rank(s)) + 1 - s.knocks} MORE`, 1600);
    c.sound("lock");
  }
}
function cellar(c: C): void {
  const s = c.state;
  c.after("cellarOut", 1300);
  s.skill = false;
  c.sound("lock");
  if (onGloopLock(c, "cellar") || onFilm(c, "cellar") || onFinal(c, "cellar")) return;
  if (s.saleLit && !several(s) && !s.gloop) {
    s.saleLit = false;
    s.sale = true;
    c.after("sale", 30000);
    show(c, "granny", "HOUSE FOR SALE", "HIT THE SIGN");
    c.sound("wave");
    return;
  }
  c.say("THE CELLAR", short(pay(c, 250 * K)), 1500);
}
/** R-SKILL: the lane that is not a dead end is somewhere behind the house. */
function backDoor(c: C): void {
  const s = c.state;
  c.after("backOut", 1500);
  s.skill = false;
  const value = short(pay(c, Math.min(2500, 1000 + 250 * s.doors) * K));
  s.doors++;
  show(c, "granny", "THE BACK DOOR", value);
  c.sound("super");
  if (several(s)) return;
  const [lit] = s.lit;
  if (s.film !== null && lit) onFilm(c, lit);
  else if (s.gloop?.lit[0]) onGloop(c, s.gloop.lit[0]);
  else if (s.filmLit && !s.gloopLit) startFilm(c);
  else if (!s.gloopLit) lightFilm(c);
}
function deadEnd(c: C): void {
  const s = c.state;
  c.sound("lane");
  if (!s.skill) {
    pay(c, 10 * K);
    return;
  }
  s.skill = false;
  const value = short(pay(c, (250 + 25 * s.skills) * K));
  s.skills++;
  s.bonusX += 5;
  show(c, "skull", "DEAD END", `${value} BONUS +5`);
  c.sound("super");
}
/** A driveway counts when the ball goes up one side and over the top. */
const arm = (shot: "orbitL" | "orbitR") => (c: C) => {
  if (c.timeLeft("overTop") <= 0) c.after(`arm-${shot}`, 2500);
};
function overTop(c: C): void {
  for (const shot of ["orbitL", "orbitR"] as const) {
    if (c.timeLeft(`arm-${shot}`) <= 0) continue;
    c.cancel(`arm-${shot}`);
    c.after("overTop", 1800);
    shotMade(c, shot);
    return;
  }
}
const sling = (c: C) => {
  pay(c, 5 * K);
  c.sound("sling");
};
const pop = (c: C) => {
  c.sound("bumper");
  if (c.timeLeft("film") > 0) c.after("film", Math.min(FILM_MS, c.timeLeft("film") + 350));
  const { bath } = c.state;
  if (bath) {
    pay(c, 250 * K);
    if (++bath.hits % 20 === 0) {
      show(c, "gloop", "SPLASH JACKPOT", short(pay(c, bath.value)));
      c.sound("jackpot");
    }
    return;
  }
  if (!onFilm(c, "pop")) pay(c, 15 * K);
};

const on: Rules<State>["on"] = {
  launched: (c) => {
    const s = c.state;
    if (s.launched) return;
    s.launched = true;
    c.after("skill", 9000);
    c.after("overTop", 3500);
  },
  "input:left": (c) => choose(c, -1),
  "input:right": (c) => choose(c, 1),
  "input:launch": (c) => {
    if (c.state.wheel !== null) stopWheel(c);
    else if (c.state.aim !== null) fireAim(c);
    else fireRay(c);
  },
  "switch:shooterLane": (c) => {
    // A lost ball is back: Gloop has won this round.
    const g = c.state.gloop;
    if (g && g.step > 1 && c.ballsInPlay === 1) loseGloop(c);
  },
  "switch:orbitLLow": arm("orbitL"),
  "switch:orbitRLow": arm("orbitR"),
  "switch:orbitTop": overTop,
  "switch:rampLMade": (c) => shotMade(c, "rampL"),
  "switch:rampRMade": (c) => shotMade(c, "rampR"),
  "switch:garageDoor": door,
  "switch:garage": garage,
  // Nothing waits at the top: the ball turns left and rolls home over the chest.
  "switch:stairsEnter": (c) => c.coil(expected(c.state) ? "hall.0" : "hall.1", "enable"),
  "switch:house": house,
  "switch:landing": house,
  "switch:cellar": cellar,
  "switch:chest": chest,
  "switch:cryptGate": cryptGate,
  "switch:skull": skull,
  "switch:backDoor": backDoor,
  "switch:deadEnd1": deadEnd,
  "switch:deadEnd2": deadEnd,
  "switch:spinner": (c) => {
    c.sound("spinner");
    if (!onFilm(c, "spin")) pay(c, 10 * K);
  },
  "switch:pop1": pop,
  "switch:pop2": pop,
  "switch:pop3": pop,
  "switch:sale": sell,
  "switch:palmHold": palmHold,
  "switch:inL": inlane,
  "switch:inR": inlane,
  "switch:outL": (c) => {
    pay(c, 25 * K);
    c.sound("lane");
  },
  "switch:outR": (c) => {
    const s = c.state;
    pay(c, 25 * K);
    c.sound("lane");
    if (!s.returnLit) return;
    s.returnLit = false;
    c.ballSave(5000);
    c.say("RETURN TICKET", "BALL SAVED", 2200);
    c.sound("save");
  },
  "switch:slingL": sling,
  "switch:slingR": sling,
  "timer:garageOut": (c) => c.coil("garage", "fire"),
  "timer:landingOut": (c) => c.coil("landing", "fire"),
  "timer:houseOut": (c) => c.coil("house", "fire"),
  "timer:cellarOut": (c) => c.coil("cellar", "fire"),
  "timer:backOut": (c) => c.coil("backDoor", "fire"),
  "timer:chestOut": (c) => c.coil("chest", "fire"),
  "timer:palmOut": (c) => c.coil("palmHold", "fire"),
  "timer:gateShut": settle,
  "timer:tick": (c) => {
    if (c.state.wheel === null) return;
    c.state.wheel++;
    c.after("tick", 260);
  },
  "timer:wheel": (c) => stopWheel(c, true),
  "timer:aim": (c) => {
    if (c.state.aim === null) return;
    c.state.aim++;
    c.after("aim", 220);
  },
  "timer:aimEnd": (c) => {
    c.state.aim = null;
    c.say("TOO SLOW", "TRY AGAIN", 1800);
  },
  "timer:keep": (c) => {
    if (c.state.gloop) keep(c);
  },
  "timer:howl": calm,
  "timer:film": (c) => {
    loseFilm(c);
    c.say("THE FILM IS OVER", "NO HAPPY END", 2200);
    c.sound("drain");
  },
  "timer:caravan": (c) => {
    c.state.caravan = null;
  },
  "timer:sale": (c) => {
    // Nobody bought it. The cellar can start again.
    c.state.sale = false;
    c.state.saleLit = true;
  },
  "timer:ring": (c) => {
    c.state.jackpots = [];
    c.say("THEY HUNG UP", "CHEST TARGETS", 1800);
  },
  "timer:side": (c) => {
    const { side } = c.state;
    c.state.side = null;
    if (side) c.say("TIME IS UP", `${short(side.total)} IN ALL`, 2200);
  },
  "timer:skill": (c) => {
    c.state.skill = false;
  },
  "timer:title": (c) => {
    const s = c.state;
    if (s.mode === "none" || s.mode === "frenzy" || s.mode === "consolation") return;
    show(c, s.mode === "phone" ? "chest" : "zombie", TITLES[s.mode].slice(0, 17), "MULTIBALL");
  },
  "timer:show": (c) => {
    const s = c.state;
    s.show = null;
    if (several(s) || s.film !== null || s.gloop) return;
    if (s.extraLit > 0) c.say("EXTRA BALL", "IS LIT AT THE HOUSE", 2200);
  },
};
STONES.forEach((name, i) => {
  on[`switch:stone${name}`] = (c) => stone(c, i);
});
for (let i = 0; i < 3; i++) {
  on[`switch:chest${i + 1}`] = (c) => chestTarget(c, i);
  on[`switch:palm${i + 1}`] = (c) => palm(c, i);
}
// Every switch also turns the mixer.
for (const [key, run] of Object.entries(on)) {
  if (!key.startsWith("switch:") || key === "switch:shooterLane") continue;
  on[key] = (c) => {
    mix(c);
    run(c);
  };
}

export default defineRules<State>({
  ballSaveMs: 12000,
  initial: () => ({
    knocks: 0,
    filmLit: true,
    pick: 0,
    film: null,
    scene: 0,
    lit: [],
    left: 0,
    base: 0,
    last: 0,
    filmTotal: 0,
    small: 0,
    filmShots: 0,
    won: [],
    lost: [],
    shotsWon: [],
    wolf: { on: false, combo: 0, changes: 0 },
    caravan: null,
    reels: 0,
    finalDone: false,
    final: null,
    totals: [],
    partyLit: false,
    teaLit: false,
    teaDone: false,
    phase: 1,
    mode: "none",
    jackpots: [],
    value: 0,
    pot: 0,
    count: 0,
    superOn: false,
    added: false,
    bonusShots: [],
    times5: 1,
    fall: 0,
    bath: null,
    doorHits: 0,
    doorOpen: false,
    cars: 0,
    garages: 0,
    chest: [false, false, false],
    lid: false,
    junk: 0,
    inChest: 0,
    bag: [],
    ever: [],
    found: { key: 0, lab: 0, dagger: 0, ray: 0 },
    room: null,
    tomb: { gate: 1, skull: 3, open: false, done: false },
    heads: 0,
    returnLit: false,
    headShot: false,
    aim: null,
    stones: [false, false, false, false],
    gauge: 0,
    rocks: 0,
    rampCount: 0,
    orders: 0,
    loopCount: 0,
    races: 0,
    side: null,
    palms: [false, false, false],
    spinLit: false,
    promised: [],
    hand: 0,
    wheel: null,
    master: null,
    hits: 0,
    mixed: 0,
    gloopLit: false,
    gloop: null,
    banks: [],
    trouble: false,
    times: 2,
    tasks: [],
    saleLit: false,
    sale: false,
    skills: 0,
    doors: 0,
    skill: true,
    launched: false,
    bonusX: 1,
    extraLit: 0,
    extraGiven: [],
    show: null,
  }),
  onBallStart: (c) => {
    const s = c.state;
    if (several(s)) endMode(c);
    loseFilm(c);
    if (s.gloop) {
      s.gloop = null;
      s.hits = MIX[3];
      s.mixed = 4;
    }
    s.side = null;
    s.caravan = null;
    s.wheel = null;
    s.aim = null;
    s.bath = null;
    // A master palm that was not collected is gone.
    if (s.master !== null) nextHand(s);
    s.launched = false;
    s.skill = true;
    s.show = null;
    if (s.sale) s.saleLit = true;
    s.sale = false;
    c.showLocked("garage", s.cars);
    c.showLocked("chest", s.inChest);
    settle(c);
  },
  onMultiballEnd: (c) => {
    if (several(c.state)) endMode(c);
  },
  bonus: (c) => {
    const s = c.state;
    const shots = s.shotsWon.reduce((a, b) => a + b, 0);
    const total = (250 * K * s.heads + 5 * K * shots + 100 * K + s.hits * K) * s.bonusX;
    s.bonusX = 1;
    return total;
  },
  on,
  holding: (c) => c.state.wheel !== null,
  launchLabel: (c) => {
    const s = c.state;
    if (s.wheel !== null) return "STOP";
    if (s.aim !== null) return "SHOOT";
    return s.launched && rayUseful(s) ? "RAY GUN" : "";
  },
  picture: (c) => {
    const s = c.state;
    if (s.wheel !== null) {
      const list = wheelOf(s);
      return drawWheel(list, s.wheel % list.length, false, c.time);
    }
    if (s.aim !== null) return drawWheel(AIM, s.aim % AIM.length, false, c.time, "skull");
    if (s.show) {
      const { figure, title, line } = s.show;
      return figure === "points" ? drawPoints(title, line) : drawNews(figure, title, line, c.time);
    }
    const film = s.film === null ? undefined : FILMS[s.film];
    if (film && !several(s)) {
      const line = s.wolf.on ? "HOWL IN 7 S" : (nowPlaying(s)?.line ?? "");
      return drawFilm(film.figure, film.name, line, Math.ceil(c.timeLeft("film") / 1000), c.time);
    }
    return null;
  },
  status: (c) => {
    const s = c.state;
    if (s.skill) return "SOFT PLUNGE: DEAD END";
    if (s.aim !== null) return "AIM FOR THE BULLSEYE";
    if (s.sale) return `HOUSE FOR ${short(saleValue(c))}`;
    if (s.caravan) return `CARAVAN ${short(caravanValue(c))}`;
    if (s.superOn) return s.mode === "chest" || s.mode === "phone" ? "LEFT RAMP" : "SUPER: HOUSE";
    if (s.mode !== "none") return TITLES[s.mode];
    if (s.gloop)
      return s.gloop.lock
        ? `GLOOP: ${STEPS[s.gloop.step - 1]?.line}`
        : `GLOOP STEP ${s.gloop.step} OF 6`;
    if (s.final) return s.final.cellar ? "TO THE CELLAR" : `FINAL REEL ${s.final.round} OF 4`;
    if (s.side) return `${Math.ceil(c.timeLeft("side") / 1000)} S  ${short(s.side.total)}`;
    if (s.bath) return `SLIME BATH: ${20 - (s.bath.hits % 20)} HITS`;
    if (s.saleLit) return "SALE: IN THE CELLAR";
    if (s.gloopLit) return "GLOOP: UP THE STAIRS";
    if (s.teaLit) return "TEA: UP THE STAIRS";
    if (s.partyLit) return "PARTY: UP THE STAIRS";
    if (s.filmLit) return `FILM: ${FILMS[s.pick]?.name ?? ""}`;
    if (c.timeLeft("times") > 0) return `ALL SCORES ${s.times}X`;
    return "KNOCK ON THE HOUSE";
  },
  music: (c) => {
    const s = c.state;
    if (s.skill) return ["waiting", 0];
    if (s.mode === "tea") return ["tea", s.superOn ? 2 : s.phase >= 3 ? 1 : 0];
    if (s.mode === "chest" || s.mode === "phone") return ["chest", s.superOn ? 1 : 0];
    if (s.mode === "party" || s.mode === "frenzy" || s.mode === "consolation" || s.mode === "sold")
      return ["party", s.superOn ? 1 : 0];
    if (s.mode !== "none") return ["garage", s.superOn ? 2 : s.mode === "skaters" ? 0 : 1];
    if (s.final) return ["final", 1];
    if (s.gloop) return ["gloop", s.gloop.step >= 4 ? 2 : s.gloop.step >= 2 ? 1 : 0];
    if (s.side) return ["rock", 0];
    if (s.film !== null) return ["film", s.wolf.on ? 2 : s.scene >= 2 ? 1 : 0];
    const seen = s.reels + s.garages + s.heads / 2;
    return ["main", seen >= 3 ? 2 : seen >= 1 ? 1 : 0];
  },
  lamps: (c) => {
    const s = c.state;
    const l: Lamps = {};
    const cap = (x: string) => `${x[0]?.toUpperCase()}${x.slice(1)}`;
    const arrow = (x: string, how: "on" | "blink" | "fast") => {
      l[`${x}Arrow`] = how;
    };
    if (c.ballSaved) l["shootAgain"] = "blink";
    else if (c.extraBalls > 0) l["shootAgain"] = "on";
    // Films and what follows them
    for (let i = 0; i < Math.min(4, s.reels); i++) l[`reel${i + 1}`] = "on";
    if (s.final) l["finalReel"] = "fast";
    else if (s.finalDone) l["finalReel"] = "on";
    else if (s.reels >= 4) l["finalReel"] = "blink";
    if (s.partyLit) l["party"] = "blink";
    if (s.caravan) {
      l["caravan"] = "fast";
      for (const [x, id] of [
        ["rampL", "bitsL"],
        ["rampR", "bitsR"],
      ] as const)
        if (!s.caravan.ramps.includes(x)) l[id] = "blink";
    } else if (c.timeLeft("combo") > 0) {
      l["bitsL"] = "on";
      l["bitsR"] = "on";
    }
    if (s.extraLit > 0) l["extraLit"] = "blink";
    // Garage
    for (const [i, id] of (["skate", "pile", "loft"] as const).entries()) {
      if (s.garages > i) l[id] = "on";
      else if (s.garages === i) l[id] = s.doorOpen ? "blink" : "off";
    }
    // Chest and what has been found in it
    for (let i = 0; i < 3; i++) l[`chest${i + 1}Lamp`] = s.chest[i] || s.lid ? "on" : "blink";
    if (s.lid) l["chestLit"] = "fast";
    else if (s.inChest > 0) l["chestLit"] = "on";
    for (const x of JUNK) if (s.bag.includes(x)) l[`junk${cap(x)}`] = "on";
    // They run until a chest target stops them.
    const chosen = s.lid || s.chest.some(Boolean);
    l[`junk${cap(JUNK[chosen ? s.junk : running(c)] ?? "key")}`] = chosen ? "blink" : "on";
    if (JUNK.every((x) => s.ever.includes(x)) || s.mode === "phone") l["junkPhone"] = "blink";
    // Crypt
    const phase = s.heads % 3;
    for (let i = 0; i < 3; i++)
      l[`phase${i + 1}`] = i < phase ? "on" : i === phase ? "blink" : "off";
    if (s.headShot) l["headShot"] = "fast";
    if (s.returnLit) l["returnLit"] = "on";
    // Gargoyles, orders, race
    STONES.forEach((n, i) => {
      l[`stone${n}Lamp`] = s.stones[i] ? "on" : "blink";
    });
    for (let i = 0; i < Math.min(4, s.gauge); i++) l[`gauge${i + 1}`] = "on";
    if (s.side?.what === "rock") for (const x of ["wild", "rockL", "rockR"]) l[x] = "fast";
    if (s.side?.what === "orders") for (const x of ["drinkL", "drinkR"]) l[x] = "fast";
    if (s.side?.what === "race") for (const x of ["raceL", "raceR"]) l[x] = "fast";
    // Palm reader and double trouble
    for (let i = 0; i < 3; i++) l[`palm${i + 1}Lamp`] = s.palms[i] ? "on" : "blink";
    if (s.spinLit || s.master !== null) l["spinLit"] = "blink";
    if (s.trouble) for (const x of ["troubleL", "troubleR"]) l[x] = "blink";
    if (c.timeLeft("times") > 0) l[s.times === 4 ? "four" : "twice"] = "on";
    // Mixer
    for (let i = 0; i < s.mixed; i++) l[`mix${i + 1}`] = "on";
    if (s.mixed < 5) l[`mix${s.mixed + 1}`] = "blink";
    if (s.gloop) l["gloop"] = "fast";
    else if (s.gloopLit) l["gloop"] = "blink";
    if (s.sale || s.saleLit) l["saleLamp"] = s.sale ? "fast" : "blink";
    // Shots
    if (several(s)) {
      for (const x of s.jackpots) {
        arrow(x, "blink");
        if (x !== "garage") l[`jack${cap(x)}`] = "blink";
      }
      for (const x of s.bonusShots) arrow(x, "fast");
      if (s.film !== null)
        for (const x of s.lit)
          if ((SHOTS as readonly Spot[]).includes(x) && !s.jackpots.includes(x as Shot))
            arrow(x, "on");
      if (s.superOn) arrow(s.mode === "chest" || s.mode === "phone" ? "rampL" : "house", "fast");
      return l;
    }
    if (s.gloop) {
      for (const x of s.gloop.lit) arrow(x, "blink");
      if (s.gloop.lock) {
        const end = STEPS[s.gloop.step - 1]?.end ?? "house";
        if (end === "cellar") l["saleLamp"] = "fast";
        else arrow(end === "chest" ? "rampL" : end, "fast");
      }
      return l;
    }
    if (s.film !== null) {
      const now = nowPlaying(s);
      const other = now?.also ?? (now?.build ? SHOTS : now?.boost ? [...LOOPS, ...RAMPS] : []);
      for (const x of other) arrow(x, "on");
      for (const x of s.lit) if ((SHOTS as readonly Spot[]).includes(x)) arrow(x, "blink");
      if (s.lit.includes("spin")) arrow("orbitR", "fast");
      if (s.lit.includes("cellar")) l["saleLamp"] = "blink";
      return l;
    }
    if (s.final) {
      for (const x of s.final.lit) arrow(x, "blink");
      if (s.final.cellar) l["saleLamp"] = "blink";
      return l;
    }
    for (const x of SHOTS) arrow(x, "on");
    if (waiting(s)) arrow("house", "fast");
    if (s.lid) arrow("rampL", "fast");
    if (s.doorOpen) arrow("garage", "fast");
    if (s.tomb.open) arrow("crypt", "blink");
    return l;
  },
});
