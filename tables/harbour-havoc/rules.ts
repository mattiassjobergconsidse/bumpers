import { type Ctx, defineRules, format, type Lamps, short } from "@bumpers/rules";
import { drawBattle, drawChoice, drawFall, drawSnap, drawWave } from "./pictures";

/**
 * Harbour Havoc: a giant crab defends its harbour against four rivals and a machine copy of
 * itself. Rule numbers (R-…) are explained in docs/tables/harbour-havoc.md.
 */
const M = 1_000_000;
const SHOTS = [
  "quay",
  "tram",
  "anchor",
  "tower",
  "market",
  "bridge",
  "break",
  "rival",
  "docks",
] as const;
type Shot = (typeof SHOTS)[number];
const NAMES: Record<Shot, string> = {
  quay: "QUAY",
  tram: "NIGHT TRAM",
  anchor: "ANCHOR",
  tower: "TOWER",
  market: "FISH MARKET",
  bridge: "BRIDGE",
  break: "BREAKWATER",
  rival: "IRON GATE",
  docks: "DOCKS",
};
const LOOPS: readonly Shot[] = ["quay", "market", "break"];
/** Four rivals. Each is beaten with its own kind of shot. */
const RIVALS: readonly { name: string; hint: string; shots: readonly Shot[] }[] = [
  { name: "VOLT EEL", hint: "LOOPS", shots: LOOPS },
  { name: "TUNNEL MOLE", hint: "RAMPS", shots: ["tram", "bridge"] },
  { name: "INK SQUID", hint: "TOWER, ANCHOR", shots: ["anchor", "tower"] },
  {
    name: "SEA WALRUS",
    hint: "LIT SHOTS",
    shots: ["quay", "tram", "bridge", "market", "rival"],
  },
];
const NEEDED = 5;
const GOALS = ["Tower", "Iron", "Anchor", "Power", "Loops"] as const;
type Goal = (typeof GOALS)[number];
const TOWER_JACKPOTS: readonly Shot[] = ["quay", "tram", "anchor", "market", "bridge", "break"];
const IRON_JACKPOTS: readonly Shot[] = ["tram", "bridge", "tower"];

type Mode = "none" | "tower" | "iron" | "final";
interface State {
  mode: Mode;
  jackpots: Shot[];
  value: number;
  /** Jackpots added up for the super jackpot. */
  pot: number;
  superOn: boolean;
  damage: number;
  iron: number;
  ironNeed: number;
  /** Gate: open (spinner), up (three targets to hit), or ready to start multiball. */
  gate: "open" | "up" | "ready";
  barrier: boolean[];
  ramps: { tram: number; bridge: number };
  battles: number;
  rivalReady: boolean;
  /** Index while the player is choosing in the docks. */
  choosing: number | null;
  battle: number | null;
  progress: number[];
  /** Shots left in this round, for rivals with several. */
  open: Shot[];
  power: boolean[];
  powerDone: number;
  magnet: boolean;
  anchorHits: number;
  anchorNeed: number;
  loops: number;
  combo: number;
  comboBest: number;
  lastShot: Shot | null;
  whirl: number;
  cannon: number;
  saver: boolean;
  goals: Goal[];
  extraLit: number;
  extraGiven: string[];
  bonusX: number;
  shotsMade: number;
  /** 0 before the launch, 1 on the way round, 2 when the third flipper may shoot. */
  skill: number;
  launched: boolean;
  /** Rivals that are on your side now, and those that have already joined once. */
  allies: number;
  joined: number[];
  /** Made shots until the docks can start a smuggler run. */
  toSmugglers: number;
  /** The shot where the smugglers are, and how many were caught. */
  smuggler: Shot | null;
  caught: number;
  /** What the running picture shows. */
  show: { what: "fall" | "wave" | "snap"; title: string; points: string } | null;
}
type C = Ctx<State>;
/** All points go through here, since an ally can double them. */
const points = (c: C, n: number): number => c.score(c.timeLeft("double") > 0 ? n * 2 : n);

const beaten = (s: State) => s.progress.filter((p) => p >= NEEDED).length;
const finalReady = (s: State) =>
  beaten(s) === RIVALS.length && GOALS.every((g) => s.goals.includes(g));

