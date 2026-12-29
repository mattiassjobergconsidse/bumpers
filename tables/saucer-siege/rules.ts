import type { DotDrawing } from "@bumpers/format";
import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";
import { drawGunner, type Gunner, gunnerBomb, newGunner, stepGunner, TICK_MS } from "./gunner";

/**
 * The rules, written from docs/tables/saucer-siege.md. Rule names in the
 * comments (R-…) refer to that file.
 */
const M = 1_000_000;
const SHOTS = ["leftLoop", "leftRamp", "rightRamp", "rightLoop"] as const;
type Shot = (typeof SHOTS)[number];
const ALL = [...SHOTS, "lockRamp"] as const;
type AnyShot = (typeof ALL)[number];
const NAMES: Record<Shot, string> = {
  leftLoop: "SEARCHLIGHT",
  leftRamp: "SKY HOOK",
  rightRamp: "ROCKET ROAD",
  rightLoop: "THUNDER RUN",
};
const LETTERS = ["inv1", "inv2", "inv3", "inv4", "inv5", "inv6", "inv7"] as const;
type Letter = (typeof LETTERS)[number];
const GROUP: Record<Letter, string> = {
  inv1: "figM",
  inv2: "figM",
  inv3: "figM",
  inv4: "figT",
  inv5: "figI",
  inv6: "figN",
  inv7: "figN",
};
const LANES = ["outL", "inL", "inR", "outR"] as const;
const GOALS = ["Super", "Jets", "Invaders", "Assault", "Mothership", "Combo"] as const;
type Goal = (typeof GOALS)[number];
type Mode = "none" | "multiball" | "assault" | "invaders" | "blackout" | "final";
const FIGURES = ["figM", "figT", "figI", "figN"] as const;
const STOW_MS = 15000;

interface State {
  skill: 0 | 1 | -1;
  skillValue: number;
  topLanes: [boolean, boolean];
  lanes: boolean[];
  shots: Record<Shot, number>;
  hurry: number;
  shield: [boolean, boolean, boolean];
  shieldDown: boolean;
  /** 0 = no attack wave. */
  waveHits: number;
  wavesWon: number;
  shipHits: number;
  waveOn: boolean;
  letters: Letter[];
  alertReady: boolean;
  /** Invaders left in a running Invader Alert. */
  attack: string[];
  locks: number;
  locksLit: number;
  multiballs: number;
  mode: Mode;
  jackpots: AnyShot[];
  jackpotValue: number;
  superOn: number;
  superValue: number;
  jets: number;
  jetsNeeded: number;
  jetFrenzy: boolean;
  combo: number;
  bonusX: number;
  invadersHit: number;
  shotsMade: number;
  luck: boolean;
  /** Extra balls waiting in the scoop. */
  extraLit: number;
  waveExtraGiven: boolean;
  laneSets: number;
  /** False until the ball has been launched. */
  launched: boolean;
  /** The harder skill shot is running. */
  superSkill: boolean;
  /** Jackpots since the last big one in Full Assault. */
  assaultCount: number;
  /** The super jackpot stays a little longer when multiball ends. */
  lastChance: boolean;
  bombs: number;
  /** Where the impostor hides. */
  impostor: string | null;
  blackoutHits: number;
  gunner: Gunner | null;
  holdBonus: boolean;
  /** Lucky finds that come only once per game, and the last one given. */
  luckyGiven: string[];
  luckyLast: string;
  goals: Goal[];
  finalScore: number;
}
type C = Ctx<State>;

const goal = (c: C, g: Goal) => {
  if (!c.state.goals.includes(g)) c.state.goals.push(g);
};
const lightExtra = (c: C) => {
  c.state.extraLit++;
  c.say("EXTRA BALL", "IS LIT AT THE SCOOP", 2500);
  c.sound("award");
};
const finalReady = (s: State) => s.goals.length === GOALS.length && s.mode === "none";

// ------------------------------------------------------------------ gates and motors

/** Puts every motor, gate and diverter where the state says it belongs. */
function settle(c: C): void {
  const s = c.state;
  const free = s.mode === "none" || s.mode === "invaders";
  const round = s.mode !== "none" || s.superSkill;
  c.coil("lockDiverter", free && s.locksLit > 0 ? "enable" : "disable");
  // A finished loop runs all the way round; an unfinished one drops into the jets.
  c.coil("rightGate", s.shots.leftLoop >= 3 || round ? "enable" : "disable");
  c.coil("leftGate", s.shots.rightLoop >= 3 || round ? "enable" : "disable");
  c.coil("shield", s.shieldDown && s.mode !== "blackout" ? "lower" : "raise");
}

// ------------------------------------------------------------------ super skill shot

/** R-SKILL-2: hold the left flipper at launch, and the ball runs all the way round. */
function launched(c: C): void {
  const s = c.state;
  s.launched = true;
  if (s.skill < 0 || c.ballsInPlay !== 1 || !c.held("left")) return;
  s.superSkill = true;
  c.after("superSkill", 14000);
  c.say("SUPER SKILL SHOT", "SHOOT FLASHING ARROWS", 3000);
  c.sound("wave");
  settle(c);
}
function endSuperSkill(c: C): void {
  if (!c.state.superSkill) return;
  c.state.superSkill = false;
  c.cancel("superSkill");
  settle(c);
}
/** 50M, and all three steps of the shot at once. */
function superSkillShot(c: C, shot: Shot): void {
  const s = c.state;
  endSuperSkill(c);
  const value = c.score(50 * M);
  s.shots[shot] = 3;
  s.combo = 1;
  c.after("combo", 5000);
  c.say("SUPER SKILL SHOT", `${NAMES[shot]} ${short(value)}`, 3000);
  c.sound("super");
  if (SHOTS.every((x) => s.shots[x] >= 3)) startAssault(c);
  else settle(c);
}

