import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";
import { drawChoice, drawClock, drawNews, drawPoints, type FigureName } from "./pictures";

const K = 1000;
const M = 1_000_000;
/** The big shots, from left to right. */
const SHOTS = [
  "orbitL",
  "cliffs",
  "side",
  "loop",
  "centre",
  "uTurn",
  "gong",
  "punch",
  "cave",
] as const;
type Shot = (typeof SHOTS)[number];
type Spot = Shot | "river" | "pit" | "drop" | "spinL" | "spinR" | "x" | "treasure";
const isShot = (x: Spot): x is Shot => (SHOTS as readonly Spot[]).includes(x);

// ------------------------------------------------------------------ data

/** R-CLIMB: the six shots that can lift the titan. */
const CLIMBS = ["orbitL", "cliffs", "loop", "side", "centre", "uTurn"] as const;
type Climb = (typeof CLIMBS)[number];
const TOP = 1250;
/** R-SCENES: five scenes of the film, and the big one after them. */
const SCENES = [
  { name: "THE OFFERING", line: "SHOTS THEN GONG", figure: "titan" },
  { name: "ROTTEN LOGS", line: "LOG THEN CLIFFS", figure: "log" },
  { name: "WINGED DEATH", line: "THE BLINKING PLATE", figure: "wings" },
  { name: "THE TUSK HERD", line: "FOLLOW THE ARROWS", figure: "tusks" },
  { name: "BLACK SWAMP", line: "RIGHT LANE", figure: "croc" },
] as const satisfies readonly { name: string; line: string; figure: FigureName }[];
/** The rally: the easy way, and the clever way that is worth more. */
const RALLY: readonly (readonly [Shot, Shot | null])[] = [
  ["uTurn", null],
  ["centre", "cliffs"],
  ["gong", "uTurn"],
  ["orbitL", "cave"],
  ["side", "orbitL"],
  ["centre", "uTurn"],
  ["punch", null],
];
/** R-FENCE: five hurry-ups, one for each scene. */
const FENCE = ["gong", "cliffs", "drop", "uTurn", "punch"] as const satisfies readonly Spot[];
/** R-PIT: what lives in the spider pit. */
const CREATURES = [
  { name: "BLIND LIZARD", need: 4, figure: "lizard" },
  { name: "CAVE SQUID", need: 4, figure: "squid" },
  { name: "GIANT SPIDER", need: 5, figure: "spider" },
  { name: "BROOD MOTHER", need: 6, figure: "spider" },
] as const satisfies readonly { name: string; need: number; figure: FigureName }[];
/** R-CITY: three shows in town, and three ways to play each. */
const SHOWS = ["OPENING NIGHT", "RUSH HOUR", "THE NIGHT SHIFT"] as const;
const WAYS = [
  { name: "THREE BALLS", line: "1X" },
  { name: "30 FLIPS EACH", line: "2X" },
  { name: "60 SECONDS", line: "3X" },
] as const;
/** R-TOMB: what can stand on the shelf behind the plates. */
const TREASURES = [
  { name: "BONE WHEEL", does: "SUPER SPINNERS" },
  { name: "LUCKY TOOTH", does: "SUPER COMBOS" },
  { name: "GOLDEN SKULL", does: "TOMB MULTIBALL" },
  { name: "SILVER DAGGER", does: "EXTRA BALL" },
  { name: "BLACK FEATHER", does: "SUPER RIVER" },
  { name: "GLASS EYE", does: "SUPER CAVE" },
] as const;
/** R-LETTERS: what each letter of T-H-E-T-I-T-A-N does. */
const LETTERS = "THETITAN";
const GIFTS = [
  "5 MILLION",
  "COMBOS PAY MORE",
  "NEXT CLIFFS 2X",
  "COMBOS PAY MORE",
  "NEXT RIVER 2X",
  "CAVE: SHARP EYE",
  "PIT 2X AND MAP",
  "GONG: SERPENTS",
] as const;
/** R-RIVER */
const RAPIDS = [5, 15, 25, 35, 45];
const MYSTERY = [3, 9, 12, 20, 30, 40, 50];
const PLANE_PATH = ["orbitL", "cliffs", "centre", "uTurn", "gong", "punch"] as const;
const SKILLS: Record<string, readonly [name: string, millions: number]> = {
  pit: ["SKILL SHOT", 1],
  river: ["SUPER SKILL", 1.25],
  outL: ["UNLUCKY SKILL", 1.5],
  inL: ["SECRET SKILL", 1.5],
  inOut: ["SUPER SECRET", 1.75],
  inR: ["HUGE SECRET", 2],
  outR: ["GIANT SECRET", 2.5],
};

interface Scene {
  at: number;
  step: number;
  total: number;
  count: number;
  value: number;
  times: number;
  lit: Spot[];
  /** Started with a ball from the hidden hole: two balls, and a jackpot in the pit. */
  duo: "" | "shot" | "cliffs" | "pit";
}
interface City {
  show: number;
  way: number;
  phase: number;
  count: number;
  total: number;
  base: number;
  lanes: Partial<Record<Shot, number>>;
  lit: Shot[];
  need: number;
  times: number;
  extra: number;
  flips: [number, number];
}
interface State {
  launched: boolean;
  skill: boolean;
  skillsDone: string[];
  hits: number;
  bonusX: number;
  orbit: number;
  uAt: number;
  riverAt: number;
  last: Shot | null;
  combo: number;
  // Climbing
  feet: number;
  arrows: Climb[];
  sets: number;
  tower: { energy: number; wave: number; planes: number[]; heals: number; jackpot: boolean } | null;
  towerLit: boolean;
  // Scenes
  scene: Scene | null;
  pick: number;
  played: number[];
  finished: number[];
  totals: number[];
  temple: boolean;
  locksLit: number;
  duoNext: boolean;
  /** Seconds of film that were left over, for the run over the fence. */
  film: number;
  victory: { lit: Shot[]; done: number; total: number; gong: boolean } | null;
  fenceLit: boolean;
  fence: { left: number[]; values: number[]; times: number; superOn: boolean } | null;
  // City
  cityLit: number;
  shown: [show: number, way: number][];
  city: City | null;
  cityTotals: number[];
  choosing: "" | "city" | "scene";
  way: number;
  // Letters
  letters: number;
  bar: number;
  need: number;
  gongLit: boolean;
  comboPlus: number;
  cliffs2: boolean;
  plane2: boolean;
  comboOn: boolean;
  comboPot: number;
  pairs: string[];
  river2: boolean;
  pit2: boolean;
  sharp: { hits: string[]; total: number; jackpot: boolean } | null;
  sharpLit: boolean;
  serpentsLit: boolean;
  serpents: {
    boss: boolean;
    hits: [number, number];
    pummels: [number, number];
    beaten: [boolean, boolean];
    at: number;
    mash: number;
    slings: number;
    lost: boolean;
    times: number;
    red: number;
  } | null;
  serpentsDone: number;
  // Drops, train and tomb
  drops: number[];
  dropSets: number;
  lockLit: number;
  locked: number;
  trains: number;
  train: {
    lit: Spot[];
    times: number;
    round: number;
    superOn: boolean;
    supers: number;
    green: Shot[];
    gongs: number;
    sides: number;
  } | null;
  tomb: boolean;
  jars: number[];
  jarAt: number;
  treasureLit: boolean;
  treasures: number;
  skull: { lit: Shot[]; value: number; times: number } | null;
  logs: number;
  bridge: boolean;
  swept: number;
  // Planes
  planes: number;
  planesDown: number;
  attack: { value: number; spin: "spinL" | "spinR"; tricks: number } | null;
  // Pit
  pit: number;
  creature: number;
  beast: {
    at: number;
    lit: Spot[];
    value: number;
    total: number;
    count: number;
    jackpots: number;
    superOn: boolean;
    times: number;
    marks: number[];
    added: number;
  } | null;
  // River and cave
  rivers: number;
  mystery: boolean;
  rapids: { value: number; times: number } | null;
  rapidsDone: number;
  // Map
  map: number;
  maps: number;
  huntLit: boolean;
  hunt: { left: Shot[]; now: Shot; value: number } | null;
  // The rest
  cliffs: number;
  swiped: number;
  wind: boolean;
  winds: number;
  cling: number;
  xs: number[];
  roam: number;
  longer: number;
  extraLit: number;
  extraGiven: string[];
  gates: boolean[];
  /** The same six, but done the hard way. */
  strong: boolean[];
  slain: number;
  finaleLit: boolean;
  finale: { left: Shot[]; made: number; jackpot: number; total: number; gong: boolean } | null;
  held: "" | "pit" | "temple" | "lair";
  show: { figure: FigureName | "points"; title: string; line: string } | null;
}
type C = Ctx<State>;

// ------------------------------------------------------------------ helpers

const doubled = (c: C) => c.timeLeft("double") > 0;
const pay = (c: C, points: number) =>
  c.score((Math.round(points / 10) * 10 || 10) * (doubled(c) ? 2 : 1));
const one = <T>(c: C, from: readonly T[]): T => from[Math.floor(c.random() * from.length)] as T;
function some<T>(c: C, from: readonly T[], count: number): T[] {
  const left = [...from];
  const out: T[] = [];
  while (out.length < count && left.length > 0)
    out.push(...left.splice(Math.floor(c.random() * left.length), 1));
  return out;
}
/** Multiballs. */
const several = (s: State) =>
  s.train !== null ||
  s.beast !== null ||
  s.serpents !== null ||
  s.finale !== null ||
  s.victory !== null ||
  s.skull !== null ||
  s.city?.way === 0 ||
  (s.scene !== null && s.scene.duo !== "");
/** Anything that needs the whole table. */
const busy = (s: State) =>
  several(s) || s.scene !== null || s.fence !== null || s.city !== null || s.tower !== null;
function show(c: C, figure: FigureName | "points", title: string, line: string): void {
  c.state.show = { figure, title, line };
  c.after("show", 2300);
}
function jackpot(c: C, points: number, title: string): number {
  const got = pay(c, points);
  c.say(title, short(got), 1600);
  c.sound("jackpot");
  return got;
}
function lightExtra(c: C, why: string): void {
  const s = c.state;
  if (s.extraGiven.includes(why)) return;
  s.extraGiven.push(why);
  s.extraLit++;
  c.say("EXTRA BALL IS LIT", "IN THE CAVE", 2200);
  c.sound("wave");
}
/** R-FINALE: six lamps in front of the big gate. */
function gate(c: C, i: number, strong = false): void {
  const s = c.state;
  if (strong) s.strong[i] = true;
  if (s.gates[i]) return;
  s.gates[i] = true;
  c.sound("wave");
  if (s.gates.every(Boolean)) {
    s.finaleLit = true;
    show(c, "titan", "GRAND PREMIERE", "HIT THE GONG");
  }
}
/** Which mode the hidden hole at the end of the right lane is waiting for. */
function lairFor(s: State): "" | "tower" | "city" | "scene" {
  if (busy(s) || s.attack) return "";
  if (s.towerLit) return "tower";
  if (s.cityLit > 0) return "city";
  return s.locksLit > 0 && !s.duoNext && nextScene(s) !== null ? "scene" : "";
}
/** Everything that a shot opens or closes. */
function settle(c: C): void {
  const s = c.state;
  const lair = lairFor(s) !== "";
  c.coil("punch", lair ? "lower" : "raise");
  c.coil("lair", lair ? "enable" : "disable");
  c.coil("gong", s.temple && !busy(s) ? "lower" : "raise");
  const lock = (s.lockLit > 0 && !busy(s)) || (s.train !== null && s.train.green.length === 0);
  c.coil("rails", lock ? "enable" : "disable");
  c.coil("log", logDown(s) ? "disable" : "enable");
  c.coil("pit", wantsPit(s) ? "enable" : "disable");
}
/** While the log lies down, the ball goes to the small flipper instead of down the river. */
const logDown = (s: State) =>
  s.scene?.at === 1 || s.bridge || (s.tomb && !several(s)) || (s.city !== null && s.city.way > 0);
const wantsPit = (s: State) =>
  (s.beast?.at === 0 && s.beast.superOn) ||
  s.scene?.duo === "pit" ||
  (s.serpents !== null && serpentReady(s.serpents) >= 0);

// ------------------------------------------------------------------ map and hunt (R-MAP)

