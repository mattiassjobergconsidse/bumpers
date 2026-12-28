import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";
import { drawChoice, drawClock, drawNews, drawPoints, drawRun, type FigureName } from "./pictures";

const K = 1000;
const M = 1_000_000;
/** The lanes and ramps, from left to right. */
const SHOTS = ["orbitL", "rampL", "spin", "room", "cabin", "rampR", "orbitR"] as const;
type Shot = (typeof SHOTS)[number];
type Spot = Shot | "scoop" | "hatch" | "under" | "hand" | "book";
const isShot = (x: Spot): x is Shot => (SHOTS as readonly Spot[]).includes(x);
/** The four lanes with a blue arrow. */
const BLUE = ["orbitL", "spin", "room", "orbitR"] as const satisfies readonly Shot[];
/** The four lanes where hollows roll past. */
const HAUNTED = ["orbitL", "rampL", "rampR", "orbitR"] as const satisfies readonly Shot[];

// ------------------------------------------------------------------ data

/** R-PATTERNS: the book has two parts with four hymns each. */
const PATTERNS = [
  { name: "IT WAKES BELOW", line: "HATCH TARGETS", figure: "hatch" },
  { name: "CUT TO THE BONE", line: "LETTERS + CHARMS", figure: "book" },
  { name: "THE WOODS WANT YOU", line: "GREEN SHOTS", figure: "cabin" },
  { name: "BURY HER AGAIN", line: "BOTH RAMPS", figure: "rose" },
  { name: "DANCE WITH ROSE", line: "SPIN THE SPINNER", figure: "rose" },
  { name: "MY OWN HAND", line: "HIT IT 3 TIMES", figure: "hand" },
  { name: "IT RUNS AFTER YOU", line: "BLUE ARROWS", figure: "cabin" },
  { name: "THE OTHER ME", line: "RED SHOTS", figure: "hero" },
] as const satisfies readonly { name: string; line: string; figure: FigureName }[];
const PARTS = [
  { name: "PART ONE", line: "THE FIRST NIGHT" },
  { name: "PART TWO", line: "MY OWN HAND" },
] as const;
/** After two patterns of a part, and after all four of them. */
const SMALL = ["SISTER BELOW", "MOTHER MAW"] as const;
const BIG = ["BURN THE HYMNAL", "DAWN NEVER COMES"] as const;
const LAST = "THE ROTWOOD DEVIL";
const WORD = "BLOODY";
const PARTY = 25;

interface Pattern {
  at: number;
  /** Which part of the pattern we are in. */
  phase: number;
  count: number;
  lit: Spot[];
  /** Value of a jackpot, or what has been gathered. */
  value: number;
  total: number;
  rounds: number;
  /** Targets that have not been touched, and the side that was hit last. */
  fresh: string[];
  side: "" | "L" | "R";
  since: number;
}
interface Several {
  phase: number;
  count: number;
  lit: Spot[];
  value: number;
  superOn: boolean;
  supers: number;
}
interface Wizard extends Several {
  which: "small" | "big" | "last";
  part: number;
  won: boolean;
}
interface State {
  launched: boolean;
  part: number;
  chosen: boolean;
  skill: number;
  sharp: Spot | "";
  hits: number;
  bonusX: number;
  last: Shot | "";
  lastAt: number;
  combo: number;
  leftAt: number;
  // Patterns
  ramps: number;
  need: number;
  ready: boolean;
  pick: number;
  done: number[];
  smallDone: boolean[];
  bigDone: boolean[];
  lastDone: number;
  pattern: Pattern | null;
  wizard: Wizard | null;
  // The hatch and the yarn cellar
  shells: boolean[];
  cellar: {
    goal: "load" | "dig" | "";
    drains: number;
    most: number;
    loaded: boolean;
    out: boolean;
  } | null;
  aim: "" | "ready" | "aim" | "fire";
  fireAt: number;
  pages: number;
  hatches: number[];
  // Multiballs
  shotgun: Several | null;
  barrel: boolean;
  cabin: Several | null;
  locked: number;
  door: boolean;
  hollows: { arrows: Shot[]; lanes: string[]; up: boolean[]; times: number; hits: number };
  haunt: { frenzy: boolean; behind: boolean[]; value: number; count: number } | null;
  crown: number;
  king: { count: number } | null;
  kings: number;
  // Letters, hand, Rose
  blood: number[];
  inOrder: boolean;
  order: boolean;
  mystery: boolean;
  mysteries: number;
  wheel: { at: number; gifts: number[] } | null;
  hand: number;
  midnight: { flips: number; big: boolean; total: number } | null;
  midnights: number;
  bad: boolean;
  pops: number;
  flood: number[];
  floodX: number;
  // Knifes, nerves, the wagon and lost pages
  knifes: number;
  nerves: number;
  mirror: { now: Shot; count: number; value: number } | null;
  wagon: number;
  lost: number;
  run: {
    lane: number;
    branches: { lane: number; far: number }[];
    lives: number;
    got: number;
    left: number;
  } | null;
  saves: boolean;
  extraLit: number;
  extras: string[];
  held: "" | "scoop" | "tube";
  show: { figure: FigureName | "points"; title: string; line: string } | null;
}
type C = Ctx<State>;

// ------------------------------------------------------------------ helpers

const patternOn = (s: State) => s.pattern !== null || s.wizard !== null;
/** Every multiplier that is running now. */
function times(c: C): number {
  const s = c.state;
  return (
    (c.timeLeft("flood") > 0 ? s.floodX : 1) *
    (c.timeLeft("knife") > 0 ? 1 + s.knifes * 0.5 : 1) *
    (s.order ? 1.2 : 1) *
    s.crown
  );
}
const pay = (c: C, points: number) => c.score(Math.round((points * times(c)) / 10) * 10 || 10);
/** In a pattern Rose has a say: good is easier, bad is worth more. */
const mood = (c: C, points: number) => pay(c, points * (c.state.bad ? 1.5 : 1));
const one = <T>(c: C, from: readonly T[]): T => from[Math.floor(c.random() * from.length)] as T;
function some<T>(c: C, from: readonly T[], count: number): T[] {
  const left = [...from];
  const out: T[] = [];
  while (out.length < count && left.length > 0)
    out.push(...left.splice(Math.floor(c.random() * left.length), 1));
  return out;
}
function news(c: C, figure: FigureName | "points", title: string, line: string): void {
  c.state.show = { figure, title, line };
  c.after("show", 2200);
}
function jackpot(c: C, points: number, title: string): number {
  const got = mood(c, points);
  c.say(title, short(got), 1500);
  c.sound("jackpot");
  return got;
}
function superJackpot(c: C, points: number, title: string): number {
  const got = mood(c, points);
  news(c, "points", title, short(got));
  c.sound("super");
  return got;
}
function lightExtra(c: C, why: string): void {
  const s = c.state;
  if (s.extras.includes(why)) return;
  s.extras.push(why);
  s.extraLit++;
  c.say("EXTRA BALL IS LIT", "RIGHT ORBIT", 2200);
  c.sound("wave");
}
const several = (s: State) =>
  s.shotgun !== null ||
  s.cabin !== null ||
  s.haunt !== null ||
  s.wizard !== null ||
  (s.pattern !== null &&
    ((s.pattern.at === 3 && s.pattern.phase === 2) ||
      (s.pattern.at === 5 && s.pattern.phase === 2)));
const fourOf = (part: number) => [0, 1, 2, 3].map((i) => part * 4 + i);
const doneIn = (s: State, part: number) => fourOf(part).filter((x) => s.done.includes(x)).length;
/** The next wizard mode that has been earned, if any. */
function earned(s: State): "" | "small" | "big" | "last" {
  if (s.wizard || s.pattern) return "";
  if (s.bigDone[0] && s.bigDone[1]) return "last";
  const n = doneIn(s, s.part);
  if (n >= 4 && !s.bigDone[s.part]) return "big";
  return n >= 2 && !s.smallDone[s.part] ? "small" : "";
}
const leftToDo = (s: State) => fourOf(s.part).filter((x) => !s.done.includes(x));
const picked = (s: State) => {
  const left = leftToDo(s);
  return left[s.pick % Math.max(1, left.length)];
};

// ------------------------------------------------------------------ the things that move

/** What the hatch is waiting for. */
function hatchFor(s: State): "" | "pattern" | "wizard" | "small" | "shotgun" {
  if (s.cellar || s.aim) return "";
  const p = s.pattern;
  if (p) {
    if (
      (p.at === 0 && (p.phase === 1 || (p.phase === 2 && p.count >= 4))) ||
      (p.at === 2 && p.phase === 1 && p.count > 0) ||
      (p.at === 3 && p.phase === 1) ||
      (p.at === 4 && p.phase === 1 && p.count >= 5) ||
      (p.at === 5 && p.phase === 1) ||
      (p.at === 6 && p.phase === 1 && p.lit.includes("hatch"))
    )
      return "pattern";
  }
  if (s.wizard) return s.wizard.superOn ? "wizard" : "";
  if (earned(s) === "small") return "small";
  return s.shells[0] && s.shells[1] && !s.shotgun && !p ? "shotgun" : "";
}
/** The three targets stand up in the hatch. */
const bankUp = (s: State) =>
  hatchFor(s) === "" &&
  ((s.pattern?.at === 0 && s.pattern.phase === 0) ||
    (s.pattern?.at === 7 && s.pattern.phase === 1) ||
    (s.wizard?.which === "small" && s.wizard.part === 0 && s.wizard.phase === 0) ||
    (s.wizard?.which === "last" && s.wizard.phase === 2));
const underOpen = (s: State) =>
  (s.pattern === null && s.wizard === null && s.ready) ||
  (s.pattern?.at === 6 && s.pattern.phase === 1 && s.pattern.lit.includes("under"));
function settle(c: C): void {
  const s = c.state;
  const hatch = hatchFor(s) !== "";
  c.coil("hatch", hatch ? "enable" : "disable");
  c.coil(`rose.${s.bad ? 1 : 0}`, "enable");
  c.coil("hatchBank", bankUp(s) ? "raise" : "lower");
  c.coil("under", underOpen(s) ? "enable" : "disable");
  c.coil("eli", s.hollows.up[0] ? "raise" : "lower");
  c.coil("june", s.hollows.up[1] ? "raise" : "lower");
  c.coil("cabinDoor", s.door ? "raise" : "lower");
  for (let i = 1; i <= 6; i++) c.coil(`blood${i}`, s.blood.includes(i) ? "lower" : "raise");
}

