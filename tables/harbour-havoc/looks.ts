import type { TableLook } from "@bumpers/format";

/** Same table, three ways to paint it. The first one is the default. */
const ramps = ["tram", "bridge"];
const SHOTS = ["quay", "tram", "anchor", "tower", "market", "bridge", "break", "rival", "docks"];

function partColors(c: Record<string, string>): Record<string, string> {
  const { power = "#ffffff", ...rest } = c;
  return { ...rest, power1: power, power2: power, power3: power };
}
function lampColors(c: {
  arrow: string;
  win: string;
  power: string;
  gate: string;
  big: string;
  goal: string;
  rival: string;
  final: string;
  extra: string;
  lane: string;
  save: string;
}): Record<string, string> {
  const out: Record<string, string> = {
    towerLit: c.big,
    raidLit: c.rival,
    extraLit: c.extra,
    magnetLit: c.goal,
    final: c.final,
    shootAgain: c.save,
    inLLamp: c.lane,
    inRLamp: c.lane,
    outLLamp: c.save,
    outRLamp: c.save,
  };
  for (const shot of SHOTS) out[`${shot}Arrow`] = c.arrow;
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) out[`damage${n}`] = c.win;
  for (const n of [1, 2, 3]) {
    out[`power${n}Lamp`] = c.power;
    out[`barrierLamp${n}`] = c.gate;
  }
  for (const n of [1, 2, 3, 4]) out[`rival${n}`] = c.rival;
  for (const g of ["Tower", "Iron", "Anchor", "Power", "Loops"]) out[`goal${g}`] = c.goal;
  return out;
}

