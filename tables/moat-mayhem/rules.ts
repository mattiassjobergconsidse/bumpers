import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";
import { drawCastleFall, drawCrocs, drawFeast, drawThrow } from "./pictures";
import { drawRats, newRats, type RatEvent, type Rats, run, stop } from "./rats";

/**
 * The rules, written from docs/tables/moat-mayhem.md. Rule names in the
 * comments (R-…) refer to that file.
 */
const M = 1_000_000;
const SHOTS = ["loopL", "village", "dragon", "loopR"] as const;
type Shot = (typeof SHOTS)[number];
const FEATS = ["village", "dragon", "loop", "catapult", "croc"] as const;
type Feat = (typeof FEATS)[number];
const FEAT_OF: Record<Shot, Feat> = {
  loopL: "loop",
  village: "village",
  dragon: "dragon",
  loopR: "loop",
};
const FEAT_NAMES: Record<Feat, string> = {
  village: "THE UPRISING",
  dragon: "DRAGONFIRE",
  loop: "THE CHARGE",
  catapult: "BOMBARDMENT",
  croc: "FEEDING TIME",
};
const STEPS: Record<Shot, readonly [string, string, string]> = {
  village: ["LIGHT THE TORCHES", "SHARPEN THE FORKS", "THE VILLAGE MARCHES"],
  dragon: ["THE DRAGON STIRS", "THE DRAGON RISES", "THE DRAGON IS YOURS"],
  loopL: ["SADDLE THE HORSES", "LANCES DOWN", "THE LINE BREAKS"],
  loopR: ["SADDLE THE HORSES", "LANCES DOWN", "THE LINE BREAKS"],
};
const THROWS = ["BOULDER", "BURNING TAR", "DEAD COW", "TAX COLLECTOR"] as const;
const KNIGHTS = [
  "SIR ODO THE FAT",
  "WIDOW MAUD",
  "BLACK MORTIMER",
  "RED BERTRAM",
  "SIR HUGO TOLL",
  "KING ULRIC",
] as const;
/** Hits for the drawbridge and for the portcullis, castle by castle. */
const BRIDGE = [2, 3, 3, 4, 4, 5] as const;
const GATE = [1, 1, 2, 2, 3, 3] as const;
/** This many castles count as the castle goal. */
const CASTLES_NEEDED = 4;
const LANES = ["outL", "inL", "inR", "outR"] as const;
/** R-BREACH: what the castle is worth at first, by how many have been lit at once. */
const RUSH = [10, 22, 36, 52, 70] as const;
const RUSH_MS = 20000;
/** R-FEAST: every shot and the catapult twice. */
const COURSES = 2;
type Mode = "none" | "dungeon" | "mayhem" | "feast" | "crown";
type Goal = Feat | "castle";
const GOALS: readonly Goal[] = [...FEATS, "castle"];
type Picture = { what: "castle" | "throw" | "feast"; title: string; line: string; n: number };
const SHOW_MS = { castle: 3600, throw: 2400, feast: 2300 };

interface State {
  mode: Mode;
  /** Shots that hold a jackpot now. */
  jackpots: Shot[];
  value: number;
  superOn: boolean;
  /** Castles beaten, and what stands in the way of the next one. */
  castles: number;
  stage: "bridge" | "gate" | "open" | "fallen";
  hits: number;
  locks: number;
  dungeons: number;
  /** Steps taken of each feat, how often it has been finished, and what is lit at the witch. */
  steps: Record<Feat, number>;
  done: Record<Feat, number>;
  lit: Feat[];
  played: Feat[];
  goals: Goal[];
  baits: [boolean, boolean];
  crocsReady: boolean;
  /** Hits left on each crocodile while they are up. */
  crocs: [number, number] | null;
  crocsHit: number;
  throws: number;
  lanes: boolean[];
  saver: boolean;
  jets: number;
  jetValue: number;
  extraLit: number;
  extraGiven: string[];
  combo: number;
  comboBest: number;
  lastShot: Shot | null;
  bonusX: number;
  shotsMade: number;
  launched: boolean;
  /** The shot that pays extra after the launch, until something is hit. */
  skill: Shot | null;
  crownLeft: number;
  /** Steps of the rush that runs, and how many have been collected. */
  rush: number;
  rushes: number;
  /** Meat that the launch button throws to the crocodiles. */
  meat: number;
  baitHits: number;
  /** Every second round in the dungeon pays double. */
  twice: boolean;
  /** What is left of the feast. Null when everything simply pays. */
  feast: Record<Shot | "catapult", number> | null;
  /** Times M-O-A-T has been spelt; the game with the rats. */
  moats: number;
  ratsLit: boolean;
  rats: Rats | null;
  /** The left flipper was held at the launch: all four shots are lit. */
  bold: boolean;
  show: Picture | null;
}
type C = Ctx<State>;
const finalReady = (s: State) => GOALS.every((g) => s.goals.includes(g));
const several = (s: State) => s.mode !== "none";

