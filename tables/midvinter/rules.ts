import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";
import {
  drawChoice,
  drawClock,
  drawHours,
  drawNews,
  drawPoints,
  type FigureName,
} from "./pictures";

const K = 1000;
const M = 1_000_000;
/** The six big shots, from left to right. */
const SHOTS = ["trail", "fell", "cave", "church", "forest", "road"] as const;
type Shot = (typeof SHOTS)[number];

/** R-TALES: six beings that are out tonight. */
const TALES = [
  { name: "NÄCKEN", line: "THE FIDDLE CALLS", figure: "nacken", ms: 50_000 },
  { name: "SKOGSRÅET", line: "DO NOT FOLLOW HER", figure: "huldra", ms: 50_000 },
  { name: "VARGARNA", line: "THEY ARE HUNGRY", figure: "wolf", ms: 50_000 },
  { name: "KYRKOGRIMMEN", line: "LET THE DEAD LIE", figure: "grim", ms: 60_000 },
  { name: "MARAN", line: "YOU CANNOT MOVE", figure: "mara", ms: 50_000 },
  { name: "ODENS JAKT", line: "FACE DOWN IN SNOW", figure: "rider", ms: 55_000 },
] as const satisfies readonly { name: string; line: string; figure: FigureName; ms: number }[];
const ENDS = [
  "THE STREAM IS SILENT",
  "THE FOREST LETS GO",
  "THE WOLVES TURN BACK",
  "THE GRAVE IS CLOSED",
  "YOU CAN BREATHE",
  "THEY RIDE ON",
] as const;
const NACKEN = 0;
const HULDRA = 1;
const WOLVES = 2;
const GRIM = 3;
const MARA = 4;
const HUNT = 5;
/** R-LAKE: what he plays. The player stops the bow. */
const TUNES = [
  "LIGHT THE LOCK",
  "FIRE TO THE TOP",
  "BONUS UP",
  "BOTH TORCHES",
  "BIG POINTS",
] as const;
const FIRE_MS = 28_000;
const HOURS = 6;

interface Tale {
  at: number;
  step: number;
  count: number;
  lit: Shot[];
  total: number;
  hits: number;
}
interface Multi {
  kind: "mountain" | "lights" | "lussi" | "sunrise";
  lit: Shot[];
  count: number;
  superOn: boolean;
  supers: number;
  value: number;
  total: number;
  added: boolean;
}
interface State {
  skill: boolean;
  lane: number;
  superSkill: boolean;
  sol: boolean[];
  bonusX: number;
  embers: boolean[];
  fire: number;
  wolves: boolean[];
  lakeLit: boolean;
  runes: boolean[];
  troll: number;
  visits: number;
  down: boolean;
  taleLit: boolean;
  tale: Tale | null;
  pick: number;
  choosing: boolean;
  playing: boolean;
  tune: number;
  played: number[];
  finished: number[];
  beacons: number;
  lockLit: boolean;
  locks: number;
  mountains: number;
  multi: Multi | null;
  pops: number;
  need: number;
  lightsLit: boolean;
  lightShows: number;
  lussi: number;
  sunrises: number;
  bells: number;
  combo: number;
  best: number;
  combos: number;
  last: Shot | null;
  lastAt: number;
  boost: Shot | null;
  torches: boolean[];
  torch: boolean;
  extraLit: number;
  extras: string[];
  shots: number;
  up: number;
  upR: number;
}
type C = Ctx<State>;

const initial = (): State => ({
  skill: true,
  lane: 1,
  superSkill: false,
  sol: [false, false, false],
  bonusX: 1,
  embers: [false, false, false],
  fire: 1,
  wolves: [false, false, false],
  lakeLit: false,
  runes: [false, false],
  troll: 1,
  visits: 0,
  down: false,
  taleLit: true,
  tale: null,
  pick: 0,
  choosing: false,
  playing: false,
  tune: 0,
  played: [],
  finished: [],
  beacons: 0,
  lockLit: false,
  locks: 0,
  mountains: 0,
  multi: null,
  pops: 0,
  need: 30,
  lightsLit: false,
  lightShows: 0,
  lussi: 0,
  sunrises: 0,
  bells: 0,
  combo: 0,
  best: 0,
  combos: 0,
  last: null,
  lastAt: -99_999,
  boost: null,
  torches: [false, false],
  torch: false,
  extraLit: 0,
  extras: [],
  shots: 0,
  up: -99_999,
  upR: -99_999,
});

// ------------------------------------------------------------------ small helpers

/** R-FIRE: everything is worth more by a good fire. */
const pay = (c: C, points: number): number => c.score(points * c.state.fire);
const all = (list: boolean[]): boolean => list.every(Boolean);
const none = (n: number): boolean[] => Array.from({ length: n }, () => false);
const others = (shot: Shot): Shot[] => SHOTS.filter((x) => x !== shot);
const pickOf = <T>(c: C, list: readonly T[]): T => list[Math.floor(c.random() * list.length)] as T;

function lightExtra(c: C, why: string): void {
  const s = c.state;
  if (s.extras.includes(why) || s.extras.length >= 3) return;
  s.extras.push(why);
  s.extraLit++;
  c.say("EXTRA BALL IS LIT", "IN THE MOUNTAIN");
  c.sound("award");
}