// ------------------------------------------------------------------ ramps and loops

/** R-SHOT, R-COMBO, R-JACKPOT */
function shotMade(c: C, shot: AnyShot): void {
  const s = c.state;
  s.shotsMade++;
  if (s.superSkill) {
    if (shot !== "lockRamp") {
      superSkillShot(c, shot);
      return;
    }
    endSuperSkill(c);
  }
  const comboRunning = c.timeLeft("combo") > 0;
  if (jackpot(c, shot)) return;
  if (s.mode !== "multiball" && s.mode !== "assault") {
    s.combo = comboRunning ? s.combo + 1 : 1;
    c.after("combo", 5000);
    if (s.combo >= 2) {
      const value = c.score(s.combo * 10 * M);
      c.say(`${s.combo}-WAY COMBO`, short(value));
      c.sound(`combo+${s.combo - 2}`);
      if (s.combo >= 5) goal(c, "Combo");
    }
  }
  if (shot === "lockRamp") return;
  if (s.mode === "none" || s.mode === "invaders") advanceShot(c, shot);
}

function advanceShot(c: C, shot: Shot): void {
  const s = c.state;
  const level = s.shots[shot];
  if (level >= 3) {
    c.score(10 * M);
    c.sound("shot");
    return;
  }
  s.shots[shot] = level + 1;
  const value = c.score((20 + 5 * level) * M);
  c.sound("shot");
  if (s.combo < 2) c.say(NAMES[shot], `${level + 1} OF 3 · ${short(value)}`);
  if (level + 1 === 3) {
    if (SHOTS.every((x) => s.shots[x] >= 3)) {
      if (s.hurry === 3) c.score(1000 * M);
      startAssault(c);
      return;
    }
    // R-HURRY
    s.hurry++;
    c.after("hurry", 20000);
    c.say("HURRY-UP", "SHOOT THE SAUCER", 2500);
    c.sound("alarm");
  }
  settle(c);
}
const hurryValue = (c: C) => {
  const top = [0, 100, 300, 500][Math.min(3, c.state.hurry)] ?? 0;
  return Math.max(25, Math.round((top * c.timeLeft("hurry")) / 20000)) * M;
};
function collectHurry(c: C): void {
  if (c.timeLeft("hurry") <= 0) return;
  const value = c.score(hurryValue(c));
  c.cancel("hurry");
  c.state.hurry = 0;
  c.say("HURRY-UP", short(value));
  c.sound("jackpot");
}

/** Multiball scoring. True when the shot was used up as a jackpot. */
function jackpot(c: C, shot: AnyShot): boolean {
  const s = c.state;
  if (s.mode === "none" && !s.lastChance) return false;
  if (s.mode === "blackout") {
    c.score(5 * M);
    c.sound("shot");
    return true;
  }
  if (s.mode === "final") {
    s.finalScore += c.score(100 * M);
    c.say("DIRECT HIT", short(s.finalScore));
    c.sound("jackpot");
    if (s.finalScore >= 5000 * M) {
      c.score(5000 * M);
      c.say("THE CITY IS SAVED", "5B", 5000);
      s.goals = [];
      endMode(c);
    }
    return true;
  }
  if (s.superOn >= 0) {
    if (ALL[s.superOn] !== shot) return false;
    const value = c.score(s.superValue);
    c.say("SUPER JACKPOT", short(value), 3000);
    c.sound("super");
    goal(c, "Super");
    s.superValue = Math.min(1000 * M, s.superValue + 250 * M);
    s.superOn = -1;
    if (s.lastChance) endLastChance(c);
    else s.jackpots = [...ALL];
    return true;
  }
  if (!s.jackpots.includes(shot)) return false;
  if (s.mode === "assault" && shot === "lockRamp") {
    const big = c.score((100 + 15 * s.assaultCount) * M);
    s.assaultCount = 0;
    c.say("BIG JACKPOT", short(big), 2500);
    c.sound("super");
    return true;
  }
  const value = c.score(s.jackpotValue);
  c.say("JACKPOT", short(value));
  c.sound("jackpot");
  if (s.mode === "assault") {
    s.assaultCount++;
    s.jackpotValue = Math.min(200 * M, s.jackpotValue + 5 * M);
    return true;
  }
  s.jackpotValue = Math.min(200 * M, s.jackpotValue + 10 * M);
  if (s.mode === "invaders") return true;
  s.jackpots = s.jackpots.filter((x) => x !== shot);
  if (s.jackpots.length === 0) {
    s.superOn = 0;
    c.after("superMoves", 5000);
    c.say("SUPER JACKPOT", "IS LIT");
  }
  return true;
}

// ------------------------------------------------------------------ multiballs