function goal(c: C, g: Goal): void {
  const s = c.state;
  if (s.goals.includes(g)) return;
  s.goals.push(g);
  if (finalReady(s)) {
    c.say("THE CROWN IS LIT", "STORM THE CASTLE", 3500);
    c.sound("super");
    settle(c);
  }
}
function lightExtra(c: C, why: string): void {
  const s = c.state;
  if (s.extraGiven.includes(why)) return;
  s.extraGiven.push(why);
  s.extraLit++;
  if (s.show) return; // Told when the picture is over.
  c.say("EXTRA BALL", "IS LIT AT THE WITCH", 2500);
  c.sound("award");
}
function show(c: C, what: Picture["what"], title: string, line: string, n = 0): void {
  c.state.show = { what, title, line, n };
  c.after("show", SHOW_MS[what]);
  c.say("", "", 1);
}
/** Puts drawbridge, portcullis, crocodiles and gates where the state says they belong. */
function settle(c: C): void {
  const s = c.state;
  // A ball that has got in is always let out again.
  const open =
    c.timeLeft("letOut") > 0 ||
    finalReady(s) ||
    s.mode === "crown" ||
    s.stage === "open" ||
    s.stage === "fallen";
  c.coil("bridge", open || s.stage === "gate" ? "lower" : "raise");
  c.coil("gate", open ? "lower" : "raise");
  c.coil("crocL", s.crocs && s.crocs[0] > 0 ? "raise" : "lower");
  c.coil("crocR", s.crocs && s.crocs[1] > 0 ? "raise" : "lower");
  // In a multiball the loops run all the way round. Otherwise they drop into the bumpers.
  const round = several(s) || s.steps.loop % 3 === 2;
  c.coil("leftGate", round ? "enable" : "disable");
  c.coil("rightGate", round ? "enable" : "disable");
}

// ------------------------------------------------------------------ castles (R-CASTLE)

/** R-BREACH: a feat that is finished again makes the castle worth a lot for a while. */
function startRush(c: C): void {
  const s = c.state;
  s.rush = c.timeLeft("rush") > 0 ? Math.min(RUSH.length, s.rush + 1) : 1;
  c.after("rush", RUSH_MS);
  c.sound("alarm");
}
const rushValue = (c: C): number => {
  const top = RUSH[c.state.rush - 1] ?? 10;
  return Math.max(3, Math.round((top * c.timeLeft("rush")) / RUSH_MS)) * M;
};
function takeRush(c: C): boolean {
  const s = c.state;
  if (c.timeLeft("rush") <= 0) return false;
  const value = c.score(rushValue(c));
  c.cancel("rush");
  s.rush = 0;
  s.rushes++;
  show(c, "feast", "THE BREACH", short(value));
  c.sound("jackpot");
  if (s.rushes === 5) lightExtra(c, "rush");
  return true;
}
function bridgeHit(c: C): void {
  takeRush(c);
  c.score(300_000);
  c.sound("target");
  if (c.state.stage === "bridge") castleHit(c);
}
function gateHit(c: C): void {
  if (c.timeLeft("letOut") > 0) return;
  takeRush(c);
  c.score(500_000);
  c.sound("saucerHit");
  if (c.state.stage === "gate") castleHit(c);
}
/** One blow against the castle, by ball or by flying food. */
function castleHit(c: C): void {
  const s = c.state;
  const i = Math.min(s.castles, KNIGHTS.length - 1);
  const need = (s.stage === "bridge" ? BRIDGE : GATE)[i] ?? 1;
  c.after("castleHit", 700);
  s.hits++;
  const left = need - s.hits;
  if (left > 0) {
    c.say(s.stage === "bridge" ? "DRAWBRIDGE HIT" : "GATE HIT", `${left} MORE`, 1800);
    return;
  }
  s.hits = 0;
  if (s.stage === "bridge") {
    s.stage = "gate";
    c.score(2 * M);
    c.say("DRAWBRIDGE IS DOWN", "SMASH THE GATE", 2500);
  } else {
    s.stage = "open";
    c.score(3 * M);
    c.say("THE GATE IS OPEN", "SHOOT THE CASTLE", 2500);
  }
  c.sound("alarm");
  settle(c);
}
function castleHole(c: C): void {
  const s = c.state;
  c.after("castleOut", 1500);
  c.after("letOut", 3500);
  settle(c);
  if (s.mode === "crown") {
    crownHit(c);
    return;
  }
  if (finalReady(s) && s.mode === "none" && !s.crocs) {
    startCrown(c);
    return;
  }
  takeRush(c);
  if (s.stage !== "open") return;
  const name = KNIGHTS[Math.min(s.castles, KNIGHTS.length - 1)] ?? "";
  s.castles++;
  s.stage = "fallen";
  s.hits = 0;
  s.bonusX++;
  const value = c.score((10 + 5 * Math.min(8, s.castles)) * M);
  show(c, "castle", `${name} FALLS`, short(value));
  c.sound("explosion");
  c.after("rebuild", 5000);
  if (s.castles === 2) lightExtra(c, "castles");
  if (s.castles >= CASTLES_NEEDED) goal(c, "castle");
}