/** The way round the back is open while the upper flipper is wanted. */
function gate(c: C): void {
  const s = c.state;
  const open =
    s.superSkill ||
    s.boost === "road" ||
    (s.tale?.at === GRIM && s.tale.step < 2) ||
    s.tale?.at === HUNT ||
    s.lightsLit ||
    (s.multi?.kind === "lights" && s.multi.superOn) ||
    s.multi?.kind === "sunrise";
  c.coil("topGate", open ? "enable" : "disable");
}

function trollDown(c: C): void {
  c.state.down = true;
  c.coil("troll", "lower");
}
function trollUp(c: C): void {
  const s = c.state;
  s.down = false;
  s.troll = Math.min(3, 1 + s.visits);
  if (s.multi) s.troll = 1;
  c.coil("troll", "raise");
}
/** Out of the cave. The troll stays away until the ball has left. */
function letGo(c: C, ms = 700): void {
  c.after("caveOut", ms);
}

// ------------------------------------------------------------------ R-FIRE

function feed(c: C, steps = 1): void {
  const s = c.state;
  s.fire = Math.min(4, s.fire + steps);
  c.after("fire", FIRE_MS);
  c.say(s.fire === 4 ? "THE FIRE ROARS" : "WOOD ON THE FIRE", `ALL SCORES X${s.fire}`);
  c.sound("award");
}
function ember(c: C, i: number): void {
  const s = c.state;
  pay(c, 10 * K);
  if (s.embers[i]) {
    c.sound("target");
    return;
  }
  s.embers[i] = true;
  c.sound("target");
  if (!all(s.embers)) return;
  s.embers = none(3);
  pay(c, 150 * K);
  feed(c);
  const m = s.multi;
  if (m && !m.added && m.kind !== "sunrise") {
    m.added = true;
    c.addBalls(1);
    c.say("ONE MORE BALL", "THE FIRE HELPS");
    c.sound("multiball");
  }
}

// ------------------------------------------------------------------ R-TALES

const taleShots = (c: C, t: Tale): void => {
  const step = t.count % 2;
  if (t.at === NACKEN) t.lit = t.step === 0 ? [step === 0 ? "fell" : "forest"] : ["church"];
  if (t.at === HULDRA) {
    const from = others(t.lit[0] ?? "cave").filter((x) => x !== "church" && x !== "cave");
    t.lit = [pickOf(c, from)];
  }
  if (t.at === WOLVES) t.lit = t.step === 0 ? [] : ["trail", "road"];
  if (t.at === GRIM) t.lit = t.step < 2 ? ["church"] : ["cave"];
  if (t.at === MARA) t.lit = t.step === 0 ? [] : ["cave"];
  if (t.at === HUNT) t.lit = t.step === 0 ? [step === 0 ? "road" : "trail"] : ["fell", "forest"];
};
const NEED = [3, 4, 5, 2, 40, 4] as const;