// ------------------------------------------------------------------ skill shots (R-SKILL)

function launched(c: C): void {
  const s = c.state;
  if (s.aim) return;
  if (s.launched) return;
  s.launched = true;
  if (!s.chosen) s.chosen = true;
  c.cancel("skillMove");
  if (c.held("left")) {
    s.sharp = one(c, ["rampL", "spin", "room", "rampR", "orbitR", "scoop"] as const);
    s.skill = 0;
    c.after("sharp", 8000);
    c.say("SUPER SKILL SHOT", "THE FLASHING ONE", 2500);
  } else c.after("skillOver", 9000);
}
function skillHit(c: C, title: string, points: number): void {
  const s = c.state;
  s.skill = 0;
  s.sharp = "";
  c.cancel("skillOver");
  c.cancel("sharp");
  news(c, "points", title, short(pay(c, points)));
  c.sound("award");
}

// ------------------------------------------------------------------ patterns

function rampForPattern(c: C): void {
  const s = c.state;
  if (patternOn(s) || s.ready) return;
  s.ramps++;
  if (s.ramps < s.need) {
    c.say(`${s.need - s.ramps} MORE RAMPS`, "TO READ THE BOOK", 1500);
    return;
  }
  s.ready = true;
  const big = earned(s) === "big" || earned(s) === "last";
  c.say(big ? "LAST HYMN IS LIT" : "A HYMN IS LIT", "UNDER RIGHT RAMP", 2000);
  c.sound("wave");
}
function startPattern(c: C): void {
  const s = c.state;
  s.ready = false;
  s.ramps = 0;
  const big = earned(s);
  if (big === "big" || big === "last") {
    startWizard(c, big);
    return;
  }
  const at = picked(s);
  if (at === undefined) return;
  const p: Pattern = {
    at,
    phase: 0,
    count: 0,
    lit: [],
    value: M,
    total: 0,
    rounds: 0,
    fresh: [
      "blood1",
      "blood2",
      "blood3",
      "blood4",
      "blood5",
      "blood6",
      "charm1",
      "charm2",
      "charm3",
    ],
    side: "",
    since: 0,
  };
  s.pattern = p;
  if (at === 1) s.blood = [];
  if (at === 2) p.lit = [one(c, HAUNTED)];
  if (at === 3) p.lit = ["rampL", "rampR"];
  if (at === 4) p.value = 500 * K;
  if (at === 6) p.lit = [...BLUE];
  if (at === 7) p.lit = some(c, SHOTS, 5);
  if (at === 5) handUp(c, 300);
  const info = PATTERNS[at] ?? PATTERNS[0];
  news(c, info.figure, info.name, info.line);
  c.after("pattern", (s.bad ? 60_000 : 75_000) + (at === 2 ? 40_000 : 0));
  c.sound("start");
  settle(c);
}
function finish(c: C): void {
  const s = c.state;
  const p = s.pattern;
  if (!p || s.done.includes(p.at)) return;
  s.done.push(p.at);
  s.need = Math.min(4, s.need + 1);
  s.lost++;
  c.sound("wave");
}
function endPattern(c: C): void {
  const s = c.state;
  const p = s.pattern;
  if (!p) return;
  s.pattern = null;
  for (const t of ["pattern", "hide", "roam", "hatchTime"]) c.cancel(t);
  c.coil("hand", "enable");
  const info = PATTERNS[p.at] ?? PATTERNS[0];
  c.say(info.name, p.total > 0 ? short(p.total) : "IS OVER", 1800);
  if (s.done.includes(p.at)) {
    const next = earned(s);
    if (next === "small")
      news(c, s.part === 0 ? "hollow" : "mother", SMALL[s.part] ?? "", "DOWN THE HATCH");
    if (next === "big") news(c, "book", "THE LAST HYMN", "RAMP, THEN UNDER");
  }
  settle(c);
}
/** From now on it counts as finished. */
function frenzy(c: C, ms: number, title: string, line: string): void {
  const p = c.state.pattern;
  if (!p) return;
  finish(c);
  c.after("pattern", ms + (c.state.bad ? 0 : 5000));
  news(c, (PATTERNS[p.at] ?? PATTERNS[0]).figure, title, line);
  c.sound("alarm");
  settle(c);
}
const got = (p: Pattern, points: number) => {
  p.total += points;
  return points;
};
function onPattern(c: C, x: Spot): boolean {
  const s = c.state;
  const p = s.pattern;
  if (!p) return false;
  const lit = p.lit.includes(x);
  if (p.at === 0 && p.phase === 2 && isShot(x) && lit) {
    p.count++;
    got(p, jackpot(c, 1.5 * M, "JACKPOT"));
    p.lit = p.lit.filter((y) => y !== x);
    if (p.lit.length < 3) p.lit = [...SHOTS];
    if (p.count === 4) c.say("SUPER IS LIT", "DOWN THE HATCH", 1500);
    settle(c);
    return true;
  }
  if (p.at === 2 && lit) {
    if (p.phase === 0) {
      p.count++;
      got(p, mood(c, 500 * K));
      if (p.count >= (p.rounds === 0 ? 4 : 1)) scare(c);
      else {
        p.lit = [
          one(
            c,
            HAUNTED.filter((y) => y !== x),
          ),
        ];
        c.say(`${4 - p.count} MORE SHOTS`, "GREEN SHOTS", 1300);
        c.sound("shot");
      }
    } else {
      p.count++;
      p.value += 750 * K;
      c.say("SCREAM", short(p.value), 1200);
      c.sound("combo");
      settle(c);
    }
    return true;
  }
  if (p.at === 3) {
    if (p.phase === 0 && lit) {
      p.lit = p.lit.filter((y) => y !== x);
      if (p.lit.length > 0) {
        p.since = c.time;
        c.say("ONE CHAIN HOLDS", "THE OTHER RAMP", 1500);
        c.sound("shot");
        return true;
      }
      const quick = Math.max(0, 10_000 - (c.time - p.since));
      got(p, jackpot(c, M + quick * 200, "ROSE IS CHAINED"));
      p.phase = 1;
      p.lit = ["hatch"];
      c.say("DIG HER GRAVE", "DOWN THE HATCH", 2000);
      settle(c);
      return true;
    }
    if (p.phase === 2 && isShot(x) && lit) {
      got(p, jackpot(c, p.value, "GRAVE JACKPOT"));
      p.lit = p.lit.filter((y) => y !== x);
      if (p.lit.length < 3) p.lit = [...SHOTS];
      return true;
    }
  }
  if (p.at === 4) {
    if (p.phase === 0 && isShot(x) && x !== "spin") {
      p.value += 100 * K;
      c.say("SHE TURNS FASTER", `${short(p.value)} A TURN`, 1200);
      return false;
    }
    if (p.phase === 1 && p.count < 5 && lit) {
      p.count++;
      got(p, mood(c, M));
      p.lit = p.lit.filter((y) => y !== x);
      if (p.lit.length === 0) p.lit = [...BLUE];
      if (p.count >= 5) p.lit = ["hatch"];
      c.say(p.count >= 5 ? "DOWN THE HATCH" : `${5 - p.count} BLUE SHOTS`, "", 1300);
      c.sound("shot");
      settle(c);
      return true;
    }
    if (p.phase === 3 && lit) {
      got(p, jackpot(c, 2 * M, "LAST DANCE"));
      p.lit = [
        one(
          c,
          SHOTS.filter((y) => y !== x),
        ),
      ];
      c.after("pattern", Math.min(45_000, c.timeLeft("pattern") + 5000));
      return true;
    }
  }
  if (p.at === 5 && p.phase === 2) {
    if (x === "hand" && p.count >= 5) {
      p.count = 0;
      got(p, superJackpot(c, 8 * M, "HAND SUPER"));
      p.lit = [...SHOTS];
      return true;
    }
    if (isShot(x) && lit) {
      p.count++;
      got(p, jackpot(c, 1.5 * M, p.count < 5 ? `FINGER ${p.count} OF 5` : "ALL FIVE FINGERS"));
      p.lit = p.lit.filter((y) => y !== x);
      if (p.lit.length === 0) p.lit = [...SHOTS];
      if (p.count === 5) handUp(c, 100);
      return true;
    }
  }
  if (p.at === 6 && lit) {
    if (p.phase === 0) {
      p.lit = p.lit.filter((y) => y !== x);
      got(p, mood(c, 750 * K));
      c.sound("shot");
      if (p.lit.length > 0) c.say(`${p.lit.length} BLUE ARROWS`, "", 1200);
      else {
        p.phase = 1;
        p.lit = ["hatch", "under", "scoop"];
        news(c, "cabin", "HIDE", "THREE DARK HOLES");
      }
    } else if (p.phase === 1) {
      p.lit = p.lit.filter((y) => y !== x);
      got(p, jackpot(c, 1.5 * M, "HIDDEN"));
      if (p.lit.length === 0) {
        p.phase = 2;
        p.lit = [...SHOTS];
        p.value = 1.5 * M;
        frenzy(c, 30_000, "RUN", "WHITE SHOTS");
      }
    } else {
      got(p, jackpot(c, p.value, "DO NOT LOOK BACK"));
      p.lit = p.lit.filter((y) => y !== x);
      if (p.lit.length === 0) p.lit = [...SHOTS];
    }
    settle(c);
    return true;
  }
  if (p.at === 7 && p.phase === 0 && lit) {
    p.lit = p.lit.filter((y) => y !== x);
    got(p, jackpot(c, M, "HE FALTERS"));
    if (p.lit.length === 0) {
      p.phase = 1;
      p.fresh = [];
      frenzy(c, 45_000, "PUT HIM DOWN", "HATCH, CHARMS");
    }
    return true;
  }
  return false;
}
function scare(c: C): void {
  const p = c.state.pattern;
  if (!p) return;
  p.phase = 1;
  p.count = 0;
  p.value = 0;
  p.lit = [...SHOTS];
  c.after("hide", 20_000);
  news(c, "cabin", "IT IS OUTSIDE", "THEN HIDE: HATCH");
  settle(c);
}
/** Drop targets, buttons and the targets in the hatch. */
function onTarget(c: C, id: string, side: "L" | "R" | "M"): void {
  const s = c.state;
  const p = s.pattern;
  if (!p) return;
  if (p.at === 0 && p.phase === 0 && side === "M") {
    if (id !== `hatch${(p.count % 3) + 1}`) return;
    p.count++;
    got(p, mood(c, 500 * K));
    c.sound("shot");
    if (p.count < 4) c.say(`${4 - p.count} MORE`, "THE LIT TARGET", 1200);
    else {
      p.phase = 1;
      p.lit = ["hatch"];
      c.after("hatchTime", s.bad ? 10_000 : 14_000);
      c.say("THE HATCH IS OPEN", "10 SECONDS", 2000);
      settle(c);
    }
  }
  if (p.at === 1 && side !== "M") {
    p.count++;
    if (p.phase === 0) {
      got(p, mood(c, 250 * K));
      if (p.count >= 5) {
        p.phase = 1;
        s.blood = [];
        frenzy(c, 30_000, "KEEP CUTTING", "LEFT, THEN RIGHT");
      }
      return;
    }
    if (p.fresh.includes(id)) {
      p.fresh = p.fresh.filter((x) => x !== id);
      got(p, jackpot(c, 2 * M, "SUPER CUT"));
    } else got(p, jackpot(c, p.side === side ? 250 * K : M, "CUT"));
    p.side = side;
  }
  if (p.at === 3 && p.phase === 2 && side === "R") {
    p.value += 100 * K;
    c.say("WORTH MORE", short(p.value), 1100);
  }
  if (p.at === 4 && p.phase === 0 && side === "R") {
    p.count += 5;
    got(p, mood(c, p.value));
    c.say("FIVE MORE TURNS", "", 1000);
    dance(c);
  }
  if (p.at === 7 && p.phase === 1) {
    if (side === "M") {
      const dark = ["charm1", "charm2", "charm3"].filter((x) => !p.fresh.includes(x));
      if (dark.length > 0) p.fresh.push(one(c, dark));
      c.say("A CHARM IS LIT", "HIT IT", 1200);
    } else if (side === "R" && p.fresh.includes(id)) {
      p.fresh = p.fresh.filter((x) => x !== id);
      p.count++;
      got(p, jackpot(c, 2 * M + 500 * K * p.count, `CHARM ${p.count}`));
    }
  }
}
function dance(c: C): void {
  const p = c.state.pattern;
  if (p?.at !== 4 || p.phase !== 0 || p.count < 40) return;
  p.phase = 1;
  p.count = 0;
  p.lit = [...BLUE];
  news(c, "rose", "SHE SMILES", "5 BLUE SHOTS");
  settle(c);
}

