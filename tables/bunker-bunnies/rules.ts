import { type Ctx, defineRules, type Lamps, short } from "@bumpers/rules";
import { drawClock, drawNews, drawPoints, drawShop, type FigureName } from "./pictures";

const K = 1000;
const M = 1_000_000;
/** The seven big shots, from left to right. */
const SHOTS = ["rampL", "rampU", "orbitL", "uTurn", "loop", "jump", "rampR"] as const;
type Shot = (typeof SHOTS)[number];
/** Without the upper loop, which only the backwards flipper can reach. */
const LOW = ["rampL", "rampU", "orbitL", "uTurn", "jump", "rampR"] as const;
type Spot = Shot | "scoop" | "claw" | "tower" | "junk" | "stack" | "cannon" | "hack" | "spin";

// ------------------------------------------------------------------ data

/** R-WHO: who climbs out first. */
const WHO = [
  { name: "HAZEL", line: "GOOD WITH HATCHES" },
  { name: "SGT THUMP", line: "SUIT LASTS LONGER" },
  { name: "OLD SCRUFF", line: "LIKES BEETLES" },
] as const;
/** R-PERKS: C-A-R-R-O-T-S, two steps each. */
const PERKS = [
  { name: "CHARM", at: ["SHOP 20% OFF", "YOU PICK QUESTS"] },
  { name: "AGILITY", at: ["AIM FILLS FASTER", "LESS SCRAP NEEDED"] },
  { name: "REACH", at: ["QUICKER PAWS", "MOVE THE BANDAGE"] },
  { name: "RUGGED", at: ["LONGER BALL SAVE", "EASIER FINDS"] },
  { name: "ODD IDEAS", at: ["SMALL CABBAGES", "SURE CLOVER"] },
  { name: "TOUGH", at: ["MORE SCRAP", "TWO BANDAGES"] },
  { name: "SHEER LUCK", at: ["MORE CORKS", "EVEN MORE CORKS"] },
] as const;
const CHARM = 0;
const AGILE = 1;
const REACH = 2;
const RUGGED = 3;
const IDEAS = 4;
const TOUGH = 5;
const LUCK = 6;
/** R-QUESTS: six at the scoop. */
const QUESTS = [
  { id: "wedding", name: "GARDEN WEDDING", figure: "hazel", balls: 2 },
  { id: "earwig", name: "GIANT EARWIG", figure: "earwig", balls: 1 },
  { id: "choir", name: "THE MOLE CHOIR", figure: "mole", balls: 2 },
  { id: "hen", name: "HYPNO HEN", figure: "hen", balls: 1 },
  { id: "motel", name: "SNAIL MOTEL", figure: "snail", balls: 1 },
  { id: "target", name: "WHO ATE IT?", figure: "thump", balls: 1 },
] as const satisfies readonly { id: string; name: string; figure: FigureName; balls: number }[];
const SPINS = [50, 75, 100] as const;
/** R-SIDE: three small jobs. */
const SIDES = ["TIN TOWN", "THE BIG NEWT", "EMPTY SHOP"] as const;
/** R-SHELTER: what the clever hares are testing down there. */
const TESTS = [
  { name: "WATER PUMP", line: "SIX PARTS", any: 6, each: 0, loops: 1 },
  { name: "GREEN BULBS", line: "TEN BULBS", any: 10, each: 0, loops: 1 },
  { name: "PILLOW FIGHT", line: "THREE ON EACH", any: 0, each: 3, loops: 1 },
  { name: "KNOCK KNOCK", line: "THREE ON EACH", any: 0, each: 3, loops: 2 },
  { name: "ESCAPED GOATS", line: "ROUND AND ROUND", any: 0, each: 0, loops: 3 },
  { name: "ALL CALLED BOB", line: "FIND EVERY BOB", any: 5, each: 0, loops: 1 },
  { name: "SLEEPY PODS", line: "SAME ONE TWICE", any: 0, each: 0, loops: 1 },
] as const;
/** R-GALLERY: who stands on the shelf, and where the cannon has to point. */
const FOES = ["fox", "earwig", "slug"] as const;
type Foe = (typeof FOES)[number];
const FOE_NAMES: Record<Foe, string> = { fox: "FOX", earwig: "EARWIG", slug: "SLUG" };
/** R-PALS */
const PALS = [
  { name: "TEX THE TOASTER", does: "CORK RAIN" },
  { name: "NURSE KETTLE", does: "ALL CREAM LIT" },
  { name: "BISCUIT THE DOG", does: "FETCHES SCRAP" },
  { name: "BUTLER MOP", does: "TICKLES THE BADGER" },
] as const;
/** R-RADIO: where each song starts, how long it is, and how many notes it has. */
const SONGS: readonly { name: string; at: Spot | "bump"; ms: number; notes: number }[] = [
  { name: "IN A MOLE MOOD", at: "bump", ms: 125_000, notes: 7 },
  { name: "ANY OLD CARROT", at: "rampL", ms: 187_000, notes: 7 },
  { name: "YELLOW TURNIP", at: "junk", ms: 180_000, notes: 5 },
  { name: "BEETLE FEVER", at: "orbitL", ms: 137_000, notes: 6 },
  { name: "ONE ODD EVENING", at: "loop", ms: 152_000, notes: 7 },
  { name: "BIG FLUFFY", at: "rampR", ms: 235_000, notes: 7 },
];
/** Odd ideas make a song one or two notes shorter. */
const songNotes = (s: State, at: number) => (SONGS[at]?.notes ?? 7) - perk(s, IDEAS);
/** R-SHOP */
const GOODS = {
  battery33: { name: "SMALL BATTERY", price: 75 },
  battery66: { name: "BIG BATTERY", price: 120 },
  battery83: { name: "GREAT BATTERY", price: 150 },
  battery100: { name: "HUGE BATTERY", price: 250 },
  carrot: { name: "SUGAR CARROT", price: 80 },
  toffee: { name: "SLY TOFFEE", price: 80 },
  balm: { name: "LONG-LIFE CREAM", price: 80 },
  fizz: { name: "BEET FIZZ X4", price: 30 },
  cream: { name: "ITCH CREAM X3", price: 80 },
  bandage: { name: "BANDAGE X2", price: 80 },
  double: { name: "DOUBLE FIZZ", price: 150 },
  jam: { name: "PARTY JAM", price: 150 },
  common: { name: "BAG OF SCRAP", price: 30 },
  rare: { name: "SHINY SCRAP", price: 100 },
  statue: { name: "GOLD GNOME", price: -1 },
  ball: { name: "GOLDEN BALL", price: -1 },
  bobble: { name: "NODDING RABBIT", price: -1 },
} as const;
type Good = keyof typeof GOODS;
/** R-WEAPONS: the finest things a rabbit can win. */
const TREASURES = [
  "SUPER SPOON",
  "ICE LOLLY",
  "SILVER RAKE",
  "HOLY SLIPPER",
  "THE LONG BROOM",
  "GRANDPAS FORK",
  "MOON SPADE",
  "KING OF PANS",
  "THE LAST DAISY",
  "SAINT TEASPOON",
  "FATHERS WELLIES",
] as const;
const PLACES: Record<number, string> = {
  5: "THE RED SHED",
  10: "THE POND",
  20: "THE GREENHOUSE",
  35: "BURROW FOUR",
  50: "THE OLD SHOP",
};
/** Scrap for each step of the catapult: ordinary and shiny. */
const NEEDS = [
  [0, 0],
  [5, 0],
  [8, 3],
  [13, 5],
  [18, 7],
  [24, 9],
] as const;

interface Quest {
  at: number;
  step: number;
  base: number;
  times: number;
  lit: Spot[];
  /** A second colour: yellow at the wedding, boosters elsewhere. */
  gold: Shot[];
  count: number;
  super: number;
  total: number;
  last: Shot | null;
  spree: number;
}
interface State {
  who: number;
  launched: boolean;
  longSave: boolean;
  skill: boolean;
  skills: number;
  // Lunch, itch and quests
  hp: number;
  max: number;
  meals: number;
  quest: Quest | null;
  pick: number;
  played: number[];
  finished: number[];
  side: {
    at: number;
    step: number;
    count: number;
    times: number;
    last: Shot | null;
    pot: number;
    seen: Spot[];
    mark: number;
  } | null;
  sideLit: boolean;
  sides: number;
  sideLeft: number[];
  // Finds: how far each of the three rows has come
  rows: [number, number, number];
  bandage: { left: boolean; right: boolean };
  bandages: number;
  pal: number | null;
  palUses: number;
  palNext: number;
  // Beetles and cream
  beetle: number;
  dizzy: number[];
  kills: number;
  round: number[];
  glow: boolean;
  glows: number;
  itch: number;
  cream: number;
  hurry: { left: Shot[]; pot: number } | null;
  creamLoop: number;
  balm: boolean;
  // Hatch
  letters: Shot[];
  hatch: boolean;
  tests: number;
  test: { at: number; hits: [number, number, number]; loops: number; total: number } | null;
  near: string;
  baskets: number;
  // Multiballs
  out: {
    step: number;
    value: number;
    total: number;
    claws: number;
    supers: number;
    low: number;
  } | null;
  limbs: number[];
  limbAt: number;
  fire: boolean;
  badgers: number;
  badger: {
    n: number;
    phase: "build" | "collect";
    value: number;
    count: number;
    charge: number;
    lit: Shot[];
    last: Shot | null;
    total: number;
    bugs: number[];
    added: boolean;
    superOn: boolean;
  } | null;
  stacks: number[];
  stackSets: number;
  loaded: boolean;
  foes: Partial<Record<Foe, number>>;
  waves: number;
  lawn: {
    value: number;
    count: number;
    need: number;
    supers: number;
    lit: Shot[];
    superOn: boolean;
  } | null;
  four: { phase: number; count: number; lit: Shot[]; value: number; superOn: boolean } | null;
  fourLit: boolean;
  jam: boolean;
  // Things
  corks: number;
  rain: boolean;
  spun: number;
  spinValue: number;
  fizz: { left: boolean; right: boolean };
  battery: number;
  suit: boolean;
  scrap: number;
  shiny: number;
  gold: number;
  bumps: number;
  junkLit: boolean;
  weapon: number;
  treasures: number;
  focus: number;
  shop: { items: Good[]; at: number } | null;
  dear: boolean;
  half: boolean;
  sly: boolean;
  fleeing: boolean;
  // Growing up
  xp: number;
  level: number;
  points: number;
  perks: number[];
  perkAt: number;
  // Radio
  tuned: number;
  songs: number;
  song: { at: number; notes: number } | null;
  radioTimes: number;
  // The rest
  loops: number;
  extraLit: number;
  extraGiven: string[];
  held: "" | "cannon" | "magna";
  show: { figure: FigureName | "points"; title: string; line: string } | null;
}
type C = Ctx<State>;

// ------------------------------------------------------------------ helpers

const several = (s: State) =>
  s.out !== null ||
  s.badger !== null ||
  s.lawn !== null ||
  s.four !== null ||
  (s.quest !== null && (QUESTS[s.quest.at]?.balls ?? 1) > 1);
const perk = (s: State, at: number) =>
  Math.min(
    2,
    (s.perks[at] ?? 0) +
      ((s.who === 0 && (at === REACH || at === LUCK)) ||
      (s.who === 1 && (at === TOUGH || at === AGILE)) ||
      (s.who === 2 && (at === RUGGED || at === CHARM))
        ? 1
        : 0),
  );