function startTale(c: C): void {
  const s = c.state;
  s.choosing = false;
  s.taleLit = false;
  s.runes = none(2);
  const t: Tale = { at: s.pick, step: 0, count: 0, lit: [], total: 0, hits: 0 };
  s.tale = t;
  if (!s.played.includes(t.at)) s.played.push(t.at);
  taleShots(c, t);
  const { name, line, ms } = TALES[t.at] as (typeof TALES)[number];
  c.after("tale", ms);
  c.say(name, line, 2400);
  c.sound("start");
  awake(c);
}
/** Sets out what the running tale needs; also when a new ball takes it up again. */
function awake(c: C): void {
  const t = c.state.tale;
  if (t?.at === HULDRA) c.after("wander", 8000);
  if (t?.at === WOLVES && t.step === 0) {
    c.coil("wolf", "enable");
    c.coil("wolf", "raise");
  }
  if (t?.at === NACKEN && t.step === 1) c.coil("lake", "enable");
  gate(c);
}
function scored(c: C, points: number, words: string): void {
  const t = c.state.tale;
  if (!t) return;
  t.hits++;
  t.total += pay(c, points);
  c.say(words, short(points * c.state.fire));
  c.sound("jackpot");
  c.after("tale", Math.max(c.timeLeft("tale"), 15_000));
}
function clearTale(c: C): void {
  const s = c.state;
  if (s.tale?.at === WOLVES) c.coil("wolf", "lower");
  if (s.tale?.at === NACKEN && !s.lakeLit) c.coil("lake", "disable");
  s.tale = null;
  c.cancel("tale");
  c.cancel("wander");
  gate(c);
}
function endTale(c: C, won: boolean): void {
  const s = c.state;
  const t = s.tale;
  if (!t) return;
  if (won) {
    const value = (2 + s.finished.length) * M;
    t.total += pay(c, value);
    if (!s.finished.includes(t.at)) s.finished.push(t.at);
    c.sound("super");
    c.say(ENDS[t.at] as string, short(t.total), 2600);
    if (s.finished.length === 2) lightExtra(c, "tales");
  } else {
    c.say("THE TALE IS OVER", short(t.total), 2000);
    c.sound("drain");
  }
  clearTale(c);
  ready(c);
}
/** Tells what waits in the mountain, once enough tales are told. */
function ready(c: C): void {
  const s = c.state;
  if (sunriseReady(s)) c.say("THE SUN IS NEAR", "GO TO THE MOUNTAIN", 2600);
  else if (lussiReady(s)) c.say("LUSSI NIGHT", "GO TO THE MOUNTAIN", 2600);
}
function taleShot(c: C, shot: Shot): boolean {
  const s = c.state;
  const t = s.tale;
  if (!t?.lit.includes(shot)) return false;
  t.count++;
  if (t.step === 0 && t.at !== WOLVES && t.at !== MARA) {
    const words = {
      [NACKEN]: ["HOLD YOUR EARS", "LOOK AWAY", "NOW TO THE STREAM"],
      [HULDRA]: ["A LAUGH", "HER BACK IS HOLLOW", "A COW TAIL", "GONE"],
      [GRIM]: ["THE GRAVE IS OPEN", "BACK IN THE GROUND"],
      [HUNT]: ["DOGS OVERHEAD", "HOOVES", "LIE DOWN", "THEY TURN"],
    }[t.at] ?? [""];
    scored(c, (400 + 200 * t.count) * K, words[t.count - 1] ?? "");
    if (t.count >= (NEED[t.at] as number)) {
      if (t.at === HULDRA) {
        endTale(c, true);
        return true;
      }
      t.step = t.at === GRIM ? 2 : 1;
      if (t.at === NACKEN) c.coil("lake", "enable");
    }
    taleShots(c, t);
    if (t.at === HULDRA) c.after("wander", 8000);
    gate(c);
    return true;
  }
  endTale(c, true);
  return true;
}
/** Wolves are counted in bites; the nightmare in turns of the spinner and lights. */
function taleCount(c: C, at: number, n: number): void {
  const t = c.state.tale;
  if (t?.at !== at || t.step !== 0) return;
  t.count += n;
  const need = NEED[at] as number;
  if (at === WOLVES) scored(c, 400 * K * n, n > 1 ? "TEETH IN YOUR COAT" : "IT BACKS AWAY");
  if (t.count < need) return;
  t.step = 1;
  c.say(
    at === WOLVES ? "CHASE THEM OFF" : "WAKE UP",
    at === WOLVES ? "TRAIL OR ROAD" : "HIT THE TROLL",
  );
  c.sound("alarm");
  if (at === WOLVES) c.coil("wolf", "lower");
  taleShots(c, t);
}

// ------------------------------------------------------------------ R-MOUNTAIN, R-LIGHTS, R-LUSSI, R-SUNRISE

const lussiReady = (s: State): boolean => s.played.length >= 3 && s.lussi === 0;
const sunriseReady = (s: State): boolean =>
  s.finished.length >= 6 && s.lussi > 0 && s.mountains > 0 && s.lightShows > 0;