/** R-LOCK: the hole is a popper; locked balls are only counted. */
function lock(c: C): void {
  const s = c.state;
  c.after("lockOut", 700);
  if (s.locksLit <= 0) return;
  s.locksLit--;
  addLock(c);
}
function addLock(c: C): void {
  const s = c.state;
  s.locks++;
  if (s.locks < 3) {
    c.say(`BALL ${s.locks} LOCKED`);
    c.sound("lock");
    settle(c);
    return;
  }
  startMultiball(c);
}
function startMultiball(c: C): void {
  const s = c.state;
  endLastChance(c);
  s.locks = 0;
  s.locksLit = 0;
  s.multiballs++;
  s.mode = "multiball";
  s.jackpots = [...ALL];
  s.jackpotValue = Math.max(60 * M, Math.min(s.jackpotValue, 200 * M));
  s.superOn = -1;
  c.addBalls(2);
  c.ballSave(12000);
  c.say("MULTIBALL", "SHOOT RAMPS AND LOOPS", 3500);
  c.sound("multiball");
  settle(c);
}
function startAssault(c: C): void {
  const s = c.state;
  goal(c, "Assault");
  endLastChance(c);
  s.assaultCount = 0;
  const add = Math.max(0, 4 - c.ballsInPlay);
  s.mode = "assault";
  s.hurry = 0;
  c.cancel("hurry");
  s.jackpots = [...ALL];
  s.jackpotValue = 50 * M;
  s.superOn = -1;
  for (const x of SHOTS) s.shots[x] = 0;
  c.addBalls(add);
  c.ballSave(12000);
  c.say("FULL ASSAULT", "4 BALLS", 3500);
  c.sound("multiball");
  settle(c);
}
function endMode(c: C): void {
  const s = c.state;
  s.lastChance = s.mode === "multiball" && s.superOn >= 0;
  if (s.mode === "blackout") {
    c.ballSave(4000);
    c.say("POWER RESTORED", `${s.blackoutHits} SHIELD HITS`, 2500);
  }
  s.mode = "none";
  s.jackpots = [];
  if (s.lastChance) {
    c.after("lastChance", 10000);
    c.say("LAST CHANCE", "SHOOT SUPER JACKPOT", 2500);
    c.sound("alarm");
  } else {
    s.superOn = -1;
    c.cancel("superMoves");
  }
  settle(c);
}
function endLastChance(c: C): void {
  const s = c.state;
  if (!s.lastChance) return;
  s.lastChance = false;
  s.superOn = -1;
  c.cancel("lastChance");
  c.cancel("superMoves");
}

// ------------------------------------------------------------------ Blackout (R-BLACKOUT)

/** The power is out. Three balls, and only the shield counts. */
function startBlackout(c: C): void {
  const s = c.state;
  endLastChance(c);
  s.mode = "blackout";
  s.blackoutHits = 0;
  c.addBalls(2);
  c.ballSave(20000);
  c.say("BLACKOUT", "SHOOT THE SHIELD", 3500);
  c.sound("blackout");
  settle(c);
}
function blackoutHit(c: C): void {
  const s = c.state;
  s.blackoutHits++;
  const big = s.blackoutHits >= 20 && s.blackoutHits % 10 === 0;
  const value = c.score((big ? 250 : 50) * M);
  c.sound(big ? "super" : "saucerHit");
  c.say(big ? "DIRECT CONTACT" : `HIT ${s.blackoutHits}`, short(value));
  // Light up the table for a moment, but never often enough to flicker.
  if (c.timeLeft("flashWait") <= 0) {
    c.after("flash", 160);
    c.after("flashWait", 900);
  }
  if (s.blackoutHits === 10) lightExtra(c);
}

// ------------------------------------------------------------------ Rooftop Gunner (R-GUNNER)

function startGunner(c: C): void {
  c.state.gunner = newGunner();
  c.cancel("scoopOut");
  c.flippers(false);
  c.after("gunner", 3200);
  c.say("ROOFTOP GUNNER", "FLIPPERS MOVE THE GUN", 3200);
  c.sound("wave");
}
function playGunner(c: C): void {
  const g = c.state.gunner;
  if (!g) return;
  for (const e of stepGunner(g, c.held("left"), c.held("right"), () => c.random())) {
    if (e === "zap") c.sound("zap");
    else if (e === "hit") {
      c.score(5 * M);
      c.sound("pop");
    } else if (e === "bossHit") {
      c.score(2 * M);
      c.sound("target");
    } else if (e === "boss") c.sound("alarm");
    else if (e === "plane") {
      c.state.extraLit++;
      c.sound("award");
    } else {
      endGunner(c, e === "won");
      return;
    }
  }
  c.after("gunner", TICK_MS);
}
function endGunner(c: C, won: boolean): void {
  const s = c.state;
  const hits = s.gunner?.hits ?? 0;
  s.gunner = null;
  if (won) {
    c.score(500 * M);
    c.say("THE SKY IS CLEAR", "500M", 3500);
    c.sound("super");
  } else {
    c.say("THEY HAVE LANDED", `${hits} SHOT DOWN`, 3000);
    c.sound("explosion");
  }
  c.flippers(true);
  c.after("scoopOut", 1800);
}

// ------------------------------------------------------------------ Impostor and bombs

const impostorValue = (c: C) =>
  Math.max(25, Math.round((150 * c.timeLeft("impostor")) / STOW_MS)) * M;