/** R-CATAPULT and R-SUIT: everything is worth more with better tools. */
const times = (s: State) => 1 + 0.2 * (s.weapon - 1) + (s.suit ? 1 : 0);
const pay = (c: C, points: number) => c.score(Math.round((points * times(c.state)) / 10) * 10);
const one = <T>(c: C, from: readonly T[]): T => from[Math.floor(c.random() * from.length)] as T;
function some<T>(c: C, from: readonly T[], count: number): T[] {
  const left = [...from];
  const out: T[] = [];
  while (out.length < count && left.length > 0) {
    out.push(...left.splice(Math.floor(c.random() * left.length), 1));
  }
  return out;
}
function show(c: C, figure: FigureName | "points", title: string, line: string): void {
  c.state.show = { figure, title, line };
  c.after("show", 2300);
}
function lightExtra(c: C, why: string): void {
  const s = c.state;
  if (s.extraGiven.includes(why)) return;
  s.extraGiven.push(why);
  s.extraLit++;
  c.say("EXTRA BALL IS LIT", "THE CLOVER TARGET", 2200);
  c.sound("wave");
}
function gain(c: C, xp: number): void {
  const s = c.state;
  s.xp += xp * (c.timeLeft("double") > 0 ? 2 : 1);
  if (s.xp < 100 * s.level) return;
  s.xp -= 100 * s.level;
  s.level++;
  s.points++;
  if (s.pal !== null) s.palUses = s.pal === 2 ? 3 : 1;
  c.say(`LEVEL ${s.level}`, "PERK AT RADIO RAMP", 2400);
  c.sound("award");
}
/** Everything that a shot opens or closes. */
function settle(c: C): void {
  const s = c.state;
  const q = s.quest;
  // The double jackpot of Everybody Out is down there too.
  const below = s.out !== null && s.out.step === 5 && s.out.low < 0;
  const door = below || (s.hatch && !several(s) && s.test === null) || (s.fourLit && !several(s));
  c.coil("door", door ? "enable" : "disable");
  const wants =
    s.loaded ||
    s.lawn?.superOn ||
    s.glow ||
    q?.lit.includes("cannon") ||
    (s.side?.at === 0 && s.side.step === 4);
  c.coil("loader", wants ? "enable" : "disable");
  const hen = q !== null && QUESTS[q.at]?.id === "hen" && c.timeLeft("rip") > 0;
  c.coil("cap", s.rain || hen || s.badger?.n === 2 ? "lower" : "raise");
}
function treasure(c: C): void {
  const s = c.state;
  const name = TREASURES[s.treasures] ?? "FINEST THINGS";
  // When all eleven have been found, more of them are only worth points: 50M, 75M and so on.
  const more = s.treasures - TREASURES.length;
  s.treasures++;
  gain(c, 50);
  show(c, "points", name, short(pay(c, more < 0 ? 5 * M : (50 + 25 * more) * M)));
  c.sound("super");
}

// ------------------------------------------------------------------ lunch (R-LUNCH)

function eat(c: C, amount: number): void {
  const s = c.state;
  if (s.quest || s.side) return;
  const was = s.hp;
  s.hp = Math.min(s.max, s.hp + amount);
  if (was < 50 && s.hp >= 50) {
    c.say("LUNCH IS PACKED", "QUEST IN THE BURROW", 2200);
    c.sound("wave");
  }
}

// ------------------------------------------------------------------ quests (R-QUESTS)

const idOf = (q: Quest) => QUESTS[q.at]?.id ?? "wedding";
function nextPick(s: State, step = 1): void {
  const free = QUESTS.map((_, i) => i).filter((i) => !s.finished.includes(i));
  if (free.length === 0) {
    s.finished = [];
    s.pick = 0;
    return;
  }
  let i = s.pick;
  do i = (i + step + QUESTS.length) % QUESTS.length;
  while (!free.includes(i));
  s.pick = i;
}
function startQuest(c: C): void {
  const s = c.state;
  const quest = QUESTS[s.pick];
  if (!quest) return;
  const q: Quest = {
    at: s.pick,
    step: 0,
    base: 0,
    times: 1,
    lit: [],
    gold: [],
    count: 0,
    super: 0,
    total: 0,
    last: null,
    spree: 0,
  };
  if (quest.id === "wedding") {
    q.lit = ["rampL", "orbitL", "uTurn", "rampR"];
    q.base = M;
    q.super = 5 * M;
  } else if (quest.id === "earwig") {
    q.lit = ["jump"];
    q.gold = ["rampL", "rampU", "orbitL", "uTurn", "rampR"];
    q.base = 500 * K;
  } else if (quest.id === "choir") {
    q.lit = [...LOW];
    q.base = M;
  } else if (quest.id === "hen") {
    q.lit = ["rampL", "rampU", "jump", "rampR"];
    q.gold = ["orbitL", "uTurn"];
    q.base = 20 * K;
  } else if (quest.id === "motel") {
    q.lit = ["orbitL", "rampR"];
    q.base = 4 * M;
  } else {
    q.lit = some(c, LOW, 3);
    q.base = M;
  }
  s.quest = q;
  c.after("quest", (s.pal === 1 ? s.max : s.hp) * 1000);
  s.hp = 0;
  if (!s.played.includes(q.at)) s.played.push(q.at);
  if (s.played.length === 3) lightExtra(c, "quests");
  if (quest.balls > 1) {
    c.addBalls(quest.balls - 1);
    c.ballSave(12000);
    c.sound("multiball");
  } else c.sound("start");
  show(c, quest.figure, quest.name, `${Math.ceil(c.timeLeft("quest") / 1000)} SECONDS`);
  settle(c);
}
function endQuest(c: C, won: boolean): void {
  const s = c.state;
  const q = s.quest;
  if (!q) return;
  const quest = QUESTS[q.at];
  s.quest = null;
  c.cancel("quest");
  c.cancel("rip");
  if (won) {
    s.finished.push(q.at);
    gain(c, 100);
    treasure(c);
    show(c, quest?.figure ?? "hazel", "WELL DONE", short(q.total));
  } else c.say(quest?.name ?? "", `OVER  ${short(q.total)}`, 2200);
  s.pick = q.at;
  nextPick(s);
  settle(c);
}
/** Points in a quest. */
function questPay(c: C, points: number, title: string): void {
  const q = c.state.quest;
  if (!q) return;
  const got = pay(c, points);
  q.total += got;
  c.say(title, short(got), 1600);
  c.sound("jackpot");
}
function onQuest(c: C, spot: Spot): boolean {
  const s = c.state;
  const q = s.quest;
  if (!q) return false;
  const lit = q.lit.includes(spot);
  const shot = (SHOTS as readonly Spot[]).includes(spot) ? (spot as Shot) : null;
  switch (idOf(q)) {
    case "wedding": {
      // Blue shots light yellow ones, and yellow ones make the cake bigger.
      if (spot === "jump" && q.lit.includes("jump")) {
        questPay(c, q.super * 2, "THE CAKE");
        endQuest(c, true);
        return true;
      }
      if (!shot) return false;
      if (q.gold.includes(shot)) {
        q.gold = q.gold.filter((x) => x !== shot);
        q.super += 2 * M;
        q.count++;
        questPay(c, q.base * 2, "A BIGGER CAKE");
        if (q.count >= 4) q.lit = ["jump"];
      } else if (lit) {
        q.lit = q.lit.filter((x) => x !== shot);
        q.gold.push(shot);
        questPay(c, q.base, "GUEST HAS ARRIVED");
      } else return false;
      return true;
    }
    case "earwig": {
      if (spot === "cannon" || (spot === "stack" && q.lit.includes("stack"))) {
        if (!q.lit.includes("cannon")) return false;
        questPay(c, Math.max(5 * M, q.total), "RIGHT ON THE NOSE");
        endQuest(c, true);
        return true;
      }
      if (spot === "jump" && lit) {
        questPay(c, q.base * 2 * q.times, `JUMP ${q.count + 1}  ${q.times}X`);
        q.times = 1;
        q.gold = ["rampL", "rampU", "orbitL", "uTurn", "rampR"];
        if (++q.count >= 4) {
          q.lit = ["cannon", "stack"];
          q.gold = [];
          show(c, "earwig", "LAST BLOW", "LOAD THE CANNON");
          settle(c);
        }
        return true;
      }
      if (!shot || !q.gold.includes(shot)) return false;
      q.gold = q.gold.filter((x) => x !== shot);
      q.times++;
      q.base += 250 * K;
      c.say(`NEXT JUMP ${q.times}X`, "", 1400);
      c.sound("shot");
      return true;
    }
    case "choir": {
      if (spot === "stack" && q.lit.includes("stack")) {
        questPay(c, Math.max(8 * M, q.total / 2), "LAST ENCORE");
        endQuest(c, true);
        return true;
      }
      if (!shot || !lit) return false;
      const quick = c.timeLeft("combo") > 0 && q.last !== shot;
      q.spree = quick ? q.spree + 1 : 0;
      if (quick) q.times = Math.min(8, q.times + 1);
      if (quick && q.spree % 3 === 0) q.count++;
      questPay(c, q.base * q.times, `${q.times}X HALLELUJAH`);
      q.base += 50 * K;
      q.last = shot;
      c.after("combo", 5000);
      if ((q.times >= 8 || q.count >= 3) && !q.lit.includes("stack")) {
        q.lit.push("stack");
        c.say("ENCORE IS LIT", "RIGHT TARGETS", 2000);
      }
      return true;
    }
    case "hen": {
      if (spot === "spin") {
        const need = SPINS[q.step] ?? 100;
        q.total += pay(c, q.base * q.times);
        q.count++;
        if (q.count < need) return true;
        q.count = 0;
        q.step++;
        if (q.step >= SPINS.length) endQuest(c, true);
        else show(c, "hen", `TEST ${q.step} DONE`, `NEXT: ${SPINS[q.step]} SPINS`);
        return true;
      }
      if (!shot) return false;
      if (lit) {
        c.after("rip", 9000);
        settle(c);
        c.say("LOOK AT THE CAP", `SPIN IT  ${q.times}X`, 1600);
      } else if (q.gold.includes(shot)) {
        q.times = Math.min(6, q.times + 1);
        c.say(`EACH SPIN ${q.times}X`, "", 1400);
      } else return false;
      c.sound("shot");
      return true;
    }
    case "motel": {
      if (q.step === 1) {
        if (spot !== "rampL" && spot !== "rampU") return false;
        questPay(c, q.base * 2 * q.times, "CHECK OUT 2X");
        endQuest(c, true);
        return true;
      }
      if (!shot || !lit) return false;
      if (shot === "orbitL" && c.timeLeft("combo") > 0) q.times = Math.min(5, q.times + 1);
      else if (c.timeLeft("combo") <= 0) q.times = 1;
      questPay(c, q.base * q.times, `ROOM ${q.count + 1}  ${q.times}X`);
      q.base += 250 * K;
      c.after("combo", 8000);
      if (++q.count >= 6) {
        q.step = 1;
        q.lit = ["rampL", "rampU"];
        show(c, "snail", "CHECK OUT", "A RADIO RAMP");
      }
      return true;
    }
    default: {
      // Three clues, then after the thief: burrow, right ramp, cannon.
      if (!lit) return false;
      q.lit = q.lit.filter((x) => x !== spot);
      if (q.step === 0) {
        q.count++;
        questPay(c, q.base, `CLUE ${q.count}`);
        q.base += 500 * K;
        if (q.lit.length === 0) {
          q.step = 1;
          q.lit = ["scoop"];
          c.say("TOLD YOU SO", "ASK IN THE BURROW", 2000);
        }
      } else if (q.step === 1) {
        questPay(c, 2 * q.base, "THAT WAY!");
        q.step = 2;
        q.lit = ["rampR"];
      } else if (q.step === 2) {
        questPay(c, 3 * q.base, "NEARLY THERE");
        q.step = 3;
        q.lit = ["cannon", "stack"];
      } else {
        questPay(c, 5 * q.base, "CRUMBS ON HIS CHIN");
        endQuest(c, true);
      }
      settle(c);
      return true;
    }
  }
}

// ------------------------------------------------------------------ side jobs (R-SIDE)