function startMulti(c: C, kind: Multi["kind"], value: number): Multi {
  const s = c.state;
  const m: Multi = {
    kind,
    lit: [...SHOTS],
    count: 0,
    superOn: false,
    supers: 0,
    value,
    total: 0,
    added: false,
  };
  s.multi = m;
  s.lakeLit = false;
  c.coil("lake", "disable");
  gate(c);
  return m;
}
function mountain(c: C): void {
  const s = c.state;
  s.locks = 0;
  s.lockLit = false;
  s.beacons = 0;
  s.mountains++;
  startMulti(c, "mountain", (500 + 100 * s.mountains) * K);
  c.releaseBalls("cave", 2);
  c.ballSave(15_000);
  c.say("BERGTAGEN", "TAKEN BY THE MOUNTAIN", 2800);
  c.sound("multiball");
  letGo(c, 3200);
}
function lights(c: C): void {
  const s = c.state;
  s.lightsLit = false;
  s.lightShows++;
  s.pops = 0;
  s.need += 15;
  const m = startMulti(c, "lights", 400 * K);
  m.lit = ["trail", "road"];
  c.addBalls(1);
  c.ballSave(12_000);
  c.say("NORRSKEN", "THE SKY IS BURNING", 2600);
  c.sound("multiball");
}
function lussi(c: C): void {
  const s = c.state;
  if (s.tale) clearTale(c);
  s.lussi++;
  const m = startMulti(c, "lussi", M);
  m.lit = ["fell", "forest"];
  c.addBalls(2);
  c.ballSave(30_000);
  c.say("LUSSI NIGHT", "STAY AWAKE TILL SIX", 3000);
  c.sound("multiball");
  letGo(c, 1800);
}
function sunrise(c: C): void {
  const s = c.state;
  if (s.tale) clearTale(c);
  s.sunrises++;
  startMulti(c, "sunrise", 3 * M);
  s.fire = 4;
  c.after("fire", 60_000);
  c.addBalls(3);
  c.ballSave(60_000);
  c.say("SUNRISE", "PULL HER UP", 3200);
  c.sound("multiball");
  letGo(c, 2200);
}
const JACK: Record<Multi["kind"], string> = {
  mountain: "GOLD",
  lights: "GREEN FIRE",
  lussi: "THE CLOCK STRIKES",
  sunrise: "SHE RISES",
};
function multiShot(c: C, shot: Shot): boolean {
  const s = c.state;
  const m = s.multi;
  if (!m?.lit.includes(shot)) return false;
  const goal = m.kind === "lights" || m.kind === "lussi" ? "church" : "cave";
  if (m.superOn && shot === goal) {
    m.supers++;
    if (m.kind === "sunrise") {
      m.total += c.score(40 * M * m.supers);
      c.say("THE SUN IS BACK", short(40 * M * m.supers), 4000);
      // The year begins again.
      s.played = [];
      s.finished = [];
      s.lussi = 0;
      s.mountains = 0;
      s.lightShows = 0;
      m.lit = [...SHOTS];
    } else {
      const base = m.value * (m.kind === "lights" ? 6 : 8) * m.supers;
      m.total += pay(c, base);
      c.say(m.kind === "lights" ? "THE WHOLE SKY" : "THE KINGS HOARD", short(base * s.fire), 2400);
      m.lit = m.kind === "lights" ? ["trail", "road"] : [...SHOTS];
    }
    m.superOn = false;
    m.count = 0;
    c.sound("super");
    gate(c);
    return true;
  }
  m.count++;
  if (m.kind === "lussi") {
    m.total += pay(c, m.value * m.count);
    c.say(`${m.count} O'CLOCK`, short(m.value * m.count * s.fire));
    c.sound("jackpot");
    if (m.count >= HOURS) {
      m.total += c.score(15 * M);
      c.say("SIX. STILL AWAKE.", short(15 * M), 3200);
      c.sound("super");
      s.taleLit = true;
      s.multi = null;
      if (c.ballsInPlay < 2) return true;
      // The rest of the night is for gold.
      startMulti(c, "mountain", 500 * K);
      return true;
    }
    if (m.count === 3) c.ballSave(12_000);
    const next = SHOTS.filter((x) => x !== shot && x !== "church");
    const a = pickOf(c, next);
    m.lit = [
      a,
      pickOf(
        c,
        next.filter((x) => x !== a),
      ),
    ];
    return true;
  }
  m.total += m.kind === "sunrise" ? c.score(m.value * m.count) : pay(c, m.value);
  c.say(JACK[m.kind], short(m.kind === "sunrise" ? m.value * m.count : m.value * s.fire));
  c.sound("jackpot");
  m.lit = m.lit.filter((x) => x !== shot);
  if (m.kind === "lights") {
    if (m.lit.length === 0) {
      m.superOn = true;
      m.lit = ["church"];
    }
  } else if (m.kind === "mountain" ? m.count >= 3 : m.lit.length === 0) {
    if (!m.superOn) {
      m.superOn = true;
      c.say("THE GATE IS OPEN", "SUPER IN THE MOUNTAIN");
      trollDown(c);
    }
    if (!m.lit.includes("cave")) m.lit.push("cave");
  }
  gate(c);
  return true;
}

// ------------------------------------------------------------------ shots

function beacon(c: C): void {
  const s = c.state;
  if (s.lockLit || s.multi) return;
  s.beacons++;
  const need = Math.min(4, 2 + s.mountains);
  if (s.beacons >= need) {
    s.lockLit = true;
    s.beacons = need;
    c.say("BEACONS BURN", "LOCK IN THE MOUNTAIN");
    c.sound("award");
  }
}
function made(c: C, shot: Shot): void {
  const s = c.state;
  const quick = c.time - s.lastAt < 7000 && s.last !== null && s.last !== shot;
  s.combo = quick ? s.combo + 1 : 1;
  s.best = Math.max(s.best, s.combo);
  s.last = shot;
  s.lastAt = c.time;
  s.shots++;
  pay(c, 60 * K);
  c.sound("shot");
  if (s.combo > 1) {
    s.combos++;
    const v = 150 * K * Math.min(s.combo - 1, 8);
    pay(c, v);
    c.say(`${s.combo} IN A ROW`, short(v * s.fire), 1200);
    c.sound("combo");
    if (s.combos === 10) lightExtra(c, "combos");
  }
  if (s.boost === shot) {
    s.boost = null;
    c.cancel("boost");
    pay(c, 250 * K);
    c.say("SLEIGH RIDE", short(250 * K * s.fire));
    gate(c);
  }
  if (s.skill || s.superSkill) skillShot(c, shot);
  if (shot === "fell" || shot === "forest") beacon(c);
  if (shot === "church") bells(c);
  const jackpot = multiShot(c, shot);
  taleShot(c, shot);
  if (!jackpot && shot === "church" && s.lightsLit && !s.multi) lights(c);
}
/** R-BELLS */
function bells(c: C): void {
  const s = c.state;
  s.bells++;
  const v = 200 * K * Math.min(s.bells, 10);
  pay(c, v);
  c.say("CHURCH BELLS", short(v * s.fire));
  c.sound("bell");
  if (s.bells === 4) lightExtra(c, "bells");
}
/** R-SKILL, the hard one: all the way round and up to the church. */
function skillShot(c: C, shot: Shot): void {
  const s = c.state;
  if (s.superSkill && shot === "church") {
    pay(c, 3 * M);
    c.say("CHRISTMAS MATINS", short(3 * M * s.fire), 2400);
    c.sound("super");
    s.superSkill = false;
    c.cancel("superSkill");
    gate(c);
  }
}

