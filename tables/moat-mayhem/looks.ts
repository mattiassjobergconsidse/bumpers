import type { TableLook } from "@bumpers/format";

/** Same table, three ways to paint it. The first one is the default. */
const ramps = ["village", "dragon"];

function lampColors(
  c: Record<
    "arrow" | "step" | "castle" | "goal" | "crown" | "fair" | "extra" | "lock" | "lane" | "save",
    string
  >,
): Record<string, string> {
  const out: Record<string, string> = {
    crown: c.crown,
    carnival: c.fair,
    extraLit: c.extra,
    lock: c.lock,
    shootAgain: c.save,
    outLLamp: c.lane,
    inLLamp: c.lane,
    inRLamp: c.lane,
    outRLamp: c.lane,
  };
  for (const shot of ["catapult", "loopL", "village", "door", "castle", "owl", "dragon", "loopR"])
    out[`${shot}Arrow`] = c.arrow;
  for (const feat of ["catapult", "loop", "village", "dragon", "croc"]) {
    for (const n of [1, 2, 3]) out[`${feat}${n}`] = c.step;
  }
  for (const n of [1, 2, 3, 4, 5, 6]) out[`castle${n}`] = c.castle;
  for (const g of ["Village", "Dragon", "Loop", "Catapult", "Croc", "Castle"])
    out[`goal${g}`] = c.goal;
  return out;
}

/** Outlines match PLATES in art/source/make-art.py. */
const plates: TableLook["plates"] = [
  {
    z: 37,
    points: [
      [4, 704],
      [62, 688],
      [80, 682],
      [64, 768],
      [26, 878],
      [4, 944],
    ],
  },
  {
    z: 37,
    points: [
      [420, 582],
      [443, 680],
      [471, 782],
      [471, 458],
      [428, 508],
      [420, 548],
    ],
  },
  {
    z: 37,
    points: [
      [172, 910],
      [208, 910],
      [208, 998],
      [222, 1004],
      [222, 1050],
      [196, 1050],
      [172, 1010],
    ],
  },
  {
    z: 37,
    points: [
      [272, 910],
      [298, 952],
      [298, 1090],
      [250, 1092],
      [250, 1004],
      [272, 998],
    ],
  },
  {
    z: 39,
    points: [
      [4, 1000],
      [60, 1110],
      [150, 1164],
      [4, 1164],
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
  // Parchment, moss green, purple and gold leaf.
  {
    id: "manuscript",
    name: { sv: "Handskrift", en: "Illuminated manuscript" },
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
      cabinet: "#4a2a52",
      wood: "#6b4a2c",
      metal: "#c8b98f",
      accent: "#d6a432",
      rubber: "#4a3322",
      flipper: "#fbf1d4",
      flipperBand: "#6d3b76",
      edge: "#d6a432",
      bumper: "#8a5c34",
      bumperGlow: "#ffdf94",
      saucerRim: "#a8352a",
      saucerDome: "#5f7f3e",
      bulbs: "#ffdca0",
    },
    light: {
      key: "#fff0d2",
      keyStrength: 1.1,
      ambient: 0.24,
      exposure: 0.93,
      lamps: 0.5,
      art: 0.17,
    },
    parts: {
      keep: "#cfc4a6",
      thrower: "#8a5c34",
      beast: "#a8352a",
      crocL: "#5f8f3e",
      crocR: "#5f8f3e",
      bridge: "#8a5c34",
      gate: "#4a4238",
      baitL: "#6d3b76",
      baitR: "#6d3b76",
      village: "#5f7f3e",
      dragon: "#a8352a",
      sling: "#8a5c34",
    },
    lamps: lampColors({
      arrow: "#ffb52e",
      step: "#ffd86a",
      castle: "#ff6a4a",
      goal: "#ffe6a0",
      crown: "#ffffff",
      fair: "#d98aff",
      extra: "#ff6a4a",
      lock: "#8fe86a",
      lane: "#ffe6a0",
      save: "#ffa04a",
    }),
    plates,
    ramps,
  },
  // Ruby, cobalt and gold between black lead lines, lit from behind.
  {
    id: "glass",
    name: { sv: "Kyrkofönster", en: "Stained glass" },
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
      cabinet: "#14102a",
      wood: "#2a1a2c",
      metal: "#8f97b8",
      accent: "#ffc53d",
      rubber: "#15121f",
      flipper: "#fff3cf",
      flipperBand: "#1b3488",
      edge: "#ffc53d",
      bumper: "#1b3488",
      bumperGlow: "#ffd76a",
      saucerRim: "#e2324c",
      saucerDome: "#22a86c",
      bulbs: "#ffd98a",
    },
    light: {
      key: "#c8d2ff",
      keyStrength: 0.8,
      ambient: 0.18,
      exposure: 1.08,
      lamps: 0.85,
      art: 0.46,
    },
    parts: {
      keep: "#aab4d4",
      thrower: "#8a5a34",
      beast: "#e2324c",
      crocL: "#22a86c",
      crocR: "#22a86c",
      bridge: "#8a5a34",
      gate: "#3c4668",
      baitL: "#3a6be0",
      baitR: "#3a6be0",
      village: "#22a86c",
      dragon: "#e2324c",
      sling: "#ffc53d",
    },
    lamps: lampColors({
      arrow: "#ffd24a",
      step: "#ffd24a",
      castle: "#6aa0ff",
      goal: "#ffe9a0",
      crown: "#ffffff",
      fair: "#6affc0",
      extra: "#ff5a6a",
      lock: "#4affa0",
      lane: "#fff0b0",
      save: "#ffa04a",
    }),
    plates,
    ramps,
  },
  // Wool on a dark green ground strewn with flowers.
  {
    id: "tapestry",
    name: { sv: "Bonad", en: "Tapestry" },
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
      cabinet: "#2b1d18",
      wood: "#5a3a26",
      metal: "#b3a583",
      accent: "#d0a44c",
      rubber: "#3a2a22",
      flipper: "#f1e4c3",
      flipperBand: "#bb4d3e",
      edge: "#d0a44c",
      bumper: "#7c2a26",
      bumperGlow: "#ffd9a0",
      saucerRim: "#bb4d3e",
      saucerDome: "#879a54",
      bulbs: "#ffd9a8",
    },
    light: {
      key: "#ffeeda",
      keyStrength: 1.12,
      ambient: 0.24,
      exposure: 1.05,
      lamps: 0.5,
      art: 0.18,
    },
    parts: {
      keep: "#cbbb9c",
      thrower: "#94683e",
      beast: "#bb4d3e",
      crocL: "#879a54",
      crocR: "#879a54",
      bridge: "#94683e",
      gate: "#4a4238",
      baitL: "#45707c",
      baitR: "#45707c",
      village: "#879a54",
      dragon: "#bb4d3e",
      sling: "#94683e",
    },
    lamps: lampColors({
      arrow: "#ffcf8a",
      step: "#ffd98a",
      castle: "#ff8a6a",
      goal: "#cfe89a",
      crown: "#fff6e0",
      fair: "#c8a8ff",
      extra: "#ff7a5a",
      lock: "#a8e07a",
      lane: "#ffe9b8",
      save: "#ffb060",
    }),
    plates,
    ramps,
  },
];
export default looks;