function startSide(c: C): void {
  const s = c.state;
  // Any job that has not been done yet; after the last one they all come back.
  if (s.sideLeft.length === 0) s.sideLeft = [0, 1, 2];
  const at = one(c, s.sideLeft);
  s.sideLeft = s.sideLeft.filter((x) => x !== at);
  s.sideLit = false;
  s.side = { at, step: 1, count: 0, times: 1, last: null, pot: 0, seen: [], mark: 0 };
  c.after("side", s.hp * 1000);
  c.after("mark", 2500);
  if (at === 1) c.ballSave(8000);
  s.hp = 0;
  c.sound("start");
  show(c, at === 1 ? "newt" : "tex", SIDES[at] ?? "", sideLine(s.side));
}
function endSide(c: C, won: boolean): void {
  const s = c.state;
  const side = s.side;
  if (!side) return;
  s.side = null;
  c.cancel("side");
  c.cancel("mark");
  if (!won) {
    c.say(SIDES[side.at] ?? "", "OUT OF TIME", 2000);
    return;
  }
  s.sides++;
  const got = pay(c, side.pot);
  // Side jobs pay in things: a treasure, some scrap and a nodding rabbit.
  treasure(c);
  s.scrap += 1 + side.step;
  if (side.step > 4) {
    s.points++;
    s.gold++;
  }
  show(c, side.at === 1 ? "newt" : "tex", "JOB DONE", short(got));
}
type Side = NonNullable<State["side"]>;
/** Targets of Tin Town, from left to right. One of them blinks at a time. */
const TINS = ["hack", "junk", "tower", "claw", "stack"] as const satisfies readonly Spot[];
/** Whoever has done enough may take the money in the burrow and go. */
const mayStop = (side: Side) => (side.at === 1 ? side.step > 1 : side.at === 0 && side.step === 4);
/** What the job wants now. */
function sideLit(side: Side): readonly Spot[] {
  const stop: Spot[] = mayStop(side) ? ["scoop"] : [];
  if (side.at === 2)
    return ([["orbitL"], ["junk"], ["uTurn"], ["scoop"]] as const)[side.step - 1] ?? [];
  if (side.at === 1) {
    if (side.count >= 6) return ["rampL", "rampU"];
    const free = LOW.filter((x) => !side.seen.includes(x));
    return side.last && side.times <= side.step + 1
      ? [side.last, ...free, ...stop]
      : [...free, ...stop];
  }
  if (side.step === 1) return LOW;
  if (side.step === 2) return side.count >= 5 ? ["rampL", "rampU"] : [TINS[side.mark] ?? "junk"];
  if (side.step === 3) return LOW.filter((x) => !side.seen.includes(x));
  return ["cannon", "stack", ...stop];
}
function sideLine(side: Side): string {
  if (side.at === 1) return side.count >= 6 ? "A RADIO RAMP" : `${6 - side.count} HOLES MORE`;
  if (side.at === 2) return `PART ${side.step} OF 4`;
  if (side.step === 1) return `${3 - side.count} COMBOS MORE`;
  if (side.step === 2) return side.count >= 5 ? "A RADIO RAMP" : "BLINKING TARGETS";
  return side.step === 3 ? "ALL SHOTS" : "CANNON OR TARGET";
}
function onSide(c: C, spot: Spot): boolean {
  const side = c.state.side;
  if (!side) return false;
  // R-SIDE, Tin Town: a combo starts at the right ramp or a radio ramp.
  const chained = c.timeLeft("chain") > 0;
  if (spot === "rampR" || spot === "rampL" || spot === "rampU") c.after("chain", 6000);
  if (!sideLit(side).includes(spot)) return false;
  if (spot === "scoop" && mayStop(side)) {
    endSide(c, true);
    return true;
  }
  let done = false;
  let value = 500 * K * side.step;
  if (side.at === 2) {
    value = 2 * M * side.step;
    done = true;
  } else if (side.at === 1) {
    if (side.count >= 6) {
      value *= side.times;
      done = true;
    } else {
      // The first hole of each part may be used again and again, and pays more each time.
      if (side.last === null) side.last = spot as Shot;
      if (side.last === spot) value *= side.times++;
      else side.seen.push(spot);
      if (!side.seen.includes(spot)) side.seen.push(spot);
      side.count++;
    }
  } else if (side.step === 1) {
    if (!chained) return false;
    value *= 2;
    done = ++side.count >= 3;
  } else if (side.step === 2) {
    if (side.count >= 5) {
      value = Math.round((8 * M * (c.timeLeft("side") / 60_000)) / K) * K + 2 * M;
      done = true;
    } else {
      if (!side.seen.includes(spot)) value *= 2;
      side.seen.push(spot);
      side.count++;
      side.mark = (side.mark + 1) % TINS.length;
    }
  } else if (side.step === 3) {
    if (LOW[side.mark % LOW.length] === spot) value *= 2;
    side.seen.push(spot);
    done = side.seen.length >= LOW.length;
  } else {
    value = 5 * M * (spot === "cannon" ? 2 : 1);
    done = true;
  }
  side.pot += value;
  c.sound(done ? "award" : "shot");
  if (!done) {
    c.say(SIDES[side.at] ?? "", sideLine(side), 1500);
    return true;
  }
  side.step++;
  side.count = 0;
  side.seen = [];
  side.last = null;
  side.times = 1;
  side.mark = 0;
  if (side.step > 4) endSide(c, true);
  else show(c, side.at === 1 ? "newt" : "tex", `PART ${side.step} OF 4`, sideLine(side));
  settle(c);
  return true;
}

// ------------------------------------------------------------------ finds and pals (R-FINDS, R-PALS)

function find(c: C, row: number): void {
  const s = c.state;
  // After the first job each row has to be filled from left to right.
  if (s.sides > 0 && s.rows.slice(0, row).some((n) => n <= (s.rows[row] ?? 0))) return;
  const was = Math.min(...s.rows);
  s.rows[row] = Math.min(3, (s.rows[row] ?? 0) + 1);
  if (perk(s, RUGGED) > 1) {
    // Rugged rabbits find something in another row as well.
    const low = s.rows.indexOf(Math.min(...s.rows));
    s.rows[low] = Math.min(3, (s.rows[low] ?? 0) + 1);
  }
  const now = Math.min(...s.rows);
  if (now === was) return;
  if (now === 1) bandage(c);
  else if (now === 2) {
    s.pal = s.palNext;
    s.palUses = s.pal === 2 ? 3 : 1;
    s.palNext = (s.palNext + 1) % PALS.length;
    if (s.pal === 0) s.half = true;
    if (s.pal === 1) s.max = 100;
    show(c, s.pal === 2 ? "dog" : "tex", PALS[s.pal]?.name ?? "", "LAUNCH: HELP");
    c.sound("award");
  } else {
    s.sideLit = true;
    s.rows = [0, 0, 0];
    c.say("SIDE JOB IS LIT", "IN THE BURROW", 2000);
    c.sound("wave");
  }
}
function bandage(c: C): void {
  const s = c.state;
  if (perk(s, TOUGH) > 1) s.bandage = { left: true, right: true };
  else if (s.bandage.left || s.bandage.right) s.bandages++;
  else s.bandage.right = true;
  c.say("BANDAGE", "SAVES AN OUTLANE", 1800);
  c.sound("save");
}
function usePal(c: C): void {
  const s = c.state;
  if (s.pal === null || s.palUses <= 0) return;
  const { name, does } = PALS[s.pal] ?? PALS[0];
  if (s.pal === 2 && !s.junkLit) return;
  s.palUses--;
  c.say(name, does, 1800);
  c.sound("award");
  if (s.pal === 0) rain(c, 75 * K);
  else if (s.pal === 1) {
    s.cream = Math.max(3, s.cream);
    s.itch = 0;
    s.max = 100;
  } else if (s.pal === 2) junk(c);
  else {
    const left = [0, 1, 2, 3].filter((i) => !s.limbs.includes(i));
    if (left.length > 1) s.limbs.push(left[0] as number);
  }
}

// ------------------------------------------------------------------ corks and fizz (R-CORKS)

/** The big cap comes down for a while: every turn is a cork. */
function rain(c: C, value: number): void {
  const s = c.state;
  s.rain = true;
  s.spun = 0;
  s.spinValue = value;
  c.after("rain", 7000);
  settle(c);
  c.sound("alarm");
}
function inlane(c: C, side: "left" | "right"): void {
  const s = c.state;
  if (s.skill && side === "right") {
    skillShot(c);
    return;
  }
  pay(c, 5 * K);
  c.sound("lane");
  if (side === "right") c.after("carry", 4000);
  if (s.fizz.left && s.fizz.right) {
    s.fizz = { left: false, right: false };
    c.say("CORK RAIN", "SPIN THE BIG CAP", 1800);
    rain(c, 75 * K);
    return;
  }
  s.fizz[side] = true;
  if (s.fizz.left && s.fizz.right) c.say("CORK RAIN IS LIT", "ANY INLANE", 1800);
}
/** R-SKILL: the bottle cap at the right inlane blinks, faster each time. */
const blinking = (c: C) => Math.floor(c.time / Math.max(180, 420 - 60 * c.state.skills)) % 3 === 0;
function skillShot(c: C): void {
  const s = c.state;
  s.skill = false;
  if (!blinking(c)) {
    c.say("NEARLY", "HIT IT WHILE LIT", 1400);
    return;
  }
  const points = pay(c, (3 + s.skills) * M);
  c.ballSave(3000);
  rain(c, (75 + 50 * s.skills) * K);
  s.skills++;
  show(c, "points", "CORK RAIN", short(points));
  c.sound("super");
}

// ------------------------------------------------------------------ scrap, catapult and suit

function bump(c: C): void {
  const s = c.state;
  if (++s.bumps % (perk(s, TOUGH) > 0 ? 7 : 10) === 0) s.junkLit = true;
  // The bandage never stays on the same leg for long.
  if (s.bandage.left !== s.bandage.right)
    s.bandage = { left: s.bandage.right, right: s.bandage.left };
}
function junk(c: C): void {
  const s = c.state;
  s.junkLit = false;
  const count = (c.timeLeft("carry") > 0 ? 2 : 1) + (perk(s, TOUGH) > 0 ? 1 : 0);
  const shiny = c.random() < 0.3 + 0.1 * perk(s, LUCK);
  if (shiny) s.shiny += count;
  else s.scrap += count;
  pay(c, 100 * K * count);
  c.say(shiny ? "SHINY SCRAP" : "SCRAP", `${s.scrap} AND ${s.shiny} SHINY`, 1600);
  c.sound("target");
}
/** Scrap still needed for the next step, or null at the top. */
function needs(s: State): [number, number] | null {
  const n = NEEDS[s.weapon];
  if (!n) return null;
  const less = perk(s, AGILE) > 1 ? 0.8 : 1;
  return [Math.ceil(n[0] * less), Math.ceil(n[1] * less)];
}
const canUpgrade = (s: State) => {
  const n = needs(s);
  return n !== null && s.scrap + s.shiny >= n[0] + n[1] && s.shiny >= n[1];
};
function upgrade(c: C): void {
  const s = c.state;
  const n = needs(s);
  if (!n) return;
  s.shiny -= n[1];
  const plain = Math.min(s.scrap, n[0]);
  s.scrap -= plain;
  s.shiny -= n[0] - plain;
  s.weapon++;
  gain(c, 40);
  show(c, "thump", `CATAPULT ${s.weapon}`, `ALL SCORES ${times(s).toFixed(1)}X`);
  c.sound("award");
}
function charge(c: C, amount: number): void {
  const s = c.state;
  s.battery = Math.min(100, s.battery + amount + (s.pal === 3 ? 3 : 0));
}
/** R-SUIT: hold the launch button. The battery has to be at least half full. */
function toggleSuit(c: C): void {
  const s = c.state;
  if (s.suit) {
    s.suit = false;
    c.cancel("drain");
    c.say("TIN SUIT OFF", `BATTERY ${Math.round(s.battery)}%`, 1600);
    c.sound("drain");
    return;
  }
  if (s.battery < 50) return;
  s.suit = true;
  c.after("drain", 500);
  show(c, "suit", "TIN SUIT ON", `ALL SCORES ${times(s).toFixed(1)}X`);
  c.sound("super");
}

// ------------------------------------------------------------------ the shop (R-SHOP)