function cave(c: C): void {
  const s = c.state;
  s.visits++;
  s.down = true;
  s.lastAt = c.time;
  if (s.extraLit > 0) {
    s.extraLit--;
    c.extraBall();
    c.say("EXTRA BALL", "ONE MORE CANDLE", 2200);
    c.sound("knocker");
  }
  made(c, "cave");
  if (s.multi) {
    letGo(c, 900);
    return;
  }
  if (sunriseReady(s)) {
    sunrise(c);
    return;
  }
  if (lussiReady(s)) {
    lussi(c);
    return;
  }
  if (s.lockLit) {
    s.locks++;
    if (s.locks >= 3) {
      mountain(c);
      return;
    }
    c.say(`BALL ${s.locks} IS TAKEN`, `${3 - s.locks} MORE`, 2200);
    c.sound("lock");
    pay(c, 200 * K);
    // The next ones are taken without new beacons.
    c.lockBall("cave");
    c.ballSave(8000);
    c.after("trollUp", 1200);
    return;
  }
  if (s.taleLit && !s.tale) {
    s.choosing = true;
    // The book opens at a tale that has not been told.
    const fresh = TALES.findIndex((_, i) => !s.played.includes(i));
    if (fresh >= 0) s.pick = fresh;
    else if (s.finished.includes(s.pick)) turn(s, 1);
    c.after("choose", 9000);
    c.sound("lane");
    return;
  }
  pay(c, 250 * K);
  if (!s.tale) c.say("THE CAVE IS EMPTY", "RUNES LIGHT A TALE");
  letGo(c, 900);
}
function turn(s: State, way: 1 | -1): void {
  for (let n = 0; n < 6; n++) {
    s.pick = (s.pick + way + 6) % 6;
    if (!s.finished.includes(s.pick) || s.finished.length >= 6) return;
  }
}
function chosen(c: C): void {
  if (!c.state.choosing) return;
  c.cancel("choose");
  startTale(c);
  letGo(c, 900);
}

// ------------------------------------------------------------------ R-LAKE

function wolfTarget(c: C, i: number): void {
  const s = c.state;
  pay(c, 10 * K);
  c.sound("target");
  if (s.tale?.at === WOLVES) taleCount(c, WOLVES, 1);
  if (s.wolves[i]) return;
  s.wolves[i] = true;
  if (!all(s.wolves)) return;
  pay(c, 100 * K);
  if (s.multi || s.lakeLit) {
    s.wolves = none(3);
    return;
  }
  s.lakeLit = true;
  c.coil("lake", "enable");
  c.say("THE ICE IS THIN", "HE IS WAITING");
  c.sound("alarm");
}
function lake(c: C): void {
  const s = c.state;
  c.coil("lake", "disable");
  const t = s.tale;
  if (t?.at === NACKEN && t.step === 1) {
    endTale(c, true);
    s.lakeLit = false;
    s.wolves = none(3);
    c.after("lakeOut", 1200);
    return;
  }
  if (!s.lakeLit) {
    c.after("lakeOut", 300);
    return;
  }
  s.lakeLit = false;
  s.wolves = none(3);
  s.playing = true;
  s.tune = Math.floor(c.random() * TUNES.length);
  c.after("bow", 420);
  c.after("lakeEnd", 5000);
  c.sound("wave");
}
function stopBow(c: C): void {
  const s = c.state;
  if (!s.playing) return;
  s.playing = false;
  c.cancel("bow");
  c.cancel("lakeEnd");
  const words = TUNES[s.tune] as string;
  let sub = "";
  if (s.tune === 0) {
    s.lockLit = true;
    sub = "TO THE MOUNTAIN";
  } else if (s.tune === 1) {
    feed(c, 3);
    sub = "ALL SCORES X4";
  } else if (s.tune === 2) {
    s.bonusX = Math.min(6, s.bonusX + 2);
    sub = `BONUS X${s.bonusX}`;
  } else if (s.tune === 3) {
    s.torch = true;
    sub = "OUTLANES ARE SAFE";
  } else sub = short(pay(c, M));
  c.say(words, sub, 2000);
  c.sound("award");
  c.after("lakeOut", 700);
}

// ------------------------------------------------------------------ lanes