// ------------------------------------------------------------------ side door (R-DUNGEON)

function door(c: C): void {
  const s = c.state;
  c.after("doorOut", 1000);
  if (s.superOn) {
    s.superOn = false;
    const value = c.score(s.value * (s.twice ? 8 : 4));
    show(c, "feast", s.twice ? "DOUBLE SUPER" : "SUPER JACKPOT", short(value));
    c.sound("super");
    if (s.mode === "dungeon") lightExtra(c, "dungeon");
    s.jackpots = [...SHOTS];
    if (s.twice || s.mode !== "dungeon") s.value += 2 * M;
    s.twice = s.mode === "dungeon" && !s.twice;
    return;
  }
  if (s.mode === "feast" && s.feast) {
    // The door serves one course of your choice, the first that is left.
    const left = [...SHOTS, "catapult" as const].find((x) => (s.feast?.[x] ?? 0) > 0);
    if (left) serve(c, left);
    return;
  }
  if (several(s)) {
    c.score(M);
    c.sound("lock");
    return;
  }
  s.locks++;
  c.score(M);
  c.sound("lock");
  if (s.locks < 3) {
    c.say("BALL IN THE DUNGEON", `${3 - s.locks} MORE`, 2200);
    return;
  }
  s.locks = 0;
  s.dungeons++;
  startMode(c, "dungeon", 2, [...SHOTS]);
  s.value = (6 + 2 * s.dungeons) * M;
  show(c, "feast", "DUNGEON MULTIBALL", "SHOOT THE LIT SHOTS");
}
function startMode(c: C, mode: Mode, more: number, jackpots: Shot[]): void {
  const s = c.state;
  s.mode = mode;
  s.jackpots = jackpots;
  s.superOn = false;
  s.twice = false;
  s.feast = null;
  c.addBalls(more);
  c.ballSave(15000);
  c.sound("multiball");
  settle(c);
}
function endMode(c: C): void {
  const s = c.state;
  s.mode = "none";
  s.jackpots = [];
  s.superOn = false;
  s.twice = false;
  s.feast = null;
  settle(c);
}
/** R-FEAST: each course first 5M, then 15M. The clock starts again every time. */
function serve(c: C, course: Shot | "catapult"): void {
  const s = c.state;
  if (!s.feast || s.feast[course] <= 0) {
    c.score(M);
    c.sound("shot");
    return;
  }
  s.feast[course]--;
  if (course !== "catapult" && s.feast[course] <= 0) {
    s.jackpots = s.jackpots.filter((x) => x !== course);
  }
  c.after("feast", 25000);
  const value = c.score((s.feast[course] > 0 ? 5 : 15) * M);
  const left = Object.values(s.feast).reduce((a, b) => a + b, 0);
  c.sound("jackpot");
  if (left > 0) {
    c.say("ANOTHER TOAST", `${short(value)}  ${left} LEFT`, 1800);
    return;
  }
  c.cancel("feast");
  endMode(c);
  c.extraBall();
  show(c, "feast", "NOBODY LEFT SEATED", `${short(c.score(50 * M))} AND EXTRA BALL`);
  c.sound("knocker");
}
function jackpot(c: C, shot: Shot): boolean {
  const s = c.state;
  if (!several(s)) return false;
  if (s.mode === "feast" && s.feast) {
    serve(c, shot);
    return true;
  }
  if (s.mode === "feast") {
    c.say("FEAST", short(c.score(5 * M)));
    c.sound("jackpot");
    return true;
  }
  if (s.mode === "crown") {
    crownShot(c, shot);
    return true;
  }
  if (!s.jackpots.includes(shot)) return false;
  s.jackpots = s.jackpots.filter((x) => x !== shot);
  const value = c.score(s.value * (s.twice ? 2 : 1));
  c.say(s.twice ? "DOUBLE JACKPOT" : "JACKPOT", short(value), 2000);
  c.sound("jackpot");
  if (s.jackpots.length === 0) {
    s.superOn = true;
    c.say("SUPER JACKPOT", "SHOOT THE DUNGEON", 2500);
  }
  return true;
}

// ------------------------------------------------------------------ feats (R-FEATS)

