import type { TableLook } from "@bumpers/format";

/** Same table, three ways to paint it. The first one is the default. */
const ramps = ["lift", "balcony", "stairs"];

type PartGroup =
  | "flight"
  | "count"
  | "pot"
  | "tray"
  | "key"
  | "bell"
  | "bat"
  | "clock"
  | "lift"
  | "balcony"
  | "stairs";
function partColors({
  key,
  bell,
  bat,
  ...rest
}: Record<PartGroup, string>): Record<string, string> {
  return {
    ...rest,
    key1: key,
    key2: key,
    key3: key,
    shieldL: rest.tray,
    shieldR: rest.tray,
    bell1: bell,
    bell2: bell,
    bat1: bat,
    bat2: bat,
  };
}
type LampGroup =
  | "arrow"
  | "key"
  | "bell"
  | "duel"
  | "night"
  | "goal"
  | "checkout"
  | "lock"
  | "extra"
  | "lane"
  | "save"
  | "floor";
function lampColors(c: Record<LampGroup, string>): Record<string, string> {
  const out: Record<string, string> = {
    checkout: c.checkout,
    lockLit: c.lock,
    extraLit: c.extra,
    nightLit: c.night,
    shootAgain: c.save,
    outLLamp: c.lane,
    inLLamp: c.lane,
    inRLamp: c.lane,
    outRLamp: c.lane,
    bell1Lamp: c.bell,
    bell2Lamp: c.bell,
    duel1: c.duel,
    duel2: c.duel,
    goalArrow: c.arrow,
    batLamp: c.goal,
    vaneLamp: c.goal,
  };
  for (const shot of [
    "lift",
    "loopL",
    "waiter",
    "balcony",
    "lobby",
    "stairs",
    "loopR",
    "desk",
    "clock",
  ])
    out[`${shot}Arrow`] = c.arrow;
  for (const n of [1, 2, 3]) out[`key${n}Lamp`] = c.key;
  for (const n of [1, 2, 3, 4, 5, 6]) out[`night${n}`] = c.night;
  for (const f of ["W", "E", "T", "S", "L", "C"]) out[`floor${f}`] = c.floor;
  for (const g of ["Nights", "Floors", "Soup", "Waiter", "Roof"]) out[`goal${g}`] = c.goal;
  return out;
}

/** Outlines match PLATES in art/source/make-art.py. */
const plates: TableLook["plates"] = [
  {
    z: 37,
    points: [
      [4, 470],
      [44, 470],
      [66, 560],
      [80, 626],
      [60, 700],
      [50, 800],
      [40, 930],
      [4, 930],
    ],
  },
  {
    z: 37,
    points: [
      [122, 898],
      [166, 812],
      [170, 867],
      [204, 867],
      [204, 940],
      [160, 985],
      [92, 958],
    ],
  },
  {
    z: 37,
    points: [
      [422, 696],
      [472, 670],
      [472, 912],
      [451, 846],
      [424, 760],
    ],
  },
  {
    z: 37,
    points: [
      [366, 587],
      [398, 607],
      [416, 640],
      [416, 612],
      [412, 558],
      [385, 532],
    ],
  },
  {
    z: 39,
    points: [
      [510, 1000],
      [456, 1106],
      [370, 1164],
      [510, 1164],
    ],
  },
];