// ------------------------------------------------------------------ wizard modes

/** R-WIZARDS: two small ones, two big ones and the last one. */
function startWizard(c: C, which: "small" | "big" | "last"): void {
  const s = c.state;
  s.ready = false;
  s.ramps = 0;
  s.wizard = {
    which,
    part: s.part,
    phase: 0,
    count: 0,
    lit: which === "small" && s.part === 0 ? [] : [...SHOTS],
    value: which === "small" ? 1.5 * M : which === "big" ? 2.5 * M : 4 * M,
    superOn: false,
    supers: 0,
    won: false,
  };
  const name = which === "last" ? LAST : ((which === "big" ? BIG : SMALL)[s.part] ?? "");
  const figure =
    which === "last" ? "book" : which === "big" ? "hero" : s.part === 0 ? "hollow" : "mother";
  news(
    c,
    figure,
    name.length > 16 ? "THE LAST HYMN" : name,
    which === "small" ? "MULTIBALL" : "EVERY SHOT",
  );
  c.say(name, "", 2500);
  c.addBalls(which === "small" ? 2 : 3);
  c.ballSave(which === "small" ? 15_000 : 30_000);
  if (which === "small" && s.part === 0) c.after("wizard", 40_000);
  c.sound("multiball");
  settle(c);
}
function onWizard(c: C, x: Spot): boolean {
  const s = c.state;
  const w = s.wizard;
  if (!w) return false;
  if (!w.lit.includes(x)) return false;
  if (w.which === "small") {
    jackpot(c, w.value, w.part === 0 ? "SISTER JACKPOT" : "MOTHER JACKPOT");
    w.count++;
    if (w.part === 0 && w.phase === 2)
      w.lit = [
        one(
          c,
          SHOTS.filter((y) => y !== x),
        ),
      ];
    else {
      w.lit = w.lit.filter((y) => y !== x);
      if (w.lit.length < 2) w.lit = [...SHOTS];
    }
    if (w.count >= 5 && !w.superOn) {
      w.superOn = true;
      w.count = 0;
      if (w.part === 1) c.after("swallow", 10_000);
      c.say(w.part === 0 ? "SUPER IS LIT" : "SHE OPENS WIDE", "DOWN THE HATCH", 2000);
    }
    settle(c);
    return true;
  }
  // The big ones: every shot once, then something of their own, then the hatch.
  jackpot(c, w.value, w.which === "last" ? "THE DEVIL BLEEDS" : "A PAGE BURNS");
  w.lit = w.lit.filter((y) => y !== x);
  if (w.lit.length === 0) nextStage(c);
  settle(c);
  return true;
}
function nextStage(c: C): void {
  const s = c.state;
  const w = s.wizard;
  if (!w || w.which === "small") return;
  w.phase++;
  w.count = 0;
  const book = w.which === "big" && w.part === 0;
  const last = w.which === "last" ? 3 : 1;
  if (w.phase > last) {
    w.superOn = true;
    w.lit = [];
    c.say("NOW FINISH IT", "DOWN THE HATCH", 2500);
    c.sound("alarm");
  } else if (w.which === "last" && w.phase === 1) {
    s.hollows.up = [true, true];
    news(c, "hollow", "THEY ALL COME", "HIT 6 OF THEM");
  } else if (w.which === "last" && w.phase === 2) {
    s.hollows.up = [false, false];
    news(c, "hatch", "THE HATCH", "HIT IT 6 TIMES");
  } else if (w.which === "last") {
    w.lit = [...SHOTS];
    news(c, "book", "ONCE MORE", "EVERY SHOT");
  } else if (book) news(c, "book", "HIT THE BOOK", "FIVE TIMES");
  else news(c, "hero", "SPIN THE CLOCK", "60 TURNS");
}
/** The part of a wizard mode that is not a lane or a ramp. */
function stage(c: C, kind: "book" | "spin" | "hollow" | "hatch"): void {
  const s = c.state;
  const w = s.wizard;
  if (!w) return;
  if (w.which === "small") {
    if (kind === "hatch" && w.part === 0 && w.phase === 0) {
      w.count++;
      jackpot(c, 500 * K + 50 * K * w.count, `HIT ${w.count}`);
    }
    return;
  }
  const want =
    w.which === "last"
      ? w.phase === 1
        ? "hollow"
        : w.phase === 2
          ? "hatch"
          : ""
      : w.phase === 1
        ? w.part === 0
          ? "book"
          : "spin"
        : "";
  if (kind !== want) return;
  w.count++;
  if (kind === "spin") pay(c, 50 * K);
  else jackpot(c, w.value, kind === "book" ? `PAGE ${w.count} OF 5` : `${w.count} OF 6`);
  if (w.count >= (kind === "book" ? 5 : kind === "spin" ? 60 : 6)) nextStage(c);
  settle(c);
}
function wizardSuper(c: C): void {
  const s = c.state;
  const w = s.wizard;
  if (!w) return;
  w.superOn = false;
  w.supers++;
  w.won = true;
  if (w.which === "small") {
    s.smallDone[w.part] = true;
    // The quicker down her throat, the better.
    const quick = w.part === 1 ? c.timeLeft("swallow") * 600 : 0;
    superJackpot(c, 10 * M + quick, w.part === 0 ? "SISTER IS FREE" : "MOTHER IS DEAD");
    c.cancel("swallow");
    return;
  }
  if (w.which === "big") {
    s.bigDone[w.part] = true;
    superJackpot(c, 30 * M, BIG[w.part]?.slice(0, 16) ?? "");
    lightExtra(c, `big${w.part}`);
  } else {
    s.lastDone++;
    superJackpot(c, 100 * M, LAST);
    s.done = [];
    s.smallDone = [false, false];
    s.bigDone = [false, false];
    s.need = 1;
  }
  endWizard(c);
  s.part = 1 - s.part;
  news(c, "book", PARTS[s.part]?.name ?? "", "OF THE BOOK");
}
function endWizard(c: C): void {
  const s = c.state;
  const w = s.wizard;
  if (!w) return;
  s.wizard = null;
  s.hollows.up = [false, false];
  for (const t of ["wizard", "swallow", "sister"]) c.cancel(t);
  // Not finished: it can be tried again.
  if (!w.won && w.which !== "small") c.say("NOT THIS TIME", "RAMP TO TRY AGAIN", 2000);
  settle(c);
}

// ------------------------------------------------------------------ hatch and cellar