/** One step on the way. Three finish the feat and light it at the witch. */
function step(c: C, feat: Feat, title: string, base: number, picture = false): void {
  const s = c.state;
  s.steps[feat]++;
  const n = ((s.steps[feat] - 1) % 3) + 1;
  const value = c.score(base * n);
  if (n < 3) {
    if (!picture) c.say(title, short(value));
    return;
  }
  s.done[feat]++;
  goal(c, feat);
  if (!s.lit.includes(feat) && !s.played.includes(feat)) {
    s.lit.push(feat);
    if (!picture) c.say(title, `${FEAT_NAMES[feat]} LIT`, 2500);
    c.sound("award");
  } else {
    startRush(c);
    if (!picture) c.say(title, "THE BREACH", 2200);
  }
}
function shotMade(c: C, shot: Shot): void {
  const s = c.state;
  s.shotsMade++;
  if (s.skill) {
    const { bold } = s;
    const hit = bold || s.skill === shot;
    s.skill = null;
    s.bold = false;
    c.cancel("skill");
    if (hit) {
      if (bold) startRush(c);
      const value = short(c.score((bold ? 5 : 10) * M));
      c.say(bold ? "BOLD SKILL SHOT" : "SKILL SHOT", bold ? `${value} THE BREACH` : value, 2500);
      c.sound("super");
      return;
    }
  }
  const chained = c.timeLeft("combo") > 0 && s.lastShot !== shot;
  s.combo = chained ? Math.min(9, s.combo + 1) : 1;
  s.comboBest = Math.max(s.comboBest, s.combo);
  s.lastShot = shot;
  c.after("combo", 5000);
  if (jackpot(c, shot)) return;
  const feat = FEAT_OF[shot];
  const n = s.steps[feat] % 3;
  if (chained) {
    c.score(s.combo * M);
    c.sound(`combo+${s.combo - 2}`);
  } else c.sound("shot");
  step(c, feat, STEPS[shot][n] ?? "", M);
  settle(c);
  if (s.combo === 5) lightExtra(c, "combo");
}
/** R-CATAPULT: the food also counts as a blow against the castle. */
function catapult(c: C): void {
  const s = c.state;
  c.after("catapultOut", 1100);
  const thing = s.throws % THROWS.length;
  s.throws++;
  const value = c.score((2 + (s.throws % 4)) * M);
  c.sound("alarm");
  if (s.mode === "feast" && s.feast) serve(c, "catapult");
  if (s.mode === "feast" || s.mode === "crown") return;
  step(c, "catapult", "", M, true);
  if (s.stage === "bridge" || s.stage === "gate") {
    if (!finalReady(s)) castleHit(c);
  }
  show(c, "throw", `${THROWS[thing]} AWAY`, short(value), thing);
}

// ------------------------------------------------------------------ witch (R-WITCH)

function witch(c: C): void {
  const s = c.state;
  c.after("witchOut", 1100);
  c.score(500_000);
  if (s.extraLit > 0) {
    s.extraLit--;
    c.extraBall();
    c.say("EXTRA BALL", "", 3000);
    c.sound("knocker");
    return;
  }
  if (several(s)) {
    c.sound("lock");
    return;
  }
  if (s.played.length === FEATS.length) {
    s.played = [];
    s.lit = [];
    startMode(c, "feast", 0, [...SHOTS]);
    s.feast = {
      loopL: COURSES,
      village: COURSES,
      dragon: COURSES,
      loopR: COURSES,
      catapult: COURSES,
    };
    c.after("feast", 30000);
    show(c, "feast", "FUNERAL FEAST", "EVERY SHOT TWICE");
    return;
  }
  if (s.lit.length > 0 && !s.crocs) {
    const extra = Math.min(3, s.lit.length);
    const title =
      s.lit.length > 1 ? `${s.lit.length} TROUBLES AT ONCE` : FEAT_NAMES[s.lit[0] ?? "loop"];
    s.value = (4 + 4 * s.lit.length) * M;
    s.played.push(...s.lit);
    s.lit = [];
    startMode(c, "mayhem", extra, [...SHOTS]);
    show(c, "feast", title, "MAYHEM MULTIBALL");
    return;
  }
  if (s.crocsReady && !s.crocs) {
    s.crocsReady = false;
    c.after("crocsUp", 2000);
    c.say("CROCODILES", "HIT BOTH OF THEM", 2500);
    c.sound("wave");
    return;
  }
  if (s.ratsLit && !s.crocs && c.ballsInPlay === 1) {
    startRats(c);
    return;
  }
  advice(c);
}
/** The witch's advice: a surprise. */
function advice(c: C): void {
  const s = c.state;
  const list: (() => [string, string])[] = [
    () => ["TEN MILLION", short(c.score(10 * M))],
    () => {
      s.bonusX++;
      return ["THE WITCH SAYS", `BONUS ${s.bonusX}X`];
    },
    () => {
      s.saver = true;
      return ["THE WITCH SAYS", "SIDE LANES ARE SAFE"];
    },
    () => {
      s.jetValue = 200_000;
      return ["THE WITCH SAYS", "A HOTTER FORGE"];
    },
  ];
  list.push(() => {
    s.meat = Math.min(6, s.meat + 2);
    return ["THE WITCH SAYS", `${s.meat} CUTS OF MEAT`];
  });
  list.push(() => {
    startRush(c);
    return ["THE WITCH SAYS", "INTO THE BREACH"];
  });
  if (s.stage === "gate") {
    list.push(() => {
      s.stage = "open";
      s.hits = 0;
      settle(c);
      return ["THE WITCH SAYS", "THE GATE IS OPEN"];
    });
  }
  if (!s.extraGiven.includes("witch")) {
    list.push(() => {
      s.extraGiven.push("witch");
      s.extraLit++;
      return ["THE WITCH SAYS", "EXTRA BALL IS LIT"];
    });
  }
  if (s.locks < 2) {
    list.push(() => {
      s.locks++;
      return ["BALL IN THE DUNGEON", `${3 - s.locks} MORE`];
    });
  }
  if (!s.crocsReady) {
    list.push(() => {
      s.crocsReady = true;
      return ["THE WITCH SAYS", "CROCODILES ARE LIT"];
    });
  }
  const [title, line] = list[Math.floor(c.random() * list.length)]?.() ?? ["", ""];
  c.say(title, line, 2500);
  c.sound("award");
}