const looks: TableLook[] = [
  // Black, jade and rose with thin gold lines.
  {
    id: "deco",
    name: { sv: "Midnatt på hotellet", en: "Midnight deco" },
    art: {
      playfield: new URL("./art/playfield-a.webp", import.meta.url).href,
      plastics: new URL("./art/plastics-a.webp", import.meta.url).href,
      back: new URL("./art/back-a.webp", import.meta.url).href,
      ramps: new URL("./art/ramps-a.webp", import.meta.url).href,
      bumperCap: new URL("./art/cap-a.webp", import.meta.url).href,
      apron: new URL("./art/apron-a.webp", import.meta.url).href,
      side: new URL("./art/side-a.webp", import.meta.url).href,
    },
    colors: {
      cabinet: "#17131f",
      wood: "#241c2c",
      metal: "#c9b47c",
      accent: "#d8b25a",
      rubber: "#1b1722",
      flipper: "#f4e8cf",
      flipperBand: "#c9566f",
      edge: "#d8b25a",
      bumper: "#7d2a42",
      bumperGlow: "#ffe3a0",
      saucerRim: "#c9566f",
      saucerDome: "#2f927c",
      bulbs: "#ffdf9c",
    },
    light: {
      key: "#ffeccb",
      keyStrength: 1.0,
      ambient: 0.24,
      exposure: 1.08,
      lamps: 0.62,
      art: 0.3,
    },
    parts: partColors({
      flight: "#4a2f3c",
      count: "#1d1826",
      pot: "#3a3440",
      tray: "#c9566f",
      key: "#d8b25a",
      bell: "#2f927c",
      bat: "#7a6ac0",
      clock: "#f4e8cf",
      lift: "#d8b25a",
      balcony: "#2f927c",
      stairs: "#c9566f",
    }),
    lamps: lampColors({
      arrow: "#ffd76a",
      key: "#ffd76a",
      bell: "#7fe8cc",
      duel: "#ff7a90",
      night: "#ffe6a0",
      goal: "#ffd98a",
      checkout: "#ffffff",
      lock: "#9fe88a",
      extra: "#ff7a90",
      lane: "#ffe0b0",
      save: "#ffb060",
      floor: "#a8f0dc",
    }),
    plates,
    ramps,
  },
  // Cut paper in pink, mint and butter yellow.
  {
    id: "pastel",
    name: { sv: "Rosa sviten", en: "The pink suite" },
    art: {
      playfield: new URL("./art/playfield-b.webp", import.meta.url).href,
      plastics: new URL("./art/plastics-b.webp", import.meta.url).href,
      back: new URL("./art/back-b.webp", import.meta.url).href,
      ramps: new URL("./art/ramps-b.webp", import.meta.url).href,
      bumperCap: new URL("./art/cap-b.webp", import.meta.url).href,
      apron: new URL("./art/apron-b.webp", import.meta.url).href,
      side: new URL("./art/side-b.webp", import.meta.url).href,
    },
    colors: {
      cabinet: "#d98a92",
      wood: "#c98a6a",
      metal: "#f1e2d6",
      accent: "#c4533f",
      rubber: "#fff0e6",
      flipper: "#fff6e6",
      flipperBand: "#4c9582",
      edge: "#fff6e6",
      bumper: "#d4566a",
      bumperGlow: "#ffe9b0",
      saucerRim: "#c4533f",
      saucerDome: "#7fc0aa",
      bulbs: "#ffe6c4",
    },
    light: {
      key: "#fff4ec",
      keyStrength: 1.1,
      ambient: 0.24,
      exposure: 0.84,
      lamps: 0.42,
      art: 0.13,
    },
    parts: partColors({
      flight: "#d9a27a",
      count: "#5a3550",
      pot: "#7a6a7e",
      tray: "#d4566a",
      key: "#e0a83a",
      bell: "#4c9582",
      bat: "#9a80c8",
      clock: "#fff6e6",
      lift: "#c4533f",
      balcony: "#7fc0aa",
      stairs: "#d4566a",
    }),
    lamps: lampColors({
      arrow: "#ffb52e",
      key: "#ffcf4a",
      bell: "#5fe0b8",
      duel: "#ff5a7a",
      night: "#ffd24a",
      goal: "#ff9ab0",
      checkout: "#ffffff",
      lock: "#7fe08a",
      extra: "#ff5a6a",
      lane: "#ffd28a",
      save: "#ff9a50",
      floor: "#6fd8c0",
    }),
    plates,
    ramps,
  },
  // Black ink on grey paper, and one yellow light.
  {
    id: "ink",
    name: { sv: "Tuschteckning", en: "Pen and ink" },
    art: {
      playfield: new URL("./art/playfield-c.webp", import.meta.url).href,
      plastics: new URL("./art/plastics-c.webp", import.meta.url).href,
      back: new URL("./art/back-c.webp", import.meta.url).href,
      ramps: new URL("./art/ramps-c.webp", import.meta.url).href,
      bumperCap: new URL("./art/cap-c.webp", import.meta.url).href,
      apron: new URL("./art/apron-c.webp", import.meta.url).href,
      side: new URL("./art/side-c.webp", import.meta.url).href,
    },
    colors: {
      cabinet: "#1d1c20",
      wood: "#3a383c",
      metal: "#bdb9ae",
      accent: "#efbd2c",
      rubber: "#1a191d",
      flipper: "#f7f4ea",
      flipperBand: "#1a191d",
      edge: "#1a191d",
      bumper: "#2a292e",
      bumperGlow: "#ffe08a",
      saucerRim: "#1a191d",
      saucerDome: "#efbd2c",
      bulbs: "#ffe9b0",
    },
    light: {
      key: "#fffaf0",
      keyStrength: 1.1,
      ambient: 0.24,
      exposure: 0.86,
      lamps: 0.5,
      art: 0.14,
    },
    parts: partColors({
      flight: "#8c8a86",
      count: "#1d1c20",
      pot: "#3a3a3e",
      tray: "#efbd2c",
      key: "#efbd2c",
      bell: "#76736c",
      bat: "#4a494d",
      clock: "#f7f4ea",
      lift: "#b9b5a8",
      balcony: "#76736c",
      stairs: "#4a494d",
    }),
    lamps: lampColors({
      arrow: "#ffc62e",
      key: "#ffd24a",
      bell: "#fff0b8",
      duel: "#ffb02e",
      night: "#ffd24a",
      goal: "#ffe08a",
      checkout: "#ffffff",
      lock: "#fff0a0",
      extra: "#ff8a3c",
      lane: "#ffe6a0",
      save: "#ffb040",
      floor: "#ffe08a",
    }),
    plates,
    ramps,
  },
];
export default looks;