const mapNeeds = (s: State) => 2 + s.maps;
function segment(c: C, why: string): void {
  const s = c.state;
  pay(c, 5 * M);
  if (s.huntLit || s.hunt) return;
  s.map++;
  if (s.map < mapNeeds(s)) {
    show(c, "map", "MAP PART", `${s.map} OF ${mapNeeds(s)}: ${why}`);
    return;
  }
  s.map = 0;
  s.huntLit = true;
  pay(c, 10 * M);
  show(c, "map", "MAP COMPLETE", "THE CAVE: HUNT");
  c.sound("award");
}
function startHunt(c: C): void {
  const s = c.state;
  s.huntLit = false;
  const count = 5 + s.maps - (s.treasures > 2 ? 1 : 0) - (s.treasures > 7 ? 1 : 0);
  const left = Array.from({ length: count }, () => one(c, SHOTS.slice(0, 8)));
  const now = left.shift() ?? "orbitL";
  s.hunt = { left, now, value: 20 * M };
  show(c, "map", "TREASURE HUNT", "FOLLOW THE MAP");
  c.sound("start");
}
const HUNTS = ["LONGER MODES", "DOUBLE BONUS", "LOGS EVERY BALL", "EASY DOUBLE", "500 MILLION"];
function onHunt(c: C, shot: Shot): void {
  const s = c.state;
  const h = s.hunt;
  if (!h || shot !== h.now) return;
  if (shot === "cave" && h.left.length === 0) {
    s.hunt = null;
    s.treasures++;
    const got = pay(c, h.value * s.treasures);
    show(c, "points", HUNTS[s.maps] ?? "TREASURE", short(got));
    if (s.maps === 2) s.logs = 5;
    if (s.maps === 4) c.score(500 * M);
    s.maps++;
    if (s.treasures === 4) lightExtra(c, "treasure");
    c.sound("super");
    return;
  }
  h.now = h.left.shift() ?? "cave";
  pay(c, M);
  c.say(h.now === "cave" ? "X MARKS THE CAVE" : `${h.left.length + 2} TO GO`, "", 1600);
  c.sound("shot");
}

// ------------------------------------------------------------------ letters (R-LETTERS)

function letter(c: C): void {
  const s = c.state;
  if (s.letters >= 8) {
    pay(c, 15 * M);
    return;
  }
  const at = s.letters++;
  s.logs = Math.min(5, s.logs + 1);
  // After the serpents the word starts again, and two of its letters do something else.
  const second = s.serpentsDone > 0;
  s.gongLit = false;
  s.bar = 0;
  s.need = Math.min(200, s.need + 20);
  pay(c, at === 0 ? 5 * M : M);
  if (at === 1 || at === 3) s.comboPlus += 50 * K;
  else if (at === 2 && second) s.plane2 = true;
  else if (at === 2) s.cliffs2 = true;
  else if (at === 4 && second) c.after("superCombo", 30_000);
  else if (at === 4) s.river2 = true;
  else if (at === 5) s.sharpLit = true;
  else if (at === 6) {
    s.pit2 = true;
    segment(c, "LETTERS");
  } else if (at === 7) s.serpentsLit = true;
  const gift =
    second && at === 2 ? "NEXT PLANES 2X" : second && at === 4 ? "SUPER COMBOS" : GIFTS[at];
  show(c, "titan", `LETTER ${LETTERS[at]}`, gift ?? "");
  c.sound("award");
}
function countHit(c: C): void {
  const s = c.state;
  s.hits++;
  if (s.hunt) s.hunt.value += 10 * K;
  if (s.letters >= 8 || s.gongLit) return;
  s.bar += c.timeLeft("bar2") > 0 ? 2 : 1;
  if (s.bar < s.need) return;
  s.gongLit = true;
  c.say("LETTER IS LIT", "HIT THE GONG", 2000);
  c.sound("wave");
}

// ------------------------------------------------------------------ sharp eye (R-SHARP)

function onSharp(c: C, id: string, times: number): void {
  const s = c.state;
  const e = s.sharp;
  if (!e || e.hits.includes(id)) return;
  const got = pay(c, (M + 500 * K * e.hits.length) * times);
  e.hits.push(id);
  e.total += got;
  c.say(`SHARP EYE ${times}X`, short(got), 1600);
  c.sound("award");
  if (e.hits.length === 3) {
    e.jackpot = true;
    c.say("RIVER: JACKPOT", "", 2000);
  }
}

// ------------------------------------------------------------------ climbing (R-CLIMB)

function newArrows(c: C): void {
  const s = c.state;
  s.arrows = some(c, CLIMBS, s.sets >= 6 ? 6 : s.sets >= 3 ? 5 : 4);
}
function climb(c: C, shot: Shot): void {
  const s = c.state;
  const at = s.arrows.indexOf(shot as Climb);
  if (at < 0 || s.tower) return;
  s.arrows.splice(at, 1);
  // Two shots in a row, and he takes two steps at a time.
  lift(c, (s.sets >= 3 ? 20 : 25) * (c.timeLeft("climb2") > 0 && s.combo < 2 ? 2 : 1));
  if (s.arrows.length === 0) {
    s.sets++;
    newArrows(c);
  }
}
function lift(c: C, feet: number): void {
  const s = c.state;
  if (s.feet >= TOP) return;
  const was = s.feet;
  s.feet = Math.min(TOP, s.feet + feet);
  pay(c, 100 * K + 1000 * s.feet);
  c.sound("lane");
  for (let mark = 100; mark <= TOP; mark += 50) if (was < mark && s.feet >= mark) floor(c, mark);
}
/** Every hundred feet there is something on the ledge. */
function floor(c: C, mark: number): void {
  const s = c.state;
  if (mark % 100 !== 0 && mark !== TOP) return;
  let what = "";
  if (mark === 100 || mark === 700) segment(c, "LEDGE");
  else if (mark === 200) {
    s.locksLit++;
    lightExtra(c, "climb");
    what = "HIDDEN HOLE";
  } else if (mark === 500 || mark === 900) {
    s.locksLit++;
    what = "HIDDEN HOLE";
  } else if (mark === 300 || mark === 600 || mark === 1000) {
    pay(c, 10 * M);
    s.cityLit++;
    what = "SHOW: RIGHT LANE";
  } else if (mark === 400) letter(c);
  else if (mark === TOP) {
    s.towerLit = true;
    what = "ROOF: RIGHT LANE";
  }
  if (what || mark > 1000) show(c, "tower", `${mark} FEET UP`, what || "KEEP CLIMBING");
  else c.say(`${mark} FEET UP`, "", 1800);
  c.sound("wave");
  settle(c);
}

// ------------------------------------------------------------------ on the roof (R-ROOF)

const planesOf = (c: C) => (c.state.tower?.planes ?? []).map((k) => PLANE_PATH[k] ?? "punch");
function startTower(c: C): void {
  const s = c.state;
  s.towerLit = false;
  s.tower = { energy: 100, wave: 1, planes: [0], heals: 0, jackpot: false };
  c.ballSave(120_000);
  c.after("planes", 4000);
  show(c, "titan", "ROOF FIGHT", "SWAT THE PLANES");
  c.sound("multiball");
  settle(c);
}
function endTower(c: C, won: boolean): void {
  const s = c.state;
  s.tower = null;
  c.cancel("planes");
  if (won) {
    gate(c, 3, true);
    show(c, "titan", "LORD OF THE ROOF", short(pay(c, 25 * M)));
  } else show(c, "titan", "ALL THE WAY DOWN", "START CLIMBING");
  gate(c, 3);
  s.feet = 0;
  s.sets = 0;
  newArrows(c);
  settle(c);
}
function onTower(c: C, spot: Spot): boolean {
  const s = c.state;
  const t = s.tower;
  if (!t) return false;
  if (spot === "drop" && t.heals < 4 && t.energy < 100) {
    t.heals++;
    t.energy = Math.min(100, t.energy + 20);
    c.say("RAW MEAT", `ENERGY ${t.energy}%`, 1500);
    return true;
  }
  if (spot === "side" && t.jackpot) {
    t.jackpot = false;
    jackpot(c, Math.max(15 * M, s.cityTotals[t.wave - 1] ?? 0), "ROOF JACKPOT");
    if (++t.wave > 3) endTower(c, true);
    else {
      t.planes = Array.from({ length: t.wave }, (_, i) => -i);
      c.after("planes", 2500);
    }
    return true;
  }
  const hit = t.planes.findIndex((k) => PLANE_PATH[k] === spot);
  if (hit < 0) return false;
  t.planes.splice(hit, 1);
  jackpot(c, 5 * M * t.wave, "PLANE IS DOWN");
  if (t.planes.length === 0) {
    t.jackpot = true;
    c.cancel("planes");
    c.say("SIDE RAMP", "ROOF JACKPOT", 2000);
  }
  return true;
}

// ------------------------------------------------------------------ scenes (R-SCENES)

