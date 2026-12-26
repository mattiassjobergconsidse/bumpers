import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";

/**
 * First version of the rules, written from docs/tables/saucer-siege.md. Rule names in the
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
type Mode = "none" | "multiball" | "assault" | "invaders" | "final";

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
  extraLit: boolean;
  goals: Goal[];
  finalScore: number;
}
type C = Ctx<State>;

const goal = (c: C, g: Goal) => {
  if (!c.state.goals.includes(g)) c.state.goals.push(g);
};
const finalReady = (s: State) => s.goals.length === GOALS.length && s.mode === "none";

// ------------------------------------------------------------------ gates and motors

/** Puts every motor, gate and diverter where the state says it belongs. */
function settle(c: C): void {
  const s = c.state;
  const free = s.mode === "none" || s.mode === "invaders";
  c.coil("lockDiverter", free && s.locksLit > 0 ? "enable" : "disable");
  // A finished loop runs all the way round; an unfinished one drops into the jets.
  c.coil("rightGate", s.shots.leftLoop >= 3 || s.mode !== "none" ? "enable" : "disable");
  c.coil("leftGate", s.shots.rightLoop >= 3 || s.mode !== "none" ? "enable" : "disable");
  c.coil("shield", s.shieldDown ? "lower" : "raise");
}

// ------------------------------------------------------------------ ramps and loops