function hatch(c: C): void {
  const s = c.state;
  const why = hatchFor(s);
  const p = s.pattern;
  let goal: "load" | "dig" | "" = "";
  c.sound("lock");
  if (why === "wizard") wizardSuper(c);
  else if (why === "small") startWizard(c, "small");
  else if (why === "shotgun") goal = "load";
  else if (why === "pattern" && p) {
    if (p.at === 0 && p.phase === 1) {
      p.phase = 2;
      p.count = 0;
      p.lit = [...SHOTS];
      c.cancel("hatchTime");
      frenzy(c, 30_000, "IT WAKES BELOW", "RED JACKPOTS");
    } else if (p.at === 0) {
      p.count = 0;
      got(p, superJackpot(c, 6 * M, "SUPER JACKPOT"));
      c.after("pattern", 30_000);
    } else if (p.at === 2) {
      c.cancel("hide");
      got(p, superJackpot(c, p.value * (1 + p.rounds * 0.5), "IT WENT PAST"));
      p.rounds++;
      if (p.rounds >= 4) {
        finish(c);
        c.after("patternEnd", 100);
      } else {
        p.phase = 0;
        p.count = 0;
        p.lit = [one(c, HAUNTED)];
      }
    } else if (p.at === 3) goal = "dig";
    else if (p.at === 4) {
      p.phase = 2;
      p.lit = [];
      s.hollows.up = [true, true];
      news(c, "hollow", "HER FRIENDS", "HIT THEM BOTH");
    } else if (p.at === 5) handBalls(c);
    else if (p.at === 6) onPattern(c, "hatch");
  }
  s.cellar = {
    goal,
    drains: 0,
    most: goal ? 3 : 1,
    loaded: false,
    out: false,
  };
  if (goal) {
    c.after("cellar", 15_000);
    c.say(
      goal === "load" ? "LOAD THE SHOTGUN" : "DIG!",
      goal === "load" ? "TARGET, STAIRS" : "THE STAIRS LOOP",
      2500,
    );
  }
  c.after("hatchOut", goal ? 700 : 1300);
  settle(c);
  cellarDoor(c);
}
/** The last try: whoever comes up without loading has dropped a shell on the stairs. */
function lostShells(c: C): void {
  const cel = c.state.cellar;
  if (cel?.goal === "load" && !c.state.barrel) c.state.shells = [false, true];
}
/** Which way out a ball that falls to the bottom of the cellar takes. */
function cellarDoor(c: C): void {
  const cel = c.state.cellar;
  const up = !cel || cel.out || cel.drains >= cel.most - 1;
  c.coil("cellarUp", up ? "enable" : "disable");
  c.coil("cellarDrain", up ? "disable" : "enable");
}
function stairs(c: C): void {
  const s = c.state;
  const cel = s.cellar;
  pay(c, 100 * K);
  if (!cel || cel.out) return;
  if (cel.goal === "dig") {
    cel.out = true;
    const p = s.pattern;
    if (p?.at === 3) {
      p.phase = 2;
      p.lit = [...SHOTS];
      p.value = 1.5 * M;
      c.cancel("pattern");
      news(c, "rose", "SHE IS BACK", "2-BALL FRENZY");
      c.addBalls(1);
      c.ballSave(15_000);
      c.sound("multiball");
    }
  } else if (cel.goal === "load" && cel.loaded) {
    cel.out = true;
    s.barrel = true;
    c.say("LOADED", "BOTH BARRELS", 1800);
    c.sound("award");
  } else c.say("STAIRS", short(pay(c, 500 * K)), 1000);
  if (cel.out) c.cancel("cellar");
  cellarDoor(c);
}
/** R-BLOWER: a ball in each tube. */
function tube(c: C): void {
  const s = c.state;
  s.cellar = null;
  c.cancel("cellar");
  cellarDoor(c);
  if (!s.barrel) {
    c.after("tubeOut", 350);
    settle(c);
    return;
  }
  s.barrel = false;
  s.held = "tube";
  s.aim = "ready";
  c.after("aim", 900);
  c.say("READY", "", 900);
  c.sound("alarm");
  settle(c);
}
function fire(c: C, bonus: number): void {
  const s = c.state;
  s.aim = "";
  s.held = "";
  s.shells = [false, false];
  c.cancel("aim");
  c.coil("tubeL", "fire");
  c.addBalls(1);
  c.ballSave(15_000);
  s.shotgun = { phase: 0, count: 0, lit: [...SHOTS], value: 1.5 * M, superOn: false, supers: 0 };
  if (bonus > 0) news(c, "points", "DEAD ON", short(pay(c, bonus)));
  else news(c, "shell", "DOUBLE BARREL", "MULTIBALL");
  c.sound("multiball");
  settle(c);
}
function onShotgun(c: C, x: Spot): boolean {
  const b = c.state.shotgun;
  if (!b?.lit.includes(x)) return false;
  b.count++;
  jackpot(c, b.value, "BUCKSHOT JACKPOT");
  b.lit = b.lit.filter((y) => y !== x);
  if (b.lit.length === 0) b.lit = [...SHOTS];
  if (b.count === 5 && b.phase === 0) {
    b.phase = 1;
    b.value = 2.5 * M;
    b.lit = [...SHOTS];
    c.addBalls(1);
    news(c, "shell", "RELOAD", "ONE MORE BALL");
  }
  return true;
}
function shell(c: C, i: 0 | 1): void {
  const s = c.state;
  pay(c, 50 * K);
  c.sound("target");
  if (s.shells[i]) return;
  s.shells[i] = true;
  const both = s.shells[0] && s.shells[1];
  if (s.shotgun) {
    if (both) c.say("BOTH BARRELS", "ACTION BUTTON", 1600);
  } else c.say(both ? "TO THE CELLAR" : "ONE SHELL", both ? "THE HATCH IS OPEN" : "ONE MORE", 1700);
  settle(c);
}

// ------------------------------------------------------------------ cabin (R-CABIN)

function cabin(c: C): void {
  const s = c.state;
  const m = s.cabin;
  shot(c, "cabin");
  if (m) {
    if (m.superOn) {
      m.superOn = false;
      m.supers++;
      m.count = 0;
      m.lit = [...SHOTS];
      superJackpot(c, 6 * M + 2 * M * m.supers, "CABIN SUPER");
    }
    c.after("cabinOut", 700);
    return;
  }
  if (several(s) || c.ballsInPlay > 1) {
    c.after("cabinOut", 600);
    return;
  }
  s.locked++;
  s.door = true;
  if (s.locked < 3) {
    c.lockBall("cabin");
    c.say(`BALL ${s.locked} OF 3`, "ON THE PORCH", 2000);
    c.sound("lock");
    c.ballSave(8000);
    settle(c);
    return;
  }
  s.locked = 0;
  s.door = false;
  s.cabin = { phase: 0, count: 0, lit: [...SHOTS], value: 1.5 * M, superOn: false, supers: 0 };
  news(c, "cabin", "NO ONE LEAVES", "MULTIBALL");
  c.sound("multiball");
  c.after("porch", 1500);
  c.after("cabinOut", 900);
  c.ballSave(20_000);
  settle(c);
}
function onCabin(c: C, x: Spot): boolean {
  const m = c.state.cabin;
  if (!m?.lit.includes(x)) return false;
  jackpot(c, m.value, "CABIN JACKPOT");
  m.count++;
  m.lit = m.lit.filter((y) => y !== x);
  if (m.lit.length === 0) m.lit = [...SHOTS];
  if (m.count >= 2 && !m.superOn) {
    m.superOn = true;
    c.say("SUPER IS LIT", "THE CABIN", 1700);
  }
  return true;
}

// ------------------------------------------------------------------ hollows (R-KNOTS)

function hollowsReady(c: C): void {
  const s = c.state;
  const k = s.hollows;
  if (k.up[0] || k.up[1] || s.haunt || s.wizard) return;
  if (k.arrows.length < 4 || !k.lanes.includes("L") || !k.lanes.includes("R")) return;
  k.up = [true, true];
  news(c, "hollow", "TWO HOLLOWS", "HIT THEM BOTH");
  c.sound("alarm");
  settle(c);
}
function hollow(c: C, i: 0 | 1): void {
  const s = c.state;
  const k = s.hollows;
  if (!k.up[i]) return;
  k.up[i] = false;
  k.hits++;
  pay(c, 250 * K);
  c.sound("saucerHit");
  if (s.wizard) {
    stage(c, "hollow");
    if (s.wizard?.which === "last" && s.wizard.phase === 1) c.after("hollowsUp", 1200);
    return;
  }
  const p = s.pattern;
  if (p?.at === 4 && p.phase === 2) {
    got(p, jackpot(c, M, "SHE LAUGHS"));
    if (!k.up[0] && !k.up[1]) {
      p.phase = 3;
      p.lit = [one(c, SHOTS)];
      frenzy(c, 30_000, "LAST DANCE", "FOLLOW THE LIGHT");
    }
    settle(c);
    return;
  }
  if (s.haunt) {
    s.haunt.behind[i] = true;
    c.say("JACKPOT BEHIND", i === 0 ? "LEFT RAMP" : "RIGHT RAMP", 1500);
  } else if (!k.up[0] && !k.up[1]) {
    k.arrows = [];
    k.lanes = [];
    k.times++;
    s.haunt = { frenzy: k.times % 2 === 0, behind: [true, true], value: 1.5 * M, count: 0 };
    c.addBalls(1);
    c.ballSave(12_000);
    news(c, "hollow", s.haunt.frenzy ? "HOLLOW FRENZY" : "DOUBLE HOLLOW", "MULTIBALL");
    c.sound("multiball");
  } else c.say("ONE MORE HOLLOW", "", 1200);
  if (k.hits >= PARTY && !s.king && !patternOn(s)) king(c);
  settle(c);
}
function onHaunt(c: C, x: Spot): boolean {
  const t = c.state.haunt;
  if (!t) return false;
  const i = x === "rampL" ? 0 : x === "rampR" ? 1 : -1;
  if (i >= 0 && t.behind[i]) {
    t.count++;
    jackpot(c, t.value + 250 * K * t.count, "HOLLOW JACKPOT");
    t.behind[i] = false;
    c.after(`hollowUp${i}`, 1500);
    return true;
  }
  if (t.frenzy && isShot(x)) {
    jackpot(c, 500 * K, "FRENZY");
    return true;
  }
  return false;
}
/** R-CROWN: after 25 hollows, 45 seconds that make every point of the game worth more. */
function king(c: C): void {
  const s = c.state;
  s.hollows.hits = 0;
  s.king = { count: 0 };
  c.after("king", 45_000);
  news(c, "hero", "LAST ONE ALIVE", "10 SHOTS IN 45 S");
  c.sound("start");
}

// ------------------------------------------------------------------ letters, mystery, hand, Rose