function goal(c: C, name: Goal): void {
  const s = c.state;
  if (s.goals.includes(name)) return;
  s.goals.push(name);
  s.bonusX++;
  if (s.goals.length === GOALS.length) {
    points(c, 100 * M);
    c.say("HARBOUR IS SAFE", "100M", 3000);
    c.sound("super");
  }
}
function lightExtra(c: C, why: string): void {
  const s = c.state;
  if (s.extraGiven.includes(why)) return;
  s.extraGiven.push(why);
  s.extraLit++;
  if (s.show) return; // Told when the picture is over.
  c.say("EXTRA BALL", "IS LIT AT THE DOCKS", 2500);
  c.sound("award");
}
/** Puts gate and magnet where the state says they should be. */
function settle(c: C): void {
  const s = c.state;
  c.coil("barrier", s.gate === "up" && s.mode !== "final" ? "raise" : "lower");
  c.coil("magnet", s.magnet && s.mode === "none" ? "enable" : "disable");
}

// ------------------------------------------------------------------ pictures on the display

const SHOW_MS = { fall: 2300, wave: 2300, snap: 2200 };
/** Plays a picture. The message that belongs to it comes afterwards. */
function show(c: C, what: "fall" | "wave" | "snap", title: string, text = ""): void {
  c.state.show = { what, title, points: text };
  c.after("show", SHOW_MS[what]);
  c.say("", "", 1);
}

// ------------------------------------------------------------------ allies (R-ALLY)

/** A rival that has felt three hits changes sides. */
function join(c: C, i: number): void {
  const s = c.state;
  if (s.joined.includes(i)) return;
  s.joined.push(i);
  s.allies++;
}
/** The launch button calls an ally: one more ball in a multiball, else double points for 30 s. */
function callAlly(c: C): void {
  const s = c.state;
  if (s.choosing !== null || s.allies <= 0 || !s.launched) return;
  if (s.mode === "none" && c.timeLeft("double") > 0) return;
  s.allies--;
  if (s.mode === "none") {
    c.after("double", 30000);
    c.say("ALLY IS HERE", "DOUBLE POINTS 30 S", 2500);
  } else {
    c.addBalls(1);
    c.ballSave(6000);
    c.say("ALLY IS HERE", "ONE MORE BALL", 2500);
  }
  c.sound("multiball");
}

// ------------------------------------------------------------------ smugglers (R-SMUGGLERS)

const ROUTE: readonly Shot[] = ["quay", "tram", "market", "bridge", "break"];
function startSmugglers(c: C): void {
  const s = c.state;
  s.caught = 0;
  s.toSmugglers = 12;
  c.after("smugglers", 50000);
  moveSmugglers(c);
  c.say("SMUGGLERS", "FOLLOW THE LIT SHOT", 2500);
  c.sound("alarm");
}
function moveSmugglers(c: C): void {
  const s = c.state;
  const next = ROUTE.filter((x) => x !== s.smuggler);
  s.smuggler = next[Math.floor(c.random() * next.length)] ?? "tram";
  c.after("sail", 7000);
}
function smugglerShot(c: C, shot: Shot, boost: number): boolean {
  const s = c.state;
  if (s.smuggler !== shot) return false;
  s.caught++;
  const value = points(c, (4 + 4 * s.caught) * boost * M);
  if (s.caught < 3) {
    moveSmugglers(c);
    c.say(`${s.caught} CAUGHT`, `${short(value)} ${3 - s.caught} LEFT`, 2000);
    c.sound("saucerHit");
    return true;
  }
  endSmugglers(c);
  s.saver = true;
  s.bonusX++;
  show(c, "snap", "SMUGGLERS CAUGHT", short(value + points(c, 20 * M)));
  c.sound("super");
  return true;
}
function endSmugglers(c: C): void {
  c.state.smuggler = null;
  c.cancel("sail");
  c.cancel("smugglers");
}

// ------------------------------------------------------------------ shots