/** R-SHOT, R-COMBO, R-JACKPOT */
function shotMade(c: C, shot: AnyShot): void {
  const s = c.state;
  s.shotsMade++;
  const comboRunning = c.timeLeft("combo") > 0;
  if (jackpot(c, shot)) return;
  if (s.mode !== "multiball" && s.mode !== "assault") {
    s.combo = comboRunning ? s.combo + 1 : 1;
    c.after("combo", 5000);
    if (s.combo >= 2) {
      const value = c.score(s.combo * 10 * M);
      c.say(`${s.combo}-WAY COMBO`, short(value));
      c.sound("combo");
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
  if (s.mode === "none") return false;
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
    s.jackpots = [...ALL];
    return true;
  }
  if (!s.jackpots.includes(shot)) return false;
  const value = c.score(s.jackpotValue);
  c.say("JACKPOT", short(value));
  c.sound("jackpot");
  if (s.mode === "assault") {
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
  s.locks++;
  if (s.locks < 3) {
    c.say(`BALL ${s.locks} LOCKED`);
    c.sound("lock");
    settle(c);
    return;
  }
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
  s.mode = "none";
  s.jackpots = [];
  s.superOn = -1;
  c.cancel("superMoves");
  settle(c);
}

// ------------------------------------------------------------------ saucer

const waveNumber = (s: State) => s.wavesWon + 1;
/** Hits needed: 3, 6, 9, 12, 15 (R-WAVE). */
const waveNeeds = (s: State) => waveNumber(s) * 3;

function shieldHit(c: C, i: 0 | 1 | 2): void {
  const s = c.state;
  collectHurry(c);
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
    if (s.wavesWon === 2) s.extraLit = true;
    c.say("SAUCER DESTROYED", short(value), 3000);
    c.sound("explosion");
  } else return;
  s.waveOn = false;
  s.shield = [false, false, false];
  c.after("shieldUp", 2500);
}

// ------------------------------------------------------------------ invader targets

function letter(c: C, id: Letter): void {
  const s = c.state;
  c.sound("target");
  const figure = GROUP[id];
  if (s.mode === "final") s.finalScore += c.score(50 * M);
  if (s.mode === "invaders") c.score(20 * M);
  else c.score(M);
  if (s.attack.includes(figure)) {
    s.attack = s.attack.filter((x) => x !== figure);
    s.invadersHit++;
    c.score(20 * M);
    c.sound("explosion");
    if (s.attack.length > 0) c.say(`INVADERS LEFT: ${s.attack.length}`);
    else {
      c.cancel("alertTime");
      goal(c, "Invaders");
      if (s.mode === "none") {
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
    return;
  }
  if (s.attack.length > 0 || s.alertReady || s.letters.includes(id)) return;
  s.letters.push(id);
  if (s.letters.length < LETTERS.length) return;
  s.letters = [];
  s.alertReady = true;
  c.say("INVADER ALERT", "IS LIT AT THE SCOOP", 2500);
  c.sound("award");
}

// ------------------------------------------------------------------ scoop

function scoop(c: C): void {
  const s = c.state;
  c.after("scoopOut", 1100);
  c.score(5 * M);
  if (finalReady(s)) {
    s.mode = "final";
    s.finalScore = 0;
    c.addBalls(3);
    c.ballSave(30000);
    c.say("LAST STAND", "SCORE 5 BILLION", 4000);
    c.sound("multiball");
    settle(c);
  } else if (s.extraLit) {
    s.extraLit = false;
    c.extraBall();
    c.say("EXTRA BALL", "", 2500);
    c.sound("award");
  } else if (s.alertReady && (s.mode === "none" || s.mode === "multiball")) {
    s.alertReady = false;
    s.attack = ["figM", "figT", "figI", "figN"];
    c.after("alertTime", 30000);
    c.say("INVADER ALERT", "HIT ALL FOUR IN 30 SECONDS", 3000);
    c.sound("alarm");
  } else if (s.luck) {
    s.luck = false;
    luckyFind(c);
  } else c.sound("shot");
}
/** R-LUCK, a first selection of awards. */
function luckyFind(c: C): void {
  const s = c.state;
  const awards: [string, () => void][] = [
    ["25M", () => c.score(25 * M)],
    ["50M", () => c.score(50 * M)],
    ["BONUS +5X", () => addBonusX(c, 5)],
  ];
  if (s.mode === "none" && s.locksLit === 0) {
    awards.push([
      "LOCK IS LIT",
      () => {
        s.locksLit = s.multiballs === 0 ? 3 : 1;
      },
    ]);
  }
  if (!s.alertReady && s.attack.length === 0) {
    awards.push([
      "INVADER ALERT IS LIT",
      () => {
        s.alertReady = true;
      },
    ]);
  }
  const pick = awards[Math.floor(c.random() * awards.length)];
  if (!pick) return;
  pick[1]();
  c.say("LUCKY FIND", pick[0], 2500);
  c.sound("award");
  settle(c);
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
  s.luck = true;
  c.say("LUCKY FIND", "IS LIT AT THE SCOOP");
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

export default defineRules<State>({
  ballsPerGame: 3,
  ballSaveMs: 10000,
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
    extraLit: false,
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
    s.bonusX = 1;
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
    "switch:leftLoopLow": arm("leftLoop"),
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
    "timer:saucerOut": (c) => c.coil("saucerHole", "fire"),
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
  status: (c) => {
    const s = c.state;
    if (s.attack.length > 0) return `INVADERS ${Math.ceil(c.timeLeft("alertTime") / 1000)}`;
    if (s.hurry > 0) return `HURRY-UP ${short(hurryValue(c))}`;
    if (s.mode === "multiball") return s.superOn >= 0 ? "SUPER JACKPOT LIT" : "MULTIBALL";
    if (s.mode === "assault") return "FULL ASSAULT";
    if (s.mode === "invaders") return "INVADER MULTIBALL";
    if (s.mode === "final") return `${short(s.finalScore)} OF 5B`;
    if (s.waveOn) return s.wavesWon >= 5 ? "MOTHERSHIP" : `SAUCER RAID ${waveNumber(s)}`;
    return s.skill >= 0 ? "SHOOT THE LIT LANE" : "";
  },
  lamps: (c) => {
    const s = c.state;
    const l: Lamps = {};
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
      else if (s.letters.includes(id) || s.alertReady) l[id] = "on";
      else l[id] = "blink";
    });
    for (const figure of s.attack) l[figure] = "on";
    if (s.waveOn) l["wave"] = "on";
    LANES.forEach((id, i) => {
      if (s.lanes[i]) l[id] = "on";
    });
    if (s.skill === 0 || s.topLanes[0]) l["laneA"] = s.skill === 0 ? "fast" : "on";
    if (s.skill === 1 || s.topLanes[1]) l["laneB"] = s.skill === 1 ? "fast" : "on";
    if (s.luck) l["scoopLucky"] = "blink";
    if (s.extraLit) l["scoopExtra"] = "blink";
    if (s.alertReady) l["scoopInvaders"] = "blink";
    if (finalReady(s)) {
      l["scoopFinal"] = "fast";
      l["battle"] = "fast";
    }
    return l;
  },
});