/** R-IMPOSTOR: one invader hides behind its targets. */
function startImpostor(c: C): void {
  c.state.impostor = FIGURES[Math.floor(c.random() * FIGURES.length)] ?? "figM";
  c.after("impostor", STOW_MS);
  c.say("IMPOSTOR", "HIT FLASHING TARGETS", 2500);
  c.sound("alarm");
}
function catchImpostor(c: C): void {
  const s = c.state;
  const value = c.score(impostorValue(c));
  s.impostor = null;
  s.invadersHit++;
  c.cancel("impostor");
  if (s.attack.length === 0) s.alertReady = true;
  c.say("IMPOSTOR CAUGHT", `${short(value)} + 2 BOMBS`, 3000);
  c.sound("explosion");
  addBombs(c, 2);
}
const addBombs = (c: C, n: number) => {
  c.state.bombs = Math.min(9, c.state.bombs + n);
};
/** R-BOMB: the launch button drops an H-bomb on one invader. */
function launchButton(c: C): void {
  const s = c.state;
  if (s.gunner) {
    // Not before the game has begun.
    if (s.gunner.tick === 0) return;
    const had = s.gunner.bomb;
    c.score(gunnerBomb(s.gunner) * 5 * M);
    if (had) c.sound("bomb");
    return;
  }
  const target = s.attack[0];
  if (!target || s.bombs <= 0) return;
  s.bombs--;
  c.sound("bomb");
  invaderHit(c, target);
}

// ------------------------------------------------------------------ saucer

const waveNumber = (s: State) => s.wavesWon + 1;
/** Hits needed: 3, 6, 9, 12, 15 (R-WAVE). */
const waveNeeds = (s: State) => waveNumber(s) * 3;

function shieldHit(c: C, i: 0 | 1 | 2): void {
  const s = c.state;
  collectHurry(c);
  if (s.mode === "blackout") {
    blackoutHit(c);
    return;
  }
  if (s.superSkill) {
    endSuperSkill(c);
    if (!s.shieldDown) {
      c.score(50 * M);
      s.shield = [true, true, true];
      startWave(c);
      c.say("SUPER SKILL SHOT", "SHIELD IS DOWN 50M", 3000);
      c.sound("super");
      return;
    }
  }
  c.score(2 * M);
  c.sound("target");
  if (s.shieldDown || s.mode === "assault") return;
  s.shield[i] = true;
  if (s.shield.every(Boolean)) startWave(c);
}
function startWave(c: C): void {
  const s = c.state;
  s.shieldDown = true;
  s.waveOn = true;
  s.waveHits = 0;
  s.shipHits = 0;
  const mothership = s.wavesWon >= 5;
  c.coil("saucerDrop", mothership ? "lower" : "raise");
  c.say(mothership ? "MOTHERSHIP" : `SAUCER RAID ${waveNumber(s)}`, "SHOOT THE SAUCER", 2500);
  c.sound("wave");
  settle(c);
}
function saucerHit(c: C): void {
  const s = c.state;
  endSuperSkill(c);
  collectHurry(c);
  if (!s.waveOn || s.wavesWon >= 5) {
    c.score(5 * M);
    return;
  }
  if (s.waveHits >= waveNeeds(s)) {
    c.score(5 * M);
    return;
  }
  s.waveHits++;
  const left = waveNeeds(s) - s.waveHits;
  const value = c.score((40 + 10 * waveNumber(s)) * M);
  c.sound("saucerHit");
  if (left > 0) c.say(`${left} MORE HIT${left > 1 ? "S" : ""}`, short(value));
  else {
    c.coil("saucerDrop", "lower");
    c.cancel("dropUp");
    c.say("DESTROY THE SAUCER", "SHOOT THE CENTRE HOLE", 3000);
  }
}
function saucerHole(c: C): void {
  const s = c.state;
  collectHurry(c);
  c.after("saucerOut", 900);
  if (!s.waveOn) return;
  if (s.wavesWon >= 5) {
    s.shipHits++;
    if (s.shipHits < 10) {
      c.score(100 * M);
      c.say("MOTHERSHIP", `${10 - s.shipHits} TO GO`);
      c.sound("saucerHit");
      return;
    }
    c.score(2500 * M);
    c.say("MOTHERSHIP DOWN", "2.5B", 4000);
    c.sound("super");
    goal(c, "Mothership");
    s.wavesWon = 0;
  } else if (s.waveHits >= waveNeeds(s)) {
    const value = c.score((100 + 100 * waveNumber(s)) * M);
    s.wavesWon++;
    c.say("SAUCER DESTROYED", short(value), 3000);
    c.sound("explosion");
    if (s.wavesWon === 2 && !s.waveExtraGiven) {
      s.waveExtraGiven = true;
      lightExtra(c);
    }
  } else return;
  s.waveOn = false;
  s.shield = [false, false, false];
  c.after("shieldUp", 2500);
}

// ------------------------------------------------------------------ invader targets

function letter(c: C, id: Letter): void {
  const s = c.state;
  c.sound("target");
  endSuperSkill(c);
  const figure = GROUP[id];
  if (s.mode === "final") s.finalScore += c.score(50 * M);
  if (s.mode === "invaders") c.score(20 * M);
  else c.score(M);
  if (s.impostor === figure) {
    catchImpostor(c);
    return;
  }
  if (s.attack.includes(figure)) {
    invaderHit(c, figure);
    return;
  }
  if (s.attack.length > 0 || s.letters.includes(id)) return;
  s.letters.push(id);
  if (s.letters.length < LETTERS.length) return;
  s.letters = [];
  if (s.alertReady) {
    addBombs(c, 1);
    c.say("H-BOMB", "SAVE IT FOR THE ALERT", 2500);
    c.sound("award");
    return;
  }
  s.alertReady = true;
  c.say("INVADER ALERT", "IS LIT AT THE SCOOP", 2500);
  c.sound("award");
}
/** One of the four in an Invader Alert is gone, by ball or by bomb. */
function invaderHit(c: C, figure: string): void {
  const s = c.state;
  s.attack = s.attack.filter((x) => x !== figure);
  s.invadersHit++;
  c.score(20 * M);
  c.sound("explosion");
  if (s.attack.length > 0) {
    c.say(`INVADERS LEFT: ${s.attack.length}`);
    return;
  }
  c.cancel("alertTime");
  goal(c, "Invaders");
  if (s.mode === "none") {
    endLastChance(c);
    s.mode = "invaders";
    s.jackpots = [...SHOTS];
    s.jackpotValue = 50 * M;
  }
  c.addBalls(1);
  c.ballSave(8000);
  c.say("INVADER MULTIBALL", "", 3000);
  c.sound("multiball");
  settle(c);
}