function nextScene(s: State, step = 0): number | null {
  const free = SCENES.map((_, i) => i).filter((i) => !s.finished.includes(i));
  if (free.length === 0) return null;
  let i = (s.pick + step + SCENES.length) % SCENES.length;
  while (!free.includes(i)) i = (i + (step < 0 ? 4 : 1)) % SCENES.length;
  return i;
}
function startScene(c: C, duo: boolean): void {
  const s = c.state;
  const at = nextScene(s);
  if (at === null) return;
  const lit: Spot[][] = [["cliffs", "centre", "uTurn", "orbitL"], [], ["drop"], [], ["punch"]];
  s.scene = {
    at,
    step: 0,
    total: 0,
    count: 0,
    value: [250 * K, 1.5 * M, 5 * M, 2 * M, 3 * M][at] ?? M,
    times: 1,
    lit: at === 1 ? ["uTurn"] : at === 3 ? rally(0) : (lit[at] ?? []),
    duo: duo ? "shot" : "",
  };
  if (!s.played.includes(at)) s.played.push(at);
  if (s.played.length === SCENES.length) gate(c, 4);
  s.temple = false;
  c.after("scene", 60_000);
  if (duo) {
    c.addBalls(1);
    c.ballSave(15_000);
    c.sound("multiball");
  } else c.sound("start");
  if (at === 2) c.after("wings", 3000);
  const scene = SCENES[at] ?? SCENES[0];
  show(c, scene.figure, scene.name, scene.line);
  settle(c);
}
const rally = (step: number): Shot[] => (RALLY[step] ?? []).flatMap((x) => (x === null ? [] : [x]));
function endScene(c: C, won: boolean): void {
  const s = c.state;
  const q = s.scene;
  if (!q) return;
  const scene = SCENES[q.at] ?? SCENES[0];
  s.scene = null;
  if (won) s.film += Math.floor(c.timeLeft("scene") / 1000);
  for (const t of ["scene", "wings", "rescue", "soup"]) c.cancel(t);
  s.totals[q.at] = Math.max(s.totals[q.at] ?? 0, q.total);
  if (won) {
    s.finished.push(q.at);
    segment(c, "SCENE");
    show(c, scene.figure, "THAT IS A TAKE", short(q.total));
    c.sound("super");
    if (s.finished.length === SCENES.length) {
      s.fenceLit = true;
      gate(c, 4, true);
    }
    if (q.duo) startVictory(c, q);
  } else c.say(scene.name, `CUT!  ${short(q.total)}`, 2200);
  s.pick = nextScene(s, won ? 0 : 1) ?? 0;
  settle(c);
}
function scenePay(c: C, points: number, title: string): void {
  const q = c.state.scene;
  if (!q) return;
  q.total += jackpot(c, points, title);
}
function onScene(c: C, spot: Spot): boolean {
  const q = c.state.scene;
  if (!q) return false;
  // One hit on the gong buys some more film.
  if (spot === "gong" && c.timeLeft("scene") > 0 && !q.lit.includes("gong") && q.step < 100) {
    q.step += 100;
    c.after("scene", c.timeLeft("scene") + 15_000);
    c.say("MORE FILM", "15 SECONDS", 1500);
    c.sound("award");
    return true;
  }
  if (q.duo === "cliffs" && spot === "cliffs") {
    q.duo = "pit";
    c.say("PIT IS LIT", `JACKPOT ${short(5 * M + q.total)}`, 2000);
    settle(c);
  }
  const hit = playScene(c, q, spot);
  if (hit && q.duo === "shot" && c.state.scene) {
    q.duo = "cliffs";
    c.say("NOW THE CLIFFS", "THEN THE PIT", 1800);
  }
  return hit;
}
function playScene(c: C, q: Scene, spot: Spot): boolean {
  const s = c.state;
  const step = q.step % 100;
  switch (q.at) {
    case 0: {
      // Bring dishes to the table, then ring for lunch: three times, and the last one is for all.
      if (spot === "gong") {
        if (step === 3) {
          // The soup is getting cold: from all of it down to half.
          const warm = 0.5 + 0.5 * (c.timeLeft("soup") / 20_000);
          scenePay(c, Math.max(4 * M, q.total * warm), "HE ACCEPTS");
          endScene(c, true);
          return true;
        }
        scenePay(c, 4 * M + q.count * (500 * K + 50 * K * q.count), `COURSE ${step + 1}`);
        q.step++;
        q.count = 0;
        if (q.step % 100 === 3) c.after("soup", 20_000);
        q.lit = q.step % 100 === 3 ? ["gong"] : ["cliffs", "centre", "uTurn", "orbitL"];
        return true;
      }
      if (!q.lit.includes(spot) || spot === "drop") return false;
      q.lit = q.lit.filter((x) => x !== spot);
      if (!q.lit.includes("gong")) q.lit.push("gong");
      q.count++;
      scenePay(c, q.value * (s.combo > 1 ? 2 : 1), `DISH ${q.count}`);
      q.value += 25 * K;
      return true;
    }
    case 1: {
      // Six of the film crew sit on a log. Over the log bridge to the small flipper, and then
      // the cliffs, before it rolls away.
      if (spot === "uTurn" && c.timeLeft("again") > 0) {
        q.times++;
        scenePay(c, q.value * q.times, `ROUND AGAIN ${q.times}X`);
        c.cancel("again");
        return true;
      }
      if (spot !== "cliffs" || c.timeLeft("rescue") <= 0) return false;
      c.cancel("rescue");
      c.after("again", 7000);
      q.lit = [];
      q.count++;
      scenePay(c, q.value, `${q.count} OF 6 SAVED`);
      q.value += 500 * K;
      if (q.count >= 6) endScene(c, true);
      return true;
    }
    case 2: {
      if (spot === "drop") {
        // The wings move from plate to plate; a clean hit on the right one counts more.
        if (s.jarAt !== s.swept) return false;
        scenePay(c, q.value, "CRUSHED!");
        q.times = c.timeLeft("double") > 0 ? 2 : 3;
        q.lit = ["drop", "cave"];
        return true;
      }
      if (spot !== "cave" || !q.lit.includes("cave")) return false;
      // Without the help of the upper flipper it is harder, and worth 3M more.
      if (c.timeLeft("upper") <= 0) q.value += 3 * M;
      scenePay(c, q.value * q.times, `HAT IS BACK ${q.times}X`);
      q.lit = ["drop"];
      if (q.count === 1) letter(c);
      if (++q.count >= 3) endScene(c, true);
      return true;
    }
    case 3: {
      const [easy, hard] = RALLY[step] ?? ["punch", null];
      if (spot !== easy && spot !== hard) return false;
      if (spot === hard) q.times++;
      scenePay(c, q.value * q.times, `CORNER ${step + 1} OF 7`);
      q.value += 250 * K;
      if (step + 1 >= RALLY.length) {
        endScene(c, true);
        return true;
      }
      q.step++;
      q.lit = rally(step + 1);
      return true;
    }
    default: {
      if (spot === "loop" || spot === "spinR" || spot === "uTurn") {
        q.value += spot === "spinR" ? 25 * K : 500 * K;
        if (spot !== "spinR") c.say("CURSED IDOL", short(q.value), 1200);
        return spot !== "spinR";
      }
      if (spot === "punch") {
        q.count++;
        scenePay(c, q.value * q.times, `${q.count} OF 3 ESCAPES`);
        q.times = 1;
        q.lit = ["side", "loop", "river"];
        if (q.count >= 3) endScene(c, true);
        else q.lit.push("punch");
        return true;
      }
      if (!q.lit.includes(spot)) return false;
      q.times = spot === "river" ? 4 : 2;
      c.say(`NEXT ESCAPE ${q.times}X`, "", 1400);
      c.sound("shot");
      return true;
    }
  }
}
/** The ball that fell into the pit is held for a moment: hit it with the other one. */
function duoJackpot(c: C): void {
  const q = c.state.scene;
  if (!q) return;
  const value = 5 * M + q.total;
  scenePay(c, value, "JUNGLE JACKPOT");
  q.duo = "shot";
  q.value += 100 * K;
  c.state.held = "pit";
  c.after("pitOut", 5000);
  settle(c);
}
function startVictory(c: C, q: Scene): void {
  const s = c.state;
  if (s.serpents || s.beast) return;
  s.victory = {
    lit: ["orbitL", "cliffs", "centre", "uTurn", "side"],
    done: 0,
    total: q.total,
    gong: false,
  };
  c.after("victory", 30_000);
  c.say("CURTAIN CALL", "ALL LIT SHOTS", 2200);
}
function endVictory(c: C): void {
  c.state.victory = null;
  c.cancel("victory");
  settle(c);
}
function onVictory(c: C, shot: Shot): boolean {
  const v = c.state.victory;
  if (!v) return false;
  if (v.gong && shot === "gong") {
    jackpot(c, v.total * 0.5, "STANDING OVATION");
    endVictory(c);
    return true;
  }
  if (!v.lit.includes(shot)) return false;
  v.lit = v.lit.filter((x) => x !== shot);
  jackpot(c, v.total * (shot === "cliffs" || shot === "side" ? 0.1 : 0.05), "APPLAUSE");
  if (++v.done <= 5) c.after("victory", c.timeLeft("victory") + 5000);
  if (v.lit.length === 0) v.gong = true;
  return true;
}

// ------------------------------------------------------------------ over the fence (R-FENCE)

function startFence(c: C): void {
  const s = c.state;
  s.fenceLit = false;
  s.temple = false;
  s.fence = {
    left: [0, 1, 2, 3, 4],
    values: s.totals.map((t) => Math.min(99 * M, 5 * M + t * 0.05)),
    times: 1,
    superOn: false,
  };
  c.after("fence", 1000 * Math.min(120, 90 + s.film));
  s.film = 0;
  c.ballSave(40_000);
  show(c, "titan", "OVER THE FENCE", "FIVE HURRY-UPS");
  c.sound("multiball");
  settle(c);
}
function endFence(c: C): void {
  const s = c.state;
  if (!s.fence) return;
  s.fence = null;
  c.cancel("fence");
  // The film starts again from the first scene.
  s.finished = [];
  s.pick = 0;
  c.say("OVER THE FENCE", "WELL RUN", 2200);
  settle(c);
}
function onFence(c: C, spot: Spot): boolean {
  const f = c.state.fence;
  if (!f) return false;
  if (f.superOn && spot === "side") {
    const all = f.values.reduce((a, b) => a + b, 0);
    jackpot(c, all * f.times, `SUPER ${f.times}X`);
    f.times = Math.min(8, f.times * 2);
    f.superOn = false;
    f.left = [0, 1, 2, 3, 4];
    return true;
  }
  const i = f.left.find((n) => FENCE[n] === spot);
  if (i === undefined) return false;
  f.left = f.left.filter((n) => n !== i);
  jackpot(c, f.values[i] ?? 5 * M, SCENES[i]?.name ?? "");
  if (f.left.length === 0) {
    f.superOn = true;
    c.say("SUPER JACKPOT", "SIDE RAMP", 2000);
  }
  return true;
}

// ------------------------------------------------------------------ shows in town (R-CITY)

const freeWays = (s: State) => [0, 1, 2].filter((w) => !s.shown.some(([, way]) => way === w));
function startCity(c: C): void {
  const s = c.state;
  const at = s.shown.length % SHOWS.length;
  const way = s.way;
  s.cityLit--;
  s.shown.push([at, way]);
  if (s.shown.length >= 3) s.shown = [];
  s.city = {
    show: at,
    way,
    phase: 0,
    count: 0,
    total: 0,
    base: 2.5 * M,
    lanes: {},
    lit: at === 2 ? ["orbitL", "centre", "uTurn", "cliffs"] : [],
    need: 1,
    times: 1,
    extra: 0,
    flips: [30, 30],
  };
  if (way === 0) {
    c.addBalls(2);
    c.ballSave(12_000);
    c.sound("multiball");
  } else {
    if (way === 2) {
      c.after("city", 60_000);
      c.ballSave(12_000);
    }
    c.sound("start");
  }
  show(c, "city", SHOWS[at] ?? "", WAYS[way]?.name ?? "");
  settle(c);
}
function endCity(c: C, won: boolean): void {
  const s = c.state;
  const t = s.city;
  if (!t) return;
  s.city = null;
  c.cancel("city");
  s.cityTotals.push(t.total);
  if (won) segment(c, "SHOW");
  show(c, "city", won ? "GREAT SHOW" : "CURTAIN DOWN", short(t.total));
  c.sound(won ? "super" : "drain");
  settle(c);
}
function cityPay(c: C, points: number, title: string): void {
  const t = c.state.city;
  if (t) t.total += jackpot(c, points * (t.way + 1), title);
}
/** What opening night wants, act by act. */
const ACTS = [
  { want: "centre", count: 2, line: "CENTRE RAMP" },
  { want: "spinR", count: 80, line: "RIGHT SPINNER" },
  { want: "drop", count: 4, line: "ALL PLATES" },
  { want: "spinL", count: 60, line: "LEFT SPINNER" },
  { want: "cave", count: 2, line: "THE CAVE" },
] as const satisfies readonly { want: Spot; count: number; line: string }[];
function onCity(c: C, spot: Spot): boolean {
  const s = c.state;
  const t = s.city;
  if (!t) return false;
  if (t.show === 0) {
    if (spot === "side") {
      t.base += 500 * K;
      c.say("BIGGER TICKETS", short(t.base), 1300);
      return true;
    }
    const act = ACTS[t.phase];
    if (t.count < 0) {
      // The act is done: the right lane brings the curtain down.
      if (spot !== "punch") return false;
      cityPay(c, t.base + 250 * K * t.phase, `ACT ${t.phase + 1}`);
      t.count = 0;
      if (++t.phase >= ACTS.length) endCity(c, true);
      return true;
    }
    if (!act || spot !== act.want) return false;
    if (++t.count >= act.count) {
      t.count = -1;
      c.say("CURTAIN!", "RIGHT LANE", 1800);
      c.sound("wave");
    }
    return act.count < 10;
  }
  if (t.show === 1) {
    if (t.phase > 0 && spot === (t.way === 0 ? "loop" : "cave")) {
      cityPay(c, 10 * M * t.phase, "RUSH JACKPOT");
      t.phase = 0;
      t.extra++;
      t.lanes = {};
      if (t.way === 0 && t.extra <= 2) c.addBalls(1);
      if (t.extra >= 3) endCity(c, true);
      return true;
    }
    if (!isShot(spot) || spot === "gong" || spot === "cave" || (t.lanes[spot] ?? 0) >= 2)
      return false;
    t.lanes[spot] = (t.lanes[spot] ?? 0) + 1;
    cityPay(c, M, t.lanes[spot] === 2 ? "LANE IS CLEAR" : "FLATTENED");
    const clear = Object.values(t.lanes).filter((n) => n >= 2).length;
    if (clear >= Math.min(5, 2 + t.extra)) {
      t.phase = Math.max(1, clear - 1);
      c.say("JACKPOT IS LIT", t.way === 0 ? "UPPER LOOP" : "THE CAVE", 1800);
    }
    return true;
  }
  // The night shift: lit shots clear a floor, and then a red arrow pays.
  if (t.phase === 0) {
    if (!isShot(spot) || (spot !== "side" && !t.lit.includes(spot))) return false;
    t.lit = t.lit.filter((x) => x !== spot);
    cityPay(c, 500 * K, "NO WITNESSES");
    if (++t.count >= t.need || t.lit.length === 0) {
      t.phase = 1;
      t.lit = some(c, ["orbitL", "centre", "uTurn", "cliffs"], 2);
      c.say("RED ARROWS", "JACKPOT", 1600);
    }
    return true;
  }
  if (spot === "side") {
    t.times++;
    c.say(`JACKPOT ${t.times}X`, "", 1300);
    return true;
  }
  if (!isShot(spot) || !t.lit.includes(spot)) return false;
  cityPay(c, 5 * M * t.times, "SHIFT JACKPOT");
  t.times = 1;
  t.phase = 0;
  t.count = 0;
  t.need++;
  t.lit = ["orbitL", "centre", "uTurn", "cliffs"];
  t.extra++;
  if (t.way === 0 && t.extra <= 2) c.addBalls(1);
  else if (t.way === 0 && t.extra <= 4) c.ballSave(8000);
  if (t.way === 2) c.after("city", c.timeLeft("city") + 10_000);
  if (t.extra >= 6) endCity(c, true);
  return true;
}