function blood(c: C, i: number): void {
  const s = c.state;
  pay(c, 25 * K);
  c.sound("target");
  if (s.blood.includes(i)) return;
  if (s.skill > 0) {
    if (s.skill === i) skillHit(c, "SKILL SHOT", 1.5 * M);
    s.skill = 0;
  }
  if (s.blood.length === 0) s.inOrder = true;
  s.blood.push(i);
  if (s.blood.length !== i) s.inOrder = false;
  onTarget(c, `blood${i}`, "L");
  if (s.blood.length < 6) {
    if (!patternOn(s))
      c.say(WORD.slice(0, i - 1) + WORD.charAt(i - 1), `${6 - s.blood.length} TO GO`, 900);
    return;
  }
  s.mystery = true;
  pay(c, 500 * K);
  if (s.inOrder && !s.order) {
    s.order = true;
    news(c, "points", "IN ORDER", "+20%");
  } else c.say("MYSTERY IS LIT", "RIGHT ORBIT", 1700);
  c.sound("wave");
  c.after("bloodUp", 900);
}
const GIFTS = [
  ["1 MILLION", (c: C) => pay(c, M)],
  ["3 MILLION", (c: C) => pay(c, 3 * M)],
  ["5 MILLION", (c: C) => pay(c, 5 * M)],
  [
    "HOLLOW ARROWS",
    (c: C) => {
      c.state.hollows.arrows = [...HAUNTED];
      c.state.hollows.lanes = ["L", "R"];
      hollowsReady(c);
    },
  ],
  ["OUTLANES SAVED", (c: C) => (c.state.saves = true)],
  [
    "ROSE WAKES",
    (c: C) => {
      c.state.bad = true;
      pay(c, 2 * M);
    },
  ],
  ["10 SAFE SECONDS", (c: C) => c.ballSave(10_000)],
] as const satisfies readonly (readonly [string, (c: C) => unknown])[];
function mystery(c: C): void {
  const s = c.state;
  s.mystery = false;
  s.mysteries++;
  s.wheel = { at: 0, gifts: some(c, [0, 1, 2, 3, 4, 5, 6], 4) };
  c.after("wheel", 300);
  c.after("wheelStop", 5000);
  c.sound("alarm");
}
function stopWheel(c: C): void {
  const s = c.state;
  const w = s.wheel;
  if (!w) return;
  s.wheel = null;
  c.cancel("wheel");
  c.cancel("wheelStop");
  const gift = GIFTS[w.gifts[w.at] ?? 0] ?? GIFTS[0];
  gift[1](c);
  news(c, "book", "MYSTERY", gift[0]);
  c.sound("award");
  settle(c);
}
function handUp(c: C, ms: number): void {
  c.after("handUp", ms);
}
/** R-MITTEN: it climbs along the wall, and ducks when it is hit. */
function hand(c: C): void {
  const s = c.state;
  pay(c, 100 * K);
  c.sound("knocker");
  handUp(c, 1500);
  if (s.midnight) {
    const m = s.midnight;
    if (m.big) {
      m.big = false;
      m.total += superJackpot(c, 4 * 2 * M, "4X SUPER MITTEN");
      return;
    }
    m.flips++;
    m.total += jackpot(c, 2 * M, `HAND ${m.flips}`);
    if (m.flips % 6 === 0) m.big = true;
    return;
  }
  const p = s.pattern;
  if (p?.at === 5) {
    if (p.phase === 0) {
      p.count++;
      got(p, jackpot(c, M, `CAUGHT ${p.count} OF 3`));
      if (p.count >= 3) {
        p.phase = 1;
        p.lit = ["hatch"];
        c.say("SHUT IT IN", "DOWN THE HATCH", 2000);
        settle(c);
      }
    } else onPattern(c, "hand");
    return;
  }
  s.hand++;
  const n = s.hand;
  if (n === 5 || (n > 7 && n % 10 === 5)) {
    c.after("superPops", 30_000);
    news(c, "hand", "SUPER BUMPERS", "30 SECONDS");
    c.sound("award");
  } else if (n === 7) lightExtra(c, "hand");
  else if (n % 10 === 2 && n > 7 && !patternOn(s) && !several(s)) {
    s.midnight = { flips: 0, big: false, total: 0 };
    s.midnights++;
    c.after("midnight", 45_000);
    news(c, "hand", "MIDNIGHT HAND", "45 SECONDS");
    c.sound("start");
  } else c.say(`HAND ${n}`, n < 7 ? "AN AWARD AT 5, 7" : "", 1200);
}
function handBalls(c: C): void {
  const p = c.state.pattern;
  if (!p) return;
  p.phase = 2;
  p.count = 0;
  p.lit = [...SHOTS];
  finish(c);
  c.cancel("pattern");
  news(c, "hand", "IT GOT AWAY", "FIVE FINGERS");
  c.addBalls(1);
  c.ballSave(15_000);
  c.sound("multiball");
}
/** R-DOLLY: the scoop turns her head. */
function rose(c: C): void {
  const s = c.state;
  s.bad = !s.bad;
  pay(c, 200 * K);
  if (s.bad) {
    // She always has a trick up her sleeve.
    if (c.random() < 0.5 && s.blood.length > 0 && s.pattern?.at !== 1) {
      s.blood = [];
      news(c, "rose", "ROSE WAKES", "LICKS THE BLOOD");
    } else {
      c.after("fakeSave", 8000);
      news(c, "rose", "ROSE WAKES", "1.5X IN PATTERNS");
    }
  } else news(c, "rose", "ROSE SLEEPS", "MORE TIME");
  c.sound("lane");
  settle(c);
}
function pop(c: C): void {
  const s = c.state;
  s.pops++;
  const big = c.timeLeft("superPops") > 0;
  pay(c, (big ? 150 : 15) * K * (s.bad ? 2 : 1));
  c.sound("target");
  // Awards come in a fixed order; a bad Rose takes one back instead.
  if (s.pops % 20 !== 0) return;
  if (s.bad) {
    s.bonusX = Math.max(1, s.bonusX - 1);
    c.say("ROSE TAKES 1X", "TURN HER HEAD", 1500);
    return;
  }
  const n = (s.pops / 20) % 3;
  if (n === 1) s.bonusX = Math.min(10, s.bonusX + 1);
  else if (n === 2) s.knifes = Math.min(6, s.knifes + 1);
  else pay(c, M);
  c.say("BUMPER AWARD", n === 1 ? "BONUS +1X" : n === 2 ? "A KNIFE" : "1 MILLION", 1400);
}
/** R-FLOOD: the three targets by the bumpers multiply everything. */
function flood(c: C, i: number): void {
  const s = c.state;
  pay(c, 50 * K);
  c.sound("target");
  if (!s.flood.includes(i)) s.flood.push(i);
  if (s.flood.length < 3) return;
  s.flood = [];
  s.floodX = c.timeLeft("flood") > 0 ? Math.min(4, s.floodX + 1) : 2;
  c.after("flood", 30_000);
  news(c, "points", "BLOOD TIDE", `${s.floodX}X SCORES`);
  c.sound("wave");
}

// ------------------------------------------------------------------ nerves, wagon, lost pages

const MIRRORED: Record<Shot, Shot> = {
  orbitL: "orbitR",
  orbitR: "orbitL",
  rampL: "rampR",
  rampR: "rampL",
  spin: "cabin",
  cabin: "spin",
  room: "room",
};
/** R-MIRROR: the lamp shows the shot on the other side. */
function mirror(c: C): void {
  const s = c.state;
  s.nerves = 0;
  s.mirror = { now: "rampR", count: 0, value: M };
  c.after("mirror", 40_000);
  c.ballSave(15_000);
  news(c, "rose", "BROKEN MIRROR", "ALL IS REVERSED");
  c.sound("start");
}
function onMirror(c: C, x: Spot): boolean {
  const m = c.state.mirror;
  if (!m || x !== m.now) return false;
  m.count++;
  jackpot(c, m.value, "RIGHT IS LEFT");
  m.value += 500 * K;
  m.now = one(
    c,
    SHOTS.filter((y) => y !== x),
  );
  return true;
}
/** R-RUN: a lost page starts a small game on the display. */
function startRun(c: C): void {
  const s = c.state;
  s.lost = 0;
  s.held = "scoop";
  s.run = { lane: 1, branches: [], lives: 3, got: 0, left: 20 };
  c.flippers(false);
  c.after("runTick", 60);
  c.sound("start");
}
function runTick(c: C): void {
  const s = c.state;
  const r = s.run;
  if (!r) return;
  for (const m of r.branches) m.far -= 2.2 + r.got * 0.08;
  const past = r.branches.filter((m) => m.far <= 0);
  r.branches = r.branches.filter((m) => m.far > 0);
  for (const m of past) {
    if (m.lane === r.lane) {
      r.lives--;
      c.sound("saucerHit");
    } else {
      r.got++;
      pay(c, 150 * K);
      c.sound("lane");
    }
  }
  const back = r.branches.at(-1)?.far ?? 0;
  if (r.left > 0 && back < 62) {
    r.left--;
    // Two in a row leave one way through.
    const free = Math.floor(c.random() * 3);
    const lanes = [0, 1, 2].filter((x) => x !== free);
    if (r.left % 3 !== 0) lanes.pop();
    for (const lane of lanes) r.branches.push({ lane, far: 100 });
  }
  if (r.lives <= 0 || (r.left === 0 && r.branches.length === 0)) {
    const all = r.lives > 0;
    s.run = null;
    s.held = "";
    c.flippers(true);
    news(c, "shell", all ? "OUT OF THE WOODS" : "THE WOODS WIN", short(pay(c, all ? 5 * M : M)));
    c.sound(all ? "super" : "award");
    c.after("scoopOut", 900);
    return;
  }
  c.after("runTick", 60);
}

// ------------------------------------------------------------------ shots

function shot(c: C, x: Spot): void {
  const s = c.state;
  s.hits++;
  if (s.sharp !== "" && s.sharp === x) skillHit(c, "SUPER SKILL SHOT", 3 * M);
  pay(c, 50 * K);
  if (isShot(x)) {
    const quick = s.last !== "" && s.last !== x && c.time - s.lastAt < 5000;
    s.combo = quick ? Math.min(8, s.combo + 1) : 0;
    s.last = x;
    s.lastAt = c.time;
    if (s.combo > 0) {
      const g = pay(c, 200 * K * s.combo);
      c.say(`${s.combo + 1}-WAY COMBO`, short(g), 1000);
      c.sound("combo");
    } else c.sound("shot");
    if ((HAUNTED as readonly Spot[]).includes(x) && !s.hollows.arrows.includes(x) && !s.haunt) {
      s.hollows.arrows.push(x);
      hollowsReady(c);
    }
    if (s.king) {
      s.king.count++;
      jackpot(c, M + 250 * K * s.king.count, `SHOT ${s.king.count} OF 10`);
      if (s.king.count >= 10) {
        s.king = null;
        s.kings++;
        s.crown = Math.round((s.crown + 0.25) * 100) / 100;
        c.cancel("king");
        news(c, "hero", "STILL ALIVE", `ALL SCORES ${s.crown}X`);
        c.sound("super");
      }
    }
  }
  // Everything that runs sees the shot, because the modes can be stacked.
  onPattern(c, x);
  onWizard(c, x);
  onShotgun(c, x);
  onCabin(c, x);
  onHaunt(c, x);
  onMirror(c, x);
  settle(c);
}
function knife(c: C, side: "knifeL" | "knifeR"): void {
  const s = c.state;
  if (c.timeLeft(side) <= 0) return;
  c.cancel(side);
  s.knifes = Math.min(6, s.knifes + 1);
  s.bonusX = Math.min(10, s.bonusX + 1);
  c.say(`${s.knifes} KNIVES`, "ACTION: MULTIPLY", 1600);
  c.sound("award");
}

// ------------------------------------------------------------------ switches