// ------------------------------------------------------------------ scoop

function scoop(c: C): void {
  const s = c.state;
  endSuperSkill(c);
  c.after("scoopOut", 1100);
  c.score(5 * M);
  if (finalReady(s)) {
    endLastChance(c);
    s.mode = "final";
    s.finalScore = 0;
    c.addBalls(3);
    c.ballSave(30000);
    c.say("LAST STAND", "SCORE 5 BILLION", 4000);
    c.sound("multiball");
    settle(c);
  } else if (s.extraLit > 0) {
    s.extraLit--;
    c.extraBall();
    c.sound("knocker");
    c.say("EXTRA BALL", "", 2500);
    c.sound("award");
  } else if (s.alertReady && s.mode === "none" && !s.impostor) {
    s.alertReady = false;
    s.attack = [...FIGURES];
    c.after("alertTime", 30000);
    c.say("INVADER ALERT", "HIT FOUR IN 30 S", 3000);
    c.sound("alarm");
  } else if (s.luck && s.mode === "none" && !s.impostor) {
    s.luck = false;
    luckyFind(c);
  } else c.sound("shot");
}
interface Award {
  name: string;
  weight: number;
  give: () => void;
  /** Once per game. */
  once?: boolean;
}
/** R-LUCK. Only awards that make sense right now are in the draw. */
function luckyFind(c: C): void {
  const s = c.state;
  const awards: Award[] = [
    { name: "25M", weight: 2, give: () => c.score(25 * M) },
    { name: "50M", weight: 3, give: () => c.score(50 * M) },
    { name: "BONUS +5X", weight: 3, give: () => addBonusX(c, 5) },
    { name: "BLACKOUT", weight: 4, once: true, give: () => startBlackout(c) },
    { name: "ROOFTOP GUNNER", weight: 4, once: true, give: () => startGunner(c) },
    { name: "EXTRA BALL IS LIT", weight: 1, once: true, give: () => lightExtra(c) },
    { name: "MULTIBALL", weight: 1, give: () => startMultiball(c) },
    { name: "LOCK A BALL", weight: 2, give: () => awardLock(c) },
  ];
  if (!s.holdBonus) awards.push({ name: "BONUS X IS KEPT", weight: 2, give: () => keepBonus(c) });
  if (s.locksLit === 0) awards.push({ name: "LOCK IS LIT", weight: 3, give: () => lightLocks(c) });
  if (!s.waveOn) {
    awards.push({ name: "SAUCER RAID", weight: 3, give: () => startWave(c) });
  }
  if (s.attack.length > 0) awards.push({ name: "BOMB", weight: 30, give: () => giveBomb(c) });
  else {
    awards.push({ name: "BOMB", weight: 1, give: () => giveBomb(c) });
    awards.push({ name: "IMPOSTOR", weight: 4, give: () => startImpostor(c) });
    if (!s.alertReady) {
      awards.push({
        name: "ALERT IS LIT",
        weight: 3,
        give: () => {
          s.alertReady = true;
        },
      });
    }
  }
  const open = awards.filter(
    (a) => a.name !== s.luckyLast && !(a.once && s.luckyGiven.includes(a.name)),
  );
  let at = c.random() * open.reduce((n, a) => n + a.weight, 0);
  const pick = open.find((a) => {
    at -= a.weight;
    return at < 0;
  });
  if (!pick) return;
  s.luckyLast = pick.name;
  if (pick.once) s.luckyGiven.push(pick.name);
  c.say("TOP SECRET", pick.name, 2500);
  c.sound("award");
  // Awards that start something show their own message instead.
  pick.give();
  settle(c);
}
const giveBomb = (c: C) => {
  addBombs(c, 1);
  c.say("H-BOMB", "DROP IT WITH LAUNCH", 2500);
};
const keepBonus = (c: C) => {
  c.state.holdBonus = true;
};
const lightLocks = (c: C) => {
  c.state.locksLit = c.state.multiballs === 0 ? 3 : 1;
};
/** A lit lock is used up first. */
function awardLock(c: C): void {
  const s = c.state;
  if (s.locksLit > 0) s.locksLit--;
  addLock(c);
}
const addBonusX = (c: C, n: number) => {
  c.state.bonusX = Math.min(250, c.state.bonusX + n);
};

// ------------------------------------------------------------------ lanes and jets