// ------------------------------------------------------------------ drops, train, tomb

function drop(c: C, i: number): void {
  const s = c.state;
  s.drops.push(i);
  s.swept = i;
  pay(c, 50 * K);
  c.sound("target");
  s.swiped = c.timeLeft("plates") > 0 ? s.swiped + 1 : 1;
  c.after("plates", 1200);
  // R-TOMB: the blinking plate hides a label.
  if (s.tomb && i === s.jarAt) {
    s.jars.push(i);
    s.tomb = false;
    pay(c, M);
    if (s.jars.length >= 2) {
      s.jars = [];
      s.treasureLit = true;
      show(c, "map", "THE HIGH ALTAR", "RED TARGET");
    } else c.say("LABEL FOUND", "ONE MORE", 1800);
    c.sound("award");
    settle(c);
  }
  act(c, "drop");
  if (s.skull && s.skull.times < 5) {
    s.skull.times++;
    c.say(`MANGO ${s.skull.times}X`, "", 1300);
  }
  if (s.drops.length < 4) return;
  s.dropSets++;
  s.bonusX = Math.min(20, s.bonusX + 1);
  s.comboOn = true;
  if (s.city?.way === 2) c.after("city", c.timeLeft("city") + 25_000);
  if (!s.train && s.lockLit + s.locked < 3) {
    s.lockLit = s.trains === 0 ? 3 - s.locked : s.lockLit + 1;
    c.say("TRAIN IS WAITING", "CENTRE RAMP", 1800);
  }
  c.after("dropsUp", 900);
  settle(c);
}
function train(c: C): void {
  const s = c.state;
  if (s.train) {
    // R-TRAIN: once more into the train, and everything pays double for a while.
    s.train.green = ["orbitL", "centre", "cave"];
    c.after("train2", 20_000);
    c.after("trainOut", 1500);
    jackpot(c, 5 * M, "EXPRESS: ALL 2X");
    settle(c);
    return;
  }
  if (s.lockLit === 0 || busy(s)) {
    c.after("trainOut", 500);
    return;
  }
  s.lockLit--;
  s.locked++;
  pay(c, M);
  c.sound("lock");
  if (s.locked < 3) {
    c.lockBall("train");
    c.say(`PASSENGER ${s.locked}`, `${3 - s.locked} MORE`, 2000);
    settle(c);
    return;
  }
  s.locked = 0;
  s.lockLit = 0;
  s.trains++;
  s.train = {
    lit: ["drop"],
    times: 1,
    round: 0,
    superOn: false,
    supers: 0,
    green: ["orbitL", "centre", "cave"],
    gongs: 0,
    sides: 0,
  };
  c.releaseBalls("train", 2);
  c.after("trainOut", 2500);
  c.ballSave(18_000);
  show(c, "train", "NIGHT EXPRESS", "HIT A PLATE");
  c.sound("multiball");
  settle(c);
}
function onTrain(c: C, spot: Spot): boolean {
  const s = c.state;
  const t = s.train;
  if (!t) return false;
  const twice = c.timeLeft("train2") > 0 ? 2 : 1;
  if (spot === "side") {
    if (!t.superOn) {
      t.sides = Math.min(5, t.sides + 1);
      c.say(`SUPER ${t.sides + 1}X`, "WHEN IT IS LIT", 1300);
      return true;
    }
    const got = pay(c, (15 * M + 5 * M * (3 - t.green.length)) * (1 + t.sides) * twice);
    show(c, "points", "SUPER JACKPOT", short(got));
    c.sound("super");
    const sides = 1 + t.sides;
    t.superOn = false;
    t.supers++;
    t.sides = 0;
    c.cancel("trainSuper");
    gate(c, 0, twice > 1 || sides > 1);
    return true;
  }
  if (spot === "gong" && t.gongs < 2) {
    if (++t.gongs === 2) {
      c.addBalls(1);
      c.say("ONE MORE BALL", "", 1500);
      c.sound("award");
    }
    return true;
  }
  if (spot === "drop") {
    if (t.lit.includes("punch") || (t.round > 0 && s.drops.length < 4)) return false;
    t.lit = ["uTurn", "punch"];
    c.say("JACKPOT IS LIT", "SPINNER RIGHT LANE", 1600);
    return true;
  }
  if (spot === "cliffs" && t.lit.includes("punch") && t.times === 1) {
    t.times = 2;
    c.say("JACKPOT 2X", "", 1300);
    return true;
  }
  if ((spot === "uTurn" || spot === "punch") && t.lit.includes(spot)) {
    jackpot(c, 5 * M * t.times * twice, "JACKPOT");
    t.lit = ["drop"];
    t.times = 1;
    t.round++;
    t.superOn = true;
    c.after("trainSuper", Math.max(12_000, 33_000 - 3000 * t.round));
    c.say("SUPER IS LIT", "SIDE RAMP", 1600);
    return true;
  }
  if (isShot(spot) && t.green.includes(spot)) {
    t.green = t.green.filter((x) => x !== spot);
    jackpot(c, 2 * M * twice, "GREEN SIGNAL");
    settle(c);
    return true;
  }
  return false;
}
function lightTomb(c: C): void {
  const s = c.state;
  if (s.tomb || s.treasureLit || several(s)) return;
  const up = [0, 1, 2, 3].filter((i) => !s.drops.includes(i));
  if (up.length === 0) return;
  s.tomb = true;
  s.jarAt = one(c, up);
  c.say("LOST TOMB", "CENTRE LANE", 1600);
  settle(c);
}
function treasure(c: C): void {
  const s = c.state;
  if (s.cling > 0) {
    cling(c);
    return;
  }
  if (s.beast?.at === 3 && s.beast.added < 2) {
    s.beast.added++;
    c.addBalls(1);
    c.say("ONE MORE BALL", "", 1500);
    c.sound("award");
    return;
  }
  if (!s.treasureLit && s.comboPot > 0 && !several(s)) {
    // R-COMBO: the red target pays the last row of shots once more, times its length.
    show(c, "points", "ALL OVER AGAIN", short(pay(c, Math.min(100 * M, s.comboPot * s.combo))));
    s.comboPot = 0;
    c.sound("jackpot");
    return;
  }
  if (!s.treasureLit) {
    pay(c, 250 * K);
    c.sound("target");
    return;
  }
  s.treasureLit = false;
  const at = s.treasures % TREASURES.length;
  s.treasures++;
  if (s.treasures === 4) lightExtra(c, "treasure");
  if (s.treasures === 7) s.wind = true;
  const t = TREASURES[at] ?? TREASURES[0];
  pay(c, 10 * M);
  show(c, "map", t.name, t.does);
  c.sound("super");
  const more = s.maps > 0 ? 15_000 : 0;
  if (at === 0) c.after("superSpin", 30_000 + more);
  else if (at === 1) c.after("superCombo", 30_000 + more);
  else if (at === 2 && !busy(s)) {
    s.skull = { lit: ["orbitL", "cliffs", "side", "centre", "uTurn"], value: 3 * M, times: 1 };
    c.addBalls(2);
    c.ballSave(30_000);
  } else if (at === 3) lightExtra(c, "tomb");
  else if (at === 4) c.after("superRiver", 30_000 + more);
  else if (at === 5) c.after("superCave", 60_000 + more);
  settle(c);
}

// ------------------------------------------------------------------ planes (R-PLANES)

function onPlanes(c: C): void {
  const s = c.state;
  const a = s.attack;
  if (!a) {
    if (busy(s)) return;
    s.planes++;
    pay(c, 500 * K);
    if (s.planes < Math.min(5, 3 + s.planesDown)) {
      c.say(`PLANE ${s.planes}`, "SIDE RAMP", 1400);
      return;
    }
    s.planes = 0;
    s.attack = { value: 3 * M, spin: "spinL", tricks: 0 };
    c.after("attack", 30_000);
    show(c, "plane", "PLANE ATTACK", "SIDE RAMP: 30 S");
    c.sound("start");
    settle(c);
    return;
  }
  let extra = 0;
  if (c.timeLeft("chandelle") > 0) {
    extra = 500 * K;
    c.after("attack", c.timeLeft("attack") + 15_000);
    c.say("LOOP THE LOOP", "15 MORE SECONDS", 1500);
  } else if (c.timeLeft("barrel") > 0) {
    extra = 250 * K;
    c.say("BARREL ROLL", "", 1300);
  }
  a.value += extra;
  s.planesDown++;
  const got = pay(c, a.value * (s.treasures >= 9 ? 5 : 1) * (s.plane2 ? 2 : 1));
  if (got >= 25 * M) gate(c, 2, true);
  show(c, "plane", `PLANE ${s.planesDown} CAUGHT`, short(got));
  c.sound("jackpot");
  a.value += 500 * K;
  a.spin = a.spin === "spinL" ? "spinR" : "spinL";
  if (s.planesDown === 3) letter(c);
  if (s.planesDown === 5) gate(c, 2);
  if (s.planesDown === 6) lightExtra(c, "planes");
}

// ------------------------------------------------------------------ the spider pit (R-PIT)