// ------------------------------------------------------------------ rats (R-RATS)

function startRats(c: C): void {
  const s = c.state;
  s.ratsLit = false;
  s.rats = newRats(c.time, c.random());
  c.cancel("witchOut");
  c.flippers(false);
  c.after("rat", 50);
  c.say("RATS IN THE GRAIN", "FLIPPERS STOP THEM", 1200);
  c.sound("wave");
}
function rat(c: C, what: RatEvent): void {
  const s = c.state;
  if (what === "none" || !s.rats) return;
  if (what === "chased" || what === "won") c.score(M);
  if (what === "chased" || what === "stolen") {
    if (what === "chased") c.sound("combo");
    else c.sound("drain");
    return;
  }
  const { chased } = s.rats;
  s.rats = null;
  c.cancel("rat");
  c.flippers(true);
  c.after("witchOut", 1200);
  if (what === "won") {
    show(c, "feast", "THE GRAIN IS SAFE", short(c.score(25 * M)));
    c.sound("super");
  } else c.say("THE RATS ATE WELL", `${chased} STOPPED`, 2500);
}

// ------------------------------------------------------------------ crocodiles (R-CROCS)

function bait(c: C, i: 0 | 1): void {
  const s = c.state;
  c.score(300_000);
  c.sound("target");
  if (++s.baitHits % 8 === 0 && s.meat < 6) {
    s.meat++;
    c.say("MEAT FOR THE CROCS", "LAUNCH THROWS IT", 2000);
  }
  if (s.baits[i] || s.crocs || s.crocsReady) return;
  s.baits[i] = true;
  if (!s.baits[1 - i]) {
    c.say("BAIT IS OUT", "HIT THE OTHER ONE");
    return;
  }
  s.baits = [false, false];
  s.crocsReady = true;
  c.say("CROCODILES ARE LIT", "ASK THE WITCH", 2500);
  c.sound("award");
}
function crocHit(c: C, i: 0 | 1): void {
  const s = c.state;
  if (!s.crocs || s.crocs[i] <= 0) return;
  s.crocs[i]--;
  c.sound("saucerHit");
  if (s.crocs[i] > 0) {
    c.score(2 * M);
    return;
  }
  s.crocsHit++;
  c.score(5 * M);
  c.sound("saucerHit");
  if (s.crocs[1 - i] === 0) {
    s.crocs = null;
    c.cancel("crocs");
    // Beating both is the whole feat at once.
    s.steps.croc += 2 - (s.steps.croc % 3);
    step(c, "croc", "THE MOAT RUNS RED", 5 * M);
    c.sound("super");
  }
  settle(c);
}
/** The launch button throws a meat to the crocodile that needs the fewest hits. */
function throwMeat(c: C): void {
  const s = c.state;
  if (!s.crocs || s.meat <= 0) return;
  s.meat--;
  const [a, b] = s.crocs;
  crocHit(c, a > 0 && (b <= 0 || a <= b) ? 0 : 1);
}
function endCrocs(c: C): void {
  c.state.crocs = null;
  c.cancel("crocs");
  c.cancel("crocsUp");
}

// ------------------------------------------------------------------ the crown (R-CROWN)

