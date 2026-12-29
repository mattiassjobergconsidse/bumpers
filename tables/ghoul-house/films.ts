import type { FigureName } from "./pictures";

/** Everything that can be shot, from left to right. */
export const SHOTS = ["orbitL", "rampL", "garage", "house", "rampR", "crypt", "orbitR"] as const;
export type Shot = (typeof SHOTS)[number];
/** What can also count in a film. */
export type Spot = Shot | "cellar" | "spin" | "pop" | "stone";
export const NAMES: Record<Shot, string> = {
  orbitL: "LEFT DRIVEWAY",
  rampL: "LEFT RAMP",
  garage: "GARAGE",
  house: "FRONT STAIRS",
  rampR: "RIGHT RAMP",
  crypt: "CRYPT",
  orbitR: "RIGHT DRIVEWAY",
};
const FOUR = ["orbitL", "rampL", "rampR", "orbitR"] as const;
const SIX = ["orbitL", "rampL", "garage", "rampR", "crypt", "orbitR"] as const;

/** One scene of a film. Lit shots go out one by one, unless `count` says how many are enough. */
export interface Scene {
  spots: readonly Spot[];
  /** So many hits on any of the spots. Without it, each spot once. */
  count?: number;
  /** One more for each film that has been finished before. */
  grows?: boolean;
  /** Only one of the spots is lit, chosen at random. */
  one?: boolean;
  /** Added to the value of a shot, and to that of the last one, in thousands. */
  adds: number;
  /** Until a lit spot is made, every other shot adds this to the value, in thousands. */
  build?: number;
  /** These shots pay as well while the scene waits, and add 100K. */
  also?: readonly Spot[];
  /** Bumpers grow by 50K for each ramp or driveway, which pay the built value. */
  boost?: boolean;
  /** Green shots turn red when they are hit, and red ones green. */
  flips?: boolean;
  line: string;
}
export interface Film {
  name: string;
  figure: FigureName;
  /** What a shot is worth at first, in thousands. 500 if nothing else is said. */
  base?: number;
  /** Every switch pays, and adds to the last shot. */
  switches?: boolean;
  scenes: readonly Scene[];
}
const house = (line = "TO THE HOUSE", adds = 0): Scene => ({ spots: ["house"], adds, line });
const cellar: Scene = { spots: ["cellar"], adds: 0, line: "TO THE CELLAR" };
const ramps = (adds: number): Scene => ({ spots: ["rampL", "rampR"], adds, line: "BOTH RAMPS" });

/** The six big films, then four that need the skeleton key. All titles are our own. */
export const FILMS: readonly Film[] = [
  {
    name: "NIGHT NURSE",
    figure: "zombie",
    scenes: [
      ramps(500),
      house(),
      { spots: SIX, count: 4, adds: 100, line: "HIT 4 ZOMBIES" },
      { ...cellar, also: SIX },
      house("LAST SCENE"),
    ],
  },
  {
    name: "TEENS OF VENUS",
    figure: "alien",
    base: 250,
    scenes: [
      { spots: FOUR, count: 3, grows: true, adds: 50, line: "CATCH THE TEENS" },
      { spots: ["spin"], count: 12, adds: 0, line: "SPIN THE SAUCER" },
      house("LAST SCENE"),
    ],
  },
  {
    name: "HEAD ON A PLATE",
    figure: "brain",
    scenes: [
      { spots: SIX, one: true, build: 500, adds: 250, line: "FIND THE HEAD" },
      house("LAB IS UPSTAIRS", 100),
      { spots: SIX, count: 4, grows: true, adds: 100, line: "FIND SOME PARTS" },
      { ...cellar, also: SIX },
      ramps(100),
      house("LAST SCENE"),
    ],
  },
  {
    name: "THE MOTH WIDOW",
    figure: "moth",
    switches: true,
    scenes: [
      { spots: SIX, count: 5, adds: 50, line: "FOLLOW HER" },
      house(),
      { spots: SIX, adds: 50, line: "LIGHTS OUT" },
      { spots: ["house"], count: 2, adds: 50, line: "HOUSE TWICE" },
      ramps(50),
      house("LAST SCENE"),
    ],
  },
  {
    name: "THE DEAD HAND",
    figure: "hand",
    scenes: [
      { spots: ["orbitL", "rampL", "garage"], count: 1, adds: 250, line: "ONE ON THE LEFT" },
      { spots: ["rampR", "crypt", "orbitR"], count: 1, adds: 250, line: "ONE ON THE RIGHT" },
      house("TO THE HOUSE", 250),
      { spots: ["house"], count: 2, adds: 250, line: "HOUSE TWICE MORE" },
      { spots: SIX, one: true, adds: 250, line: "THE LIT SHOT" },
      house("LIGHT ALL SEVEN", 100),
      { spots: SHOTS, count: 3, adds: 100, line: "ANY THREE" },
      { ...cellar, also: SHOTS },
      house("LIGHT THEM AGAIN", 100),
      { spots: SHOTS, count: 3, adds: 100, line: "ANY THREE" },
      cellar,
      house("LAST SCENE"),
    ],
  },
  {
    name: "WOLF AT LAW",
    figure: "wolf",
    // Three changes; see R-WOLF in rules.ts.
    scenes: [
      { spots: ["orbitL", "orbitR"], count: 1, adds: 50, line: "ANY DRIVEWAY" },
      { spots: ["orbitL", "orbitR"], count: 1, adds: 50, line: "ANY DRIVEWAY" },
      { spots: ["orbitL", "orbitR"], count: 1, adds: 50, line: "ANY DRIVEWAY" },
      house("LAST SCENE"),
    ],
  },
  {
    name: "SANTA MUST DIE",
    figure: "axe",
    scenes: [
      { spots: ["rampL", "rampR"], count: 1, adds: 50, line: "ANY RAMP" },
      { spots: ["garage", "crypt"], count: 1, adds: 50, line: "GARAGE OR CRYPT" },
      { spots: ["orbitL", "orbitR"], count: 1, adds: 50, line: "ANY DRIVEWAY" },
      { spots: SIX, count: 3, flips: true, adds: 50, line: "3 BLINKING SHOTS" },
      { ...cellar, line: "LAST: THE CELLAR" },
    ],
  },
  {
    name: "IGUANA OF DOOM",
    figure: "ooze",
    scenes: [
      { ...house("BUILD, THEN HOUSE"), build: 50 },
      { spots: ["pop"], count: 20, boost: true, adds: 0, line: "20 BUMPERS" },
      house("LAST SCENE"),
    ],
  },
  {
    name: "CAVE BRIDE",
    figure: "zombie",
    scenes: [
      { spots: SIX, adds: 50, line: "ALL SIX SHOTS" },
      cellar,
      { spots: ["rampL", "rampR"], count: 2, adds: 50, line: "TWO RAMPS" },
      cellar,
      { spots: [...FOUR, "house"], count: 6, adds: 50, line: "SIX MORE SHOTS" },
      house("LAST SCENE"),
    ],
  },
  {
    name: "COUNT VON VEIN",
    figure: "skull",
    scenes: [
      { spots: ["crypt"], count: 3, adds: 250, line: "CRYPT 3 TIMES" },
      ramps(250),
      house("LAST SCENE"),
    ],
  },
];
export const BIG = 6;