const pitNeeds = (s: State) => Math.min(6, 4 + 2 * s.creature);
function pit(c: C, i: number): void {
  const s = c.state;
  pay(c, 25 * K);
  c.sound("target");
  if (s.skill) skillShot(c, "pit");
  onSharp(c, `pit${i}`, 1);
  if (s.held === "pit" && s.scene) {
    // The other ball gives the one that is stuck in there a push.
    s.held = "";
    c.cancel("pitOut");
    scenePay(c, 5 * M + s.scene.total, "DOUBLE JUNGLE");
    c.after("pitOut", 300);
    return;
  }
  if (s.held === "pit" && s.beast?.at === 0) {
    s.beast.superOn = false;
    s.beast.count = 0;
    s.beast.jackpots++;
    s.held = "";
    pitPay(c, 5 * M + s.beast.value * 4, "KNOCKED OUT");
    c.after("pitOut", 300);
    return;
  }
  if (act(c, "pit")) return;
  if (busy(s)) return;
  s.pit += (c.timeLeft("pit2") > 0 ? 2 : 1) * (s.pit2 ? 2 : 1);
  if (s.pit < pitNeeds(s)) {
    c.say("THE SPIDER PIT", `${pitNeeds(s) - s.pit} MORE`, 1400);
    return;
  }
  s.pit = 0;
  startBeast(c);
}
function startBeast(c: C): void {
  const s = c.state;
  const at = s.creature;
  const who = CREATURES[at] ?? CREATURES[0];
  s.beast = {
    at,
    lit: at === 1 ? ["x"] : ["orbitL", "cliffs", "side", "centre", "uTurn"],
    value: [M, 5 * M, 5 * M, 3 * M][at] ?? M,
    total: 0,
    count: 0,
    jackpots: 0,
    superOn: false,
    times: 1,
    marks: [],
    added: 0,
  };
  c.addBalls(at < 2 ? 1 : 2);
  c.ballSave(15_000);
  show(
    c,
    who.figure,
    who.name,
    at === 1 ? "ORANGE TARGETS" : at === 2 ? "30 HITS THEN PIT" : "LIT SHOTS THEN PIT",
  );
  c.sound("multiball");
  settle(c);
}
function endBeast(c: C): void {
  const s = c.state;
  const w = s.beast;
  if (!w) return;
  s.beast = null;
  s.slain = w.at === 3 ? 0 : s.slain + w.total;
  if (w.jackpots > 0) {
    s.creature = (w.at + 1) % CREATURES.length;
  }
  settle(c);
}
function pitPay(c: C, points: number, title: string): void {
  const w = c.state.beast;
  if (w) w.total += jackpot(c, points, title);
}
/** Hits for each super jackpot of the queen. */
const QUEEN = [4, 4, 5, 6, 7];
/** The orange targets: three on the right light the pit, the one on the left makes it worth more. */
function beastOrange(c: C, i: number): void {
  const w = c.state.beast;
  if (w?.at !== 1) return;
  if (i === 0) {
    w.value += M;
    c.say("LONGER KNIVES", short(w.value), 1300);
    return;
  }
  if (w.superOn || w.marks.includes(i)) return;
  w.marks.push(i);
  if (w.marks.length < 3) return;
  w.superOn = true;
  c.say("PIT IS LIT", short(w.value * w.times), 1800);
  c.sound("wave");
}
/** The lizard has a ball in its mouth: knock it out with another one. */
function lizardBite(c: C): void {
  const s = c.state;
  const w = s.beast;
  if (!w) return;
  s.held = "pit";
  c.after("pitOut", 6000);
  pitPay(c, w.value * 2, "GULP");
  c.sound("alarm");
}
function onBeast(c: C, spot: Spot): boolean {
  const w = c.state.beast;
  if (!w) return false;
  const who = CREATURES[w.at] ?? CREATURES[0];
  if (spot === "pit") {
    if (w.at === 0) {
      // Three pokes, then the lizard hangs on to a ball.
      if (w.superOn || ++w.count < 3) return !w.superOn;
      w.superOn = true;
      c.say("HE IS HUNGRY", "BALL IN THE PIT", 1800);
      settle(c);
      return true;
    }
    if (w.at === 2) {
      if (w.count < 30 + 5 * w.jackpots) return false;
      pitPay(c, 25 * M * w.times, `ALL WOUND UP ${w.times}X`);
      w.jackpots++;
      w.count = 0;
      w.times = 1;
      return true;
    }
    if (!w.superOn) return false;
    if (w.at === 1) pitPay(c, w.value * w.times++, "KNIVES ARE SHARP");
    else {
      pitPay(c, 5 * M + c.state.slain / 2, "DEATH ROLL");
      w.value += M;
      gate(c, 5, w.jackpots > 0);
    }
    w.superOn = false;
    w.jackpots++;
    w.count = 0;
    w.marks = [];
    w.lit = w.at === 1 ? ["x"] : ["orbitL", "cliffs", "side", "centre", "uTurn"];
    return true;
  }
  if (w.at === 2) {
    // Every ramp winds the ball of giant once more.
    if ((spot !== "cliffs" && spot !== "centre" && spot !== "side") || w.times >= 4) return false;
    w.times++;
    c.say(`WOUND ${w.times}X`, "", 1300);
    c.sound("shot");
    return true;
  }
  if (w.at === 1) {
    // Shots make it worth more; the orange targets on the right light it.
    if (!isShot(spot)) return false;
    w.value += 500 * K;
    c.say("MORE KNIVES", short(w.value), 1300);
    c.sound("shot");
    return true;
  }
  if (!w.lit.includes(spot)) return false;
  pitPay(c, w.value, who.name);
  w.value += 500 * K;
  if (w.at === 0) {
    if (w.lit.length > 1) w.lit = w.lit.filter((x) => x !== spot);
    else w.lit = ["orbitL", "cliffs", "side", "centre", "uTurn"];
    return true;
  }
  w.count++;
  w.lit = w.lit.filter((x) => x !== spot);
  if (w.lit.length === 0) w.lit = ["orbitL", "cliffs", "side", "centre", "uTurn"];
  if (!w.superOn && w.count >= (QUEEN[Math.min(4, w.jackpots)] ?? 7)) {
    w.superOn = true;
    c.say("SUPER IS LIT", "THE SPIDER PIT", 1800);
  }
  return true;
}

// ------------------------------------------------------------------ two serpents (R-SERPENTS)

const GREEN = ["orbitL", "cliffs", "centre"] as const satisfies readonly Shot[];
const BLUE = ["uTurn", "punch", "cave"] as const satisfies readonly Shot[];
type Serpents = NonNullable<State["serpents"]>;
/** Which serpent is waiting to be strangled in the pit, or -1. */
const serpentReady = (g: Serpents): number =>
  g.boss ? (g.red >= 5 ? 0 : -1) : g.hits.findIndex((n, i) => n >= 3 && !g.beaten[i]);
function startSerpents(c: C): void {
  const s = c.state;
  s.serpentsLit = false;
  s.serpents = {
    boss: s.serpentsDone > 0,
    hits: [0, 0],
    pummels: [0, 0],
    beaten: [false, false],
    at: -1,
    mash: 0,
    slings: 0,
    lost: false,
    times: s.serpentsDone > 0 ? 2 : 1,
    red: 0,
  };
  c.addBalls(3);
  c.ballSave(20_000);
  show(c, "serpent", s.serpentsDone > 0 ? "THE OLD SERPENT" : "TWO SERPENTS", "THREE OF A COLOUR");
  c.sound("multiball");
  settle(c);
}
function endSerpents(c: C, won: boolean): void {
  const s = c.state;
  if (!s.serpents) return;
  s.serpents = null;
  c.cancel("snack");
  c.cancel("last");
  // Even a boss who wins has been met.
  if (s.serpentsDone > 0) gate(c, 1);
  if (won) {
    s.serpentsDone++;
    gate(c, 1, s.serpentsDone > 1);
    show(c, "serpent", "SKINNED AT LAST", short(pay(c, 25 * M)));
    c.sound("super");
  }
  // The word starts again, for the boss.
  s.letters = 0;
  s.bar = 0;
  settle(c);
}
function onSerpents(c: C, spot: Spot): boolean {
  const g = c.state.serpents;
  if (!g) return false;
  if (spot === "gong" && g.lost) {
    g.lost = false;
    g.slings = 0;
    c.cancel("snack");
    jackpot(c, 3 * M, "THE STAR IS SAFE");
    return true;
  }
  if (!isShot(spot)) return false;
  if (g.boss) {
    if (g.red >= 5) return false;
    g.red++;
    g.times++;
    jackpot(c, 500 * K * g.times, `${g.red} OF 5`);
    settle(c);
    return true;
  }
  // The side ramp stands in for any of them.
  const side =
    spot === "side"
      ? ([0, 1].find((i) => !g.beaten[i] && (g.hits[i] ?? 0) < 3) ?? -1)
      : (GREEN as readonly Shot[]).includes(spot)
        ? 0
        : (BLUE as readonly Shot[]).includes(spot)
          ? 1
          : -1;
  if (side < 0 || g.beaten[side] || (g.hits[side] ?? 0) >= 3) return false;
  g.hits[side] = (g.hits[side] ?? 0) + 1;
  jackpot(c, M, `${side === 0 ? "GREEN" : "BLUE"} ${g.hits[side]} OF 3`);
  if ((g.hits[side] ?? 0) >= 3) c.say("STRANGLE IT", "THE SPIDER PIT", 1800);
  settle(c);
  return true;
}
/** A ball is held in the pit: every press of a button is a strangle. */
function strangle(c: C): void {
  const s = c.state;
  const g = s.serpents;
  if (!g) return;
  const at = serpentReady(g);
  if (at < 0) {
    c.after("pitOut", 500);
    return;
  }
  if (!g.boss && (g.pummels[at] ?? 0) >= 2) {
    // The third time it gives up.
    g.beaten[at] = true;
    const first = g.beaten.filter(Boolean).length === 1;
    const got = pay(c, (first ? 7.5 : 15) * M);
    show(c, "serpent", "SERPENT IS DEAD", short(got));
    c.sound("super");
    c.after("pitOut", 1500);
    gate(c, 1, !first);
    if (!first) segment(c, "SERPENTS");
    if (first) c.addBalls(1);
    else endSerpents(c, true);
    settle(c);
    return;
  }
  g.at = at;
  g.mash = 0;
  s.held = "pit";
  c.after("pitOut", 10_000);
  c.say("PRESS PRESS PRESS", "STRANGLE IT", 2500);
  c.sound("alarm");
}
function mash(c: C): boolean {
  const s = c.state;
  const g = s.serpents;
  if (!g || g.at < 0 || s.held !== "pit") return false;
  pay(c, (100 * K + 2 * K * g.mash) * g.times);
  g.mash++;
  c.sound("target");
  return true;
}
function pitOut(c: C): void {
  const s = c.state;
  const g = s.serpents;
  s.held = "";
  if (g && g.at >= 0) {
    const at = g.at;
    g.at = -1;
    g.pummels[at] = (g.pummels[at] ?? 0) + 1;
    if (g.boss) {
      g.red = 0;
      if ((g.pummels[at] ?? 0) >= 2) endSerpents(c, true);
    } else g.hits[at] = 0;
  }
  if (s.beast?.at === 0 && s.beast.superOn) {
    s.beast.superOn = false;
    s.beast.count = 0;
    s.beast.jackpots++;
  }
  c.coil("pit", "fire");
  settle(c);
}

// ------------------------------------------------------------------ river, cave, mystery

function river(c: C): void {
  const s = c.state;
  const was = s.rivers;
  s.rivers += s.river2 ? 2 : 1;
  s.river2 = false;
  const reached = (n: number) => was < n && s.rivers >= n;
  const value = c.timeLeft("superRiver") > 0 ? 2 * M : 500 * K;
  const got = pay(c, value);
  c.after("chandelleA", 9000);
  if (s.sharp?.jackpot) {
    s.sharp.jackpot = false;
    show(c, "points", "SHARP JACKPOT", short(pay(c, 3 * M + s.sharp.total)));
    if (!s.extraGiven.includes("sharpMap")) {
      s.extraGiven.push("sharpMap");
      segment(c, "SHARP EYE");
    }
    c.sound("super");
    return;
  }
  if (RAPIDS.some(reached) && !busy(s)) {
    s.rapids = { value: 5 * M, times: 1 };
    c.after("rapids", 40_000);
    show(c, "croc", "WILD RIVER", "CENTRE LANE SPINS");
    c.sound("start");
  } else if (MYSTERY.some(reached)) {
    s.mystery = true;
    c.say("MYSTERY IS LIT", "IN THE CAVE", 1800);
    c.sound("wave");
  } else if (reached(8)) lightExtra(c, "river");
  else {
    c.say(`RIVER ${s.rivers}`, short(got), 1300);
    c.sound("lane");
  }
  act(c, "river");
}
function mystery(c: C): void {
  const s = c.state;
  s.mystery = false;
  const gifts: [string, () => void][] = [
    ["10 MILLION", () => pay(c, 10 * M)],
    ["BONUS +3X", () => (s.bonusX = Math.min(20, s.bonusX + 3))],
    ["TWO MORE LOGS", () => (s.logs = Math.min(5, s.logs + 2))],
    ["LETTER", () => letter(c)],
    ["A LIFT UPSTAIRS", () => lift(c, 25)],
    ["PIT IS AWAKE", () => (s.pit = Math.min(pitNeeds(s) - 1, s.pit + 2))],
    [
      "TRAIN TICKET",
      () => {
        if (!s.train && s.lockLit + s.locked < 3) s.lockLit++;
      },
    ],
  ];
  if (!s.wind && !s.extraGiven.includes("mysteryWind"))
    gifts.push([
      "SECOND WIND",
      () => {
        s.extraGiven.push("mysteryWind");
        s.wind = true;
      },
    ]);
  if (!s.extraGiven.includes("mysteryMap"))
    gifts.push([
      "MAP PART",
      () => {
        s.extraGiven.push("mysteryMap");
        segment(c, "MYSTERY");
      },
    ]);
  const gift: [string, () => void] = several(s)
    ? ["ONE MORE BALL", () => c.addBalls(1)]
    : one(c, gifts);
  gift[1]();
  show(c, "croc", "MYSTERY", gift[0]);
  c.sound("award");
  settle(c);
}
/** The ball lies in the cave: everything that waits for it there. */
function cave(c: C): void {
  const s = c.state;
  c.after("caveOut", 700);
  if (s.extraLit > 0) {
    s.extraLit--;
    c.extraBall();
    c.after("caveOut", 1800);
    show(c, "titan", "EXTRA BALL", "ONCE MORE");
    c.sound("super");
  }
  if (c.timeLeft("superCave") > 0) {
    jackpot(c, 25 * M + 2.5 * M * s.rapidsDone, "SUPER CAVE");
    s.rapidsDone++;
  }
  if (s.rapids) {
    const got = pay(c, s.rapids.value * s.rapids.times);
    show(c, "points", "WILD RIVER", short(got));
    s.rapids = null;
    c.cancel("rapids");
    c.sound("super");
    if (!s.extraGiven.includes("rapidsMap")) {
      s.extraGiven.push("rapidsMap");
      segment(c, "RIVER");
    }
  } else if (s.mystery) mystery(c);
  shot(c, "cave");
  lightTomb(c);
  if (s.sharpLit && !busy(s) && !s.hunt) {
    s.sharpLit = false;
    s.sharp = { hits: [], total: 0, jackpot: false };
    c.after("sharp", 30_000);
    c.ballSave(30_000);
    show(c, "titan", "SHARP EYE", "PIT AND LEFT LANES");
  } else if (s.huntLit && !busy(s)) startHunt(c);
}

