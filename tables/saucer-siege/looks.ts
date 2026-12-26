import type { TableLook } from "@bumpers/format";

/** Same table, three ways to paint it. The first one is the default. */

const SHOTS = ["leftLoop", "leftRamp", "rightRamp", "rightLoop"];
const LETTERS = [1, 2, 3, 4, 5, 6, 7].map((n) => `inv${n}`);
const GOALS = ["Super", "Jets", "Invaders", "Assault", "Mothership", "Combo"].map(
  (g) => `goal${g}`,
);

function lampColors(c: {
  arrow: string;
  step: string;
  lock: string;
  letter: string;
  raid: string;
  ship: string;
  goal: string;
  lane: string;
  final: string;
  again: string;
}): Record<string, string> {
  const out: Record<string, string> = {
    lockRampArrow: c.arrow,
    city1: c.ship,
    battle: c.final,
    shootAgain: c.again,
    scoopInvaders: c.letter,
    scoopLucky: c.lane,
    scoopExtra: c.again,
    scoopFinal: c.goal,
  };
  for (const shot of SHOTS) {
    out[`${shot}Arrow`] = c.arrow;
    for (const n of [1, 2, 3]) out[`${shot}${n}`] = c.step;
  }
  for (const n of [1, 2, 3]) {
    out[`lock${n}`] = c.lock;
    out[`shield${n}`] = c.raid;
  }
  for (const n of [2, 3, 4, 5, 6]) out[`city${n}`] = c.raid;
  for (const id of LETTERS) out[id] = c.letter;
  for (const id of GOALS) out[id] = c.goal;
  for (const id of ["outL", "inL", "inR", "outR", "laneA", "laneB"]) out[id] = c.lane;
  return out;
}

function partColors(c: {
  target: string;
  shield: string;
  drop: string;
  creature: string;
  saucer: string;
  ramps: [string, string, string];
}): Record<string, string> {
  const out: Record<string, string> = {
    shield: c.shield,
    saucerL: c.shield,
    saucerR: c.shield,
    saucerDrop: c.drop,
    mothership: c.saucer,
    leftRamp: c.ramps[0],
    lockRamp: c.ramps[1],
    rightRamp: c.ramps[2],
  };
  for (const id of ["bankL1", "bankL2", "bankL3", "inv4", "inv5", "bankR1", "bankR2"]) {
    out[id] = c.target;
  }
  for (const id of ["figM", "figT", "figI", "figN"]) out[id] = c.creature;
  for (const n of [1, 2, 3, 4, 5, 6]) out[`saucer${n}`] = c.saucer;
  return out;
}