/** Every made shot goes through here. */
function shotMade(c: C, shot: Shot): void {
  const s = c.state;
  s.shotsMade++;
  if (s.toSmugglers > 0 && s.mode === "none") s.toSmugglers--;
  if (s.skill === 2) skillShot(c, shot);
  if (LOOPS.includes(shot)) loop(c, shot);
  const boost = c.timeLeft("aim") > 0 ? 3 : 1;
  // Only a different shot carries a combo on, so the same easy shot can't be milked.
  const flowing = shot !== "anchor" && shot !== "tower" && shot !== "docks";
  const chained = flowing && c.timeLeft("combo") > 0 && s.lastShot !== shot;
  if (flowing) {
    s.combo = chained ? Math.min(9, s.combo + 1) : 1;
    s.comboBest = Math.max(s.comboBest, s.combo);
    s.lastShot = shot;
    c.after("combo", 4500);
  }
  if (jackpot(c, shot, boost)) return;
  if (battleShot(c, shot, boost)) return;
  if (smugglerShot(c, shot, boost)) {
    if (shot === "tram" || shot === "bridge") rampMade(c, shot);
    return;
  }
  if (shot === "tower" || shot === "docks") return;
  const value = points(c, (chained ? 1 + s.combo : 1) * boost * M);
  if (chained) {
    c.say(`${s.combo}-WAY COMBO`, short(value));
    c.sound(`combo+${s.combo - 2}`);
  } else {
    c.say(NAMES[shot], short(value));
    c.sound("shot");
  }
  if (shot === "tram" || shot === "bridge") rampMade(c, shot);
}
/** R-SKILL: the launch feeds the third flipper. The first shot from there counts. */
function skillShot(c: C, shot: Shot): void {
  c.state.skill = 3;
  c.cancel("skill");
  const value = shot === "break" ? 15 : shot === "bridge" ? 10 : 5;
  c.say("SKILL SHOT", short(points(c, value * M)), 2500);
  c.sound("super");
}
/** R-LOOPS: loops in a row are worth more and more. */
function loop(c: C, shot: Shot): void {
  const s = c.state;
  s.loops = c.timeLeft("loops") > 0 ? s.loops + 1 : 1;
  c.after("loops", 7000);
  if (s.loops < 2) return;
  points(c, s.loops * M);
  if (s.loops === 4) {
    goal(c, "Loops");
    c.say("LOOP MASTER", `${NAMES[shot]} ${short(points(c, 20 * M))}`, 2500);
    c.sound("super");
  }
}
/** R-RIVALS: any two ramp shots light the first battle; after that both ramps once. */
function rampMade(c: C, shot: "tram" | "bridge"): void {
  const s = c.state;
  damage(c, 1);
  s.ramps[shot]++;
  if (s.rivalReady || s.battle !== null || beaten(s) === RIVALS.length) return;
  const { tram, bridge: over } = s.ramps;
  if (s.battles === 0 ? tram + over < 2 : tram < 1 || over < 1) return;
  s.rivalReady = true;
  c.say("RIVAL SIGHTED", "SHOOT THE DOCKS", 2500);
  c.sound("alarm");
}

const waiting = new Map<Shot, string>(SHOTS.map((shot) => [shot, `arm-${shot}`] as const));
/** A loop only counts when the ball came in at the low end just before. */
const arm = (shot: Shot) => (c: C) => c.after(waiting.get(shot) as string, 1800);
const finish = (shot: Shot) => (c: C) => {
  const timer = waiting.get(shot) as string;
  if (c.timeLeft(timer) <= 0) return;
  c.cancel(timer);
  shotMade(c, shot);
};

// ------------------------------------------------------------------ tower (R-TOWER)

function damage(c: C, amount: number): void {
  const s = c.state;
  if (s.mode !== "none" || s.damage >= 8) return;
  s.damage = Math.min(8, s.damage + amount);
  if (s.damage < 8) return;
  show(c, "fall", "TOWER IS FALLING");
  c.sound("explosion");
}
function towerHole(c: C): void {
  const s = c.state;
  c.after("towerOut", 900);
  if (s.mode === "tower" && s.superOn) {
    const value = points(c, s.pot);
    s.superOn = false;
    s.pot = 0;
    s.jackpots = [...TOWER_JACKPOTS];
    show(c, "snap", "SUPER JACKPOT", short(value));
    c.sound("super");
    c.after("towerOut", 1800);
    lightExtra(c, "tower");
    return;
  }
  if (s.damage >= 8 && s.mode === "none") {
    s.mode = "tower";
    endSmugglers(c);
    s.jackpots = [...TOWER_JACKPOTS];
    s.value = 5 * M;
    s.pot = 0;
    s.superOn = false;
    goal(c, "Tower");
    c.addBalls(2);
    c.ballSave(15000);
    c.say("TOWER MULTIBALL", "SHOOT THE JACKPOTS", 3500);
    c.sound("multiball");
    c.after("towerOut", 2200);
    settle(c);
    return;
  }
  shotMade(c, "tower");
  if (s.mode !== "none" || s.battle !== null) return;
  points(c, 2 * M);
  damage(c, 2);
  if (s.damage < 8) c.say("TOWER HIT", `${8 - s.damage} WINDOWS LEFT`);
  c.sound("saucerHit");
}