// ------------------------------------------------------------------ the gong

function gong(c: C): void {
  const s = c.state;
  pay(c, 25 * K);
  c.sound("wave");
  if (s.finaleLit && !several(s)) {
    startFinale(c);
    return;
  }
  if (s.gongLit) letter(c);
  else if (s.serpentsLit && !busy(s)) {
    startSerpents(c);
    return;
  }
  shot(c, "gong");
  if (busy(s) || s.temple) return;
  // The gong is pulled up, and the way into the temple is open.
  s.temple = true;
  c.say(s.fenceLit ? "OVER THE FENCE" : "TEMPLE IS OPEN", "BEHIND THE GONG", 1800);
  settle(c);
}
function temple(c: C): void {
  const s = c.state;
  c.sound("lock");
  if (busy(s) || !s.temple) {
    c.after("templeOut", 600);
    return;
  }
  if (s.fenceLit) {
    startFence(c);
    c.after("templeOut", 2000);
    return;
  }
  s.held = "temple";
  s.choosing = "scene";
  c.after("choose", 6000);
}
function choose(c: C, step: number): void {
  const s = c.state;
  if (s.choosing === "scene") s.pick = nextScene(s, step) ?? 0;
  else {
    const free = freeWays(s);
    const i = free.indexOf(s.way);
    s.way = free[(i + step + free.length) % free.length] ?? 0;
  }
  c.sound("lane");
}
function chosen(c: C): void {
  const s = c.state;
  const what = s.choosing;
  if (what === "") return;
  s.choosing = "";
  c.cancel("choose");
  if (what === "scene") {
    startScene(c, s.duoNext);
    s.duoNext = false;
  } else startCity(c);
  c.after(s.held === "lair" ? "lairOut" : "templeOut", 1200);
  s.held = "";
}

// ------------------------------------------------------------------ grand premiere (R-FINALE)

const SEVEN = [
  "orbitL",
  "cliffs",
  "side",
  "centre",
  "uTurn",
  "punch",
  "cave",
] as const satisfies readonly Shot[];
function startFinale(c: C): void {
  const s = c.state;
  s.finaleLit = false;
  const all = s.strong.every(Boolean);
  stopAll(c);
  s.finale = {
    left: [...SEVEN],
    made: 0,
    jackpot: Math.min(all ? 600 * M : 300 * M, (all ? 50 : 25) * M * Math.max(1, s.treasures)),
    total: 0,
    gong: false,
  };
  c.addBalls(5);
  c.ballSave(30_000);
  c.after("finale", all ? 150_000 : 120_000);
  show(c, "titan", "GRAND PREMIERE", all ? "SIX BALLS 150 S" : "SIX BALLS 120 S");
  c.sound("multiball");
  settle(c);
}
function endFinale(c: C): void {
  const s = c.state;
  if (!s.finale) return;
  show(c, "points", "GRAND PREMIERE", short(s.finale.total));
  s.finale = null;
  c.cancel("finale");
  s.gates = s.gates.map(() => false);
  s.strong = s.strong.map(() => false);
  settle(c);
}
function onFinale(c: C, spot: Spot): boolean {
  const f = c.state.finale;
  if (!f || !isShot(spot)) return false;
  if (f.gong && spot === "gong") {
    f.total += jackpot(c, f.jackpot, "STAR OF THE SHOW");
    f.jackpot += 50 * M;
    f.gong = false;
    f.left = [...SEVEN];
    c.after("finale", c.timeLeft("finale") + 10_000);
    return true;
  }
  if (!f.left.includes(spot)) return false;
  f.left = f.left.filter((x) => x !== spot);
  f.total += jackpot(c, 3 * M + M * f.made, `${7 - f.left.length} OF 7`);
  f.made++;
  if (f.left.length === 0) {
    f.gong = true;
    c.say("HIT THE GONG", short(f.jackpot), 2500);
  }
  return true;
}

// ------------------------------------------------------------------ every shot

/** Tells the running modes about it. True if one of them wanted it. */
function act(c: C, spot: Spot): boolean {
  const modes = [onFinale, onSerpents, onTrain, onBeast, onTower, onFence, onScene, onCity];
  let used = false;
  for (const mode of modes) used = mode(c, spot) || used;
  const s = c.state;
  if (isShot(spot)) {
    used = onVictory(c, spot) || used;
    if (s.skull?.lit.includes(spot)) {
      s.skull.lit = s.skull.lit.filter((x) => x !== spot);
      jackpot(c, s.skull.value * s.skull.times, `MANGO ${s.skull.times}X`);
      s.skull.times = 1;
      s.skull.value += 500 * K;
      if (s.skull.lit.length === 0) s.skull.lit = ["orbitL", "cliffs", "side", "centre", "uTurn"];
      used = true;
    }
  }
  return used;
}
function shot(c: C, x: Shot): void {
  const s = c.state;
  s.skill = false;
  combo(c, x);
  climb(c, x);
  onHunt(c, x);
  if (x === "side" && c.timeLeft("sweep") > 0) {
    const all = s.swiped >= 4;
    show(c, "points", "CLEAN SWEEP", short(pay(c, (all ? 50 : 10) * M)));
    if (all) letter(c);
    c.cancel("sweep");
  }
  const used = act(c, x);
  if (x === "side") onPlanes(c);
  if (used) return;
  pay(c, 100 * K);
  c.sound("shot");
}
/** R-COMBO: different shots, one right after the other. */
function combo(c: C, x: Shot): void {
  const s = c.state;
  const before = s.last;
  s.combo = c.timeLeft("combo") > 0 && before !== x ? s.combo + 1 : 1;
  if (s.combo === 1) s.comboPot = 0;
  s.last = x;
  c.after("combo", 5500);
  const n = s.combo;
  if (n < 2) return;
  // Eight different pairs make a part of the map.
  const pair = `${before}>${x}`;
  if (!several(s) && !s.pairs.includes(pair)) {
    s.pairs.push(pair);
    if (s.pairs.length === 8) segment(c, "PAIRS");
  }
  // Points come once all four plates have been down.
  const times = c.timeLeft("superCombo") > 0 ? 3 : s.comboOn ? 1 : 0;
  const got = times > 0 ? pay(c, (250 * K + s.comboPlus) * (n - 1) * times) : 0;
  s.comboPot += got;
  if (n === 2) c.after("climb2", 13_000);
  else if (n === 3) c.after("pit2", 16_000);
  else if (n === 4) lightTomb(c);
  else if (n === 5) c.after("bar2", 25_000);
  c.say(`${n} IN A ROW`, got > 0 ? short(got) : "", 1200);
}
function spinner(c: C, which: "spinL" | "spinR"): void {
  const s = c.state;
  const best = which === "spinR" ? 20 : 15;
  pay(c, c.timeLeft("superSpin") > 0 ? 100 * K : best * K);
  if (s.rapids && which === "spinR") {
    s.rapids.value += 100 * K;
  }
  if (s.attack && s.attack.spin === which) s.attack.value += 50 * K;
  act(c, which);
}
function skillShot(c: C, id: string): void {
  const s = c.state;
  if (!s.skill) return;
  s.skill = false;
  const found = SKILLS[id];
  if (!found) return;
  const got = pay(c, found[1] * M);
  c.ballSave(8000);
  show(c, "points", found[0], short(got));
  c.sound("award");
  if (s.skillsDone.includes(id)) return;
  s.skillsDone.push(id);
  if (id !== "pit") letter(c);
}
/** R-DOUBLE: four orange targets, and then the one that wanders. */
function orange(c: C, i: number): void {
  const s = c.state;
  pay(c, 25 * K);
  c.sound("target");
  beastOrange(c, i);
  if (doubled(c)) {
    if (s.roam === i && (s.longer < 4 || s.maps > 3)) {
      s.longer++;
      s.roam = (i + 1) % 4;
      c.after("double", c.timeLeft("double") + 10_000);
      c.say("DOUBLE GOES ON", "", 1300);
    }
    return;
  }
  if (s.roam >= 0) {
    if (s.roam !== i) return;
    s.xs = [];
    s.longer = 0;
    s.roam = (i + 1) % 4;
    c.after("double", 30_000);
    c.say("ALL SCORES 2X", "30 SECONDS", 2200);
    c.sound("super");
    return;
  }
  if (!s.xs.includes(i)) s.xs.push(i);
  if (s.xs.length === 4) {
    s.roam = 0;
    c.after("roam", 2500);
    c.say("CATCH THE X", "ALL SCORES 2X", 2000);
  }
}

// ------------------------------------------------------------------ wind save (R-WIND)

function cling(c: C): void {
  const s = c.state;
  if (--s.cling > 0) {
    c.say("HOLD ON", `${s.cling} MORE`, 1500);
    return;
  }
  c.cancel("cling");
  s.winds++;
  c.say("SAVED!", "THAT WAS CLOSE", 2000);
  c.sound("super");
}