function lane(c: C, i: number): void {
  const s = c.state;
  if (s.skill) {
    s.skill = false;
    if (i === s.lane) {
      pay(c, 750 * K);
      c.say("SKILL SHOT", short(750 * K * s.fire), 2000);
      c.sound("super");
      feed(c);
    }
  }
  pay(c, 15 * K);
  c.sound("lane");
  s.sol[i] = true;
  if (!all(s.sol)) return;
  s.sol = none(3);
  s.bonusX = Math.min(6, s.bonusX + 1);
  pay(c, 200 * K);
  c.say("S-O-L", `BONUS X${s.bonusX}`);
  c.sound("award");
  if (s.bonusX === 5) lightExtra(c, "sol");
}
function pop(c: C): void {
  const s = c.state;
  c.sound("bumper");
  pay(c, 8 * K);
  taleCount(c, MARA, 2);
  if (s.multi?.kind === "lights") {
    s.multi.value = Math.min(3 * M, s.multi.value + 40 * K);
    return;
  }
  if (s.multi || s.lightsLit) return;
  s.pops++;
  if (s.pops < s.need) return;
  s.lightsLit = true;
  c.say("NORRSKEN IS LIT", "LOOK UP: THE CHURCH");
  c.sound("award");
  gate(c);
}
function inlane(c: C, side: 0 | 1): void {
  const s = c.state;
  s.torches[side] = true;
  pay(c, 5 * K);
  c.sound("lane");
  s.boost = side === 0 ? "road" : "trail";
  c.after("boost", 5000);
  if (all(s.torches) && !s.torch) {
    s.torch = true;
    s.torches = none(2);
    c.say("TORCHES LIT", "OUTLANES ARE SAFE");
  }
  gate(c);
}
function outlane(c: C): void {
  const s = c.state;
  pay(c, 25 * K);
  if (s.torch && !c.ballSaved && c.ballsInPlay === 1) {
    s.torch = false;
    s.torches = none(2);
    c.ballSave(6000);
    c.say("THE TORCH HOLDS", "THEY LET YOU GO");
    c.sound("save");
  } else c.sound("drain");
}
const flick = (c: C, way: 1 | -1): void => {
  const s = c.state;
  if (s.choosing) {
    turn(s, way);
    c.sound("lane");
  } else if (s.playing) stopBow(c);
  else {
    if (s.skill) s.lane = (s.lane + way + 3) % 3;
    const [a = false, b = false, d = false] = s.sol;
    s.sol = way > 0 ? [d, a, b] : [b, d, a];
  }
};