function price(s: State, good: Good): number {
  const { price: p } = GOODS[good];
  if (p < 0) return p;
  return Math.round(p * (perk(s, CHARM) > 0 ? 0.8 : 1) * (s.half ? 0.5 : 1) * (s.dear ? 2 : 1));
}
function openShop(c: C): void {
  const s = c.state;
  const pool = (Object.keys(GOODS) as Good[]).filter((g) => {
    if (GOODS[g].price < 0) return s.gold > 0 && !(g === "ball" && s.extraGiven.includes("gold"));
    if (g === "carrot") return s.hp < 100;
    if (g === "jam") return !s.jam;
    if (g.startsWith("battery")) return s.battery < 100;
    return true;
  });
  s.shop = { items: some(c, pool, 4), at: 0 };
  c.after("shop", 12000);
  c.sound("lane");
}
function closeShop(c: C): void {
  const s = c.state;
  if (!s.shop) return;
  s.shop = null;
  s.half = false;
  s.dear = false;
  c.cancel("shop");
  c.after("scoopOut", 500);
}
function buy(c: C): void {
  const s = c.state;
  const good = s.shop?.items[s.shop.at];
  if (!s.shop || !good) {
    closeShop(c);
    return;
  }
  const cost = price(s, good);
  if (cost >= 0 && s.corks < cost) {
    // Not enough corks: a paw reaches over the counter.
    const lucky = s.sly || c.random() < 0.5 + (perk(s, REACH) > 0 ? 0.25 : 0);
    s.sly = false;
    if (!lucky) {
      closeShop(c);
      s.fleeing = true;
      s.dear = true;
      c.after("flee", perk(s, AGILE) > 0 ? 15000 : 10000);
      show(c, "hen", "STOP THIEF!", "RIGHT RAMP: RUN");
      c.sound("alarm");
      return;
    }
    c.say("NOBODY SAW THAT", GOODS[good].name, 1800);
  } else {
    if (cost < 0) s.gold--;
    else s.corks -= cost;
    c.say(GOODS[good].name, "THANK YOU", 1800);
  }
  c.sound("award");
  s.shop.items.splice(s.shop.at, 1);
  if (good === "battery33") s.battery = Math.max(s.battery, 33);
  else if (good === "battery66") s.battery = Math.max(s.battery, 66);
  else if (good === "battery83") s.battery = Math.max(s.battery, 83);
  else if (good === "battery100") s.battery = 100;
  else if (good === "carrot") s.hp = s.max;
  else if (good === "toffee") s.sly = true;
  else if (good === "balm") s.balm = true;
  else if (good === "fizz") s.fizz = { left: true, right: true };
  else if (good === "cream") {
    s.cream += 3;
    s.itch = 0;
    s.max = 100;
  } else if (good === "bandage") {
    bandage(c);
    bandage(c);
  } else if (good === "double") c.after("double", c.timeLeft("double") + 40000);
  else if (good === "jam") s.jam = true;
  else if (good === "common") s.scrap++;
  else if (good === "rare") s.shiny++;
  else if (good === "statue") show(c, "points", "GOLD GNOME", short(pay(c, 250 * M)));
  else if (good === "ball") lightExtra(c, "gold");
  else s.points++;
  if (s.shop.at >= s.shop.items.length) s.shop.at = 0;
  closeShop(c);
}

// ------------------------------------------------------------------ beetles and itch (R-BEETLES)

function beetle(c: C, i: number): void {
  const s = c.state;
  if (s.badger && !s.badger.bugs.includes(i)) {
    s.badger.bugs.push(i);
    if (s.badger.bugs.length === 4 && !s.badger.added) {
      s.badger.added = true;
      c.addBalls(1);
      c.ballSave(6000);
      c.say("BEETLES HELP", "BALL ADDED", 1800);
    }
  }
  if (s.dizzy.includes(i)) {
    // It is lying in a puddle of itching powder.
    itch(c, 20);
    return;
  }
  if (i !== s.beetle && s.pal !== 2) {
    pay(c, 20 * K);
    c.sound("target");
    return;
  }
  s.kills++;
  s.dizzy.push(i);
  c.after(`dizzy${i}`, 20000);
  if (!s.round.includes(i)) s.round.push(i);
  pay(c, 500 * K);
  gain(c, 10);
  const loot = c.random();
  if (loot < 0.25) s.scrap++;
  else if (loot < 0.35) s.shiny++;
  else if (loot < 0.38) s.gold++;
  if (s.who === 2) eat(c, 10);
  else itch(c, 10);
  c.say(`BEETLE ${s.kills}`, "ON ITS BACK", 1500);
  c.sound("target");
  const awake = [0, 1, 2, 3].filter((x) => !s.dizzy.includes(x));
  if (awake.length > 0) s.beetle = one(c, awake);
  if (s.kills === 5) lightExtra(c, "beetles5");
  if (s.kills === 25) lightExtra(c, "beetles25");
  if (s.round.length < 4) return;
  s.round = [];
  s.glow = true;
  show(c, "beetle", "A GLOWBUG", "USE THE CANNON");
  settle(c);
}
function itch(c: C, amount: number): void {
  const s = c.state;
  s.itch = Math.min(3, s.itch + 1);
  s.max = Math.max(50, s.max - amount);
  s.hp = Math.min(s.hp, s.max);
  if (amount > 10) {
    c.say("IT ITCHES!", "GREEN RAMPS HELP", 1600);
    c.sound("drain");
  }
}
/** The three ramps with a green lamp. */
const GREEN: readonly Shot[] = ["rampL", "rampU", "rampR"];
function soothe(c: C, shot: Shot): void {
  const s = c.state;
  const h = s.hurry;
  if (h?.left.includes(shot)) {
    h.left = h.left.filter((x) => x !== shot);
    c.say("KEEP SCRATCHING", `${h.left.length} TO GO`, 1500);
    c.sound("shot");
    if (h.left.length === 0) {
      s.creamLoop = creamValue(c);
      s.hurry = null;
      c.cancel("hurry");
      c.after("creamLoop", s.balm ? 15000 : 10000);
      s.balm = false;
      show(c, "kettle", "UPPER LOOP", short(s.creamLoop));
    }
    return;
  }
  if (s.itch > 0 && GREEN.includes(shot)) {
    s.itch--;
    s.cream++;
    s.max = Math.min(100, s.max + 20);
    pay(c, 250 * K);
    c.say("ITCH CREAM", s.cream >= 3 ? "WATCH RADIO: HURRY" : `${s.cream} OF 3`, 1600);
    c.sound("save");
    return;
  }
  if (s.cream >= 3 && shot === "rampU" && !h && !several(s) && !s.quest) {
    s.cream = 2;
    s.hurry = { left: ["rampL", "jump", "rampR"], pot: 30 * M };
    c.after("hurry", 30000);
    show(c, "kettle", "THE BIG ITCH", "THREE RAMPS");
    c.sound("alarm");
  }
}
const creamValue = (c: C) =>
  Math.round(((c.state.hurry?.pot ?? 0) * (0.3 + 0.7 * (c.timeLeft("hurry") / 30000))) / K) * K;

// ------------------------------------------------------------------ hatch and shelter (R-HATCH)

const LETTERS: Partial<Record<Shot, string>> = {
  rampL: "H",
  rampU: "A",
  uTurn: "T",
  jump: "C",
  rampR: "H",
};
const LETTER_SHOTS = Object.keys(LETTERS) as Shot[];
function letter(c: C, shot: Shot): void {
  const s = c.state;
  if (s.hatch || several(s) || s.test || !LETTERS[shot] || s.letters.includes(shot)) return;
  s.letters.push(shot);
  // Hazel knows where the rest is written.
  if (s.who === 0 && s.letters.length < 5 && s.letters.length % 2 === 1) {
    const next = LETTER_SHOTS.find((x) => !s.letters.includes(x));
    if (next) s.letters.push(next);
  }
  c.say(
    LETTER_SHOTS.map((x) => (s.letters.includes(x) ? LETTERS[x] : "-")).join(" "),
    "OPEN THE HATCH",
    1600,
  );
  if (s.letters.length < 5) return;
  s.hatch = true;
  settle(c);
  c.sound("wave");
  c.say("HATCH IS OPEN", "THE JUMP RAMP", 2200);
}
function enterShelter(c: C): void {
  const s = c.state;
  if (s.fourLit && !several(s)) {
    s.fourLit = false;
    startFour(c);
    c.after("shaftOut", 1200);
    // Straight down and out again: the party is upstairs.
    c.coil("magna", "disable");
    c.coil("shelterOut", "enable");
    return;
  }
  if (s.out) {
    s.out.low = 0;
    c.coil("magna", "enable");
    c.coil("shelterOut", "disable");
    c.after("test", 25000);
    c.after("shaftOut", 1000);
    c.say("DOWN BELOW", "FOUR HITS", 1800);
    c.sound("lock");
    settle(c);
    return;
  }
  const at = s.tests % TESTS.length;
  s.tests++;
  s.hatch = false;
  s.letters = [];
  s.test = { at, hits: [0, 0, 0], loops: 0, total: 0 };
  c.coil("magna", "enable");
  c.coil("shelterOut", "disable");
  c.after("test", (40 + (s.who === 0 ? 10 : 0) + (perk(s, REACH) > 0 ? 8 : 0)) * 1000);
  c.after("shaftOut", 1500);
  show(c, "hazel", TESTS[at]?.name ?? "", TESTS[at]?.line ?? "");
  c.sound("lock");
  settle(c);
}
/** Is it time to go round the loop? */
function ready(test: NonNullable<State["test"]>): boolean {
  const t = TESTS[test.at] ?? TESTS[0];
  const sum = test.hits[0] + test.hits[1] + test.hits[2];
  if (test.at === 6) return test.hits.some((n) => n >= 2);
  return sum >= t.any && test.hits.every((n) => n >= t.each);
}
function shelterHit(c: C, i: 0 | 1 | 2): void {
  const s = c.state;
  const { test } = s;
  lowShot(c);
  if (!test) return;
  if (test.at === 6) {
    // Pods: only the same one twice in a row opens.
    test.hits = test.hits.map((n, k) => (k === i ? n + 1 : 0)) as [number, number, number];
  } else test.hits[i]++;
  test.total += pay(c, 250 * K);
  c.sound("target");
  c.say(
    ready(test) ? "NOW ROUND THE BACK" : (TESTS[test.at]?.name ?? ""),
    test.hits.join(" - "),
    1400,
  );
}
function shelterLoop(c: C, side: string): void {
  const s = c.state;
  const { test } = s;
  const round = s.near !== "" && s.near !== side;
  s.near = side;
  c.after("near", 1600);
  if (!round) return;
  s.near = "";
  lowShot(c);
  if (!test) return;
  if (!ready(test)) return;
  test.loops++;
  test.total += pay(c, M);
  c.sound("jackpot");
  if (test.loops < (TESTS[test.at]?.loops ?? 1)) {
    c.say("AND AGAIN", "ROUND THE BACK", 1500);
    return;
  }
  // R-BASKET: every other one is a party, every other one a treasure.
  s.baskets++;
  gain(c, 40);
  const odd = s.baskets % 2 === 1;
  const total = test.total;
  leaveShelter(c);
  if (odd) startOut(c, total);
  else treasure(c);
}
function leaveShelter(c: C): void {
  const s = c.state;
  s.test = null;
  c.cancel("test");
  c.coil("magna", "disable");
  c.coil("shelterOut", "enable");
  if (s.held === "magna") c.coil("magna", "fire");
  s.held = "";
  settle(c);
}

// ------------------------------------------------------------------ everybody out (R-OUT)