/** Returns true when the shot was a jackpot of a running multiball. */
function jackpot(c: C, shot: Shot, boost: number): boolean {
  const s = c.state;
  if (s.mode === "none" || !s.jackpots.includes(shot)) return false;
  const value = points(c, s.value * boost);
  s.pot += value;
  c.say("JACKPOT", `${NAMES[shot]} ${short(value)}`);
  c.sound("jackpot");
  if (s.mode === "final") {
    s.value += M;
    return true;
  }
  s.value += s.mode === "tower" ? M : 2 * M;
  s.jackpots = s.jackpots.filter((x) => x !== shot);
  if (s.jackpots.length > 0) return true;
  s.superOn = true;
  c.say("SUPER JACKPOT", s.mode === "tower" ? "AT THE TOWER" : "AT THE IRON GATE", 2500);
  c.sound("alarm");
  return true;
}
function endMode(c: C): void {
  const s = c.state;
  if (s.mode === "tower") s.damage = 0;
  if (s.mode === "iron") {
    s.gate = "open";
    s.iron = 0;
    s.ironNeed += 10;
  }
  if (s.mode === "final") {
    c.say("KING TIDE OVER", short(s.pot), 3500);
    s.goals = [];
    s.progress = RIVALS.map(() => 0);
  }
  s.mode = "none";
  s.jackpots = [];
  s.superOn = false;
  settle(c);
}

// ------------------------------------------------------------------ iron crab (R-IRON)

function gateSpin(c: C): void {
  const s = c.state;
  points(c, 100_000);
  c.sound("spinner");
  arm("rival")(c);
  if (s.mode === "iron" && s.superOn) s.pot += 500_000;
  if (s.gate === "up") {
    // A ball behind the raised gate: open for a moment, or it would lie there.
    c.coil("barrier", "lower");
    c.after("gateBack", 2500);
  }
  if (s.mode !== "none" || s.gate !== "open") return;
  s.iron++;
  if (s.iron < s.ironNeed) return;
  s.gate = "up";
  s.barrier = [false, false, false];
  c.say("IRON CRAB WAKES UP", "HIT THE GATE", 3000);
  c.sound("alarm");
  settle(c);
}
function barrierHit(c: C, i: number): void {
  const s = c.state;
  points(c, 500_000);
  c.sound("target");
  if (s.gate !== "up") return;
  s.barrier[i] = true;
  if (!s.barrier.every(Boolean)) return;
  s.gate = "ready";
  c.say("GATE IS OPEN", "SHOOT THE IRON GATE", 3000);
  c.sound("explosion");
  settle(c);
}
function rivalLoop(c: C): void {
  const s = c.state;
  if (s.mode === "iron" && s.superOn) {
    const value = points(c, s.pot * 2);
    s.superOn = false;
    s.pot = 0;
    s.jackpots = [...IRON_JACKPOTS];
    show(c, "snap", "SUPER JACKPOT", short(value));
    c.sound("super");
    lightExtra(c, "iron");
    return;
  }
  if (s.gate === "ready" && s.mode === "none") {
    s.mode = "iron";
    endSmugglers(c);
    s.jackpots = [...IRON_JACKPOTS];
    s.value = 10 * M;
    s.pot = 0;
    s.superOn = false;
    goal(c, "Iron");
    c.addBalls(2);
    c.ballSave(15000);
    c.say("IRON MULTIBALL", "RAMPS AND TOWER", 3500);
    c.sound("multiball");
    settle(c);
    return;
  }
  shotMade(c, "rival");
}

// ------------------------------------------------------------------ rivals (R-RIVALS)

const openRivals = (s: State) =>
  RIVALS.map((_, i) => i).filter((i) => (s.progress[i] ?? 0) < NEEDED);