function startCrown(c: C): void {
  const s = c.state;
  startMode(c, "crown", 3, [...SHOTS]);
  c.ballSave(25000);
  s.crownLeft = 0;
  show(c, "feast", "STORM THE CROWN", "MAKE ALL FOUR SHOTS");
}
function crownShot(c: C, shot: Shot): void {
  const s = c.state;
  if (!s.jackpots.includes(shot)) {
    c.score(5 * M);
    c.sound("shot");
    return;
  }
  s.jackpots = s.jackpots.filter((x) => x !== shot);
  c.say("CROWN JACKPOT", short(c.score(20 * M)), 2000);
  c.sound("jackpot");
  if (s.jackpots.length > 0) return;
  s.crownLeft = 3;
  c.say("NOW THE CASTLE", "THREE HITS TO WIN", 3000);
  c.sound("alarm");
}
function crownHit(c: C): void {
  const s = c.state;
  if (s.crownLeft <= 0) {
    c.score(2 * M);
    return;
  }
  s.crownLeft--;
  c.after("castleHit", 700);
  if (s.crownLeft > 0) {
    c.say("KING ULRIC BLEEDS", `${short(c.score(30 * M))}  ${s.crownLeft} MORE`, 2500);
    c.sound("explosion");
    return;
  }
  const value = c.score(200 * M);
  s.goals = [];
  s.castles = 0;
  s.stage = "bridge";
  s.steps = { village: 0, dragon: 0, loop: 0, catapult: 0, croc: 0 };
  s.lit = [];
  s.played = [];
  s.mode = "feast";
  s.feast = null;
  s.jackpots = [...SHOTS];
  c.after("feast", 45000);
  show(c, "castle", "THE CROWN IS YOURS", short(value));
  c.sound("super");
}

// ------------------------------------------------------------------ lanes and bumpers

/** R-LANES: M-O-A-T raises the bonus and guards the side lanes once. */
function lane(c: C, i: number): void {
  const s = c.state;
  const outer = i === 0 || i === 3;
  c.score(250_000);
  c.sound("lane");
  s.lanes[i] = true;
  if (outer && s.saver) {
    s.saver = false;
    c.ballSave(5000);
    c.say("DRAGGED FROM THE MOAT", "BALL SAVED", 2500);
    c.sound("save");
  }
  if (!s.lanes.every(Boolean)) return;
  s.lanes = [false, false, false, false];
  s.bonusX++;
  s.saver = true;
  // R-RATS: every fourth word lights the game at the witch.
  if (++s.moats % 4 === 0) s.ratsLit = true;
  c.say("M-O-A-T", s.ratsLit ? "RATS AT THE WITCH" : `BONUS ${s.bonusX}X`, 2000);
  c.sound("award");
}
function turnLanes(c: C, by: number): void {
  const old = c.state.lanes;
  c.state.lanes = old.map((_, i) => old[(i - by + 4) % 4] ?? false);
}
/** R-JETS: every 40 hits give a prize and raise the value a little. */
function jet(c: C): void {
  const s = c.state;
  c.score(s.jetValue);
  c.sound("bumper");
  if (++s.jets % 40 !== 0) return;
  s.jetValue = Math.min(200_000, s.jetValue + 25_000);
  c.say("THE FORGE IS HOT", short(c.score(5 * M)));
}
const armed = (id: string) => (c: C) => c.after(id, 2500);