const on: Record<string, (c: C) => void> = {
  launched: (c) => {
    c.state.launched = true;
  },
  "input:left": (c) => press(c, "left"),
  "input:right": (c) => press(c, "right"),
  "input:launch": (c) => {
    const s = c.state;
    if (s.choosing) chosen(c);
    else if (mash(c)) return;
    else if (s.launched && s.logs > 0 && !s.bridge) {
      // R-LOG: the log falls across the river, until a ball has walked over it.
      s.logs--;
      s.bridge = true;
      c.after("bridge", 12_000);
      c.say("LOG IS DOWN", `${s.logs} LEFT`, 1500);
      c.sound("lock");
      settle(c);
    }
  },
  "switch:orbitLow": (c) => {
    c.state.orbit = c.timeLeft("fromTop") > 0 ? -1 : c.time;
  },
  "switch:orbitL": (c) => {
    const s = c.state;
    const up = s.orbit >= 0 && c.time - s.orbit < 700;
    s.orbit = -1;
    if (!up) {
      c.after("fromTop", 1500);
      return;
    }
    c.after("barrel", 9000);
    if (c.timeLeft("plates") > 0 && s.swiped >= 2) c.after("sweep", 9000);
    shot(c, "orbitL");
  },
  "switch:cliffsMade": (c) => {
    const s = c.state;
    const was = s.cliffs;
    s.cliffs += s.cliffs2 ? 2 : 1;
    s.cliffs2 = false;
    const reached = (n: number) => was < n && s.cliffs >= n;
    shot(c, "cliffs");
    c.after("upper", 4000);
    if (reached(3) || reached(15)) letter(c);
    if (reached(6) || reached(20)) {
      s.wind = true;
      c.say("SECOND WIND", "LEFT OUTLANE", 1800);
    }
    if (reached(20)) segment(c, "CLIFFS");
    if (reached(25)) lightExtra(c, "cliffs");
    if (c.timeLeft("ricochet") > 0) jackpot(c, 5 * M, "RICOCHET");
  },
  "switch:sideMade": (c) => shot(c, "side"),
  "switch:loop": (c) => {
    shot(c, "loop");
    c.after("upper", 4500);
  },
  "switch:centreMade": (c) => shot(c, "centre"),
  "switch:uTurn": (c) => {
    const s = c.state;
    // A ball that rolls back down again does not count.
    if (c.time - s.uAt < 2500) return;
    s.uAt = c.time;
    if (s.rapids) s.rapids.times = Math.min(6, s.rapids.times + 1);
    shot(c, "uTurn");
  },
  "switch:punch": (c) => {
    if (c.timeLeft("chandelleA") > 0) c.after("chandelle", 9000);
    shot(c, "punch");
    c.after("upper", 3500);
    lightTomb(c);
  },
  "switch:gong": gong,
  "switch:temple": temple,
  "switch:lair": (c) => {
    const s = c.state;
    const what = lairFor(s);
    c.sound("lock");
    if (what === "tower") {
      startTower(c);
      c.after("lairOut", 2000);
    } else if (what === "city") {
      s.held = "lair";
      s.choosing = "city";
      s.way = freeWays(s)[0] ?? 0;
      c.after("choose", 7000);
    } else if (what === "scene") {
      s.locksLit--;
      s.duoNext = true;
      show(c, "titan", "HIDDEN HOLE", "NEXT: TWO BALLS");
      c.after("lairOut", 1200);
      settle(c);
    } else c.after("lairOut", 500);
  },
  "switch:secret": (c) => {
    // R-BACKDOOR: behind the temple somebody left a ladder.
    pay(c, 2_420_000);
    c.say("THE BACK DOOR", short(2_420_000), 1800);
    c.sound("award");
    lift(c, 25);
    const q = c.state.scene;
    const lit = q?.lit.find((x) => x !== "drop");
    if (lit) act(c, lit);
  },
  "switch:cave": cave,
  "switch:pit": (c) => {
    const s = c.state;
    if (s.serpents) strangle(c);
    else if (s.beast?.at === 0 && s.beast.superOn) lizardBite(c);
    else if (s.scene?.duo === "pit") duoJackpot(c);
    else c.after("pitOut", 400);
  },
  "switch:train": train,
  "switch:river": (c) => {
    const s = c.state;
    if (s.skill) {
      skillShot(c, "river");
      return;
    }
    if (c.time - s.riverAt < 1500) return;
    s.riverAt = c.time;
    river(c);
  },
  "switch:ledge": (c) => {
    const s = c.state;
    if (!logDown(s)) return;
    if (c.timeLeft("rightLane") > 0) c.after("ricochet", 6000);
    s.bridge = false;
    c.cancel("bridge");
    c.sound("lane");
    if (s.scene?.at === 1) {
      s.scene.lit = ["cliffs"];
      c.after("rescue", 9000);
      c.say("THE CLIFFS!", "HE IS FALLING", 1800);
    }
    settle(c);
  },
  "switch:treasure": treasure,
  "switch:spinL": (c) => spinner(c, "spinL"),
  "switch:spinR": (c) => spinner(c, "spinR"),
  "switch:inOut": (c) => {
    skillShot(c, "inOut");
    onSharp(c, "inOut", 5);
    pay(c, 25 * K);
  },
  "switch:leap": (c) => {
    c.after("leapOut", 150);
    c.sound("lane");
  },
  "switch:inL": (c) => {
    skillShot(c, "inL");
    onSharp(c, "inL", 3);
    pay(c, 10 * K);
    c.sound("lane");
  },
  "switch:inR": (c) => {
    skillShot(c, "inR");
    c.after("pit2", 8000);
    c.after("rightLane", 7000);
    pay(c, 10 * K);
    c.sound("lane");
  },
  "switch:outL": (c) => {
    const s = c.state;
    skillShot(c, "outL");
    onSharp(c, "outL", 2);
    pay(c, 50 * K);
    c.sound("drain");
    if (!s.wind || busy(s) || c.ballSaved) return;
    s.wind = false;
    s.cling = 1 + s.winds;
    c.ballSave(4000);
    c.after("cling", 16_000);
    show(c, "titan", "ONE HAND LEFT", "HIT A PLATE");
    c.sound("alarm");
  },
  "switch:outR": (c) => {
    skillShot(c, "outR");
    pay(c, 50 * K);
    c.sound("drain");
  },
  "timer:show": (c) => {
    c.state.show = null;
  },
  "timer:choose": chosen,
  "timer:dropsUp": (c) => {
    c.state.drops = [];
    for (let i = 1; i <= 4; i++) c.coil(`drop${i}`, "raise");
    c.sound("wave");
  },
  "timer:templeOut": (c) => c.coil("temple", "fire"),
  "timer:lairOut": (c) => c.coil("lair", "fire"),
  "timer:caveOut": (c) => c.coil("cave", "fire"),
  "timer:trainOut": (c) => c.coil("train", "fire"),
  "timer:leapOut": (c) => c.coil("leap", "fire"),
  "timer:pitOut": pitOut,
  "timer:bridge": (c) => {
    c.state.bridge = false;
    settle(c);
  },
  "timer:scene": (c) => endScene(c, false),
  "timer:rescue": (c) => {
    // Too late: somebody climbs back onto the log, and the prize starts again.
    const q = c.state.scene;
    if (q?.at !== 1) return;
    q.count = Math.max(0, q.count - 1);
    q.value = 1.5 * M;
    q.times = 1;
    q.lit = ["uTurn"];
    c.say("SPLASH", `${q.count} OF 6 SAVED`, 1600);
    c.sound("drain");
  },
  "timer:wings": (c) => {
    const s = c.state;
    const up = [0, 1, 2, 3].filter((i) => !s.drops.includes(i) && i !== s.jarAt);
    if (up.length > 0) s.jarAt = one(c, up);
    c.after("wings", 3500);
  },
  "timer:victory": endVictory,
  "timer:fence": endFence,
  "timer:city": (c) => endCity(c, false),
  "timer:planes": (c) => {
    const t = c.state.tower;
    if (!t) return;
    t.planes = t.planes.map((k) => k + 1);
    const past = t.planes.filter((k) => k >= PLANE_PATH.length).length;
    t.planes = t.planes.map((k) => (k >= PLANE_PATH.length ? 0 : k));
    if (past > 0) {
      t.energy -= 20 * past;
      c.say("DIRECT HIT", `ENERGY ${Math.max(0, t.energy)}%`, 1500);
      c.sound("alarm");
      if (t.energy <= 0) {
        endTower(c, false);
        return;
      }
    }
    c.after("planes", 4200 - 700 * t.wave);
  },
  "timer:attack": (c) => {
    const s = c.state;
    s.attack = null;
    s.plane2 = false;
    c.say("PLANES ARE GONE", "", 1500);
    settle(c);
  },
  "timer:trainSuper": (c) => {
    if (c.state.train) c.state.train.superOn = false;
  },
  "timer:rapids": (c) => {
    c.state.rapids = null;
    c.say("WILD RIVER", "CALM AGAIN", 1500);
  },
  "timer:sharp": (c) => {
    c.state.sharp = null;
  },
  "timer:roam": (c) => {
    const s = c.state;
    if (s.roam < 0) return;
    if (!doubled(c)) s.roam = (s.roam + 1) % 4;
    c.after("roam", 6000);
  },
  "timer:double": (c) => {
    c.state.roam = -1;
    c.cancel("roam");
    c.say("DOUBLE IS OVER", "", 1300);
  },
  "timer:snack": (c) => {
    // Nobody rang for help: the serpents have eaten the star, and feel better.
    const g = c.state.serpents;
    if (!g) return;
    g.lost = false;
    g.slings = 0;
    g.hits = [0, 0];
    g.red = 0;
    c.say("STAR IS SWALLOWED", "START AGAIN", 1800);
    settle(c);
  },
  "timer:last": (c) => endSerpents(c, false),
  "timer:cling": (c) => {
    const s = c.state;
    if (s.cling <= 0) return;
    s.cling = 0;
    c.flippers(false);
    c.say("LET GO...", "", 2500);
  },
  "timer:finale": endFinale,
};
for (let i = 0; i < 4; i++) {
  on[`switch:drop${i + 1}`] = (c) => {
    if (c.state.cling > 0) cling(c);
    drop(c, i);
  };
  on[`switch:x${i + 1}`] = (c) => orange(c, i);
}
for (let i = 1; i < 4; i++) on[`switch:pit${i}`] = (c) => pit(c, i);
for (const id of ["slingL", "slingR"])
  on[`switch:${id}`] = (c) => {
    pay(c, 1000);
    const g = c.state.serpents;
    if (!g || g.lost || ++g.slings < 15) return;
    g.lost = true;
    c.after("snack", 20_000);
    c.say("PROTECT THE STAR", "HIT THE GONG", 2200);
    c.sound("alarm");
  };
// Every switch counts towards the next letter.
for (const [key, handler] of Object.entries(on)) {
  if (!key.startsWith("switch:")) continue;
  on[key] = (c) => {
    countHit(c);
    if (c.state.beast) c.state.beast.count += c.state.beast.at === 2 ? 1 : 0;
    handler(c);
  };
}
function press(c: C, side: "left" | "right"): void {
  const s = c.state;
  if (s.choosing) {
    choose(c, side === "left" ? -1 : 1);
    return;
  }
  if (mash(c)) return;
  const t = s.city;
  if (t?.way !== 1) return;
  const i = side === "left" ? 0 : 1;
  t.flips[i] = Math.max(0, t.flips[i] - 1);
  if (t.flips[0] + t.flips[1] === 0) endCity(c, false);
}
/** Ends everything at once, without prizes. */
function stopAll(c: C): void {
  const s = c.state;
  s.train = null;
  s.victory = null;
  s.skull = null;
  s.tower = null;
  s.attack = null;
  s.rapids = null;
  s.hunt = null;
  s.sharp = null;
  for (const t of ["victory", "planes", "attack", "rapids", "sharp", "trainSuper", "train2"])
    c.cancel(t);
  endBeast(c);
  if (s.scene) endScene(c, false);
  if (s.city) endCity(c, false);
}