/** Outlines match plastics() in art/source/make-art.py. */
const plates: TableLook["plates"] = [
  {
    z: 37,
    points: [
      [4, 500],
      [46, 500],
      [57, 530],
      [60, 640],
      [57, 690],
      [8, 838],
      [4, 838],
    ],
  },
  {
    z: 37,
    points: [
      [398, 775],
      [430, 793],
      [471, 912],
      [471, 692],
      [455, 725],
      [420, 745],
      [380, 736],
      [352, 703],
    ],
  },
  {
    z: 37,
    points: [
      [400, 656],
      [409, 684],
      [423, 690],
      [431, 676],
      [431, 556],
      [413, 549],
      [425, 574],
      [425, 608],
      [406, 627],
    ],
  },
  {
    z: 37,
    points: [
      [152, 872],
      [204, 872],
      [206, 938],
      [264, 940],
      [262, 1005],
      [232, 1054],
      [205, 1084],
      [158, 1036],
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
  {
    id: "storm",
    name: { sv: "Stormvarning", en: "Storm warning" },
    art: {
      playfield: new URL("./art/playfield-a.webp", import.meta.url).href,
      plastics: new URL("./art/plastics-a.webp", import.meta.url).href,
      back: new URL("./art/back-a.webp", import.meta.url).href,
      ramps: new URL("./art/ramps-a.webp", import.meta.url).href,
      bumperCap: new URL("./art/cap-a.webp", import.meta.url).href,
      apron: new URL("./art/apron-a.webp", import.meta.url).href,
      side: new URL("./art/side-a.webp", import.meta.url).href,
    },
    // A woodblock print: indigo, paper and one warm colour, the crab.
    colors: {
      cabinet: "#16213a",
      wood: "#3a2f2a",
      metal: "#aeb9ba",
      accent: "#dcaa48",
      rubber: "#20283a",
      flipper: "#f3ead2",
      flipperBand: "#a32a22",
      edge: "#f3ead2",
      bumper: "#24557f",
      bumperGlow: "#cfe6de",
      saucerRim: "#a32a22",
      saucerDome: "#5f9c98",
      bulbs: "#ffe9c4",
    },
    light: {
      key: "#eef0ea",
      keyStrength: 1.1,
      ambient: 0.24,
      exposure: 0.98,
      lamps: 0.55,
      art: 0.22,
    },
    parts: partColors({
      cannon: "#5f9c98",
      power: "#dcaa48",
      barrier: "#a32a22",
      tram: "#2f6b86",
      bridge: "#3f4d5c",
      tower: "#3d596f",
      hero: "#d2402a",
      rival: "#93a3a5",
      light: "#a32a22",
      boat1: "#a32a22",
      boat2: "#24557f",
    }),
    lamps: lampColors({
      arrow: "#fff0c8",
      win: "#ffd98a",
      power: "#ffcf6a",
      gate: "#ff7a5a",
      big: "#9fe8c8",
      goal: "#8fd0ff",
      rival: "#ff8a70",
      final: "#ffffff",
      extra: "#ff6a4a",
      lane: "#d8ecff",
      save: "#ffb870",
    }),
    plates,
    ramps,
  },
  {
    id: "midnight",
    name: { sv: "Midnattshamn", en: "Midnight harbour" },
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
      cabinet: "#0b4038",
      wood: "#14302a",
      metal: "#8fb8ac",
      accent: "#7dffc4",
      rubber: "#0e2a26",
      flipper: "#e6f6ff",
      flipperBand: "#ffab3c",
      edge: "#7dffc4",
      bumper: "#0b5e50",
      bumperGlow: "#7dffc4",
      saucerRim: "#ffab3c",
      saucerDome: "#d6ff7a",
      bulbs: "#b8ffdc",
    },
    light: {
      key: "#c4ffe6",
      keyStrength: 0.8,
      ambient: 0.2,
      exposure: 1.12,
      lamps: 0.85,
      art: 0.42,
    },
    parts: partColors({
      cannon: "#d6ff7a",
      power: "#ffcf5a",
      barrier: "#ffab3c",
      tram: "#d6ff7a",
      bridge: "#7dffc4",
      tower: "#1d5a50",
      hero: "#ff8038",
      rival: "#8fb8ac",
      light: "#ffab3c",
      boat1: "#ffab3c",
      boat2: "#0e8f77",
    }),
    lamps: lampColors({
      arrow: "#ffab3c",
      win: "#ffcf5a",
      power: "#ffcf5a",
      gate: "#ff9440",
      big: "#d6ff7a",
      goal: "#7dffc4",
      rival: "#59d0a8",
      final: "#ffffff",
      extra: "#ff9440",
      lane: "#c8ffe6",
      save: "#ff9440",
    }),
    plates,
    ramps,
  },
  {
    id: "chart",
    name: { sv: "Sjökort", en: "Sea chart" },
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
      cabinet: "#1c2f4a",
      wood: "#b98a55",
      metal: "#d5d2c6",
      accent: "#d99a2b",
      rubber: "#fbf3dd",
      flipper: "#fbf3dd",
      flipperBand: "#c93a2b",
      edge: "#fbf3dd",
      bumper: "#2f7f86",
      bumperGlow: "#ffcf6b",
      saucerRim: "#c93a2b",
      saucerDome: "#d99a2b",
      bulbs: "#ffe0a0",
    },
    light: {
      key: "#fff6e6",
      keyStrength: 1.05,
      ambient: 0.22,
      exposure: 0.86,
      lamps: 0.45,
      art: 0.15,
    },
    parts: partColors({
      cannon: "#2f7f86",
      power: "#d99a2b",
      barrier: "#c93a2b",
      tram: "#2f7f86",
      bridge: "#8b98a0",
      tower: "#b98f56",
      hero: "#c93a2b",
      rival: "#8b9ca8",
      light: "#c93a2b",
      boat1: "#c93a2b",
      boat2: "#2f7f86",
    }),
    lamps: lampColors({
      arrow: "#ff5a3c",
      win: "#ffb52e",
      power: "#ffb52e",
      gate: "#ff5a3c",
      big: "#2fc7a8",
      goal: "#38b9cf",
      rival: "#e2557a",
      final: "#fff6e0",
      extra: "#ff7a3c",
      lane: "#ffe9a8",
      save: "#ff9a3c",
    }),
    plates,
    ramps,
  },
];
export default looks;