export default defineRules<State>({
  initial,
  ballSaveMs: 15_000,
  onBallStart: (c) => {
    const s = c.state;
    Object.assign(s, {
      skill: true,
      lane: Math.floor(c.random() * 3),
      superSkill: false,
      choosing: false,
      playing: false,
      multi: null,
      boost: null,
      last: null,
      fire: Math.max(1, s.fire - 1),
      bonusX: 1,
      shots: 0,
      combos: s.combos,
      best: 0,
    });
    c.showLocked("cave", s.locks);
    c.coil("wolf", "lower");
    c.coil(`lake`, s.lakeLit ? "enable" : "disable");
    trollUp(c);
    // A tale goes on where the last ball left it.
    if (s.tale) c.after("tale", 45_000);
    awake(c);
    if (s.fire > 1) c.after("fire", FIRE_MS + 10_000);
  },
  onMultiballEnd: (c) => {
    const s = c.state;
    const m = s.multi;
    if (!m) return;
    s.multi = null;
    c.say(m.kind === "sunrise" ? "THE DAY IS SHORT" : "THE NIGHT GOES ON", short(m.total), 2400);
    if (!s.down) trollUp(c);
    if (m.kind === "lussi") s.taleLit = true;
    gate(c);
  },
  bonus: (c) => {
    const s = c.state;
    return (s.shots * 25 * K + s.finished.length * 250 * K + s.best * 50 * K) * s.bonusX;
  },
  holding: (c) => c.state.choosing || c.state.playing || c.timeLeft("caveOut") > 0,
  on: {
    launched: (c) => {
      const s = c.state;
      if (s.skill && c.held("left")) {
        s.skill = false;
        s.superSkill = true;
        c.after("superSkill", 14_000);
        c.say("LEFT ALL THE WAY", "UP TO THE CHURCH");
        gate(c);
      }
    },
    "timer:superSkill": (c) => {
      c.state.superSkill = false;
      gate(c);
    },
    "input:left": (c) => flick(c, -1),
    "input:right": (c) => flick(c, 1),
    "input:launch": (c) => {
      if (c.state.choosing) chosen(c);
      else stopBow(c);
    },
    "timer:choose": chosen,
    "timer:tale": (c) => endTale(c, false),
    "timer:wander": (c) => {
      const t = c.state.tale;
      if (!t) return;
      taleShots(c, t);
      c.after("wander", Math.max(5000, 8000 - 700 * t.count));
    },
    "timer:fire": (c) => {
      const s = c.state;
      if (s.fire <= 1) return;
      s.fire--;
      c.say("THE FIRE SINKS", `ALL SCORES X${s.fire}`, 1200);
      if (s.fire > 1) c.after("fire", FIRE_MS);
    },
    "timer:boost": (c) => {
      c.state.boost = null;
      gate(c);
    },
    "timer:bow": (c) => {
      const s = c.state;
      s.tune = (s.tune + 1) % TUNES.length;
      c.after("bow", 420);
    },
    "timer:lakeEnd": stopBow,
    "timer:lakeOut": (c) => c.coil("lake", "fire"),
    "timer:caveOut": (c) => {
      trollDown(c);
      c.coil("cave", "fire");
      c.after("trollUp", 1700);
    },
    "timer:trollUp": (c) => {
      if (c.state.multi?.superOn && c.state.multi.kind !== "lights") return;
      trollUp(c);
    },
    "switch:troll": (c) => {
      const s = c.state;
      pay(c, 30 * K);
      c.sound("troll");
      if (s.down) return;
      s.troll--;
      const m = s.multi;
      if (m?.lit.includes("cave") && !m.superOn && m.kind !== "lights") {
        multiShot(c, "cave");
        return;
      }
      if (s.tale?.at === MARA && s.tale.step === 1) taleShot(c, "cave");
      if (s.troll > 0) {
        if (!m) c.say("THE TROLL GROWLS", s.troll === 1 ? "ONCE MORE" : `${s.troll} MORE`, 1100);
        return;
      }
      trollDown(c);
      // He does not stay down for ever.
      c.after("trollUp", 20_000);
      if (!m) c.say("THE STONE ROLLS ASIDE", "INTO THE MOUNTAIN", 1400);
    },
    "switch:cave": cave,
    "switch:lake": lake,
    "switch:trail": (c) => {
      c.state.up = c.time;
    },
    "switch:trailTop": (c) => {
      const s = c.state;
      const up = c.time - s.up < 1600;
      s.up = -99_999;
      if (up) {
        made(c, "trail");
        s.upR = -99_999;
      }
    },
    "switch:road": (c) => {
      c.state.upR = c.time;
    },
    "switch:roadTop": (c) => {
      const s = c.state;
      const up = c.time - s.upR < 1600;
      s.upR = -99_999;
      if (up) made(c, "road");
    },
    "switch:fellMade": (c) => made(c, "fell"),
    "switch:forestMade": (c) => made(c, "forest"),
    "switch:churchMade": (c) => made(c, "church"),
    "switch:spinner": (c) => {
      const s = c.state;
      pay(c, 3 * K);
      c.sound("spinner");
      taleCount(c, MARA, 1);
      if (s.multi?.kind === "lights") s.multi.value = Math.min(3 * M, s.multi.value + 10 * K);
    },
    "switch:wolf": (c) => {
      pay(c, 100 * K);
      c.sound("howl");
      taleCount(c, WOLVES, 2);
      if (c.state.tale?.at === WOLVES && c.state.tale.step === 0) c.after("wolfUp", 1600);
    },
    "timer:wolfUp": (c) => {
      const t = c.state.tale;
      if (t?.at === WOLVES && t.step === 0) c.coil("wolf", "raise");
    },
    "switch:rune1": (c) => rune(c, 0),
    "switch:rune2": (c) => rune(c, 1),
    "switch:wolf1": (c) => wolfTarget(c, 0),
    "switch:wolf2": (c) => wolfTarget(c, 1),
    "switch:wolf3": (c) => wolfTarget(c, 2),
    "switch:ember1": (c) => ember(c, 0),
    "switch:ember2": (c) => ember(c, 1),
    "switch:ember3": (c) => ember(c, 2),
    "switch:light1": pop,
    "switch:light2": pop,
    "switch:light3": pop,
    "switch:sol1": (c) => lane(c, 0),
    "switch:sol2": (c) => lane(c, 1),
    "switch:sol3": (c) => lane(c, 2),
    "switch:inL": (c) => inlane(c, 0),
    "switch:inR": (c) => inlane(c, 1),
    "switch:outL": outlane,
    "switch:outR": outlane,
    "switch:slingL": sling,
    "switch:slingR": sling,
  },
  lights: (c) => {
    const s = c.state;
    if (s.tale?.at === MARA) return 0.4;
    if (s.multi?.kind === "sunrise") return 1;
    return s.multi?.kind === "lussi" ? 0.6 : 0.9;
  },
  music: (c) => {
    const s = c.state;
    if (s.multi) return [s.multi.kind, s.fire > 2 ? 2 : 1];
    if (s.tale)
      return [["nacken", "huldra", "wolves", "grim", "mara", "hunt"][s.tale.at] ?? "main", 1];
    if (s.skill && c.ballSaved && s.shots === 0 && c.timeLeft("fire") === 0) return ["waiting", 0];
    return ["main", s.fire > 1 ? Math.min(2, s.fire - 1) : 0];
  },
  launchLabel: (c) => (c.state.choosing ? "TELL IT" : c.state.playing ? "STOP THE BOW" : ""),
  lamps,
  status: (c) => {
    const s = c.state;
    if (s.fire > 1) return `FIRE X${s.fire}`;
    return s.taleLit ? "A TALE IS WAITING" : "KEEP THE FIRE ALIVE";
  },
  picture: (c) => {
    const s = c.state;
    if (s.choosing) {
      const t = TALES[s.pick] as (typeof TALES)[number];
      const mark = s.played.includes(s.pick) ? "TOLD BEFORE" : "TELL THIS ONE?";
      return drawChoice(t.figure, t.name, mark, Math.ceil(c.timeLeft("choose") / 1000));
    }
    if (s.playing) return drawNews("nacken", "HE PLAYS", TUNES[s.tune] as string, c.time);
    const m = s.multi;
    if (m?.kind === "lussi") return drawHours(m.count, HOURS);
    if (m) {
      const what =
        m.kind === "mountain" ? "BERGTAGEN" : m.kind === "lights" ? "NORRSKEN" : "SUNRISE";
      return drawPoints(m.superOn ? `${what}: SUPER LIT` : what, short(m.total));
    }
    const t = s.tale;
    if (t) {
      const tale = TALES[t.at] as (typeof TALES)[number];
      const left = Math.ceil(c.timeLeft("tale") / 1000);
      const need = NEED[t.at] as number;
      return drawClock(tale.figure, tale.name, goal(t, need), left, tale.ms / 1000);
    }
    return null;
  },
});