const MARCH: readonly Shot[] = ["rampL", "rampU", "uTurn", "jump", "rampR", "loop", "jump"];
function party(c: C, balls: number, save: number): void {
  const s = c.state;
  const extra = s.jam ? 5000 : 0;
  s.jam = false;
  c.addBalls(balls);
  c.ballSave(save + extra);
  c.sound("multiball");
}
function startOut(c: C, prize: number): void {
  c.state.out = { step: 0, value: 2 * M + prize, total: 0, claws: 0, supers: 0, low: -1 };
  party(c, 2, 15000);
  show(c, "hazel", "EVERYBODY OUT", "FOLLOW THE ARROW");
  settle(c);
}
function onOut(c: C, shot: Shot): boolean {
  const o = c.state.out;
  if (!o || MARCH[o.step] !== shot) return false;
  if (o.step < 5) {
    const got = pay(c, o.value);
    o.total += got;
    o.value += 500 * K;
    c.say("JACKPOT", short(got), 1600);
    c.sound("jackpot");
  } else if (o.step === 5) {
    doubleOut(c);
    return true;
  } else {
    show(c, "points", "SUPER JACKPOT", short(pay(c, o.total / times(c.state))));
    c.sound("super");
    if (o.supers++ === 0) treasure(c);
    o.step = -1;
    o.total = 0;
  }
  o.step++;
  settle(c);
  return true;
}
/** The upper loop, or four hits down in the shelter. */
function doubleOut(c: C): void {
  const o = c.state.out;
  if (o?.step !== 5) return;
  const got = pay(c, 2 * o.value);
  o.total += got;
  o.step = 6;
  if (o.low >= 0) leaveShelter(c);
  o.low = -1;
  show(c, "points", "DOUBLE JACKPOT", short(got));
  c.sound("jackpot");
  settle(c);
}
function lowShot(c: C): void {
  const o = c.state.out;
  if (!o || o.low < 0) return;
  o.low++;
  pay(c, 250 * K);
  c.sound("target");
  if (o.low >= 4) doubleOut(c);
  else c.say("DOWN BELOW", `${4 - o.low} MORE HITS`, 1400);
}
/** Five taps on the badger add a ball, once for each party. */
function clawBalls(c: C): void {
  const s = c.state;
  const o = s.out;
  const q = s.quest;
  if (o && o.claws < 5 && ++o.claws === 5) addBall(c);
  else if (q && (QUESTS[q.at]?.balls ?? 1) > 1 && q.step < 5 && ++q.step === 5) addBall(c);
}
function addBall(c: C): void {
  c.addBalls(1);
  c.ballSave(6000);
  c.say("BALL ADDED", "", 1500);
  c.sound("award");
}

// ------------------------------------------------------------------ the badger (R-BADGER)

const LIMBS = ["LEFT PAW", "RIGHT PAW", "LEFT FOOT", "RIGHT FOOT"] as const;
const BADGERS = ["BADGER WAKES UP", "GRUMPY BADGER", "BADGER DANCES"] as const;
function claw(c: C): void {
  const s = c.state;
  if (onQuest(c, "claw") || onSide(c, "claw")) return;
  clawBalls(c);
  if (s.badger) {
    badgerClaw(c);
    return;
  }
  if (s.fire && !s.quest) {
    startBadger(c);
    return;
  }
  pay(c, 50 * K);
  c.sound("alarm");
  if (s.fire || s.limbs.includes(s.limbAt)) return;
  s.limbs.push(s.limbAt);
  gain(c, 10);
  c.say(LIMBS[s.limbAt] ?? "", `${s.limbs.length} OF 4 TICKLED`, 1600);
  if (s.limbs.length === 4) {
    // Each new badger wants a better catapult.
    s.fire = s.weapon >= Math.min(3, (s.badgers % 3) + 1);
    if (s.fire) show(c, "badger", "HE OPENS AN EYE", "ONCE MORE");
    else {
      s.limbs.pop();
      c.say("HE SNORES ON", `CATAPULT ${(s.badgers % 3) + 1} NEEDED`, 2200);
    }
  }
}
function startBadger(c: C): void {
  const s = c.state;
  const n = (s.badgers % 3) + 1;
  s.badgers++;
  s.fire = false;
  s.limbs = [];
  s.badger = {
    n,
    phase: "build",
    value: n === 2 ? 3 * M : 2 * M,
    count: 0,
    charge: 0,
    lit: n === 3 ? [...SHOTS] : some(c, LOW, n === 1 ? 4 : 2),
    last: null,
    total: 0,
    bugs: [],
    added: false,
    superOn: false,
  };
  if (n === 1) c.after("badger", 20000);
  party(c, 2, 12000);
  show(
    c,
    "badger",
    BADGERS[n - 1] ?? "",
    ["RED SHOTS BUILD", "CHARGE IT UP", "ALL SEVEN SHOTS"][n - 1] ?? "",
  );
  settle(c);
}
function onBadger(c: C, shot: Shot): boolean {
  const s = c.state;
  const b = s.badger;
  if (!b) return false;
  if (b.n === 1) {
    if (b.phase !== "build" || !b.lit.includes(shot)) return false;
    b.value += 250 * K;
    b.lit = some(c, LOW, 4);
    c.say("JACKPOT GROWS", short(b.value), 1300);
    c.sound("shot");
    return true;
  }
  if (b.n === 2) {
    if (b.charge >= 100) return false;
    chargeUp(c, b.lit.includes(shot) ? 30 : 20);
    b.lit = some(c, LOW, 2);
    return true;
  }
  const again = b.last === shot;
  if (!b.lit.includes(shot) && !again) return false;
  b.lit = b.lit.filter((x) => x !== shot);
  b.last = shot;
  const got = pay(c, b.value * (again ? 2 : 1));
  b.total += got;
  b.value += 100 * K;
  c.say(again ? "JACKPOT 2X" : "JACKPOT", short(got), 1500);
  c.sound("jackpot");
  if (b.lit.length === 0) {
    b.superOn = true;
    c.say("SUPER IS LIT", "THE BADGER", 1800);
  }
  return true;
}
function chargeUp(c: C, amount: number): void {
  const b = c.state.badger;
  if (b?.n !== 2 || b.charge >= 100) return;
  b.charge = Math.min(100, b.charge + amount);
  if (amount > 1 || b.charge >= 100) {
    c.say(b.charge >= 100 ? "FULL! HIT HIM" : `CHARGE ${b.charge}%`, "", 1300);
    c.sound("shot");
  }
}
function badgerClaw(c: C): void {
  const s = c.state;
  const b = s.badger;
  if (!b) return;
  const jackpot = (n: number) => {
    const got = pay(c, b.value * n);
    b.total += got;
    b.count++;
    c.say(n > 1 ? `JACKPOT ${n}X` : "JACKPOT", short(got), 1600);
    c.sound("jackpot");
  };
  const bigOne = (prize: boolean) => {
    show(c, "points", "SUPER JACKPOT", short(pay(c, b.total / times(s))));
    c.sound("super");
    b.count = 0;
    b.total = 0;
    b.superOn = false;
    if (prize) treasure(c);
  };
  if (b.n === 1) {
    if (b.phase !== "collect") return;
    if (b.count >= 4) bigOne(false);
    else jackpot(b.count + 1);
  } else if (b.n === 2) {
    if (b.superOn) bigOne(true);
    else if (b.charge >= 100) {
      b.charge = 0;
      jackpot(1);
      b.value += 500 * K;
      b.superOn = b.count >= 5;
    }
  } else if (b.superOn) {
    b.total *= 1 + s.limbs.length;
    s.limbs = [];
    bigOne(true);
    b.lit = [...SHOTS];
    b.last = null;
  } else if (!s.limbs.includes(s.limbAt)) {
    // Each ticklish spot once: the super is worth that much more.
    s.limbs.push(s.limbAt);
    c.say(LIMBS[s.limbAt] ?? "", `SUPER ${1 + s.limbs.length}X`, 1500);
    c.sound("shot");
  }
}

// ------------------------------------------------------------------ cabbages (R-CANNON, R-LAWN)

const stackNeed = (s: State) => (s.waves >= 2 ? 2 : 1);
function stack(c: C, i: number): void {
  const s = c.state;
  if (onQuest(c, "stack") || onSide(c, "stack")) return;
  pay(c, 25 * K);
  c.sound("target");
  if (s.stacks.includes(i)) return;
  s.stacks.push(i);
  // Whoever has odd ideas gets by with two leaves instead of three.
  if (s.stacks.length < (perk(s, IDEAS) > 0 ? 2 : 3)) return;
  s.stacks = [];
  if (s.loaded) return;
  if (++s.stackSets < stackNeed(s)) {
    c.say("HALF A CABBAGE", "ALL THREE AGAIN", 1600);
    return;
  }
  s.stackSets = 0;
  s.loaded = true;
  settle(c);
  c.say("CABBAGE!", "WATCH RADIO: LOAD", 2000);
  c.sound("wave");
}
/** The ball lies in the cannon. */
function loadCannon(c: C): void {
  const s = c.state;
  s.held = "cannon";
  // R-AIM: with a sharp eye the cannon finds somebody by itself.
  const best = s.glow ? 4 : 1 + FOES.findIndex((f) => (s.foes[f] ?? 0) < foeNeed(s));
  if (s.focus >= focusNeed(s) && best > 0) {
    s.focus = 0;
    c.coil(`cannon.${best}`, "enable");
    show(c, "thump", "CLEVER CARROT", "AIMS FOR YOU");
  } else {
    c.coil("cannon.0", "enable");
    show(c, "thump", "CABBAGE CANNON", "LAUNCH FIRES");
  }
  c.after("cannon", 7000);
  c.sound("lock");
}
function fireCannon(c: C): void {
  const s = c.state;
  if (s.held !== "cannon") return;
  s.held = "";
  s.loaded = false;
  c.cancel("cannon");
  c.coil("cannon", "fire");
  c.sound("super");
  settle(c);
}
const foeNeed = (s: State) => (s.waves >= 1 ? 2 : 1);
const focusNeed = (s: State) => 180 - 40 * perk(s, AGILE);
function gallery(c: C, who: Foe | "glow"): void {
  const s = c.state;
  if (c.timeLeft("shelf") > 0) return;
  c.after("shelf", 700);
  const q = s.quest;
  if (q?.lit.includes("cannon")) {
    onQuest(c, "cannon");
    return;
  }
  if (onSide(c, "cannon")) return;
  if (s.lawn?.superOn) {
    lawnSuper(c);
    return;
  }
  if (s.glow && who === "glow") {
    s.glow = false;
    const got = pay(c, (20 + 10 * s.glows++) * M);
    gain(c, 30);
    show(c, "points", "GLOWBUG", short(got));
    c.sound("super");
    settle(c);
    return;
  }
  if (who === "glow") {
    pay(c, 250 * K);
    c.sound("target");
    return;
  }
  const need = foeNeed(s);
  if ((s.foes[who] ?? 0) >= need) {
    pay(c, 250 * K);
    c.sound("target");
    return;
  }
  s.foes[who] = (s.foes[who] ?? 0) + 1;
  gain(c, 20);
  const got = pay(c, 2 * M);
  c.say(`CABBAGE FOR ${FOE_NAMES[who]}`, short(got), 1800);
  c.sound("jackpot");
  if (FOES.every((f) => (s.foes[f] ?? 0) >= need) && !several(s)) startLawn(c);
}
function startLawn(c: C): void {
  const s = c.state;
  s.foes = {};
  s.waves++;
  s.lawn = { value: 3 * M, count: 0, need: 2, supers: 0, lit: some(c, LOW, 3), superOn: false };
  party(c, 2, 15000);
  show(c, "fox", "LAWN PARTY", "LIT SHOTS");
  settle(c);
}
function onLawn(c: C, shot: Shot): boolean {
  const l = c.state.lawn;
  if (!l?.lit.includes(shot)) return false;
  const got = pay(c, l.value);
  l.value += 500 * K;
  l.count++;
  l.lit = l.lit.filter((x) => x !== shot);
  if (l.lit.length === 0) l.lit = some(c, LOW, 3);
  c.say("JACKPOT", short(got), 1500);
  c.sound("jackpot");
  if (l.count >= l.need && !l.superOn) {
    l.superOn = true;
    settle(c);
    c.say("SUPER IS LIT", "LOAD THE CANNON", 1800);
  }
  return true;
}
function lawnSuper(c: C): void {
  const s = c.state;
  const l = s.lawn;
  if (!l) return;
  const got = pay(c, (15 * M + 2.5 * M * l.count) * s.waves);
  show(c, "points", "SUPER JACKPOT", short(got));
  c.sound("super");
  l.superOn = false;
  l.count = 0;
  l.supers++;
  l.need = 2 + l.supers;
  if (l.supers <= 2) addBall(c);
  if (l.supers === 1) treasure(c);
  settle(c);
}

