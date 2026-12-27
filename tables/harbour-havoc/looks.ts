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
    colors: {
      cabinet: "#0a5870",
      wood: "#7a4a26",
      metal: "#c9d3d8",
      accent: "#ffb42e",
      rubber: "#fdf3dc",
      flipper: "#fdf3dc",
      flipperBand: "#d62f2a",
      edge: "#fff3d6",
      bumper: "#0f7f92",
      bumperGlow: "#35d6c4",
      saucerRim: "#d62f2a",
      saucerDome: "#35d6c4",
      bulbs: "#ffd27a",
    },
    light: {
      key: "#ffe6c4",
      keyStrength: 1.2,
      ambient: 0.25,
      exposure: 0.95,
      lamps: 0.5,
      art: 0.2,
    },
    parts: partColors({
      cannon: "#35c4c4",
      power: "#ffd23f",
      barrier: "#d62f2a",
      tram: "#1aa6a6",
      bridge: "#8b98a0",
      tower: "#6a5ab8",
      hero: "#ff5a2e",
      rival: "#a9bccb",
      light: "#e0342a",
      boat1: "#d62f2a",
      boat2: "#0f8f9f",
    }),
    lamps: lampColors({
      arrow: "#ff3b1f",
      win: "#ffd23f",
      power: "#ffe14d",
      gate: "#ff6a3c",
      big: "#3dff8a",
      goal: "#35d6ff",
      rival: "#ff4a7a",
      final: "#ffffff",
      extra: "#ff5a2e",
      lane: "#fff2a8",
      save: "#ff8a1f",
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
      cabinet: "#142a63",
      wood: "#231a4e",
      metal: "#8d9cc8",
      accent: "#25e0ff",
      rubber: "#1c2350",
      flipper: "#e6f6ff",
      flipperBand: "#ff3f7f",
      edge: "#25e0ff",
      bumper: "#0f4f8f",
      bumperGlow: "#25e0ff",
      saucerRim: "#ff3f7f",
      saucerDome: "#3dffc0",
      bulbs: "#7de8ff",
    },
    light: {
      key: "#a9c4ff",
      keyStrength: 0.8,
      ambient: 0.2,
      exposure: 1.12,
      lamps: 0.85,
      art: 0.42,
    },
    parts: partColors({
      cannon: "#3dffc0",
      power: "#ffcf5a",
      barrier: "#ff3f7f",
      tram: "#3dffc0",
      bridge: "#25e0ff",
      tower: "#3a4fa8",
      hero: "#ff4f6d",
      rival: "#8fa2d8",
      light: "#ff3f7f",
      boat1: "#ff3f7f",
      boat2: "#7a3cff",
    }),
    lamps: lampColors({
      arrow: "#ff3f8f",
      win: "#ffcf5a",
      power: "#ffcf5a",
      gate: "#ff4fa3",
      big: "#3dffc0",
      goal: "#25e0ff",
      rival: "#b05aff",
      final: "#ffffff",
      extra: "#ff9440",
      lane: "#9fd8ff",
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