function sling(c: C): void {
  pay(c, 2 * K);
  c.sound("sling");
}
/** R-RUNES */
function rune(c: C, i: number): void {
  const s = c.state;
  pay(c, 15 * K);
  c.sound("target");
  if (s.taleLit || s.tale) return;
  s.runes[i] = true;
  if (!all(s.runes)) return;
  s.taleLit = true;
  c.say("THE STONE SPEAKS", "A TALE IS WAITING");
  c.sound("award");
}
function goal(t: Tale, need: number): string {
  const left = Math.max(0, need - t.count);
  if (t.at === NACKEN) return t.step === 0 ? `RAMPS: ${left} LEFT` : "TO THE STREAM";
  if (t.at === HULDRA) return `FIND HER: ${left} LEFT`;
  if (t.at === WOLVES) return t.step === 0 ? `HIT THEM: ${left}` : "TRAIL OR ROAD";
  if (t.at === GRIM) return t.step < 2 ? `CHURCH: ${left} LEFT` : "TO THE MOUNTAIN";
  if (t.at === MARA) return t.step === 0 ? `SPIN AND POP: ${left}` : "HIT THE TROLL";
  return t.step === 0 ? `ROAD, TRAIL: ${left}` : "ANY RAMP";
}

function lamps(c: C): Lamps {
  const s = c.state;
  const out: Lamps = {};
  const on = (id: string, yes: boolean, blink = false) => {
    if (yes) out[id] = blink ? "blink" : "on";
  };
  const m = s.multi;
  const t = s.tale;
  const dark = t?.at === MARA && t.step === 0;
  for (const shot of SHOTS) {
    on(`${shot}Gem`, m?.lit.includes(shot) ?? false, true);
    on(`${shot}Arrow`, t?.lit.includes(shot) ?? false, true);
  }
  if (!t && !m) {
    const want = s.taleLit || s.lockLit || lussiReady(s) || sunriseReady(s) || s.extraLit > 0;
    on("caveArrow", want, true);
    on("fellArrow", !s.lockLit);
    on("forestArrow", !s.lockLit);
    on("churchArrow", s.lightsLit || s.superSkill, true);
  }
  if (dark) on("trailArrow", true, true);
  if (s.boost && !dark) on(`${s.boost}Arrow`, true, true);
  s.sol.forEach((x, i) => {
    on(`solLamp${i + 1}`, x);
    on(`solLamp${i + 1}`, s.skill && s.lane === i, true);
  });
  s.embers.forEach((x, i) => {
    on(`emberLamp${i + 1}`, x);
  });
  for (let i = 1; i <= 4; i++)
    on(`fire${i}`, s.fire >= i, s.fire === i && c.timeLeft("fire") < 6000 && i > 1);
  s.wolves.forEach((x, i) => {
    on(`wolfLamp${i + 1}`, x || (t?.at === WOLVES && t.step === 0), t?.at === WOLVES);
  });
  on("lakeLamp", s.lakeLit || (t?.at === NACKEN && t.step === 1), true);
  s.runes.forEach((x, i) => {
    on(`runeLamp${i + 1}`, x || s.taleLit, s.taleLit);
  });
  for (let i = 0; i < 6; i++) {
    const seen = s.played.includes(i);
    const active = t?.at === i || (s.choosing && s.pick === i);
    if (m?.kind === "lussi") on(`tale${i + 1}`, i < m.count);
    else
      on(
        `tale${i + 1}`,
        s.finished.includes(i) || active || seen,
        active || !s.finished.includes(i),
      );
  }
  on("mountainLamp", s.mountains > 0 || m?.kind === "mountain", m?.kind === "mountain");
  on(
    "lightsLamp",
    s.lightShows > 0 || m?.kind === "lights" || s.lightsLit,
    m?.kind === "lights" || s.lightsLit,
  );
  on("lussiLamp", s.lussi > 0 || lussiReady(s), lussiReady(s) || m?.kind === "lussi");
  on("sunLamp", s.sunrises > 0 || sunriseReady(s), sunriseReady(s) || m?.kind === "sunrise");
  on("taleLamp", s.taleLit, true);
  on("lockLamp", s.lockLit, true);
  on("extraLamp", s.extraLit > 0, true);
  on("superLamp", m?.superOn ?? false, true);
  on("lock1", s.locks > 0);
  on("lock2", s.locks > 1);
  on("torchL", s.torch);
  on("torchR", s.torch);
  on("inLampL", s.torches[0] ?? false);
  on("inLampR", s.torches[1] ?? false);
  for (let i = 2; i <= 6; i++) on(`bonus${i}`, s.bonusX >= i);
  on("again", c.ballSaved || c.extraBalls > 0, c.ballSaved);
  return out;
}