// ------------------------------------------------------------------ places and burrow four (R-LOOPS)

function place(c: C): void {
  const s = c.state;
  s.loops++;
  gain(c, 5);
  const name = PLACES[s.loops] ?? (s.loops > 50 && s.loops % 15 === 5 ? "THE TOOL SHED" : "");
  if (!name) return;
  gain(c, 40);
  show(c, "points", name, short(pay(c, M * s.loops)));
  c.sound("award");
  if (s.loops <= 10) {
    c.after("double", c.timeLeft("double") + 40000);
    s.scrap += 2;
  } else {
    s.gold++;
    if (s.loops !== 35 && s.loops !== 50) s.points++;
  }
  if (s.loops === 35) {
    s.fourLit = true;
    settle(c);
  }
}
const FOUR = [6, 10, 13, 8] as const;
function startFour(c: C): void {
  c.state.four = { phase: 1, count: 0, lit: ["jump", "uTurn"], value: 5 * M, superOn: false };
  party(c, 3, 35000);
  show(c, "badger", "BURROW FOUR", "6 JACKPOTS");
  settle(c);
}
function onFour(c: C, shot: Shot): boolean {
  const s = c.state;
  const f = s.four;
  if (!f) return false;
  if (f.superOn) {
    // The way on: the jump ramp, or the U-turn in the first part.
    if (shot !== "jump" && !(f.phase === 1 && shot === "uTurn")) return false;
    f.superOn = false;
    show(c, "points", "SUPER JACKPOT", short(pay(c, f.value * 3 * f.phase)));
    c.sound("super");
    addBall(c);
    if (++f.phase > 4) {
      f.phase = 1;
      treasure(c);
      c.say("BURROW FOUR IS FREE", "100M", 3000);
      pay(c, 100 * M);
    }
    f.lit = [...SHOTS];
    return true;
  }
  if (!f.lit.includes(shot)) return false;
  // Worth as many times as there are balls in play.
  const got = pay(c, f.value * Math.max(1, c.ballsInPlay));
  f.value += 500 * K;
  if (f.phase === 2) f.lit = SHOTS.filter((x) => x !== shot);
  else if (f.phase > 2) f.lit = f.lit.filter((x) => x !== shot);
  if (f.lit.length === 0) f.lit = [...SHOTS];
  c.say("JACKPOT", short(got), 1500);
  c.sound("jackpot");
  if (++f.count < (FOUR[f.phase - 1] ?? 6)) return true;
  f.count = 0;
  f.superOn = true;
  f.lit = f.phase === 1 ? ["jump", "uTurn"] : ["jump"];
  c.say("SUPER IS LIT", "THE JUMP RAMP", 1800);
  return true;
}

// ------------------------------------------------------------------ radio (R-RADIO)

function tower(c: C): void {
  const s = c.state;
  if (onSide(c, "tower")) return;
  const song = s.song ? SONGS[s.song.at] : undefined;
  if (s.song && song && s.song.notes >= songNotes(s, s.song.at)) {
    const got = pay(c, 2 * M * s.radioTimes * s.song.notes);
    s.radioTimes++;
    s.song = null;
    s.songs++;
    s.tuned = 0;
    c.cancel("song");
    show(c, "points", "RADIO JACKPOT", short(got));
    c.sound("super");
    return;
  }
  pay(c, 25 * K);
  c.sound("target");
  if (s.song || several(s) || s.quest) return;
  if (s.tuned > s.songs) return;
  s.tuned++;
  if (s.tuned > s.songs) c.say("GOOD RECEPTION", "PICK A NOTE", 1800);
  else c.say("ONLY NOISE", `${s.songs + 1 - s.tuned} MORE`, 1500);
}
function note(c: C, at: Spot | "bump"): void {
  const s = c.state;
  if (s.song) {
    const song = SONGS[s.song.at];
    if (!song || at === "bump" || s.song.notes >= songNotes(s, s.song.at)) return;
    s.song.notes++;
    pay(c, 500 * K + 50 * K * s.song.notes);
    if (s.song.notes === songNotes(s, s.song.at)) c.say("LAST NOTE", "THE RADIO TOWER", 1800);
    return;
  }
  if (s.tuned <= s.songs || several(s) || s.quest || s.side) return;
  const i = SONGS.findIndex((x) => x.at === at);
  const song = SONGS[i];
  if (!song) return;
  s.song = { at: i, notes: 0 };
  c.after("song", song.ms);
  show(c, "radio", song.name, `${songNotes(s, i)} NOTES`);
  c.sound("start");
}

// ------------------------------------------------------------------ shots

function shotMade(c: C, shot: Shot): void {
  const s = c.state;
  s.skill = false;
  pay(c, 50 * K);
  gain(c, 2);
  note(c, shot);
  if (shot === "orbitL") eat(c, 15 + 5 * s.meals++);
  else s.meals = 0;
  if (shot === "rampU") eat(c, 15);
  if (shot === "rampR") {
    if (s.played.length < 2) eat(c, 10);
    if (s.fleeing) {
      s.fleeing = false;
      s.dear = false;
      c.cancel("flee");
      c.say("GOT AWAY", "SO DID THE HEN", 1600);
    }
  }
  if (shot === "orbitL") find(c, 0);
  if (shot === "uTurn") find(c, 1);
  if (shot === "rampR") find(c, 2);
  if ((shot === "rampL" || shot === "rampU") && s.points > 0 && !several(s) && !s.quest) grow(c);
  soothe(c, shot);
  letter(c, shot);
  if (shot === "loop") {
    place(c);
    if (s.creamLoop > 0) {
      show(c, "points", "AAAAH", short(pay(c, s.creamLoop)));
      c.sound("super");
    }
  }
  const hits = [
    onQuest(c, shot),
    onSide(c, shot),
    onOut(c, shot),
    onBadger(c, shot),
    onLawn(c, shot),
    onFour(c, shot),
  ];
  if (hits.some(Boolean)) return;
  if (shot === "loop") c.sound("saucerHit");
  else c.sound("shot");
}
/** R-PERKS: the flippers choose, a radio ramp takes it. */
function grow(c: C): void {
  const s = c.state;
  const i = s.perkAt;
  if ((s.perks[i] ?? 0) >= 2) return;
  s.points--;
  s.perks[i] = (s.perks[i] ?? 0) + 1;
  const p = PERKS[i];
  show(c, "hazel", p?.name ?? "", p?.at[(s.perks[i] ?? 1) - 1] ?? "");
  c.sound("award");
  nextPerk(s, 1);
}
function nextPerk(s: State, step: number): void {
  for (let k = 0; k < PERKS.length; k++) {
    s.perkAt = (s.perkAt + step + PERKS.length) % PERKS.length;
    if ((s.perks[s.perkAt] ?? 0) < 2) return;
  }
}
function scoop(c: C): void {
  const s = c.state;
  s.skill = false;
  c.after("scoopOut", 1300);
  if (onQuest(c, "scoop") || onSide(c, "scoop")) return;
  if (canUpgrade(s)) {
    upgrade(c);
    return;
  }
  if (!s.quest && !s.side && !several(s) && s.hp >= 50) {
    if (s.sideLit) startSide(c);
    else startQuest(c);
    return;
  }
  if (!s.quest && !s.side && !several(s) && (s.corks >= 24 || s.gold > 0) && !s.fleeing) {
    c.cancel("scoopOut");
    openShop(c);
    return;
  }
  pay(c, 100 * K);
  c.say("THE BURROW", s.hp < 50 ? `LUNCH ${Math.round(s.hp)} OF 50` : "BUSY", 1500);
  c.sound("lane");
}
function outlane(c: C, side: "left" | "right"): void {
  const s = c.state;
  if (s.bandage[side]) {
    s.bandage[side] = false;
    if (s.bandages > 0) {
      s.bandages--;
      s.bandage.right = true;
    }
    c.ballSave(6000);
    c.say("BANDAGED", "OFF YOU GO", 1600);
    c.sound("save");
    return;
  }
  c.sound("drain");
}
function flip(c: C, step: number): void {
  const s = c.state;
  if (s.held === "magna") {
    s.held = "";
    c.coil("magna", "fire");
    c.sound("lane");
    return;
  }
  if (s.shop) {
    const n = s.shop.items.length + 1;
    s.shop.at = (s.shop.at + step + n) % n;
    c.sound("lane");
    return;
  }
  if (!s.launched && c.ballNumber === 1) {
    s.who = (s.who + step + WHO.length) % WHO.length;
    c.say(WHO[s.who]?.name ?? "", WHO[s.who]?.line ?? "", 4000);
    return;
  }
  s.fizz = { left: s.fizz.right, right: s.fizz.left };
  if (perk(s, REACH) > 1) s.bandage = { left: s.bandage.right, right: s.bandage.left };
  if (s.points > 0) nextPerk(s, step);
  if (perk(s, CHARM) > 1 && !s.quest) nextPick(s, step);
}

// ------------------------------------------------------------------ events