const on: Record<string, (c: C) => void> = {
  launched,
  "switch:shooterLane": (c) => {
    const s = c.state;
    if (s.launched || s.aim) return;
    s.skill = 1 + Math.floor(c.random() * 6);
    c.after("skillMove", 800);
  },
  "timer:skillMove": (c) => {
    const s = c.state;
    if (s.launched || s.skill === 0) return;
    s.skill = (s.skill % 6) + 1;
    c.after("skillMove", 800);
  },
  "timer:skillOver": (c) => {
    c.state.skill = 0;
  },
  "timer:sharp": (c) => {
    c.state.sharp = "";
  },
  "timer:show": (c) => {
    c.state.show = null;
  },
  "input:left": (c) => button(c, -1),
  "input:right": (c) => button(c, 1),
  "input:launch": (c) => action(c),
  // Lanes
  "switch:orbitL": (c) => {
    const s = c.state;
    if (c.timeLeft("fromRight") > 0) return;
    c.after("fromLeft", 3500);
    s.leftAt = c.time;
    knife(c, "knifeL");
    shot(c, "orbitL");
  },
  "switch:orbitR": (c) => {
    const s = c.state;
    if (c.timeLeft("fromLeft") > 0) return;
    c.after("fromRight", 3500);
    knife(c, "knifeR");
    shot(c, "orbitR");
    if (s.extraLit > 0) {
      s.extraLit--;
      c.extraBall();
      news(c, "hero", "EXTRA BALL", "NOT DEAD YET");
      c.sound("super");
    } else if (s.mystery && !s.wheel) mystery(c);
  },
  "switch:rampLMade": (c) => {
    const s = c.state;
    s.wagon++;
    if (s.wagon === 88) {
      superJackpot(c, 88 * M, "MILE 88");
      lightExtra(c, "wagon");
    }
    rampForPattern(c);
    shot(c, "rampL");
  },
  "switch:rampRMade": (c) => {
    // The hand stops to look at whatever goes by up there.
    c.coil("hand", "disable");
    c.after("handGo", 10_000);
    rampForPattern(c);
    shot(c, "rampR");
    settle(c);
  },
  "switch:rampLEnter": (c) => c.sound("lane"),
  "switch:rampREnter": (c) => c.sound("lane"),
  "switch:underRamp": (c) => {
    const s = c.state;
    c.sound("lock");
    c.after("underOut", 1300);
    if (s.pattern?.at === 6 && s.pattern.phase === 1) onPattern(c, "under");
    else if (!patternOn(s) && s.ready) {
      startPattern(c);
      c.after("underOut", 2300);
    }
    settle(c);
  },
  "switch:spinner": (c) => {
    const s = c.state;
    const p = s.pattern;
    pay(c, 5 * K);
    c.sound("lane");
    if (p?.at === 4 && p.phase === 0) {
      p.count++;
      got(p, mood(c, p.value / 10));
      dance(c);
    }
    stage(c, "spin");
    if (c.timeLeft("spinSame") > 0) return;
    c.after("spinSame", 2500);
    shot(c, "spin");
  },
  "switch:book": (c) => {
    const s = c.state;
    c.sound("target");
    pay(c, 50 * K);
    stage(c, "book");
    if (patternOn(s)) return;
    // The page turns: another pattern.
    if (leftToDo(s).length > 1 && !earned(s)) {
      s.pick++;
      c.say(PATTERNS[picked(s) ?? 0]?.name ?? "", "IS NEXT", 1600);
    }
    if (s.mirror || several(s)) return;
    s.nerves++;
    if (s.nerves >= 3) c.say("YOU HEAR LAUGHTER", "THE BACK ROOM", 1500);
  },
  "switch:room": (c) => {
    const s = c.state;
    shot(c, "room");
    if (s.nerves >= 3 && !patternOn(s) && !several(s)) {
      mirror(c);
      c.after("roomOut", 1800);
    } else c.after("roomOut", 600);
  },
  "switch:cabinDoor": (c) => {
    const s = c.state;
    s.door = false;
    pay(c, 250 * K);
    c.say("THE DOOR GIVES", "THE DOOR IS OPEN", 1500);
    c.sound("knocker");
    shot(c, "cabin");
  },
  "switch:cabin": cabin,
  "switch:scoop": (c) => {
    const s = c.state;
    c.sound("lock");
    if (s.pattern?.at === 6) onPattern(c, "scoop");
    shot(c, "scoop");
    rose(c);
    if (s.lost >= 2 && !patternOn(s) && !several(s) && c.ballsInPlay === 1) startRun(c);
    else c.after("scoopOut", 900);
  },
  "switch:cup": (c) => c.after("cupOut", 450),
  "switch:hatch": hatch,
  // Targets
  "switch:shellA": (c) => shell(c, 0),
  "switch:shellB": (c) => shell(c, 1),
  "switch:eli": (c) => hollow(c, 0),
  "switch:june": (c) => hollow(c, 1),
  "switch:hand": hand,
  "switch:popA": pop,
  "switch:popB": pop,
  "switch:popC": pop,
  "switch:slingL": (c) => {
    pay(c, 5 * K);
    c.sound("lane");
  },
  // Lanes at the bottom
  "switch:inA": (c) => inlane(c, "L"),
  "switch:inB": (c) => inlane(c, "L"),
  "switch:inR": (c) => inlane(c, "R"),
  "switch:outL": outlane,
  "switch:outR": outlane,
  // Cellar
  "switch:load": (c) => {
    const cel = c.state.cellar;
    pay(c, 200 * K);
    c.sound("target");
    if (cel?.goal === "load" && !cel.loaded) {
      cel.loaded = true;
      c.say("SHELLS ARE IN", "NOW THE STAIRS", 1500);
    }
  },
  "switch:page": (c) => {
    const s = c.state;
    s.pages++;
    c.sound("target");
    if (s.pages % 7 === 0) {
      news(c, "points", "SEVEN PAGES", short(pay(c, 5 * M)));
      s.lost++;
    } else c.say(`PAGE ${s.pages % 7} OF 7`, short(pay(c, 300 * K)), 1000);
  },
  "switch:stairs": stairs,
  "switch:cLoop": (c) => {
    if (c.state.cellar?.goal === "dig") stairs(c);
    else pay(c, 50 * K);
  },
  "switch:cellarDrain": (c) => {
    const cel = c.state.cellar;
    if (cel) cel.drains++;
    if (cel && cel.drains >= cel.most - 1) lostShells(c);
    cellarDoor(c);
    c.after("drainOut", 350);
  },
  "switch:cellarUp": (c) => c.after("upOut", 300),
  "switch:tubeL": tube,
  // Timers of holes
  "timer:hatchOut": (c) => c.coil("hatch", "fire"),
  "timer:drainOut": (c) => c.coil("cellarDrain", "fire"),
  "timer:upOut": (c) => c.coil("cellarUp", "fire"),
  "timer:tubeOut": (c) => c.coil("tubeL", "fire"),
  "timer:underOut": (c) => c.coil("underRamp", "fire"),
  "timer:roomOut": (c) => c.coil("room", "fire"),
  "timer:cabinOut": (c) => c.coil("cabin", "fire"),
  "timer:scoopOut": (c) => c.coil("scoop", "fire"),
  "timer:cupOut": (c) => c.coil("cup", "fire"),
  "timer:porch": (c) => c.releaseBalls("cabin", 2),
  "timer:cellar": (c) => {
    const cel = c.state.cellar;
    if (!cel) return;
    cel.out = true;
    lostShells(c);
    c.say("TOO SLOW", "UP AGAIN", 1200);
    cellarDoor(c);
  },
  "timer:aim": (c) => {
    const s = c.state;
    if (s.aim === "ready") {
      s.aim = "aim";
      c.say("AIM", "", 1600);
      c.after("aim", 600 + Math.floor(c.random() * 900));
    } else if (s.aim === "aim") {
      s.aim = "fire";
      s.fireAt = c.time;
      c.say("FIRE!", "PRESS NOW", 1300);
      c.sound("alarm");
      c.after("aim", 1300);
    } else if (s.aim === "fire") fire(c, 0);
  },
  // Timers of modes
  "timer:pattern": endPattern,
  "timer:patternEnd": endPattern,
  "timer:hatchTime": (c) => {
    const p = c.state.pattern;
    if (p?.at !== 0 || p.phase !== 1) return;
    p.phase = 0;
    p.count = 3;
    c.say("TOO SLOW", "ONE MORE TARGET", 1500);
    settle(c);
  },
  "timer:hide": (c) => {
    const p = c.state.pattern;
    if (p?.at !== 2) return;
    p.phase = 0;
    p.count = 0;
    p.value = 0;
    p.rounds = Math.max(1, p.rounds);
    p.lit = [one(c, HAUNTED)];
    c.say("THEY FOUND YOU", "GREEN SHOT", 1500);
    settle(c);
  },
  "timer:wizard": (c) => {
    const w = c.state.wizard;
    if (w?.which !== "small" || w.part !== 0 || w.phase !== 0) return;
    // How well we scratched decides how the rest goes.
    w.phase = w.count >= 8 ? 1 : 2;
    w.value = w.phase === 1 ? 2 * M : 3 * M;
    w.lit = w.phase === 1 ? [...SHOTS] : [one(c, SHOTS)];
    w.count = 0;
    c.ballSave(30_000);
    news(
      c,
      "hollow",
      w.phase === 1 ? "SHE IS HURT" : "SHE IS ANGRY",
      w.phase === 1 ? "ALL SHOTS" : "FOLLOW THE LIGHT",
    );
    if (w.phase === 2) c.after("sister", 7000);
    settle(c);
  },
  "timer:sister": (c) => {
    const w = c.state.wizard;
    if (w?.which !== "small" || w.phase !== 2) return;
    w.lit = [one(c, SHOTS)];
    c.after("sister", 7000);
  },
  "timer:swallow": (c) => {
    const w = c.state.wizard;
    if (!w?.superOn) return;
    w.superOn = false;
    w.count = 2;
    c.say("HER MOUTH SHUTS", "3 MORE JACKPOTS", 1500);
    settle(c);
  },
  "timer:hollowsUp": (c) => {
    const s = c.state;
    if (s.wizard?.which !== "last" || s.wizard.phase !== 1) return;
    s.hollows.up = [true, true];
    settle(c);
  },
  "timer:hollowUp0": (c) => hollowUp(c, 0),
  "timer:hollowUp1": (c) => hollowUp(c, 1),
  "timer:king": (c) => {
    c.state.king = null;
    c.say("NOT ALONE ANY MORE", "", 1500);
  },
  "timer:midnight": (c) => {
    const m = c.state.midnight;
    c.state.midnight = null;
    c.say("DAWN", short(m?.total ?? 0), 1700);
  },
  "timer:mirror": (c) => {
    const m = c.state.mirror;
    c.state.mirror = null;
    if (m) c.say("THE RIGHT WAY ROUND", "", 1500);
  },
  "timer:handUp": (c) => c.coil("hand", "raise"),
  "timer:handGo": (c) => c.coil("hand", "enable"),
  "timer:bloodUp": (c) => {
    c.state.blood = [];
    c.state.inOrder = true;
    settle(c);
  },
  "timer:wheel": (c) => {
    const w = c.state.wheel;
    if (!w) return;
    w.at = (w.at + 1) % w.gifts.length;
    c.after("wheel", Math.max(110, 420 - 60 * c.state.mysteries));
  },
  "timer:wheelStop": stopWheel,
  "timer:runTick": runTick,
};
for (let i = 1; i <= 6; i++) on[`switch:blood${i}`] = (c) => blood(c, i);
for (let i = 1; i <= 3; i++) {
  on[`switch:flood${i}`] = (c) => flood(c, i);
  on[`switch:charm${i}`] = (c) => {
    pay(c, 30 * K);
    c.sound("target");
    onTarget(c, `charm${i}`, "R");
    if (c.state.pattern?.at === 6 && c.state.pattern.phase === 2) {
      c.state.pattern.value += 250 * K;
      c.say("WORTH MORE", short(c.state.pattern.value), 1000);
    }
  };
  on[`switch:hatch${i}`] = (c) => {
    pay(c, 50 * K);
    c.sound("target");
    onTarget(c, `hatch${i}`, "M");
    stage(c, "hatch");
  };
}
for (const t of [
  "fromLeft",
  "fromRight",
  "spinSame",
  "knifeL",
  "knifeR",
  "knife",
  "superPops",
  "fakeSave",
  "roam",
])
  on[`timer:${t}`] = () => {};