export default defineRules<State>({
  ballSaveMs: 15000,
  initial: () => ({
    mode: "none",
    jackpots: [],
    value: 0,
    superOn: false,
    castles: 0,
    stage: "bridge",
    hits: 0,
    locks: 0,
    dungeons: 0,
    steps: { village: 0, dragon: 0, loop: 0, catapult: 0, croc: 0 },
    done: { village: 0, dragon: 0, loop: 0, catapult: 0, croc: 0 },
    lit: [],
    played: [],
    goals: [],
    baits: [false, false],
    crocsReady: false,
    crocs: null,
    crocsHit: 0,
    throws: 0,
    lanes: [false, false, false, false],
    saver: false,
    jets: 0,
    jetValue: 50_000,
    extraLit: 0,
    extraGiven: [],
    combo: 0,
    comboBest: 0,
    lastShot: null,
    bonusX: 1,
    shotsMade: 0,
    launched: false,
    skill: null,
    crownLeft: 0,
    rush: 0,
    rushes: 0,
    meat: 1,
    baitHits: 0,
    twice: false,
    feast: null,
    moats: 0,
    ratsLit: false,
    rats: null,
    bold: false,
    show: null,
  }),
  onBallStart: (c) => {
    const s = c.state;
    if (several(s)) endMode(c);
    endCrocs(c);
    if (s.stage === "fallen") s.stage = "bridge";
    s.combo = 0;
    s.launched = false;
    s.bold = false;
    s.rush = 0;
    if (s.rats) s.ratsLit = true;
    s.rats = null;
    s.show = null;
    s.skill = SHOTS[Math.floor(c.random() * SHOTS.length)] ?? "village";
    settle(c);
  },
  onMultiballEnd: (c) => {
    if (several(c.state)) endMode(c);
  },
  bonus: (c) => {
    const s = c.state;
    const total = (s.shotsMade * 300_000 + s.castles * 3 * M + s.comboBest * M) * s.bonusX;
    s.bonusX = 1;
    return total;
  },
  on: {
    launched: (c) => {
      const s = c.state;
      if (s.launched) return;
      s.launched = true;
      s.bold = c.held("left");
      if (s.bold) c.say("BOLD SKILL SHOT", "ANY LIT SHOT", 2000);
      c.after("skill", s.bold ? 9000 : 15000);
    },
    "input:left": (c) => {
      if (c.state.rats) rat(c, stop(c.state.rats, 0, c.time, c.random()));
      else turnLanes(c, -1);
    },
    "input:right": (c) => {
      if (c.state.rats) rat(c, stop(c.state.rats, 1, c.time, c.random()));
      else turnLanes(c, 1);
    },
    "input:launch": throwMeat,
    "timer:rat": (c) => {
      if (!c.state.rats) return;
      c.after("rat", 50);
      rat(c, run(c.state.rats, c.time, c.random()));
    },
    "timer:rush": (c) => {
      c.state.rush = 0;
      c.say("THE BREACH IS CLOSED");
    },
    // A loop counts when the ball goes up one side and gets over the top.
    "switch:loopLLow": armed("arm-loopL"),
    "switch:loopRLow": armed("arm-loopR"),
    "switch:loopLTop": (c) => {
      if (c.timeLeft("arm-loopL") <= 0) return;
      c.cancel("arm-loopL");
      shotMade(c, "loopL");
    },
    "switch:loopRTop": (c) => {
      if (c.timeLeft("arm-loopR") <= 0) return;
      c.cancel("arm-loopR");
      shotMade(c, "loopR");
    },
    "switch:villageMade": (c) => shotMade(c, "village"),
    "switch:dragonMade": (c) => {
      c.after("dragonHit", 1200);
      shotMade(c, "dragon");
    },
    "switch:bridge": bridgeHit,
    "switch:gate": gateHit,
    "switch:castle": castleHole,
    "switch:door": door,
    "switch:witch": witch,
    "switch:catapult": catapult,
    "switch:crocL": (c) => crocHit(c, 0),
    "switch:crocR": (c) => crocHit(c, 1),
    "switch:baitL": (c) => bait(c, 0),
    "switch:baitR": (c) => bait(c, 1),
    "switch:jet": jet,
    "switch:outL": (c) => lane(c, 0),
    "switch:inL": (c) => lane(c, 1),
    "switch:inR": (c) => lane(c, 2),
    "switch:outR": (c) => lane(c, 3),
    "switch:slingL": (c) => {
      c.score(50_000);
      c.sound("sling");
    },
    "switch:slingR": (c) => {
      c.score(50_000);
      c.sound("sling");
    },
    "timer:skill": (c) => {
      c.state.skill = null;
      c.state.bold = false;
    },
    "timer:castleOut": (c) => c.coil("castle", "fire"),
    "timer:letOut": settle,
    "timer:doorOut": (c) => c.coil("door", "fire"),
    "timer:witchOut": (c) => c.coil("witch", "fire"),
    "timer:catapultOut": (c) => {
      c.after("catapultUp", 500);
      c.coil("catapult", "fire");
      c.sound("saucerHit");
    },
    "timer:rebuild": (c) => {
      const s = c.state;
      if (s.stage !== "fallen") return;
      s.stage = "bridge";
      settle(c);
      if (finalReady(s)) return;
      c.say("NEXT CASTLE", KNIGHTS[Math.min(s.castles, KNIGHTS.length - 1)] ?? "", 2000);
    },
    "timer:crocsUp": (c) => {
      if (several(c.state)) return;
      c.state.crocs = [2, 2];
      c.after("crocs", 40000);
      settle(c);
    },
    "timer:crocs": (c) => {
      endCrocs(c);
      settle(c);
      c.say("THE CROCS SINK AWAY");
    },
    "timer:feast": (c) => {
      if (c.state.mode === "feast") endMode(c);
    },
    "timer:show": (c) => {
      const s = c.state;
      s.show = null;
      if (s.extraLit > 0) c.say("EXTRA BALL", "IS LIT AT THE WITCH", 2500);
      else if (finalReady(s) && s.mode === "none")
        c.say("THE CROWN IS LIT", "STORM THE CASTLE", 2500);
    },
  },
  music: (c) => {
    const s = c.state;
    if (!s.launched) return ["waiting", 0];
    if (s.rats) return ["crocs", s.rats.chased >= 8 ? 1 : 0];
    if (s.mode === "crown") return ["crown", s.crownLeft > 0 ? 1 : 0];
    if (s.mode === "feast") return ["feast", c.timeLeft("feast") < 12000 ? 1 : 0];
    if (s.mode === "dungeon") return ["dungeon", s.superOn ? 2 : s.jackpots.length <= 2 ? 1 : 0];
    if (s.mode === "mayhem") return ["mayhem", s.superOn ? 2 : s.jackpots.length <= 2 ? 1 : 0];
    if (s.crocs || c.timeLeft("crocsUp") > 0) return ["crocs", c.timeLeft("crocs") > 15000 ? 0 : 1];
    if (s.stage === "open" || finalReady(s) || c.timeLeft("rush") > 0) return ["siege", 1];
    if (s.stage === "gate") return ["siege", 0];
    const progress = s.goals.length + s.castles + s.lit.length;
    return ["main", progress >= 4 ? 2 : progress >= 1 ? 1 : 0];
  },
  holding: (c) => c.state.rats !== null,
  launchLabel: (c) => (c.state.crocs && c.state.meat > 0 ? `MEAT × ${c.state.meat}` : ""),
  picture: (c) => {
    const s = c.state;
    if (s.rats) return drawRats(s.rats, c.time);
    if (s.show) {
      const t = 1 - c.timeLeft("show") / SHOW_MS[s.show.what];
      const { title, line, n } = s.show;
      if (s.show.what === "castle") return drawCastleFall(t, title, line);
      if (s.show.what === "throw") return drawThrow(t, n, title, line);
      return drawFeast(title, line, t);
    }
    if (s.crocs) return drawCrocs(s.crocs, Math.ceil(c.timeLeft("crocs") / 1000), c.time);
    return null;
  },
  status: (c) => {
    const s = c.state;
    if (!s.launched) return "SHOOT THE LIT ARROW";
    if (s.mode === "crown") return s.crownLeft > 0 ? "SHOOT THE CASTLE" : "STORM THE CROWN";
    if (s.bold) return "ANY LIT SHOT";
    if (s.mode === "feast") {
      return s.feast ? `FUNERAL FEAST ${Math.ceil(c.timeLeft("feast") / 1000)}` : "FUNERAL FEAST";
    }
    if (c.timeLeft("rush") > 0) return `THE BREACH ${short(rushValue(c))}`;
    if (s.superOn) return "SUPER IN THE DUNGEON";
    if (s.mode === "dungeon") return "DUNGEON MULTIBALL";
    if (s.mode === "mayhem") return "MAYHEM MULTIBALL";
    if (finalReady(s)) return "STORM THE CASTLE";
    if (s.stage === "open") return "SHOOT THE CASTLE";
    if (s.played.length === FEATS.length) return "FEAST AT THE WITCH";
    if (s.lit.length > 0) return "MAYHEM AT THE WITCH";
    if (s.crocsReady) return "CROCS AT THE WITCH";
    if (s.ratsLit) return "RATS AT THE WITCH";
    return KNIGHTS[Math.min(s.castles, KNIGHTS.length - 1)] ?? "";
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
    for (let i = 0; i < Math.min(6, s.castles); i++) l[`castle${i + 1}`] = "on";
    if (s.castles < 6) l[`castle${s.castles + 1}`] = "blink";
    for (const f of FEATS) {
      const n = s.steps[f] % 3;
      for (let k = 0; k < 3; k++) if (k < n || s.lit.includes(f)) l[`${f}${k + 1}`] = "on";
    }
    for (const g of s.goals) l[`goal${g[0]?.toUpperCase()}${g.slice(1)}`] = "on";
    for (let k = 0; s.crocs && k < 3; k++) l[`croc${k + 1}`] = "fast";
    if (c.timeLeft("castleHit") > 0 && s.stage !== "fallen") l["castleHit"] = "on";
    if (s.stage === "fallen") l["castleDown"] = "on";
    if (c.timeLeft("catapultUp") > 0) l["catapultUp"] = "on";
    if (c.timeLeft("dragonHit") > 0) l["dragonHit"] = "on";
    if (s.extraLit > 0) l["extraLit"] = "blink";
    if (finalReady(s)) l["crown"] = "fast";
    else if (s.mode === "crown") l["crown"] = "on";
    if (several(s)) {
      for (const shot of s.jackpots) arrow(shot, "blink");
      if (s.feast && s.feast.catapult > 0) arrow("catapult", "blink");
      if (c.timeLeft("rush") > 0) arrow("castle", "fast");
      if (s.superOn) arrow("door", "fast");
      if (s.mode === "crown" ? s.crownLeft > 0 : s.stage === "open") arrow("castle", "fast");
      if (s.extraLit > 0) arrow("witch", "blink");
      return l;
    }
    if (s.locks > 0) l["lock"] = s.locks === 2 ? "blink" : "on";
    for (const shot of SHOTS) arrow(shot, s.steps[FEAT_OF[shot]] % 3 === 2 ? "blink" : "on");
    arrow("catapult", s.steps.catapult % 3 === 2 ? "blink" : "on");
    arrow("door", s.locks === 2 ? "blink" : "on");
    arrow("castle", s.stage === "open" || finalReady(s) ? "fast" : "on");
    if (s.lit.length > 0 || s.played.length === FEATS.length) l["carnival"] = "blink";
    if (s.lit.length > 0 || s.crocsReady || s.extraLit > 0 || s.ratsLit) arrow("witch", "blink");
    if (c.timeLeft("rush") > 0) arrow("castle", "fast");
    if (s.bold) for (const shot of SHOTS) arrow(shot, "fast");
    else if (s.skill) arrow(s.skill, "fast");
    return l;
  },
});