function topLane(c: C, i: 0 | 1): void {
  const s = c.state;
  c.sound("lane");
  if (s.skill === i) {
    const value = c.score(s.skillValue);
    s.skillValue += 10 * M;
    addBonusX(c, 5);
    c.say("SKILL SHOT", short(value));
    c.sound("award");
  }
  s.skill = -1;
  endSuperSkill(c);
  s.topLanes[i] = true;
  if (s.topLanes.every(Boolean)) {
    s.topLanes = [false, false];
    addBonusX(c, 1);
  }
}
function jet(c: C): void {
  const s = c.state;
  c.sound("bumper");
  c.score(s.jetFrenzy ? 3 * M : M + 50_000 * (s.bonusX - 1));
  s.jets++;
  if (s.jetFrenzy || s.jets < s.jetsNeeded) return;
  s.jetFrenzy = true;
  s.jets = 0;
  s.jetsNeeded += 25;
  goal(c, "Jets");
  c.say("JET FRENZY", "3M PER HIT", 2500);
  c.sound("award");
}
function bottomLane(c: C, i: number): void {
  const s = c.state;
  c.score(500_000);
  c.sound("lane");
  s.lanes[i] = true;
  if (!s.lanes.every(Boolean)) return;
  s.lanes = [false, false, false, false];
  s.laneSets++;
  s.luck = true;
  if (s.laneSets === 10) {
    lightExtra(c);
    return;
  }
  c.say("TOP SECRET", "IS LIT AT THE SCOOP");
}
function rotate(c: C, by: 1 | -1): void {
  const s = c.state;
  s.lanes = s.lanes.map((_, i) => s.lanes[(i - by + 4) % 4] === true);
  if (s.skill >= 0) s.skill = s.skill === 0 ? 1 : 0;
}
const sling = (c: C) => {
  c.score(3570);
  c.sound("sling");
};
const arm = (shot: string) => (c: C) => c.after(`arm-${shot}`, 2500);
const loop = (shot: Shot) => (c: C) => {
  if (c.timeLeft(`arm-${shot}`) <= 0) return;
  c.cancel(`arm-${shot}`);
  shotMade(c, shot);
};

const PEEK = [
  "..##.....##..",
  ".#..#...#..#.",
  ".#.##...##.#.",
  "..##.....##..",
  "...#.....#...",
  "..#########..",
  ".###########.",
  "####.....####",
  "#############",
];
/** The invader sneaks along the bottom while its value falls. */
function drawImpostor(c: C): DotDrawing[] {
  const walk = Math.floor(c.time / 60) % 260;
  const x = walk < 130 ? walk - 8 : 260 - walk - 8;
  const value = short(impostorValue(c));
  return [
    { t: "text", text: value, x: 64 - value.length * 6, y: 1, big: true },
    { t: "sprite", rows: PEEK, x, y: 17 + (Math.floor(c.time / 240) % 2), level: 190 },
    { t: "rect", x: 0, y: 27, w: 128, h: 5, level: 0 },
    { t: "rect", x: 0, y: 27, w: 128, h: 1, level: 120 },
    {
      t: "rect",
      x: 0,
      y: 29,
      w: Math.ceil((128 * c.timeLeft("impostor")) / STOW_MS),
      h: 2,
      level: 255,
    },
  ];
}