on["timer:flood"] = (c) => {
  c.state.floodX = 1;
};
on["timer:knife"] = (c) => {
  c.state.knifes = 0;
};
function hollowUp(c: C, i: 0 | 1): void {
  const s = c.state;
  if (!s.haunt) return;
  s.hollows.up[i] = true;
  settle(c);
}
function inlane(c: C, side: "L" | "R"): void {
  const s = c.state;
  pay(c, 10 * K);
  c.sound("lane");
  // Each side lights the orbit on the other side.
  c.after(side === "L" ? "knifeR" : "knifeL", 9000);
  if (s.hollows.arrows.length >= 4 && !s.hollows.lanes.includes(side)) {
    s.hollows.lanes.push(side);
    hollowsReady(c);
  }
}
function outlane(c: C): void {
  const s = c.state;
  pay(c, 100 * K);
  c.sound("lane");
  if (!s.saves || c.ballSaved) return;
  s.saves = false;
  c.ballSave(4000);
  c.say("SOMETHING GRABS IT", "BALL COMES BACK", 1800);
}
function button(c: C, way: -1 | 1): void {
  const s = c.state;
  if (s.run) {
    s.run.lane = Math.max(0, Math.min(2, s.run.lane + way));
    return;
  }
  if (!s.chosen) {
    s.part = 1 - s.part;
    c.sound("target");
  }
}
/** The action button, which is also the launch button. */
function action(c: C): void {
  const s = c.state;
  if (!s.launched) return;
  if (s.aim === "fire") {
    fire(c, Math.max(500 * K, 5 * M - (c.time - s.fireAt) * 4 * K));
    return;
  }
  if (s.aim) return;
  if (s.wheel) {
    stopWheel(c);
    return;
  }
  if (s.shotgun && s.shells[0] && s.shells[1]) {
    s.shells = [false, false];
    superJackpot(c, 3 * M + M * s.shotgun.supers, "BOTH BARRELS");
    s.shotgun.supers++;
    return;
  }
  if (s.knifes > 0 && c.timeLeft("knife") <= 0) {
    c.after("knife", 10_000);
    news(c, "points", `${1 + s.knifes * 0.5}X`, "FOR 10 SEC");
    c.sound("wave");
    return;
  }
  if (s.ready && !patternOn(s) && !earned(s) && leftToDo(s).length > 1) {
    s.pick++;
    s.ready = false;
    s.ramps = Math.max(0, s.need - 1);
    c.say(PATTERNS[picked(s) ?? 0]?.name ?? "", "ONE MORE RAMP", 1800);
    settle(c);
  }
}

// ------------------------------------------------------------------ the game

const LAMP: Record<Spot, string> = {
  orbitL: "orbitLArrow",
  rampL: "rampLArrow",
  spin: "spinArrow",
  room: "roomArrow",
  cabin: "cabinArrow",
  rampR: "rampRArrow",
  orbitR: "orbitRArrow",
  scoop: "scoopArrow",
  hatch: "hatchLit",
  under: "underArrow",
  hand: "handLit",
  book: "bookLit",
};
const several0 = (): Pick<State, "shotgun" | "cabin" | "haunt" | "wizard"> => ({
  shotgun: null,
  cabin: null,
  haunt: null,
  wizard: null,
});