function choose(c: C, step: number): void {
  const s = c.state;
  if (s.choosing === null) return;
  const list = openRivals(s);
  const at = list.indexOf(s.choosing);
  s.choosing = list[(at + step + list.length) % list.length] ?? s.choosing;
  c.sound("lane");
}
function startBattle(c: C): void {
  const s = c.state;
  if (s.choosing === null) return;
  const rival = RIVALS[s.choosing];
  s.battle = s.choosing;
  endSmugglers(c);
  s.choosing = null;
  s.battles++;
  s.rivalReady = false;
  s.ramps = { tram: 0, bridge: 0 };
  s.open = [...(rival?.shots ?? [])];
  c.cancel("choose");
  c.flippers(true);
  c.after("battle", 60000);
  c.after("docksOut", 1500);
  c.say(rival?.name ?? "", rival?.hint ?? "", 3000);
  c.sound("wave");
}
function battleShot(c: C, shot: Shot, boost: number): boolean {
  const s = c.state;
  if (s.battle === null || !s.open.includes(shot)) return false;
  const rival = RIVALS[s.battle];
  const hits = (s.progress[s.battle] ?? 0) + 1;
  s.progress[s.battle] = hits;
  const value = points(c, (4 + hits) * boost * M);
  s.open = s.open.filter((x) => x !== shot);
  if (s.open.length === 0) s.open = [...(rival?.shots ?? [])];
  if (hits < NEEDED) {
    c.say(`${rival?.name} HIT`, `${NEEDED - hits} TO GO ${short(value)}`, 2000);
    c.sound("saucerHit");
    if (hits === 3) {
      c.after("battle", c.timeLeft("battle") + 10000);
      if (!s.joined.includes(s.battle)) {
        join(c, s.battle);
        c.say("NEW ALLY", "LAUNCH BUTTON CALLS", 2500);
        c.sound("award");
      }
    }
    return true;
  }
  s.battle = null;
  const seconds = Math.ceil(c.timeLeft("battle") / 1000);
  c.cancel("battle");
  const win = points(c, (25 + seconds / 2) * M);
  show(c, "snap", `${rival?.name} BEATEN`, short(win));
  c.sound("super");
  if (beaten(s) === 2) lightExtra(c, "rivals");
  return true;
}
function docks(c: C): void {
  const s = c.state;
  c.after("docksOut", 900);
  if (finalReady(s) && s.mode === "none" && s.battle === null) {
    s.mode = "final";
    endSmugglers(c);
    s.jackpots = [...SHOTS];
    s.value = 20 * M;
    s.pot = 0;
    c.addBalls(3);
    c.ballSave(25000);
    show(c, "wave", "KING TIDE");
    c.sound("multiball");
    settle(c);
  } else if (s.extraLit > 0) {
    s.extraLit--;
    c.extraBall();
    c.say("EXTRA BALL", "", 3000);
    c.sound("knocker");
  } else if (s.rivalReady && s.mode === "none" && c.ballsInPlay === 1) {
    s.choosing = openRivals(s)[0] ?? 0;
    c.cancel("docksOut");
    c.flippers(false);
    c.after("choose", 12000);
    c.say("CHOOSE A RIVAL", "FLIPPERS, THEN LAUNCH", 1500);
    c.sound("wave");
  } else {
    shotMade(c, "docks");
    if (s.mode !== "none") return;
    if (s.toSmugglers <= 0 && s.smuggler === null && s.battle === null && !s.rivalReady) {
      startSmugglers(c);
      return;
    }
    const left = s.toSmugglers;
    c.say("DOCKS", left > 0 ? `SMUGGLERS IN ${left}` : short(points(c, M)));
    c.sound("lock");
  }
}

// ------------------------------------------------------------------ smaller things

/** R-ANCHOR: hits on the captive ball start a hurry-up on the bridge. */
function anchor(c: C): void {
  const s = c.state;
  shotMade(c, "anchor");
  if (s.mode !== "none") return;
  s.anchorHits++;
  if (s.anchorHits < s.anchorNeed) return;
  s.anchorHits = 0;
  s.anchorNeed++;
  c.after("hurry", 20000);
  c.say("BRIDGE IS OUT", "SHOOT THE BRIDGE", 2500);
  c.sound("alarm");
}
const hurryValue = (c: C) => Math.max(5, Math.round((40 * c.timeLeft("hurry")) / 20000)) * M;
function bridge(c: C): void {
  if (c.timeLeft("hurry") > 0) {
    const value = points(c, hurryValue(c));
    c.cancel("hurry");
    goal(c, "Anchor");
    c.say("BRIDGE SAVED", short(value), 3000);
    c.sound("super");
  }
  shotMade(c, "bridge");
}
/** R-POWER: all three light the magnet; twice also starts the storm on the middle spinner. */
function power(c: C, i: number): void {
  const s = c.state;
  points(c, 300_000);
  c.sound("target");
  if (s.power[i]) return;
  s.power[i] = true;
  if (!s.power.every(Boolean)) return;
  s.power = [false, false, false];
  s.powerDone++;
  s.magnet = true;
  if (s.powerDone % 2 === 0) {
    c.after("storm", 20000);
    c.say("ELECTRIC STORM", "SPIN THE FISH MARKET", 3000);
    c.sound("wave");
  } else {
    c.say("MAGNET IS LIT", "SHOOT A LOOP", 2500);
    c.sound("award");
  }
  settle(c);
}
function magnet(c: C): void {
  c.state.magnet = false;
  c.state.skill = Math.min(c.state.skill, 1);
  c.after("magnetOut", 5000);
  c.say("MAGNET HOLDS IT", "LEFT FLIPPER DROPS IT", 5000);
  c.sound("lock");
}
function magnetDrop(c: C): void {
  if (c.timeLeft("magnetOut") <= 0) return;
  c.cancel("magnetOut");
  release(c);
}
function release(c: C): void {
  c.coil("magnet", "fire");
  c.coil("magnet", "disable");
  c.after("aim", 7000);
  c.say("NEXT SHOT X3", "", 1500);
}
function whirl(c: C): void {
  const s = c.state;
  points(c, 200_000);
  c.sound("bumper");
  if (++s.whirl % 12 !== 0) return;
  const awards = [
    () => c.say("WHIRLPOOL", short(points(c, 10 * M))),
    () => {
      s.bonusX++;
      c.say("WHIRLPOOL", `BONUS ${s.bonusX}X`);
    },
    () => {
      s.magnet = true;
      settle(c);
      c.say("WHIRLPOOL", "MAGNET IS LIT");
    },
  ];
  awards[Math.floor(c.random() * awards.length)]?.();
  c.sound("award");
}
function cannon(c: C): void {
  const s = c.state;
  points(c, 500_000);
  c.sound("target");
  if (++s.cannon % 3 !== 0 || s.saver) return;
  s.saver = true;
  c.say("LIFEBOAT IS READY", "SAVES THE SIDE LANES", 2500);
  c.sound("award");
}
function sideLane(c: C): void {
  const s = c.state;
  points(c, 250_000);
  if (!s.saver) return;
  s.saver = false;
  c.ballSave(5000);
  c.say("LIFEBOAT", "BALL SAVED", 2500);
  c.sound("save");
}
function reverse(c: C): void {
  points(c, 100_000);
  c.sound("spinner");
}