export default defineRules<State>({
  ballsPerGame: 3,
  ballSaveMs: 15_000,
  initial: () => ({
    skill: -1,
    skillValue: 10 * M,
    topLanes: [false, false],
    lanes: [false, false, false, false],
    shots: { leftLoop: 0, leftRamp: 0, rightRamp: 0, rightLoop: 0 },
    hurry: 0,
    shield: [false, false, false],
    shieldDown: false,
    waveHits: 0,
    wavesWon: 0,
    shipHits: 0,
    waveOn: false,
    letters: [],
    alertReady: false,
    attack: [],
    locks: 0,
    locksLit: 0,
    multiballs: 0,
    mode: "none",
    jackpots: [],
    jackpotValue: 60 * M,
    superOn: -1,
    superValue: 250 * M,
    jets: 0,
    jetsNeeded: 100,
    jetFrenzy: false,
    combo: 0,
    bonusX: 1,
    invadersHit: 0,
    shotsMade: 0,
    luck: true,
    extraLit: 0,
    waveExtraGiven: false,
    laneSets: 0,
    launched: false,
    superSkill: false,
    assaultCount: 0,
    lastChance: false,
    bombs: 0,
    impostor: null,
    blackoutHits: 0,
    gunner: null,
    holdBonus: false,
    luckyGiven: [],
    luckyLast: "",
    goals: [],
    finalScore: 0,
  }),
  onBallStart: (c) => {
    const s = c.state;
    s.skill = c.random() < 0.5 ? 0 : 1;
    s.mode = "none";
    s.jackpots = [];
    s.superOn = -1;
    s.attack = [];
    s.hurry = 0;
    s.combo = 0;
    s.jetFrenzy = false;
    if (!s.holdBonus) s.bonusX = 1;
    s.holdBonus = false;
    s.launched = false;
    s.superSkill = false;
    s.lastChance = false;
    s.impostor = null;
    s.gunner = null;
    s.invadersHit = 0;
    s.shotsMade = 0;
    // A won wave whose shield had not come up again yet.
    if (!s.waveOn) s.shieldDown = false;
    const open = s.waveOn && (s.wavesWon >= 5 || s.waveHits >= waveNeeds(s));
    c.coil("saucerDrop", open ? "lower" : "raise");
    settle(c);
  },
  onMultiballEnd: (c) => {
    if (c.state.mode !== "none") endMode(c);
  },
  bonus: (c) => {
    const s = c.state;
    return (5 * M + s.invadersHit * 250_000 + s.shotsMade * 100_000) * s.bonusX;
  },
  on: {
    launched,
    "input:launch": launchButton,
    "input:left": (c) => rotate(c, -1),
    "input:right": (c) => rotate(c, 1),
    "switch:slingL": sling,
    "switch:slingR": sling,
    "switch:jet": jet,
    "switch:laneA": (c) => topLane(c, 0),
    "switch:laneB": (c) => topLane(c, 1),
    "switch:outL": (c) => bottomLane(c, 0),
    "switch:inL": (c) => bottomLane(c, 1),
    "switch:inR": (c) => bottomLane(c, 2),
    "switch:outR": (c) => bottomLane(c, 3),
    "switch:leftLoopLow": (c) => {
      const s = c.state;
      arm("leftLoop")(c);
      if (!s.superSkill || s.skill < 0) return;
      // The launched ball has come round. Now there is a short time to shoot.
      s.skill = -1;
      c.after("superSkill", 5000);
    },
    "switch:rightLoopLow": arm("rightLoop"),
    "switch:leftLoopTop": loop("leftLoop"),
    "switch:rightLoopTop": loop("rightLoop"),
    "switch:leftRampMade": (c) => {
      // Balls popped out of the lock hole also pass here.
      if (c.timeLeft("popped") <= 0) shotMade(c, "leftRamp");
    },
    "switch:rightRampMade": (c) => shotMade(c, "rightRamp"),
    "switch:lockRampMade": (c) => {
      const s = c.state;
      shotMade(c, "lockRamp");
      if ((s.mode === "none" || s.mode === "invaders") && s.locksLit === 0) {
        s.locksLit = s.multiballs === 0 ? 3 : 1;
        c.say("LOCK IS LIT");
        c.sound("award");
        settle(c);
      }
    },
    "switch:lockHole": lock,
    "timer:lockOut": (c) => {
      c.after("popped", 1500);
      c.coil("lockHole", "fire");
    },
    "timer:popped": () => {},
    "switch:shield1": (c) => shieldHit(c, 0),
    "switch:shield2": (c) => shieldHit(c, 1),
    "switch:shield3": (c) => shieldHit(c, 2),
    "switch:saucerL": saucerHit,
    "switch:saucerR": saucerHit,
    "switch:saucerDrop": (c) => {
      c.after("dropUp", 700);
      saucerHit(c);
    },
    "timer:dropUp": (c) => c.coil("saucerDrop", "raise"),
    "switch:saucerHole": saucerHole,
    "timer:saucerOut": (c) => {
      // The shield stays out of the way until the ball has left.
      c.coil("shield", "lower");
      c.coil("saucerHole", "fire");
      c.after("saucerGone", 1300);
      if (c.timeLeft("shieldUp") > 0) c.after("shieldUp", 1500);
    },
    "timer:saucerGone": settle,
    "timer:shieldUp": (c) => {
      c.state.shieldDown = false;
      c.coil("saucerDrop", "raise");
      settle(c);
    },
    "switch:scoop": scoop,
    "timer:scoopOut": (c) => c.coil("scoop", "fire"),
    // Balls that fall out of the jets reach the scoop from behind.
    "switch:scoopBack": (c) => {
      c.after("scoopBackOut", 1100);
      c.sound("lane");
    },
    "timer:scoopBackOut": (c) => c.coil("scoopBack", "fire"),
    "timer:superSkill": endSuperSkill,
    "timer:lastChance": endLastChance,
    "timer:gunner": playGunner,
    "timer:flash": () => {},
    "timer:impostor": (c) => {
      c.state.impostor = null;
      c.say("THE IMPOSTOR FLED");
    },
    "timer:hurry": (c) => {
      c.state.hurry = 0;
    },
    "timer:alertTime": (c) => {
      c.state.attack = [];
      c.say("THEY GOT AWAY");
    },
    "timer:superMoves": (c) => {
      const s = c.state;
      if (s.superOn < 0) return;
      s.superOn = (s.superOn + 1) % ALL.length;
      c.after("superMoves", 5000);
    },
    ...Object.fromEntries(LETTERS.map((id) => [`switch:${id}`, (c: C) => letter(c, id)])),
  },
  lights: (c) => {
    if (c.state.gunner) return 0.45;
    if (c.state.mode !== "blackout") return 1;
    return c.timeLeft("flash") > 0 ? 0.7 : 0.13;
  },
  music: (c) => {
    const s = c.state;
    if (s.gunner) return ["gunner", s.gunner.hits >= 20 ? 1 : 0];
    if (!s.launched) return ["waiting", 0];
    if (s.mode === "final") return ["final", s.finalScore >= 2000 * M ? 1 : 0];
    if (s.mode === "blackout")
      return ["blackout", s.blackoutHits >= 10 ? 2 : s.blackoutHits >= 4 ? 1 : 0];
    if (s.mode !== "none") {
      return [
        "multiball",
        s.superOn >= 0 ? 2 : s.mode === "assault" || s.jackpots.length < 5 ? 1 : 0,
      ];
    }
    if (s.attack.length > 0) return ["hurry", c.timeLeft("alertTime") < 12000 ? 1 : 0];
    if (s.impostor) return ["hurry", c.timeLeft("impostor") < 7000 ? 1 : 0];
    if (s.lastChance) return ["hurry", 1];
    if (c.timeLeft("hurry") > 0) return ["hurry", c.timeLeft("hurry") < 8000 ? 1 : 0];
    if (s.waveOn) return ["raid", Math.min(2, s.wavesWon)];
    const progress =
      s.goals.length +
      SHOTS.filter((x) => s.shots[x] >= 3).length +
      Number(s.locksLit > 0) +
      Number(s.alertReady) +
      Number(s.wavesWon > 0);
    return ["main", progress >= 3 ? 2 : progress >= 1 ? 1 : 0];
  },
  holding: (c) => c.state.gunner !== null,
  launchLabel: (c) => {
    const s = c.state;
    if (s.gunner) return s.gunner.bomb ? "BOMB" : "";
    return s.attack.length > 0 && s.bombs > 0 ? `BOMB × ${s.bombs}` : "";
  },
  picture: (c) => {
    const s = c.state;
    if (s.gunner) return drawGunner(s.gunner);
    return s.impostor ? drawImpostor(c) : null;
  },
  status: (c) => {
    const s = c.state;
    if (s.superSkill) return "SUPER SKILL SHOT";
    if (s.lastChance) return `LAST CHANCE ${Math.ceil(c.timeLeft("lastChance") / 1000)}`;
    if (s.attack.length > 0) {
      const bombs = s.bombs > 0 ? ` · BOMBS ${s.bombs}` : "";
      return `INVADERS ${Math.ceil(c.timeLeft("alertTime") / 1000)}${bombs}`;
    }
    if (s.hurry > 0) return `HURRY-UP ${short(hurryValue(c))}`;
    if (s.mode === "multiball") return s.superOn >= 0 ? "SUPER JACKPOT LIT" : "MULTIBALL";
    if (s.mode === "assault") return "FULL ASSAULT";
    if (s.mode === "invaders") return "INVADER MULTIBALL";
    if (s.mode === "blackout") return `SHIELD HITS ${s.blackoutHits}`;
    if (s.mode === "final") return `${short(s.finalScore)} OF 5B`;
    if (s.waveOn && s.skill < 0)
      return s.wavesWon >= 5 ? "MOTHERSHIP" : `SAUCER RAID ${waveNumber(s)}`;
    if (s.skill < 0) return "";
    if (c.held("left")) return "SUPER SKILL SHOT";
    const hint = Math.floor(c.time / 2500) % 2 === 1;
    return hint ? "OR HOLD LEFT FLIPPER" : "SHOOT THE LIT LANE";
  },
  lamps: (c) => {
    const s = c.state;
    const l: Lamps = {};
    if (c.ballSaved) l["shootAgain"] = "blink";
    else if (c.extraBalls > 0) l["shootAgain"] = "on";
    if (s.mode === "blackout") {
      for (const id of ["shield1", "shield2", "shield3"]) l[id] = "blink";
      return l;
    }
    const goals = [
      "goalSuper",
      "goalJets",
      "goalInvaders",
      "goalAssault",
      "goalMothership",
      "goalCombo",
    ];
    GOALS.forEach((g, i) => {
      if (s.goals.includes(g)) l[goals[i] as string] = "on";
    });
    for (const shot of SHOTS) {
      for (let k = 1; k <= 3; k++) {
        if (s.shots[shot] >= k) l[`${shot}${k}`] = "on";
        else if (s.shots[shot] === k - 1 && s.mode === "none") l[`${shot}${k}`] = "blink";
      }
    }
    ALL.forEach((shot, i) => {
      if (s.superOn === i) l[`${shot}Arrow`] = "fast";
      else if (s.mode === "final" || s.jackpots.includes(shot)) l[`${shot}Arrow`] = "blink";
      else if (c.timeLeft("combo") > 0) l[`${shot}Arrow`] = "on";
    });
    for (let k = 1; k <= 3; k++) {
      if (s.locks >= k) l[`lock${k}`] = "on";
      else if (s.locks + s.locksLit >= k) l[`lock${k}`] = "blink";
    }
    for (let k = 1; k <= 5; k++) {
      if (s.wavesWon >= k) l[`city${k + 1}`] = "on";
      else if (s.waveOn && s.wavesWon === k - 1) l[`city${k + 1}`] = "blink";
    }
    if (s.wavesWon >= 5) l["city1"] = s.waveOn ? "fast" : "blink";
    s.shield.forEach((hit, i) => {
      l[`shield${i + 1}`] = s.hurry > 0 ? "fast" : hit ? "on" : "blink";
    });
    LETTERS.forEach((id) => {
      if (s.attack.length > 0) l[id] = s.attack.includes(GROUP[id]) ? "fast" : "off";
      else if (s.letters.includes(id)) l[id] = "on";
      else l[id] = "blink";
    });
    for (const figure of s.attack) l[figure] = "on";
    if (s.impostor) {
      for (const id of LETTERS) l[id] = GROUP[id] === s.impostor ? "fast" : "off";
      l[s.impostor] = "on";
    }
    if (s.waveOn) l["wave"] = "on";
    LANES.forEach((id, i) => {
      if (s.lanes[i]) l[id] = "on";
    });
    if (s.skill === 0 || s.topLanes[0]) l["laneA"] = s.skill === 0 ? "fast" : "on";
    if (s.skill === 1 || s.topLanes[1]) l["laneB"] = s.skill === 1 ? "fast" : "on";
    if (s.luck && s.mode === "none") l["scoopLucky"] = "blink";
    if (s.extraLit > 0) l["scoopExtra"] = "blink";
    if (s.alertReady) l["scoopInvaders"] = "blink";
    if (s.superSkill || (s.skill >= 0 && c.held("left"))) {
      for (const shot of SHOTS) l[`${shot}Arrow`] = "fast";
      if (!s.shieldDown) for (const k of [1, 2, 3]) l[`shield${k}`] = "fast";
      l["laneA"] = "off";
      l["laneB"] = "off";
    }
    if (finalReady(s)) {
      l["scoopFinal"] = "fast";
      l["battle"] = "fast";
    }
    return l;
  },
});