const on: Record<string, (c: C) => void> = {
  launched: (c) => {
    c.state.launched = true;
    // Only once: balls that come back are launched too.
    if (c.state.longSave) c.ballSave(30000);
    c.state.longSave = false;
  },
  "switch:rampLMade": (c) => shotMade(c, "rampL"),
  "switch:rampUMade": (c) => shotMade(c, "rampU"),
  "switch:orbitLMade": (c) => shotMade(c, "orbitL"),
  "switch:jumpMade": (c) => shotMade(c, "jump"),
  "switch:rampRMade": (c) => shotMade(c, "rampR"),
  "switch:uTurn": (c) => {
    // A ball that comes down here has already been counted.
    if (c.timeLeft("over") <= 0) c.after("turn", 1500);
  },
  "switch:uDown": (c) => {
    if (c.timeLeft("turn") > 0) shotMade(c, "uTurn");
    c.cancel("turn");
  },
  "switch:loop": (c) => {
    if (c.timeLeft("over") > 0) return;
    c.after("over", 1200);
    shotMade(c, "loop");
  },
  "switch:backLane": (c) => {
    // R-DOUBLE: the lane behind the flipper that is the wrong way round.
    c.after("backOut", 700);
    pay(c, 250 * K);
    place(c);
    if (c.state.points === 0 && c.timeLeft("double") <= 0) {
      c.after("double", 20000);
      c.say("DOUBLE FIZZ", "XP TWICE", 1600);
    }
    c.sound("saucerHit");
  },
  "timer:backOut": (c) => c.coil("backLane", "fire"),
  "switch:scoop": scoop,
  "timer:scoopOut": (c) => c.coil("scoop", "fire"),
  "timer:shop": closeShop,
  "timer:flee": (c) => {
    c.state.fleeing = false;
    c.state.corks = Math.floor(c.state.corks * 0.7);
    c.say("CAUGHT", "SOME CORKS LOST", 1800);
  },
  "switch:claw": claw,
  "switch:tower": tower,
  "switch:junk": (c) => {
    note(c, "junk");
    if (onSide(c, "junk")) return;
    if (c.state.junkLit) junk(c);
    else {
      pay(c, 10 * K);
      if (!c.state.quest) nextPick(c.state);
      c.say("NEXT QUEST", QUESTS[c.state.pick]?.name ?? "", 1400);
      c.sound("target");
    }
  },
  "switch:hack": (c) => {
    const s = c.state;
    if (s.extraLit > 0) {
      s.extraLit--;
      c.extraBall();
      show(c, "points", "EXTRA BALL", "HOP AGAIN");
      c.sound("knocker");
      return;
    }
    if (onSide(c, "hack")) return;
    pay(c, 50 * K);
    if (c.timeLeft("clover") > 0) return;
    c.after("clover", 30000);
    // Half of them have only three leaves, unless somebody knows where to look.
    if (perk(s, IDEAS) < 2 && c.random() < 0.5) {
      c.say("THREE LEAVES", "TRY AGAIN LATER", 1500);
      c.sound("target");
      return;
    }
    const finds: [string, () => void][] = [
      ["10 MILLION", () => pay(c, 10 * M)],
      ["SHARPER AIM", () => (s.focus += 40)],
      ["25 XP", () => gain(c, 25)],
    ];
    if (!s.loaded) finds.push(["A CABBAGE", () => (s.loaded = true)]);
    if (!s.song && s.tuned <= s.songs)
      finds.push(["GOOD RECEPTION", () => (s.tuned = s.songs + 1)]);
    const find = one(c, finds);
    find[1]();
    c.say("LUCKY CLOVER", find[0], 1800);
    c.sound("award");
    settle(c);
  },
  "switch:bug1": (c) => beetle(c, 0),
  "switch:bug2": (c) => beetle(c, 1),
  "switch:bug3": (c) => beetle(c, 2),
  "switch:bug4": (c) => beetle(c, 3),
  "timer:dizzy0": (c) => wakeBeetle(c, 0),
  "timer:dizzy1": (c) => wakeBeetle(c, 1),
  "timer:dizzy2": (c) => wakeBeetle(c, 2),
  "timer:dizzy3": (c) => wakeBeetle(c, 3),
  "switch:corePop": (c) => {
    pay(c, 10 * K);
    note(c, "bump");
    charge(c, 3);
    bump(c);
  },
  "switch:slingR": (c) => {
    pay(c, 2 * K);
    bump(c);
  },
  "switch:core1": (c) => battery(c),
  "switch:core2": (c) => battery(c),
  "switch:stack1": (c) => stack(c, 0),
  "switch:stack2": (c) => stack(c, 1),
  "switch:stack3": (c) => stack(c, 2),
  "switch:cap": (c) => {
    const s = c.state;
    if (onQuest(c, "spin")) return;
    if (s.badger?.n === 2) chargeUp(c, 1);
    s.spun++;
    s.corks += 1 + perk(s, LUCK);
    pay(c, s.rain ? s.spinValue : 10 * K);
  },
  "timer:rain": (c) => {
    const s = c.state;
    s.rain = false;
    settle(c);
    if (s.spun > 0) c.say(`${s.spun} TURNS`, `${s.corks} CORKS`, 1800);
  },
  "timer:rip": settle,
  "switch:inL": (c) => inlane(c, "left"),
  "switch:inR": (c) => inlane(c, "right"),
  "switch:outL": (c) => outlane(c, "left"),
  "switch:outR": (c) => outlane(c, "right"),
  "switch:cannon": loadCannon,
  "timer:cannon": fireCannon,
  "switch:fox": (c) => gallery(c, "fox"),
  "switch:earwig": (c) => gallery(c, "earwig"),
  "switch:slug": (c) => gallery(c, "slug"),
  "switch:glow": (c) => gallery(c, "glow"),
  "switch:galleryOut": (c) => c.after("galleryOut", 700),
  "timer:galleryOut": (c) => c.coil("galleryOut", "fire"),
  "switch:shaft": enterShelter,
  "timer:shaftOut": (c) => c.coil("shaft", "fire"),
  "switch:magna": (c) => {
    if (c.state.test || (c.state.out?.low ?? -1) >= 0) c.state.held = "magna";
    else c.coil("magna", "fire");
    c.after("magna", 6000);
  },
  "timer:magna": (c) => {
    if (c.state.held !== "magna") return;
    c.state.held = "";
    c.coil("magna", "fire");
  },
  "switch:shelterL": (c) => shelterHit(c, 0),
  "switch:shelterC": (c) => shelterHit(c, 1),
  "switch:shelterR": (c) => shelterHit(c, 2),
  "switch:sLoopL": (c) => shelterLoop(c, "L"),
  "switch:sLoopR": (c) => shelterLoop(c, "R"),
  "timer:near": (c) => {
    c.state.near = "";
  },
  "timer:test": (c) => {
    if (c.state.test) c.say("TEST IS OVER", "NO BASKET", 2000);
    if (c.state.out) c.state.out.low = -1;
    leaveShelter(c);
  },
  "switch:shelterOut": (c) => c.after("shelterOut", 600),
  "timer:shelterOut": (c) => {
    c.coil("shelterOut", "fire");
    c.ballSave(4000);
  },
  "timer:quest": (c) => endQuest(c, false),
  "timer:side": (c) => endSide(c, false),
  "timer:mark": (c) => {
    const { side } = c.state;
    if (!side) return;
    side.mark = (side.mark + 1) % (side.step === 3 ? LOW.length : TINS.length);
    c.after("mark", 2500);
  },
  "timer:four": (c) => {
    c.state.four = null;
    settle(c);
  },
  "timer:hurry": (c) => {
    c.state.hurry = null;
    c.say("STILL ITCHY", "", 1500);
  },
  "timer:creamLoop": (c) => {
    c.state.creamLoop = 0;
  },
  "timer:badger": (c) => {
    const b = c.state.badger;
    if (b?.n !== 1) return;
    b.phase = b.phase === "build" ? "collect" : "build";
    c.after("badger", b.phase === "build" ? 20000 : 12000);
    c.say(b.phase === "build" ? "BUILD IT UP" : "TICKLE HIM!", short(b.value), 1800);
    c.sound("alarm");
  },
  "timer:song": (c) => {
    c.state.song = null;
    c.state.tuned = 0;
    c.say("END OF THE SONG", "", 1600);
  },
  "timer:drain": (c) => {
    const s = c.state;
    if (!s.suit) return;
    // About two seconds for each step of the lamp ladder more for a sergeant.
    s.battery -= s.who === 1 ? 1.2 : 1.7;
    if (s.battery <= 0) {
      s.battery = 0;
      toggleSuit(c);
      return;
    }
    c.after("drain", 500);
  },
  "timer:limb": (c) => {
    const s = c.state;
    const left = [0, 1, 2, 3].filter((i) => !s.limbs.includes(i));
    const k = left.indexOf(s.limbAt);
    s.limbAt = left[(k + 1) % Math.max(1, left.length)] ?? 0;
    c.after("limb", 800);
  },
  "timer:show": (c) => {
    c.state.show = null;
  },
  "timer:press": (c) => {
    if (c.held("launch")) toggleSuit(c);
    else usePal(c);
  },
  "input:left": (c) => flip(c, -1),
  "input:right": (c) => flip(c, 1),
  "input:launch": (c) => {
    const s = c.state;
    if (s.held === "cannon") fireCannon(c);
    else if (s.shop) buy(c);
    else if (s.launched) c.after("press", 700);
  },
};
function wakeBeetle(c: C, i: number): void {
  c.state.dizzy = c.state.dizzy.filter((x) => x !== i);
}
function battery(c: C): void {
  pay(c, 25 * K);
  const was = c.state.battery;
  charge(c, 12);
  if (was < 50 && c.state.battery >= 50) c.say("BATTERY HALF FULL", "HOLD LAUNCH: SUIT", 2000);
  c.sound("target");
}
// The clever carrot fills up with everything that is hit, and food stops the clock for nobody.
for (const id of Object.keys(on)) {
  if (!id.startsWith("switch:") || id === "switch:cap") continue;
  const run = on[id];
  on[id] = (c) => {
    c.state.focus += c.state.treasures > 0 ? 2 : 1;
    run?.(c);
  };
}