const ramps = ["leftRamp", "lockRamp", "rightRamp"];
const plates: TableLook["plates"] = [
  // Over the targets, left and right.
  {
    z: 37,
    points: [
      [4, 440],
      [50, 477],
      [68, 570],
      [36, 628],
      [12, 770],
      [4, 770],
    ],
  },
  {
    z: 37,
    points: [
      [472, 448],
      [419, 499],
      [406, 571],
      [431, 642],
      [464, 760],
      [472, 760],
    ],
  },
  // Beside the saucer.
  {
    z: 37,
    points: [
      [178, 850],
      [202, 850],
      [226, 902],
      [226, 938],
      [178, 938],
    ],
  },
  {
    z: 37,
    points: [
      [298, 850],
      [322, 850],
      [330, 884],
      [330, 904],
      [273, 928],
      [273, 902],
    ],
  },
  // Back corners.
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
  {
    id: "poster",
    name: { sv: "Bioaffisch", en: "Drive-in poster" },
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
      cabinet: "#c5281f",
      wood: "#7a4a26",
      metal: "#c9ced3",
      accent: "#ffc23a",
      rubber: "#f7f0df",
      flipper: "#fbf3dc",
      flipperBand: "#c5281f",
      edge: "#fff3d6",
      bumper: "#d23a2a",
      bumperGlow: "#ff5a2e",
      saucerRim: "#d23a2a",
      saucerDome: "#59cfc0",
      bulbs: "#ffd27a",
    },
    light: {
      key: "#ffe9c8",
      keyStrength: 1.2,
      ambient: 0.25,
      exposure: 0.95,
      lamps: 0.5,
      art: 0.2,
    },
    parts: partColors({
      target: "#2f9c8c",
      shield: "#d23a2a",
      drop: "#ffc23a",
      creature: "#58b7a5",
      saucer: "#efe3c8",
      ramps: ["#ff8a22", "#e9dcb8", "#23657d"],
    }),
    lamps: lampColors({
      arrow: "#ff3b1f",
      step: "#ffb800",
      lock: "#27d07a",
      letter: "#2fd8c4",
      raid: "#ff4a26",
      ship: "#ffd23f",
      goal: "#4ac3ff",
      lane: "#fff2a8",
      final: "#ff3b1f",
      again: "#ff8a1f",
    }),
    plates,
    ramps,
  },
  {
    id: "night",
    name: { sv: "Nattattack", en: "Night raid" },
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
      cabinet: "#351a6e",
      wood: "#2a1c4a",
      metal: "#8d93b8",
      accent: "#ff4fa3",
      rubber: "#2b2350",
      flipper: "#e9e6ff",
      flipperBand: "#ff4fa3",
      edge: "#ff4fa3",
      bumper: "#5a24c0",
      bumperGlow: "#ff4fa3",
      saucerRim: "#ff4fa3",
      saucerDome: "#6dffb0",
      bulbs: "#ff8fd6",
    },
    light: {
      key: "#a9b4ff",
      keyStrength: 0.75,
      ambient: 0.2,
      exposure: 1.1,
      lamps: 0.85,
      art: 0.42,
    },
    parts: partColors({
      target: "#6dffb0",
      shield: "#ff4fa3",
      drop: "#ffb35c",
      creature: "#7dff9e",
      saucer: "#9aa6cf",
      ramps: ["#ff4fa3", "#6dffb0", "#4bd0ff"],
    }),
    lamps: lampColors({
      arrow: "#ff3f8f",
      step: "#ffb547",
      lock: "#4dffa0",
      letter: "#7dff9e",
      raid: "#ff4fa3",
      ship: "#ffd35c",
      goal: "#4bd0ff",
      lane: "#c9b8ff",
      final: "#ff3f8f",
      again: "#ff9440",
    }),
    plates,
    ramps,
  },
  {
    id: "atomic",
    name: { sv: "Atomålder", en: "Atomic age" },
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
      cabinet: "#1f6f78",
      wood: "#b98a55",
      metal: "#d5d2c6",
      accent: "#f2a541",
      rubber: "#fff8e6",
      flipper: "#fff8e6",
      flipperBand: "#e4573d",
      edge: "#fff8e6",
      bumper: "#2f9c95",
      bumperGlow: "#ffcf6b",
      saucerRim: "#e4573d",
      saucerDome: "#f2a541",
      bulbs: "#ffe0a0",
    },
    light: {
      key: "#fff6e6",
      keyStrength: 1.05,
      ambient: 0.22,
      exposure: 0.88,
      lamps: 0.45,
      art: 0.16,
    },
    parts: partColors({
      target: "#2f9c95",
      shield: "#e4573d",
      drop: "#f2a541",
      creature: "#ef7d6b",
      saucer: "#fff4da",
      ramps: ["#f2a541", "#fff8e6", "#2f9c95"],
    }),
    lamps: lampColors({
      arrow: "#ff5a3c",
      step: "#ffb52e",
      lock: "#2fc7a8",
      letter: "#ff8f7a",
      raid: "#ff5a3c",
      ship: "#ffc64a",
      goal: "#38c9cf",
      lane: "#ffe9a8",
      final: "#ff5a3c",
      again: "#ff9a3c",
    }),
    plates,
    ramps,
  },
];
export default looks;