export default defineRules<State>({
  ballSaveMs: 15_000,
  initial: () => ({
    launched: false,
    skill: true,
    skillsDone: [],
    hits: 0,
    bonusX: 1,
    orbit: -1,
    uAt: -9999,
    riverAt: -9999,
    last: null,
    combo: 0,
    feet: 0,
    arrows: ["cliffs", "centre", "uTurn", "side"],
    sets: 0,
    tower: null,
    towerLit: false,
    scene: null,
    pick: 0,
    played: [],
    finished: [],
    totals: [0, 0, 0, 0, 0],
    temple: false,
    locksLit: 0,
    duoNext: false,
    film: 0,
    victory: null,
    fenceLit: false,
    fence: null,
    cityLit: 0,
    shown: [],
    city: null,
    cityTotals: [],
    choosing: "",
    way: 0,
    letters: 0,
    bar: 0,
    need: 60,
    gongLit: false,
    comboPlus: 0,
    cliffs2: false,
    plane2: false,
    comboOn: false,
    comboPot: 0,
    pairs: [],
    river2: false,
    pit2: false,
    sharp: null,
    sharpLit: false,
    serpentsLit: false,
    serpents: null,
    serpentsDone: 0,
    drops: [],
    dropSets: 0,
    lockLit: 0,
    locked: 0,
    trains: 0,
    train: null,
    tomb: false,
    jars: [],
    jarAt: 0,
    treasureLit: false,
    treasures: 0,
    skull: null,
    logs: 0,
    bridge: false,
    swept: -1,
    planes: 0,
    planesDown: 0,
    attack: null,
    pit: 0,
    creature: 0,
    beast: null,
    rivers: 0,
    mystery: false,
    rapids: null,
    rapidsDone: 0,
    map: 0,
    maps: 0,
    huntLit: false,
    hunt: null,
    cliffs: 0,
    swiped: 0,
    wind: false,
    winds: 0,
    cling: 0,
    xs: [],
    roam: -1,
    longer: 0,
    extraLit: 0,
    extraGiven: [],
    gates: [false, false, false, false, false, false],
    strong: [false, false, false, false, false, false],
    slain: 0,
    finaleLit: false,
    finale: null,
    held: "",
    show: null,
  }),
  onBallStart: (c) => {
    const s = c.state;
    stopAll(c);
    endSerpents(c, false);
    endFinale(c);
    s.fence = null;
    s.show = null;
    s.held = "";
    s.choosing = "";
    s.launched = false;
    s.skill = true;
    s.hits = 0;
    s.bonusX = 1;
    s.temple = false;
    s.bridge = false;
    s.tomb = false;
    s.cling = 0;
    s.roam = -1;
    s.xs = [];
    s.logs = s.maps > 2 ? 5 : Math.min(5, s.logs + 1);
    c.showLocked("train", s.locked);
    c.after("dropsUp", 300);
    settle(c);
  },
  onMultiballEnd: (c) => {
    const s = c.state;
    if (s.serpents) {
      // One last chance: finish the serpent that is waiting.
      c.after("last", 15_000);
      c.say("LAST CHANCE", "15 SECONDS", 2000);
      return;
    }
    if (!several(s)) return;
    s.train = null;
    s.victory = null;
    s.skull = null;
    endBeast(c);
    endFinale(c);
    if (s.scene) s.scene.duo = "";
    if (s.city?.way === 0) endCity(c, false);
    for (const t of ["trainSuper", "train2", "victory"]) c.cancel(t);
    settle(c);
  },
  bonus: (c) => {
    const s = c.state;
    const base = 100 * s.hits + 2500 * s.feet + 150 * K * s.letters;
    return base * s.bonusX * (s.maps > 1 ? 2 : 1);
  },
  on,
  holding: (c) => c.state.held !== "" || c.state.choosing !== "",
  launchLabel: (c) => {
    const s = c.state;
    if (s.choosing) return "START";
    if (s.held === "pit" && s.serpents) return "STRANGLE";
    return s.launched && s.logs > 0 && !s.bridge ? "DROP THE LOG" : "";
  },
  picture: (c) => {
    const s = c.state;
    if (s.choosing === "scene") {
      const scene = SCENES[nextScene(s) ?? 0] ?? SCENES[0];
      return drawChoice(scene.name, scene.line, Math.ceil(c.timeLeft("choose") / 1000));
    }
    if (s.choosing === "city") {
      const way = WAYS[s.way] ?? WAYS[0];
      return drawChoice(
        way.name,
        `${SHOWS[s.shown.length % 3]} ${way.line}`,
        Math.ceil(c.timeLeft("choose") / 1000),
      );
    }
    if (s.show) {
      const { figure, title, line } = s.show;
      return figure === "points" ? drawPoints(title, line) : drawNews(figure, title, line, c.time);
    }
    const clock = (figure: FigureName, title: string, line: string, timer: string) =>
      drawClock(figure, title, line, Math.ceil(c.timeLeft(timer) / 1000));
    if (s.finale)
      return clock("titan", "GRAND PREMIERE", `${s.finale.left.length} SHOTS`, "finale");
    if (s.fence)
      return clock(
        "titan",
        "OVER THE FENCE",
        s.fence.superOn ? "SIDE RAMP" : `${s.fence.left.length} LEFT`,
        "fence",
      );
    if (s.scene && !s.beast && !s.train && !s.serpents) {
      const scene = SCENES[s.scene.at] ?? SCENES[0];
      const duo = {
        "": scene.line,
        shot: scene.line,
        cliffs: "NOW THE CLIFFS",
        pit: "NOW THE PIT",
      };
      return clock(scene.figure, scene.name, duo[s.scene.duo], "scene");
    }
    if (s.city?.way === 2) return clock("city", SHOWS[s.city.show] ?? "", cityLine(s.city), "city");
    if (s.rapids && !several(s))
      return clock("croc", `RIVER ${s.rapids.times}X`, "CASH IN: CAVE", "rapids");
    return null;
  },
  status: (c) => {
    const s = c.state;
    if (s.tower)
      return s.tower.jackpot ? "SIDE RAMP: JACKPOT" : `ENERGY ${Math.max(0, s.tower.energy)}%`;
    if (s.serpents) {
      if (s.serpents.lost) return "GONG: SAVE THE STAR";
      return serpentReady(s.serpents) >= 0 ? "STRANGLE: THE PIT" : "GREEN AND BLUE SHOTS";
    }
    if (s.train)
      return s.train.superOn
        ? "SUPER: SIDE RAMP"
        : s.train.lit.includes("punch")
          ? `JACKPOT ${s.train.times}X`
          : "HIT THE PLATES";
    if (s.beast) return s.beast.superOn ? "SUPER: THE PIT" : (CREATURES[s.beast.at]?.name ?? "");
    if (s.city)
      return s.city.way === 1
        ? `FLIPS ${s.city.flips[0]} AND ${s.city.flips[1]}`
        : cityLine(s.city);
    if (s.victory) return s.victory.gong ? "OVATION: GONG" : "CURTAIN CALL";
    if (s.skull) return "SKULL: LIT SHOTS";
    if (s.cling > 0) return `HOLD ON: ${Math.ceil(c.timeLeft("cling") / 1000)}`;
    if (s.sharp) return s.sharp.jackpot ? "RIVER: JACKPOT" : "SHARP EYE";
    if (s.attack) return `PLANE ${short(s.attack.value)}`;
    if (s.hunt) return `HUNT: ${short(s.hunt.value)}`;
    if (s.finaleLit) return "GONG: PREMIERE";
    if (s.serpentsLit) return "GONG: SERPENTS";
    if (s.towerLit) return "ROOF: RIGHT LANE";
    if (s.cityLit > 0) return "SHOW: RIGHT LANE";
    if (s.gongLit) return "LETTER AT THE GONG";
    if (s.huntLit) return "HUNT: THE CAVE";
    if (s.treasureLit) return "ALTAR: RED TARGET";
    if (s.temple)
      return s.fenceLit ? "TEMPLE: THE FENCE" : `GO IN: ${SCENES[nextScene(s) ?? 0]?.name}`;
    return `${s.feet} FEET  LOGS ${s.logs}`;
  },
  music: (c) => {
    const s = c.state;
    if (!s.launched) return ["waiting", 0];
    if (s.finale) return ["finale", s.finale.gong || s.finale.made >= 7 ? 1 : 0];
    if (s.serpents) return ["serpents", s.held === "pit" ? 2 : 1];
    if (s.train) return ["train", s.train.superOn ? 2 : 1];
    if (s.beast) return ["pit", s.beast.superOn ? 1 : 0];
    if (s.skull || s.victory) return ["finale", 0];
    if (s.tower) return ["roof", s.tower.wave > 1 ? 1 : 0];
    if (s.fence) return ["fence", s.fence.superOn ? 1 : 0];
    if (s.city || s.choosing === "city") return ["city", s.city && s.city.phase > 1 ? 1 : 0];
    if (s.scene || s.choosing === "scene") return ["scene", s.scene && s.scene.count >= 2 ? 1 : 0];
    if (s.attack || s.rapids || s.hunt || s.cling > 0) return ["planes", 0];
    return ["main", s.feet >= 600 ? 2 : s.feet >= 200 ? 1 : 0];
  },
  lamps: (c) => {
    const s = c.state;
    const l: Record<string, Lamps[string]> = {
      shootAgain: c.ballSaved || c.extraBalls > 0 ? "blink" : "off",
    };
    const set = (id: string, lit: boolean, mode: Lamps[string] = "on") => {
      if (lit) l[id] = mode;
    };
    const rank = { off: 0, on: 1, blink: 2, fast: 3 } as const;
    const arrow = (spot: Spot, mode: Lamps[string]) => {
      if (spot === "drop") {
        set("sweep", true, mode);
        return;
      }
      if (spot === "treasure") {
        set("treasureLit", true, mode);
        return;
      }
      if (spot === "x") {
        for (let i = 1; i <= 4; i++) l[`xLamp${i}`] = mode;
        return;
      }
      const id = `${spot === "spinL" ? "orbitL" : spot === "spinR" ? "uTurn" : spot}Arrow`;
      if (rank[mode] > rank[l[id] ?? "off"]) l[id] = mode;
    };
    const all = (spots: readonly Spot[], mode: Lamps[string]) => {
      for (const x of spots) arrow(x, mode);
    };
    if (!busy(s)) all(SHOTS, "on");
    if (s.scene) {
      all(s.scene.lit, "blink");
      if (s.scene.duo === "cliffs") arrow("cliffs", "fast");
      if (s.scene.duo === "pit") arrow("pit", "fast");
    }
    if (s.victory) all(s.victory.gong ? ["gong"] : s.victory.lit, "blink");
    if (s.skull) all(s.skull.lit, "blink");
    if (s.fence)
      all(s.fence.superOn ? ["side"] : s.fence.left.map((i) => FENCE[i] ?? "gong"), "fast");
    if (s.tower) all(s.tower.jackpot ? ["side"] : planesOf(c), "fast");
    if (s.finale) all(s.finale.gong ? ["gong"] : s.finale.left, "fast");
    if (s.beast) {
      if (s.beast.at !== 2) all(s.beast.lit, "blink");
      if (s.beast.superOn || (s.beast.at === 2 && s.beast.count >= 30)) arrow("pit", "fast");
    }
    if (s.train) {
      all(s.train.lit, "blink");
      all(s.train.green, "on");
      if (s.train.superOn) arrow("side", "fast");
      if (s.train.green.length === 0) arrow("centre", "fast");
    }
    if (s.serpents) {
      const g = s.serpents;
      if (serpentReady(g) >= 0) arrow("pit", "fast");
      if (g.boss) all([...GREEN, ...BLUE, "side"], "blink");
      else {
        if (!g.beaten[0] && g.hits[0] < 3) all(GREEN, "blink");
        if (!g.beaten[1] && g.hits[1] < 3) all(BLUE, "blink");
      }
      if (g.lost) arrow("gong", "fast");
    }
    if (s.city) {
      const t = s.city;
      if (t.show === 0) arrow(t.count < 0 ? "punch" : (ACTS[t.phase]?.want ?? "punch"), "fast");
      else if (t.show === 1) {
        for (const x of SHOTS)
          if (x !== "gong" && x !== "cave") arrow(x, (t.lanes[x] ?? 0) >= 2 ? "on" : "blink");
        if (t.phase > 0) arrow(t.way === 0 ? "loop" : "cave", "fast");
      } else all(t.lit, t.phase === 1 ? "fast" : "blink");
    }
    if (s.hunt) arrow(s.hunt.now, "fast");
    if (s.sharp?.jackpot) arrow("river", "fast");
    if (s.attack) arrow("side", "fast");
    if (s.lockLit > 0 && !busy(s)) arrow("centre", "blink");
    if (s.bridge) arrow("uTurn", "blink");
    if (s.cling > 0) {
      l["treasureLit"] = "fast";
      l["sweep"] = "fast";
    }
    // The climb
    for (const x of s.arrows) l[`climb_${x}`] = c.timeLeft("climb2") > 0 ? "fast" : "on";
    for (let i = 1; i <= 12; i++)
      l[`floor${i * 100}`] =
        s.feet >= i * 100 ? "on" : Math.floor(s.feet / 100) === i - 1 ? "blink" : "off";
    set("floor1250", s.towerLit || s.tower !== null, "fast");
    const waiting = lairFor(s);
    set("city", s.cityLit > 0, waiting === "city" ? "fast" : "on");
    set("lairLit", s.locksLit > 0 || s.duoNext, waiting === "scene" ? "fast" : "on");
    set("scene", s.temple || s.scene !== null, "blink");
    // Letters, gong and gates
    for (let i = 0; i < 8; i++) set(`letter${i + 1}`, i < s.letters);
    set(`letter${s.letters + 1}`, s.gongLit, "blink");
    set("gongLit", s.gongLit || s.serpentsLit || s.finaleLit, "fast");
    s.gates.forEach((x, i) => {
      set(`gate${i + 1}`, x || s.finaleLit, s.finaleLit ? "blink" : "on");
    });
    // Planes, pit, tomb
    for (let i = 0; i < 4; i++) set(`plane${i + 1}`, s.planes > i);
    set("attack", s.attack !== null, "fast");
    for (let i = 0; i < 3; i++) {
      if (s.beast?.at === i) l[`creature${i + 1}`] = "fast";
      else if (s.creature > i) l[`creature${i + 1}`] = "on";
      else if (s.creature === i) l[`creature${i + 1}`] = "blink";
    }
    set("tomb", s.tomb, "blink");
    if (s.tomb || s.scene?.at === 2) l[`jar${s.jarAt + 1}`] = "fast";
    set("jar5", s.jars.length > 0 || s.treasureLit);
    set("jar6", s.treasureLit, "blink");
    set("treasureLit", s.treasureLit, "fast");
    set("meat", c.timeLeft("sweep") > 0, "fast");
    // Cave, river, doubles
    set("caveLit", s.extraLit > 0 || s.huntLit || s.sharpLit || s.rapids !== null, "blink");
    set("mystery", s.mystery, "blink");
    if (s.beast?.at !== 1)
      for (let i = 0; i < 4; i++) {
        if (s.roam >= 0) set(`xLamp${i + 1}`, s.roam === i, "fast");
        else l[`xLamp${i + 1}`] = s.xs.includes(i) ? "on" : "blink";
      }
    set("twiceL", doubled(c), "blink");
    set("twiceR", doubled(c) || c.timeLeft("pit2") > 0, "blink");
    set("wind", s.wind);
    return l;
  },
});
/** What the show wants, in a few words. */
function cityLine(t: City): string {
  if (t.show === 0) return t.count < 0 ? "RIGHT LANE" : `${ACTS[t.phase]?.line} ${t.count}`;
  if (t.show === 1)
    return t.phase > 0 ? (t.way === 0 ? "UPPER LOOP" : "THE CAVE") : "EACH LANE TWICE";
  return t.phase === 0 ? `WASH ${t.need - t.count} MORE` : `RED ARROWS ${t.times}X`;
}