export default defineRules<State>({
  ballsPerGame: 3,
  ballSaveMs: 15_000,
  initial: () => ({
    ...several0(),
    launched: false,
    part: 0,
    chosen: false,
    skill: 0,
    sharp: "",
    hits: 0,
    bonusX: 1,
    last: "",
    lastAt: -9999,
    combo: 0,
    leftAt: -9999,
    ramps: 0,
    need: 1,
    ready: false,
    pick: 0,
    done: [],
    smallDone: [false, false],
    bigDone: [false, false],
    lastDone: 0,
    pattern: null,
    shells: [false, false],
    cellar: null,
    aim: "",
    fireAt: 0,
    pages: 0,
    hatches: [],
    barrel: false,
    locked: 0,
    door: true,
    hollows: { arrows: [], lanes: [], up: [false, false], times: 0, hits: 0 },
    crown: 1,
    king: null,
    kings: 0,
    blood: [],
    inOrder: true,
    order: false,
    mystery: false,
    mysteries: 0,
    wheel: null,
    hand: 2,
    midnight: null,
    midnights: 0,
    bad: false,
    pops: 0,
    flood: [],
    floodX: 1,
    knifes: 0,
    nerves: 0,
    mirror: null,
    wagon: 0,
    lost: 0,
    run: null,
    saves: false,
    extraLit: 0,
    extras: [],
    held: "",
    show: null,
  }),
  onBallStart: (c) => {
    const s = c.state;
    endPattern(c);
    endWizard(c);
    Object.assign(s, several0());
    Object.assign(s, {
      king: null,
      midnight: null,
      mirror: null,
      run: null,
      wheel: null,
      cellar: null,
    });
    s.aim = "";
    s.held = "";
    s.barrel = false;
    s.show = null;
    s.launched = false;
    s.sharp = "";
    s.order = false;
    s.hits = 0;
    s.bonusX = 1;
    s.blood = [];
    if (s.hollows.up[0] || s.hollows.up[1]) s.hollows.up = [true, true];
    c.showLocked("cabin", s.locked);
    c.coil("hand", "raise");
    c.coil("hand", "enable");
    settle(c);
    cellarDoor(c);
  },
  onMultiballEnd: (c) => {
    const s = c.state;
    s.shotgun = null;
    s.cabin = null;
    if (s.haunt) {
      s.haunt = null;
      s.hollows.up = [false, false];
      c.cancel("hollowUp0");
      c.cancel("hollowUp1");
    }
    s.door = true;
    if (s.pattern && s.pattern.phase === 2 && (s.pattern.at === 3 || s.pattern.at === 5)) {
      finish(c);
      endPattern(c);
    }
    if (s.wizard) endWizard(c);
    settle(c);
  },
  bonus: (c) => {
    const s = c.state;
    return (5 * K * s.hits + 250 * K * s.done.length + 100 * K * s.hollows.hits) * s.bonusX;
  },
  on,
  holding: (c) => c.state.held !== "",
  launchLabel: (c) => {
    const s = c.state;
    if (!s.launched) return "";
    if (s.aim) return "FIRE";
    if (s.wheel) return "STOP";
    if (s.shotgun && s.shells[0] && s.shells[1]) return "SHOOT";
    if (s.knifes > 0 && c.timeLeft("knife") <= 0) return `KNIVES ${1 + s.knifes * 0.5}X`;
    return s.ready && !patternOn(s) && !earned(s) && leftToDo(s).length > 1 ? "TURN PAGE" : "";
  },
  picture: (c) => {
    const s = c.state;
    if (s.run) return drawRun(s.run.lane, s.run.branches, s.run.lives, `${s.run.got} BRANCHES`);
    if (!s.chosen && c.ballNumber === 1) {
      const part = PARTS[s.part] ?? PARTS[0];
      return drawChoice(part.name, part.line, 0);
    }
    if (s.wheel) {
      const gift = GIFTS[s.wheel.gifts[s.wheel.at] ?? 0] ?? GIFTS[0];
      return drawChoice("MYSTERY", gift[0], Math.ceil(c.timeLeft("wheelStop") / 1000));
    }
    if (s.show) {
      const { figure, title, line } = s.show;
      return figure === "points" ? drawPoints(title, line) : drawNews(figure, title, line, c.time);
    }
    const clock = (figure: FigureName, title: string, line: string, timer: string) =>
      drawClock(figure, title, line, Math.ceil(c.timeLeft(timer) / 1000));
    if (s.cellar?.goal)
      return clock(
        "hatch",
        s.cellar.goal === "load" ? "LOAD IT" : "DIG",
        s.cellar.goal === "load" && !s.cellar.loaded ? "THE TARGET" : "THE STAIRS",
        "cellar",
      );
    if (s.midnight)
      return clock(
        "hand",
        "MIDNIGHT HAND",
        s.midnight.big ? "4X IS LIT" : WORD.slice(0, s.midnight.flips % 6),
        "midnight",
      );
    if (s.king) return clock("hero", "LAST ONE ALIVE", `${10 - s.king.count} SHOTS`, "king");
    if (s.mirror) return clock("rose", "BROKEN MIRROR", "THE OTHER SIDE", "mirror");
    if (s.pattern && !s.shotgun && !s.cabin && !s.haunt) {
      const info = PATTERNS[s.pattern.at] ?? PATTERNS[0];
      return clock(
        info.figure,
        info.name.length > 16 ? info.name.slice(4) : info.name,
        todo(s.pattern),
        "pattern",
      );
    }
    return null;
  },
  status: (c) => {
    const s = c.state;
    if (s.wizard) {
      if (s.wizard.superOn) return "SUPER: THE HATCH";
      return s.wizard.which === "last"
        ? LAST
        : ((s.wizard.which === "big" ? BIG : SMALL)[s.wizard.part] ?? "");
    }
    if (s.shotgun)
      return s.shells[0] && s.shells[1]
        ? "SHOOT: ACTION BUTTON"
        : `JACKPOT ${short(s.shotgun.value)}`;
    if (s.cabin) return s.cabin.superOn ? "SUPER: THE CABIN" : "NO ONE LEAVES";
    if (s.haunt) return s.haunt.frenzy ? "HOLLOW FRENZY" : "BEHIND THE HOLLOWS";
    if (s.pattern) return todo(s.pattern);
    if (hatchFor(s) === "small") return `HATCH: ${SMALL[s.part]}`;
    if (hatchFor(s) === "shotgun") return "HATCH: LOAD IT";
    if (s.ready)
      return earned(s) !== "" && earned(s) !== "small" ? "LAST HYMN: GO UNDER" : "HYMN: GO UNDER";
    if (s.extraLit > 0) return "EXTRA: RIGHT ORBIT";
    if (s.mystery) return "MYSTERY: RIGHT ORBIT";
    if (!s.door) return "CABIN DOOR IS OPEN";
    return `RAMPS ${s.ramps} OF ${s.need}  ${s.done.length}/8`;
  },
  music: (c) => {
    const s = c.state;
    if (!s.launched) return ["waiting", 0];
    if (s.wizard) return [s.wizard.which === "small" ? "small" : "big", s.wizard.superOn ? 1 : 0];
    if (s.shotgun) return ["shotgun", s.shotgun.phase];
    if (s.cabin) return ["porch", s.cabin.superOn ? 1 : 0];
    if (s.haunt) return ["hollows", s.haunt.frenzy ? 1 : 0];
    if (s.pattern) return ["pattern", s.pattern.phase >= 2 ? 1 : 0];
    if (s.midnight || s.mirror || s.king || s.run) return ["small", 0];
    return ["main", s.done.length >= 4 ? 2 : s.done.length >= 1 ? 1 : 0];
  },
  lamps: (c) => {
    const s = c.state;
    const l: Record<string, Lamps[string]> = {
      shootAgain: c.ballSaved || c.extraBalls > 0 || c.timeLeft("fakeSave") > 0 ? "blink" : "off",
    };
    const rank = { off: 0, on: 1, blink: 2, fast: 3 } as const;
    const set = (id: string, lit: boolean, mode: Lamps[string] = "on") => {
      if (lit && rank[mode] > rank[l[id] ?? "off"]) l[id] = mode;
    };
    const all = (spots: readonly Spot[], mode: Lamps[string]) => {
      for (const x of spots) set(LAMP[x], true, mode);
    };
    const quiet = !patternOn(s) && !several(s) && !s.mirror;
    if (quiet) {
      if (!s.ready) all(["rampL", "rampR"], "on");
      set("underArrow", s.ready, "fast");
    }
    if (s.sharp) set(LAMP[s.sharp], true, "fast");
    const p = s.pattern;
    if (p) {
      if (p.at === 4 && p.phase === 0) all(["spin"], "fast");
      if (p.at === 5 && (p.phase === 0 || p.count >= 5)) all(["hand"], "fast");
      if (!(p.at === 4 && p.phase === 0)) all(p.lit, p.phase === 0 ? "blink" : "fast");
      if (p.at === 0 && p.phase === 0) set(`hatch${(p.count % 3) + 1}Lamp`, true, "fast");
      if (p.at === 1) {
        for (let i = 1; i <= 6; i++) set(`bloodLamp${i}`, !s.blood.includes(i), "blink");
        for (let i = 1; i <= 3; i++) set(`charm${i}Lamp`, true, "blink");
      }
      if (
        (p.at === 3 && p.phase === 2) ||
        (p.at === 4 && p.phase === 0) ||
        (p.at === 6 && p.phase === 2)
      )
        for (let i = 1; i <= 3; i++) set(`charm${i}Lamp`, true);
      if (p.at === 7 && p.phase === 1) {
        for (const x of p.fresh) set(`${x}Lamp`, true, "fast");
        for (let i = 1; i <= 3; i++) set(`hatch${i}Lamp`, true, "blink");
      }
    }
    if (s.wizard) {
      all(s.wizard.lit, "blink");
      if (bankUp(s)) for (let i = 1; i <= 3; i++) set(`hatch${i}Lamp`, true, "blink");
      if (s.wizard.phase === 1 && s.wizard.which === "big")
        all([s.wizard.part === 0 ? "book" : "spin"], "fast");
    }
    if (s.shotgun) all(s.shotgun.lit, "blink");
    if (s.cabin) all(s.cabin.superOn ? ["cabin"] : s.cabin.lit, s.cabin.superOn ? "fast" : "blink");
    if (s.haunt) {
      set("rampLArrow", s.haunt.behind[0] ?? false, "fast");
      set("rampRArrow", s.haunt.behind[1] ?? false, "fast");
    }
    if (s.mirror) set(LAMP[MIRRORED[s.mirror.now]], true, "fast");
    if (s.king) all(SHOTS, "blink");
    // Letters
    for (let i = 1; i <= 6; i++) {
      if (s.skill > 0) set(`bloodLamp${i}`, s.skill === i, "fast");
      else set(`bloodLamp${i}`, s.blood.includes(i));
    }
    // Hollows
    for (const x of HAUNTED) set(`${x}Hollow`, !s.haunt && !s.hollows.arrows.includes(x));
    set("hollowLaneL", s.hollows.arrows.length >= 4 && !s.hollows.lanes.includes("L"), "blink");
    set("hollowLaneR", s.hollows.arrows.length >= 4 && !s.hollows.lanes.includes("R"), "blink");
    set("hollowEyeL", (s.hollows.up[0] ?? false) || s.haunt !== null, s.haunt ? "fast" : "blink");
    set("hollowEyeR", (s.hollows.up[1] ?? false) || s.haunt?.frenzy === true, "fast");
    // Shotgun, hatch
    set("shell1", true, s.shells[0] ? "on" : "blink");
    set("shell2", true, s.shells[1] ? "on" : "blink");
    const why = hatchFor(s);
    set("hatchLit", why !== "", "fast");
    set("sister", s.smallDone[0] ?? false);
    set("mother", s.smallDone[1] ?? false);
    set(s.part === 0 ? "sister" : "mother", why === "small", "fast");
    // Cabin
    set("cabinArrow", quiet, s.door ? "on" : "blink");
    set("cabinLock", s.locked > 0 || !s.door, s.locked === 2 ? "blink" : "on");
    // Right orbit
    set("extraLamp", s.extraLit > 0, "fast");
    set("mysteryLamp", s.mystery || s.wheel !== null, "blink");
    set("knifeLampL", c.timeLeft("knifeL") > 0, "fast");
    set("knifeLampR", c.timeLeft("knifeR") > 0, "fast");
    // Bumpers
    set("bonusLit", s.bonusX > 1);
    set("superPops", c.timeLeft("superPops") > 0, "fast");
    set("handLit", s.midnight !== null || s.hand === 4 || s.hand === 6, "blink");
    for (let i = 1; i <= 3; i++) set(`floodLamp${i}`, true, s.flood.includes(i) ? "on" : "blink");
    set("floodLit", c.timeLeft("flood") > 0, "fast");
    // Rose, nerves
    set("goodLamp", !s.bad);
    set("badLamp", s.bad);
    set("scoopArrow", quiet, s.lost >= 2 ? "fast" : "on");
    set("nerve1", s.nerves > 0);
    set("nerve2", s.nerves > 1);
    set("nerve3", s.nerves > 2);
    set("mirrorLamp", s.mirror !== null || s.nerves > 2, "fast");
    set("lostLamp", s.lost > 0, s.lost > 1 ? "blink" : "on");
    // Bottom
    set("saveL", s.saves);
    set("saveR", s.saves);
    set("fakeLamp", c.timeLeft("fakeSave") > 0, "blink");
    set("crownLamp", s.king !== null || s.crown > 1, s.king ? "fast" : "on");
    set("superFlipper", c.timeLeft("cupOut") > 0 || c.timeLeft("knife") > 0, "fast");
    // Cellar
    const cel = s.cellar;
    set("loadLit", cel?.goal === "load" && !cel.loaded, "fast");
    set("stairsLit", cel?.goal === "dig" || cel?.loaded === true, "fast");
    for (let i = 1; i <= 7; i++)
      set(
        `page${i}`,
        s.pages % 7 >= i || (cel !== null && s.pages % 7 === i - 1),
        s.pages % 7 >= i ? "on" : "blink",
      );
    // Tubes
    for (let i = 1; i <= 4; i++)
      set(`tube${i}`, s.aim !== "" || !s.launched, s.aim === "fire" ? "fast" : "blink");
    return l;
  },
});
/** What a pattern wants next, in a few words. */
function todo(p: Pattern): string {
  if (p.at === 0)
    return p.phase === 0
      ? "THE LIT TARGET"
      : p.phase === 1 || p.count >= 4
        ? "DOWN THE HATCH"
        : "RED SHOTS";
  if (p.at === 1)
    return p.phase === 0
      ? `${5 - p.count} TARGETS`
      : p.side === "L"
        ? "NOW THE CHARMS"
        : "NOW THE LETTERS";
  if (p.at === 2)
    return p.phase === 0 ? "GREEN SHOT" : p.count > 0 ? "HIDE: THE HATCH" : "RED SHOTS";
  if (p.at === 3)
    return p.phase === 0 ? "BOTH RAMPS" : p.phase === 1 ? "DOWN THE HATCH" : "RED SHOTS";
  if (p.at === 4) {
    if (p.phase === 0) return `SPINNER ${Math.max(0, 40 - p.count)}`;
    if (p.phase === 1) return p.count >= 5 ? "DOWN THE HATCH" : "BLUE SHOTS";
    return p.phase === 2 ? "BOTH HOLLOWS" : "THE LIT SHOT";
  }
  if (p.at === 5) {
    if (p.phase === 0) return "HIT THE HAND";
    return p.phase === 1 ? "DOWN THE HATCH" : p.count >= 5 ? "SUPER: THE HAND" : "FIVE FINGERS";
  }
  if (p.at === 6)
    return p.phase === 0 ? "BLUE ARROWS" : p.phase === 1 ? "HATCH, RAMP, SCOOP" : "WHITE SHOTS";
  return p.phase === 0 ? "RED SHOTS" : p.fresh.length > 0 ? "THE LIT CHARM" : "HATCH TARGETS";
}