export default defineRules<State>({
  ballSaveMs: 25_000,
  initial: () => ({
    who: 0,
    launched: false,
    longSave: false,
    skill: true,
    skills: 0,
    hp: 30,
    max: 100,
    meals: 0,
    quest: null,
    pick: 0,
    played: [],
    finished: [],
    side: null,
    sideLit: false,
    sides: 0,
    sideLeft: [0, 1, 2],
    rows: [0, 0, 0],
    bandage: { left: false, right: false },
    bandages: 0,
    pal: null,
    palUses: 0,
    palNext: 0,
    beetle: 0,
    dizzy: [],
    kills: 0,
    round: [],
    glow: false,
    glows: 0,
    itch: 0,
    cream: 0,
    hurry: null,
    creamLoop: 0,
    balm: false,
    letters: [],
    hatch: false,
    tests: 0,
    test: null,
    near: "",
    baskets: 0,
    out: null,
    limbs: [],
    limbAt: 0,
    fire: false,
    badgers: 0,
    badger: null,
    stacks: [],
    stackSets: 0,
    loaded: false,
    foes: {},
    waves: 0,
    lawn: null,
    four: null,
    fourLit: false,
    jam: false,
    corks: 0,
    rain: false,
    spun: 0,
    spinValue: 0,
    fizz: { left: false, right: false },
    battery: 0,
    suit: false,
    scrap: 0,
    shiny: 0,
    gold: 0,
    bumps: 0,
    junkLit: false,
    weapon: 1,
    treasures: 0,
    focus: 0,
    shop: null,
    dear: false,
    half: false,
    sly: false,
    fleeing: false,
    xp: 0,
    level: 1,
    points: 0,
    perks: PERKS.map(() => 0),
    perkAt: 0,
    tuned: 0,
    songs: 0,
    song: null,
    radioTimes: 1,
    loops: 0,
    extraLit: 0,
    extraGiven: [],
    held: "",
    show: null,
  }),
  onBallStart: (c) => {
    const s = c.state;
    stopAll(s);
    s.quest = null;
    s.side = null;
    s.song = null;
    s.test = null;
    s.hurry = null;
    s.creamLoop = 0;
    s.shop = null;
    s.held = "";
    s.rain = false;
    s.fleeing = false;
    if (s.suit) s.suit = false;
    s.dizzy = [];
    s.skill = true;
    s.launched = false;
    s.show = null;
    s.longSave = perk(s, RUGGED) > 0;
    s.meals = 0;
    c.after("limb", 800);
    c.coil("magna", "enable");
    c.coil("shelterOut", "disable");
    settle(c);
    if (c.ballNumber === 1) c.say(WHO[s.who]?.name ?? "", "FLIPPERS CHOOSE", 6000);
  },
  onMultiballEnd: (c) => {
    const s = c.state;
    if (!several(s)) return;
    if (s.four && c.timeLeft("four") <= 0) {
      // One rabbit left, and twenty seconds to finish something.
      c.after("four", 20000);
      c.say("LAST CHANCE", "20 SECONDS", 2000);
      return;
    }
    stopAll(s);
    if (s.quest && (QUESTS[s.quest.at]?.balls ?? 1) > 1) endQuest(c, false);
    c.cancel("badger");
    settle(c);
    c.say("ONE LEFT", "BACK TO WORK", 1800);
  },
  bonus: (c) => {
    const s = c.state;
    const base = M * s.level + 5 * K * s.corks + 100 * K * s.scrap + 250 * K * s.shiny + M * s.gold;
    return base * Math.min(6, s.weapon);
  },
  on,
  holding: (c) => c.state.shop !== null || c.state.held !== "",
  launchLabel: (c) => {
    const s = c.state;
    if (s.held === "cannon") return "FIRE";
    if (s.shop) return s.shop.at >= s.shop.items.length ? "LEAVE" : "BUY";
    if (!s.launched) return "";
    if (s.suit) return "HOLD: OFF";
    if (s.battery >= 50) return "HOLD: SUIT";
    return s.pal !== null && s.palUses > 0 && (s.pal !== 2 || s.junkLit) ? "PAL HELPS" : "";
  },
  picture: (c) => {
    const s = c.state;
    if (s.shop) {
      const good = s.shop.items[s.shop.at];
      const cost = good ? price(s, good) : 0;
      return drawShop(
        good ? GOODS[good].name : "GOODBYE",
        !good
          ? "LEAVE THE SHOP"
          : cost < 0
            ? "FOR A GOLD THING"
            : s.corks >= cost
              ? `${cost} CORKS`
              : `${cost}: STEAL IT?`,
        s.corks,
        Math.ceil(c.timeLeft("shop") / 1000),
      );
    }
    if (s.show) {
      const { figure, title, line } = s.show;
      return figure === "points" ? drawPoints(title, line) : drawNews(figure, title, line, c.time);
    }
    if (s.test) {
      const t = TESTS[s.test.at] ?? TESTS[0];
      const line = ready(s.test) ? "ROUND THE BACK" : `${t.line}`;
      return drawClock("hazel", t.name, line, Math.ceil(c.timeLeft("test") / 1000));
    }
    if (s.quest && !s.out && !s.badger && !s.lawn && !s.four) {
      const quest = QUESTS[s.quest.at] ?? QUESTS[0];
      return drawClock(
        quest.figure,
        quest.name,
        questLine(s.quest),
        Math.ceil(c.timeLeft("quest") / 1000),
      );
    }
    return null;
  },
  status: (c) => {
    const s = c.state;
    if (!s.launched && c.ballNumber === 1) return `${WHO[s.who]?.name}: ${WHO[s.who]?.line}`;
    if (s.fleeing) return "RUN: RIGHT RAMP";
    if (s.hurry) return `THE BIG ITCH ${short(creamValue(c))}`;
    if (s.creamLoop > 0) return `UPPER LOOP ${short(s.creamLoop)}`;
    if (s.out) return s.out.step === 5 ? "DOUBLE: HATCH OR LOOP" : `JACKPOT ${short(s.out.value)}`;
    if (s.badger) {
      if (s.badger.superOn) return "SUPER: THE BADGER";
      if (s.badger.n === 2) return `CHARGE ${s.badger.charge}%`;
      return s.badger.phase === "collect"
        ? "TICKLE THE BADGER"
        : `JACKPOT ${short(s.badger.value)}`;
    }
    if (s.lawn) return s.lawn.superOn ? "SUPER: THE CANNON" : `JACKPOT ${short(s.lawn.value)}`;
    if (s.four) return `BURROW FOUR: PART ${s.four.phase}`;
    if (s.side) return `${SIDES[s.side.at]} ${Math.ceil(c.timeLeft("side") / 1000)}`;
    if (s.song) return `RADIO: ${s.song.notes} OF ${songNotes(s, s.song.at)} NOTES`;
    if (s.points > 0) return `PERK: ${PERKS[s.perkAt]?.name}`;
    if (s.fourLit) return "BURROW FOUR: JUMP";
    if (s.hatch) return "HATCH OPEN: JUMP";
    if (s.fire) return "WAKE THE BADGER";
    if (s.loaded) return "WATCH RADIO: CANNON";
    if (s.sideLit && s.hp >= 50) return "SIDE JOB: BURROW";
    if (s.hp >= 50) return `QUEST: ${QUESTS[s.pick]?.name}`;
    return `LUNCH ${Math.round(s.hp)}  CORKS ${s.corks}`;
  },
  music: (c) => {
    const s = c.state;
    if (!s.launched) return ["waiting", 0];
    if (s.shop) return ["shop", 0];
    if (s.four) return ["four", s.four.phase > 2 ? 1 : 0];
    if (s.badger) return ["badger", s.badger.superOn ? 2 : s.badger.phase === "collect" ? 1 : 0];
    if (s.out) return ["out", s.out.step >= 5 ? 1 : 0];
    if (s.lawn) return ["lawn", s.lawn.superOn ? 1 : 0];
    if (s.test) return ["shelter", 0];
    if (s.quest) return ["quest", s.quest.count >= 3 || s.quest.step > 0 ? 1 : 0];
    if (s.side || s.hurry) return ["side", 0];
    if (s.song) return ["radio", Math.min(2, Math.floor(s.song.notes / 3))];
    return ["main", s.level >= 4 ? 2 : s.level >= 2 ? 1 : 0];
  },
  lamps: (c) => {
    const s = c.state;
    const l: Record<string, Lamps[string]> = {
      shootAgain: c.ballSaved || c.extraBalls > 0 ? "blink" : "off",
    };
    const set = (id: string, on: boolean, mode: Lamps[string] = "on") => {
      if (on) l[id] = mode;
    };
    // Arrows: the strongest wish wins.
    const rank = { off: 0, on: 1, blink: 2, fast: 3 } as const;
    const arrow = (spot: Spot, mode: Lamps[string]) => {
      const id =
        spot === "spin"
          ? "capArrow"
          : spot === "stack"
            ? "stack2Lamp"
            : spot === "scoop"
              ? "questLit"
              : spot === "claw"
                ? "fire"
                : spot === "tower"
                  ? "towerLit"
                  : spot === "junk"
                    ? "junkLit"
                    : spot === "cannon"
                      ? "rampUArrow"
                      : `${spot}Arrow`;
      if (rank[mode] > rank[l[id] ?? "off"]) l[id] = mode;
    };
    if (!several(s) && !s.quest && !s.side) for (const x of SHOTS) arrow(x, "on");
    if (s.quest) {
      for (const x of s.quest.lit) arrow(x, "blink");
      for (const x of s.quest.gold) arrow(x, "on");
      if (idOf(s.quest) === "hen" && c.timeLeft("rip") > 0) arrow("spin", "fast");
    }
    if (s.side) for (const x of sideLit(s.side)) arrow(x, "blink");
    if (s.out) {
      arrow(MARCH[s.out.step] ?? "rampL", "fast");
      if (s.out.step === 5) arrow("jump", "fast");
    }
    if (s.badger) {
      if (s.badger.phase === "build" || s.badger.n > 1)
        for (const x of s.badger.lit) arrow(x, "blink");
      if (s.badger.phase === "collect" || s.badger.superOn || s.badger.charge >= 100)
        arrow("claw", "fast");
    }
    if (s.lawn) {
      for (const x of s.lawn.lit) arrow(x, "blink");
      if (s.lawn.superOn) arrow("cannon", "fast");
    }
    if (s.four) for (const x of s.four.lit) arrow(x, "blink");
    if ((s.hatch || s.fourLit) && !several(s)) arrow("jump", "fast");
    if (s.loaded || s.glow) arrow("cannon", "fast");
    if (s.creamLoop > 0) arrow("loop", "fast");
    if (s.hurry) for (const x of s.hurry.left) arrow(x, "fast");
    // Hatch letters, finds, quests
    for (const [shot, id] of [
      ["rampL", "V"],
      ["rampU", "A"],
      ["uTurn", "U"],
      ["jump", "L"],
      ["rampR", "T"],
    ] as const)
      l[`letter${id}`] = s.letters.includes(shot) || s.hatch ? "on" : "blink";
    s.rows.forEach((n, i) => {
      for (const [k, name] of ["save", "pal", "side"].entries())
        l[`${name}${i + 1}`] = n > k ? "on" : n === k ? "blink" : "off";
    });
    for (const [i, q] of QUESTS.entries()) {
      if (s.finished.includes(i)) l[`${q.id}Quest`] = "on";
      else if (s.quest?.at === i) l[`${q.id}Quest`] = "fast";
      else if (i === s.pick && !s.quest) l[`${q.id}Quest`] = "blink";
    }
    for (let i = 0; i < 3; i++) set(`sideQuest${i + 1}`, s.sides > i);
    if (s.sideLit) l[`sideQuest${(s.sides % 3) + 1}`] = "blink";
    // Battery, fizz, pals
    for (let i = 0; i < 6; i++)
      set(`core${i + 1}Lamp`, s.battery > (i * 100) / 6, s.suit ? "blink" : "on");
    const stash = s.fizz.left && s.fizz.right;
    set("fizzL", s.fizz.left, stash ? "fast" : "on");
    set("fizzR", s.fizz.right, stash ? "fast" : "on");
    if (s.skill) l["fizzR"] = blinking(c) ? "on" : "off";
    if (s.rain) for (const x of ["capLit", "capArrow"]) l[x] = "fast";
    for (const [i, name] of ["hopper", "tinny", "digger", "butler"].entries())
      set(`${name}Pal`, s.pal === i, s.palUses > 0 ? "blink" : "on");
    if (c.timeLeft("double") > 0) l["twice"] = "blink";
    set("patchL", s.bandage.left);
    set("patchR", s.bandage.right);
    // Radio
    if (s.song) {
      const song = SONGS[s.song.at];
      const done = song !== undefined && s.song.notes >= songNotes(s, s.song.at);
      if (done) l["towerLit"] = "fast";
      else for (const n of [1, 2, 3, 5]) l[`note${n}`] = "blink";
    } else if (s.tuned > s.songs) for (const n of [1, 2, 3, 5, 6, 7, 8]) l[`note${n}`] = "blink";
    else if (!several(s) && !s.quest) l["towerLit"] ??= "on";
    // Beetles and cream
    for (let i = 0; i < 4; i++) {
      if (s.dizzy.includes(i)) l[`bug${i + 1}Lamp`] = "on";
      else if (i === s.beetle || s.pal === 2) l[`bug${i + 1}Lamp`] = "blink";
    }
    if (s.itch > 0) for (const n of [1, 2, 3]) l[`green${n}`] = "blink";
    else if (s.cream >= 3 && !s.quest && !several(s)) l["green2"] = "fast";
    set("extraLit", s.extraLit > 0, "blink");
    set("hackLit", c.timeLeft("clover") <= 0);
    // Burrow, badger, cannon
    set("questLit", s.hp >= 50 && !s.quest && !s.side && !several(s), "blink");
    set("shopLit", s.corks >= 24 && !s.quest && !several(s), s.hp < 50 ? "blink" : "on");
    set("lootLit", canUpgrade(s), "blink");
    if (!s.badger) {
      for (let i = 0; i < 4; i++) set(`limb${i + 1}`, s.limbs.includes(i));
      if (!s.fire && !s.limbs.includes(s.limbAt)) l[`limb${s.limbAt + 1}`] = "on";
      set("fire", s.fire && !s.quest, "fast");
    } else for (let i = 0; i < 4; i++) l[`limb${i + 1}`] = "blink";
    set("junkLit", s.junkLit, "blink");
    for (let i = 0; i < 3; i++) l[`stack${i + 1}Lamp`] ??= s.stacks.includes(i) ? "on" : "blink";
    for (const f of FOES)
      set(`${f}Lamp`, (s.foes[f] ?? 0) < foeNeed(s), s.held === "cannon" ? "fast" : "on");
    set("glowLamp", s.glow, "fast");
    if (s.test) {
      const hits = s.test.hits;
      for (const [i, n] of ["L", "C", "R"].entries())
        l[`shelter${n}Lamp`] = ready(s.test) ? "off" : (hits[i] ?? 0) > 0 ? "on" : "blink";
    }
    set("wizard1", s.waves > 0);
    set("wizard2", s.baskets > 0);
    set("wizard3", s.badgers > 0);
    return l;
  },
});
function stopAll(s: State): void {
  if (s.badger?.n === 3) s.limbs = [];
  s.out = null;
  s.badger = null;
  s.lawn = null;
  s.four = null;
}
/** One line for the display: what the quest wants. */
function questLine(q: Quest): string {
  switch (idOf(q)) {
    case "wedding":
      return q.lit.includes("jump") ? "CAKE: JUMP RAMP" : `${q.count} OF 4 GIFTS`;
    case "earwig":
      return q.lit.includes("cannon") ? "CANNON OR TARGET" : `JUMP RAMP ${q.times}X`;
    case "choir":
      return `${q.times}X  KEEP SINGING`;
    case "hen":
      return `${(SPINS[q.step] ?? 100) - q.count} SPINS LEFT`;
    case "motel":
      return q.step === 1 ? "A RADIO RAMP" : `${q.count} OF 6 ROOMS`;
    default:
      return (
        ["FOLLOW THE CLUES", "ASK IN THE BURROW", "RIGHT RAMP", "CANNON OR TARGET"][q.step] ?? ""
      );
  }
}