export default defineRules<State>({
  ballSaveMs: 15000,
  initial: () => ({
    mode: "none",
    jackpots: [],
    value: 0,
    pot: 0,
    superOn: false,
    damage: 0,
    iron: 0,
    ironNeed: 15,
    gate: "open",
    barrier: [false, false, false],
    ramps: { tram: 0, bridge: 0 },
    battles: 0,
    rivalReady: false,
    choosing: null,
    battle: null,
    progress: RIVALS.map(() => 0),
    open: [],
    power: [false, false, false],
    powerDone: 0,
    magnet: false,
    anchorHits: 0,
    anchorNeed: 3,
    loops: 0,
    combo: 0,
    comboBest: 0,
    lastShot: null,
    whirl: 0,
    cannon: 0,
    saver: false,
    goals: [],
    extraLit: 0,
    extraGiven: [],
    bonusX: 1,
    shotsMade: 0,
    skill: 0,
    launched: false,
    allies: 0,
    joined: [],
    toSmugglers: 6,
    smuggler: null,
    caught: 0,
    show: null,
  }),
  onBallStart: (c) => {
    const s = c.state;
    if (s.mode !== "none") endMode(c);
    // A battle that was cut short can be started again at once.
    if (s.battle !== null || s.choosing !== null) s.rivalReady = true;
    s.battle = null;
    s.choosing = null;
    s.skill = 0;
    s.launched = false;
    s.smuggler = null;
    s.show = null;
    s.combo = 0;
    s.loops = 0;
    settle(c);
  },
  onMultiballEnd: (c) => {
    if (c.state.mode !== "none") endMode(c);
  },
  bonus: (c) => {
    const s = c.state;
    const points = (s.shotsMade * 300_000 + beaten(s) * 10 * M + s.comboBest * M) * s.bonusX;
    s.bonusX = 1 + s.goals.length;
    return points;
  },
  on: {
    launched: (c) => {
      c.state.launched = true;
      if (c.state.skill === 0) c.state.skill = 1;
    },
    "input:left": (c) => {
      choose(c, -1);
      magnetDrop(c);
    },
    "input:right": (c) => choose(c, 1),
    "input:launch": (c) => (c.state.choosing === null ? callAlly(c) : startBattle(c)),
    "switch:quayLow": (c) => {
      const s = c.state;
      if (s.skill === 1) {
        s.skill = 2;
        c.after("skill", 8000);
        return;
      }
      arm("quay")(c);
    },
    "switch:quayTop": finish("quay"),
    "switch:marketLow": arm("market"),
    "switch:marketTop": finish("market"),
    "switch:breakLow": arm("break"),
    "switch:breakTop": finish("break"),
    "switch:tramMade": (c) => shotMade(c, "tram"),
    "switch:bridgeMade": bridge,
    "switch:towerHole": towerHole,
    "switch:anchor": anchor,
    "switch:docks": docks,
    "switch:spinR": gateSpin,
    "switch:rivalBack": (c) => {
      if (c.timeLeft("arm-rival") <= 0) return;
      c.cancel("arm-rival");
      rivalLoop(c);
    },
    "switch:spinL": reverse,
    "switch:spinC": (c) => {
      const storm = c.timeLeft("storm") > 0;
      points(c, storm ? M : 100_000);
      c.sound("spinner");
      if (!storm || c.state.goals.includes("Power")) return;
      goal(c, "Power");
      c.say("ELECTRIC STORM", "1M FOR EACH SPIN", 2000);
    },
    "switch:barrier1": (c) => barrierHit(c, 0),
    "switch:barrier2": (c) => barrierHit(c, 1),
    "switch:barrier3": (c) => barrierHit(c, 2),
    "switch:power1": (c) => power(c, 0),
    "switch:power2": (c) => power(c, 1),
    "switch:power3": (c) => power(c, 2),
    "switch:magnet": magnet,
    "switch:whirl": whirl,
    "switch:cannon": cannon,
    "switch:outL": sideLane,
    "switch:outR": sideLane,
    "switch:inL": (c) => {
      points(c, 250_000);
      c.sound("lane");
    },
    "switch:inR": (c) => {
      points(c, 250_000);
      c.sound("lane");
    },
    "switch:slingL": (c) => {
      points(c, 50_000);
      c.sound("sling");
    },
    "switch:slingR": (c) => {
      points(c, 50_000);
      c.sound("sling");
    },
    "timer:skill": (c) => {
      c.state.skill = 3;
    },
    "timer:gateBack": settle,
    "timer:show": (c) => {
      const s = c.state;
      const what = s.show?.what;
      s.show = null;
      if (what === "fall") c.say("TOWER IS FALLING", "SHOOT THE TOWER", 2500);
      else if (what === "wave") c.say("KING TIDE", "EVERY SHOT COUNTS", 2500);
      else if (s.extraLit > 0) c.say("EXTRA BALL", "IS LIT AT THE DOCKS", 2500);
    },
    "timer:sail": moveSmugglers,
    "timer:smugglers": (c) => {
      endSmugglers(c);
      c.say("SMUGGLERS ESCAPED");
    },
    "timer:double": () => {},
    "timer:towerOut": (c) => c.coil("towerHole", "fire"),
    "timer:docksOut": (c) => c.coil("docks", "fire"),
    "timer:magnetOut": release,
    "timer:choose": startBattle,
    "timer:battle": (c) => {
      const s = c.state;
      s.battle = null;
      s.rivalReady = true;
      c.say("RIVAL GOT AWAY", "TRY THE DOCKS AGAIN", 2500);
      c.sound("drain");
    },
    "timer:hurry": (c) => c.say("BRIDGE HAS SUNK"),
    "timer:storm": (c) => c.say("STORM IS OVER"),
  },
  music: (c) => {
    const s = c.state;
    if (!s.launched) return ["waiting", 0];
    if (s.mode === "final") return ["king", s.pot >= 200 * M ? 1 : 0];
    if (s.mode === "tower") return ["tower", s.superOn ? 2 : s.jackpots.length <= 3 ? 1 : 0];
    if (s.mode === "iron") return ["iron", s.superOn ? 2 : 1];
    if (s.battle !== null || s.choosing !== null) {
      return ["battle", (s.progress[s.battle ?? -1] ?? 0) >= 3 ? 1 : 0];
    }
    if (s.smuggler) return ["hurry", s.caught > 0 ? 1 : 0];
    if (c.timeLeft("hurry") > 0) return ["hurry", c.timeLeft("hurry") < 8000 ? 1 : 0];
    if (c.timeLeft("storm") > 0) return ["hurry", c.timeLeft("storm") < 8000 ? 1 : 0];
    if (s.gate !== "open") return ["iron", 0];
    const progress = s.goals.length + beaten(s) + Number(s.damage >= 5) + Number(s.rivalReady);
    return ["main", progress >= 3 ? 2 : progress >= 1 ? 1 : 0];
  },
  holding: (c) => c.state.choosing !== null,
  launchLabel: (c) => {
    const s = c.state;
    if (s.choosing !== null) return "START";
    const useful = s.mode !== "none" || c.timeLeft("double") <= 0;
    return s.allies > 0 && s.launched && useful ? `ALLY × ${s.allies}` : "";
  },
  picture: (c) => {
    const s = c.state;
    if (s.show) {
      const t = 1 - c.timeLeft("show") / SHOW_MS[s.show.what];
      if (s.show.what === "fall") return drawFall(t);
      if (s.show.what === "wave") return drawWave(t);
      return drawSnap(s.show.title, s.show.points, t);
    }
    if (s.choosing !== null) {
      const rival = RIVALS[s.choosing];
      const left = NEEDED - (s.progress[s.choosing] ?? 0);
      const hint = Math.floor(c.time / 1800) % 2 ? `${left} HITS` : (rival?.hint ?? "");
      return drawChoice(s.choosing, rival?.name ?? "", hint, c.time);
    }
    if (s.battle === null || s.mode !== "none") return null;
    return drawBattle(
      s.battle,
      RIVALS[s.battle]?.name ?? "",
      s.progress[s.battle] ?? 0,
      NEEDED,
      Math.ceil(c.timeLeft("battle") / 1000),
      format(c.total),
      c.time,
    );
  },
  status: (c) => {
    const s = c.state;
    if (s.skill === 0) return "USE THE TOP FLIPPER";
    if (s.battle !== null) {
      return `${RIVALS[s.battle]?.name} ${Math.ceil(c.timeLeft("battle") / 1000)}`;
    }
    if (s.smuggler) return `SMUGGLERS ${Math.ceil(c.timeLeft("smugglers") / 1000)}`;
    if (c.timeLeft("double") > 0) return `DOUBLE ${Math.ceil(c.timeLeft("double") / 1000)}`;
    if (c.timeLeft("hurry") > 0) return `BRIDGE ${short(hurryValue(c))}`;
    if (c.timeLeft("storm") > 0) return `STORM ${Math.ceil(c.timeLeft("storm") / 1000)}`;
    if (s.superOn) return s.mode === "tower" ? "SUPER AT THE TOWER" : "SUPER AT THE GATE";
    if (s.mode === "tower") return "TOWER MULTIBALL";
    if (s.mode === "iron") return "IRON MULTIBALL";
    if (s.mode === "final") return "KING TIDE";
    if (finalReady(s)) return "KING TIDE AT DOCKS";
    if (s.damage >= 8) return "TOWER IS READY";
    if (s.gate === "ready") return "IRON GATE IS READY";
    if (s.rivalReady) return "RIVAL AT THE DOCKS";
    return "";
  },
  lamps: (c) => {
    const s = c.state;
    const l: Lamps = {};
    const arrow = (shot: Shot, how: "on" | "blink" | "fast") => {
      l[`${shot}Arrow`] = how;
    };
    if (c.ballSaved) l["shootAgain"] = "blink";
    else if (c.extraBalls > 0) l["shootAgain"] = "on";
    for (let i = 0; i < 8; i++) if (i < 8 - s.damage) l[`damage${i + 1}`] = "on";
    const sunk = s.mode === "tower" ? 4 : Math.floor(s.damage / 2);
    for (let i = 0; i < sunk; i++) l[`floor${i + 1}`] = "on";
    s.power.forEach((on, i) => {
      l[`power${i + 1}Lamp`] = on ? "on" : "blink";
    });
    s.barrier.forEach((on, i) => {
      if (s.gate === "up") l[`barrierLamp${i + 1}`] = on ? "on" : "fast";
    });
    for (const g of s.goals) l[`goal${g}`] = "on";
    s.progress.forEach((p, i) => {
      if (p >= NEEDED) l[`rival${i + 1}`] = "on";
      else if (s.battle === i || s.choosing === i) l[`rival${i + 1}`] = "fast";
      else if (p > 0) l[`rival${i + 1}`] = "blink";
    });
    if (s.saver) {
      l["outLLamp"] = "on";
      l["outRLamp"] = "on";
    }
    if (s.magnet) l["magnetLit"] = "blink";
    if (s.extraLit > 0) l["extraLit"] = "blink";
    if (s.rivalReady && s.mode === "none") l["raidLit"] = "blink";
    if (finalReady(s)) l["final"] = "fast";
    else if (s.mode === "final") l["final"] = "on";
    if (s.mode !== "none") {
      for (const shot of s.jackpots) arrow(shot, "blink");
      if (s.superOn) arrow(s.mode === "tower" ? "tower" : "rival", "fast");
      l["hero"] = "on";
      if (s.mode === "iron") l["rival"] = "on";
      return l;
    }
    if (s.gate !== "open") l["rival"] = "on";
    if (s.gate === "ready") arrow("rival", "fast");
    if (s.damage >= 8) {
      l["towerLit"] = "blink";
      arrow("tower", "fast");
    }
    if (s.rivalReady || s.extraLit > 0) arrow("docks", "blink");
    if (s.battle !== null) for (const shot of s.open) arrow(shot, "blink");
    else {
      if (!s.rivalReady && (s.battles === 0 || s.ramps.tram < 1)) arrow("tram", "on");
      if (!s.rivalReady && (s.battles === 0 || s.ramps.bridge < 1)) arrow("bridge", "on");
    }
    if (s.smuggler) arrow(s.smuggler, "fast");
    if (s.toSmugglers <= 0 && !s.smuggler && s.battle === null) arrow("docks", "blink");
    if (c.timeLeft("hurry") > 0) arrow("bridge", "fast");
    if (c.timeLeft("storm") > 0) arrow("market", "fast");
    if (s.skill === 2)
      for (const shot of ["break", "bridge", "rival"] as const) arrow(shot, "fast");
    if (c.timeLeft("loops") > 0) for (const shot of LOOPS) l[`${shot}Arrow`] ??= "blink";
    return l;
  },
});
