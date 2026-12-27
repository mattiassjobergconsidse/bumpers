import type { Song, TableAudio, Track } from "@bumpers/format";

/**
 * A sea shanty played as brassy monster-film rock. All tunes are written for this table.
 * Layer 0 always plays; layers 1 and 2 join when the game gets more intense.
 */
type Chord = "Dm" | "C" | "G" | "Am" | "F" | "A" | "D" | "Bb" | "Em";
/** Bass: root, fifth and octave. Then the chord itself, low and high. */
const CHORDS: Record<Chord, readonly [string, string, string, string, string]> = {
  Dm: ["d2", "a2", "d3", "d3+f3+a3", "d4+f4+a4"],
  C: ["c2", "g2", "c3", "c3+e3+g3", "c4+e4+g4"],
  G: ["g1", "d2", "g2", "g3+b3+d4", "b3+d4+g4"],
  Am: ["a1", "e2", "a2", "a3+c4+e4", "c4+e4+a4"],
  F: ["f2", "c3", "f3", "f3+a3+c4", "c4+f4+a4"],
  A: ["a1", "e2", "a2", "a3+c#4+e4", "c#4+e4+a4"],
  D: ["d2", "a2", "d3", "d3+f#3+a3", "d4+f#4+a4"],
  Bb: ["a#1", "f2", "a#2", "a#3+d4+f4", "a#3+d4+f4"],
  Em: ["e2", "b2", "e3", "e3+g3+b3", "e4+g4+b4"],
};
/** Writes the same figure for every chord: 1 root, 5 fifth, 8 octave, L low chord, H high chord. */
const figure = (chords: readonly Chord[], pattern: string): string[] =>
  chords.map((c) => {
    const [root, fifth, octave, low, high] = CHORDS[c];
    return pattern.replace(/(?<=^| )[158LH](?=[: ]|$)/g, (k) =>
      k === "1" ? root : k === "5" ? fifth : k === "8" ? octave : k === "L" ? low : high,
    );
  });
const bass = (chords: readonly Chord[], pattern: string, gain = 1): Track => ({
  instrument: "bass",
  gain,
  bars: figure(chords, pattern),
});
const HAUL = "1:3 1 5:2 8:3 5 1:2";
const DRIVE = "1:2 1 8 1 5 1 8 5";

const patterns: Song["patterns"] = {
  // Heavy feet on deck: three, three, two.
  haul: { kick: "x.....x...x.....", snare: "....x.......x...", hat: "x.o.x.o.x.o.x.o." },
  haulFill: { kick: "x.....x.........", snare: "....x...x.xxx.xx", low: "........x.x...x." },
  haulCrash: {
    crash: "x...............",
    kick: "x.....x...x.....",
    snare: "....x.......x...",
    hat: "..o.x.o.x.o.x.o.",
  },
  stomp: { kick: "x.......x.......", low: "x.....x.........", clave: "....x.......x..." },
  drive: { kick: "x...x...x...x...", snare: "..x...x...x...x.", hat: "xoxoxoxoxoxoxoxo" },
  driveCrash: {
    crash: "x...............",
    kick: "x...x...x...x...",
    snare: "..x...x...x...x.",
    hat: "..xoxoxoxoxoxoxo",
  },
  driveFill: { kick: "x...x...x...x...", snare: "xx.xx.xxxx.xxxxx", tom: "............x.x." },
  anvil: { kick: "x...x...x...x...", clave: "x..x..x.x..x..x.", low: "......x.......x." },
  anvilFill: { kick: "x...x...x...x...", clave: "xxxxxxxxxxxxxxxx", low: "x.x.x.x.xxxxxxxx" },
};

const WAIT: Chord[] = ["Dm", "C", "Dm", "Am"];
const waiting: Song = {
  bpm: 138,
  loop: true,
  patterns,
  reverb: 0.5,
  tracks: [
    bass(WAIT, "1:6 5:2 1:6 -:2"),
    { instrument: "organ", pan: -0.25, bars: figure(WAIT, "-:4 H:2 -:6 H:2 -:2") },
    {
      instrument: "twang",
      pan: 0.3,
      gain: 0.75,
      bars: ["d4:3 f4 a4:10", "g4:3 e4 c4:10", "d4:3 f4 a4:4 d5:6", "c5:4 b4 a4:8"],
    },
  ],
  drums: [{ bars: ["stomp", "stomp", "stomp", "stomp"], gain: 0.8 }],
};

const MAIN: Chord[] = [
  "Dm",
  "C",
  "Dm",
  "Am",
  "Dm",
  "C",
  "G",
  "A",
  "F",
  "C",
  "Dm",
  "Am",
  "F",
  "G",
  "A",
  "A",
];
const main: Song = {
  bpm: 146,
  loop: true,
  patterns,
  tracks: [
    bass(MAIN, HAUL),
    {
      instrument: "twang",
      pan: 0.15,
      bars: [
        "d4:3 f4 a4:4 g4:2 f4 e4",
        "e4:3 g4 c5:4 b4:2 a4 g4",
        "a4:3 d5 a4:4 f4:2 g4 a4",
        "e4:6 c4:2 e4:8",
        "d4:3 f4 a4:4 b4:2 a4 g4",
        "g4:3 e4 c5:4 d5:2 c5 b4",
        "b4:3 g4 d5:4 b4:2 a4 g4",
        "a4:4 c#5 e5 c#5",
        "f5:6 e5:2 c5 a4:6",
        "e5:6 d5:2 c5 g4:6",
        "d5:3 e5 f5:2 e5 d5 a4:4",
        "c5:3 b4 a4:2 e4:8",
        "f4:2 a4 c5 f5 e5 c5 a4 c5",
        "d5:3 b4 g4:2 b4 d5 g5:4",
        "a5:4 g5:2 e5 c#5:4 e5",
        "a4:2 b4 c#5 e5 g5 e5 c#5:4",
      ],
    },
    { instrument: "muted", pan: -0.5, gain: 0.8, bars: figure(MAIN, "-:4 L -:2 L L:4") },
    // The squeezebox.
    {
      instrument: "organ",
      layer: 1,
      pan: -0.2,
      gain: 1.1,
      bars: figure(MAIN, "H:3 H H:2 H:3 H H:2"),
    },
    {
      instrument: "brass",
      layer: 2,
      pan: -0.1,
      bars: [
        "d4:12 e4:4",
        "e4:8 g4",
        "f4:12 e4:4",
        "e4:8 c4",
        "d4:12 e4:4",
        "e4:8 g4",
        "g4:8 b4",
        "a4:8 c#5",
        "c5:12 a4:4",
        "g4:12 e4:4",
        "f4:8 a4",
        "e4:16",
        "a4:8 c5",
        "b4:8 d5",
        "c#5:8 e5",
        "e5:8 a4",
      ],
    },
  ],
  drums: [
    {
      bars: [
        "haulCrash",
        "haul",
        "haul",
        "haul",
        "haul",
        "haul",
        "haul",
        "haulFill",
        "haulCrash",
        "haul",
        "haul",
        "haul",
        "haul",
        "haul",
        "haul",
        "haulFill",
      ],
    },
  ],
};

const BATTLE: Chord[] = ["Am", "Am", "F", "G", "Am", "Dm", "F", "A"];
const battle: Song = {
  bpm: 164,
  loop: true,
  patterns,
  tracks: [
    bass(BATTLE, DRIVE),
    {
      instrument: "brass",
      pan: -0.25,
      bars: [
        "a3:2 -:1 a3:1 c4:2 a3 e4:4 d4:2 c4",
        "a3:2 -:1 a3:1 c4:2 e4 g4:4 e4",
        "f4:2 -:1 f4:1 e4:2 c4 a3:4 c4",
        "g4:2 -:1 g4:1 f#4:2 d4 b3:4 d4",
        "a4:2 -:1 a4:1 g4:2 e4 c4:4 e4",
        "f4:2 -:1 f4:1 a4:2 d5 a4:4 f4",
        "c5:4 a4 f4 a4",
        "c#5:4 b4:2 a4 e4:4 g4",
      ],
    },
    { instrument: "muted", pan: 0.45, bars: figure(BATTLE, "L:2 L:1 L L:2 L L L:1 L L:2 L") },
    {
      instrument: "theremin",
      layer: 1,
      bars: [
        "e5:12 d5:4",
        "e5:16",
        "f5:8 c5",
        "d5:8 g5",
        "a5:12 g5:4",
        "f5:8 d5",
        "c5:8 f5",
        "e5:8 c#5",
      ],
    },
  ],
  drums: [
    {
      bars: ["driveCrash", "drive", "drive", "drive", "driveCrash", "drive", "drive", "driveFill"],
    },
  ],
};

const HURRY: Chord[] = ["Dm", "Em", "F", "A"];
const hurry: Song = {
  bpm: 172,
  loop: true,
  patterns,
  tracks: [
    bass(HURRY, "1:2 1 1 1 1 1 1 1"),
    {
      instrument: "muted",
      pan: 0.3,
      bars: [
        "d4:1 a3 d4 a3 f4 a3 d4 a3 g4 a3 f4 a3 d4 a3 f4 a3",
        "e4:1 b3 e4 b3 g4 b3 e4 b3 a4 b3 g4 b3 e4 b3 g4 b3",
        "f4:1 c4 f4 c4 a4 c4 f4 c4 b4 c4 a4 c4 f4 c4 a4 c4",
        "e4:1 a4 c#5 a4 e4 a4 c#5 a4 e4 a4 c#5 a4 g4 a4 c#5 e5",
      ],
    },
    { instrument: "brass", pan: -0.3, bars: figure(HURRY, "L:2 -:14") },
    { instrument: "theremin", layer: 1, bars: ["a4:16", "b4:16", "c5:16", "c#5:8 e5"] },
  ],
  drums: [
    { bars: ["anvil", "anvil", "anvil", "anvil"], gain: 0.8 },
    { layer: 1, bars: ["drive", "drive", "drive", "driveFill"], gain: 0.7 },
  ],
};

const TOWER: Chord[] = ["D", "C", "G", "D", "D", "C", "Bb", "A"];
const tower: Song = {
  bpm: 170,
  loop: true,
  patterns,
  tracks: [
    bass(TOWER, DRIVE),
    {
      instrument: "twang",
      pan: 0.2,
      bars: [
        "d5:3 a4 f#4:2 a4 d5 f#5:4",
        "e5:3 c5 g4:2 c5 e5 g5:4",
        "d5:3 b4 g4:2 b4 d5 b4:4",
        "a4:2 b4 c5 d5 f#5:4 d5",
        "a5:3 f#5 d5:2 f#5 a5 f#5:4",
        "g5:3 e5 c5:2 e5 g5 e5:4",
        "f5:4 d5 a#4 d5",
        "c#5:2 e5 a5 g5 e5 c#5 a4:4",
      ],
    },
    { instrument: "brass", pan: -0.35, bars: figure(TOWER, "L:2 -:4 L:2 -:2 L -:4") },
    { instrument: "organ", layer: 1, bars: figure(TOWER, "H:2 H H H H H H H") },
    {
      instrument: "theremin",
      layer: 2,
      bars: [
        "a5:16",
        "g5:12 e5:4",
        "d5:8 g5",
        "f#5:16",
        "a5:8 d6",
        "c6:8 g5",
        "a#5:8 f5",
        "e5:8 a5",
      ],
    },
  ],
  drums: [
    {
      bars: ["driveCrash", "drive", "drive", "drive", "driveCrash", "drive", "drive", "driveFill"],
    },
  ],
};

/** Clanking and stubborn, like the machine it belongs to. */
const iron: Song = {
  bpm: 132,
  loop: true,
  reverb: 0.5,
  patterns,
  tracks: [
    {
      instrument: "bass",
      bars: [
        "d2:2 d2 -:2 d2 g#2 a2 -:2 d2",
        "d2:2 d2 -:2 d2 g#2 a2 c3 a2",
        "d#2:2 d#2 -:2 d#2 a2 a#2 -:2 d#2",
        "d2:2 d2 -:2 d2 g#2 a2 g#2 f2",
        "d2:2 d2 -:2 d2 g#2 a2 -:2 d2",
        "f2:2 f2 -:2 f2 b2 c3 -:2 f2",
        "d#2:2 d#2 -:2 d#2 a2 a#2 a2 d#2",
        "a1:2 a1 c#2 e2 g2 e2 c#2 a1",
      ],
    },
    {
      instrument: "brass",
      pan: -0.2,
      gain: 1.1,
      bars: [
        "d3+a3:4 -:4 g#3+d4:2 a3+e4 -:4",
        "-:8 d3+a3:2 f3+c4 g#3+d4:4",
        "d#3+a#3:4 -:4 a3+d#4:2 a#3+f4 -:4",
        "-:8 g#3+d4:2 a3+e4 d3+a3:4",
        "d3+a3:4 -:4 g#3+d4:2 a3+e4 -:4",
        "f3+c4:4 -:4 b3+f4:2 c4+g4 -:4",
        "d#3+a#3:4 -:4 a3+d#4:2 a#3+f4 -:4",
        "a3+c#4+e4:4 -:4 a3+c#4+g4:8",
      ],
    },
    {
      instrument: "chip",
      layer: 1,
      pan: 0.4,
      gain: 0.7,
      bars: [
        "d5:1 a4 d5 a4 g#4 a4 d5 a4 d5 a4 d5 a4 g#4 a4 f5 a4",
        "d5:1 a4 d5 a4 g#4 a4 d5 a4 d5 a4 d5 a4 g#4 a4 f5 a4",
        "d#5:1 a#4 d#5 a#4 a4 a#4 d#5 a#4 d#5 a#4 d#5 a#4 a4 a#4 f5 a#4",
        "d5:1 a4 d5 a4 g#4 a4 d5 a4 d5 a4 d5 a4 g#4 a4 f5 a4",
        "d5:1 a4 d5 a4 g#4 a4 d5 a4 d5 a4 d5 a4 g#4 a4 f5 a4",
        "f5:1 c5 f5 c5 b4 c5 f5 c5 f5 c5 f5 c5 b4 c5 g5 c5",
        "d#5:1 a#4 d#5 a#4 a4 a#4 d#5 a#4 d#5 a#4 d#5 a#4 a4 a#4 f5 a#4",
        "c#5:1 a4 e5 a4 g5 a4 e5 a4 c#5 a4 e5 a4 g5 a4 a5 a4",
      ],
    },
    {
      instrument: "theremin",
      layer: 2,
      bars: [
        "a4:12 g#4:4",
        "a4:16",
        "a#4:12 a4:4",
        "g#4:8 a4",
        "d5:12 c5:4",
        "c5:8 b4",
        "a#4:8 d#5",
        "c#5:8 e5",
      ],
    },
  ],
  drums: [{ bars: ["anvil", "anvil", "anvil", "anvil", "anvil", "anvil", "anvil", "anvilFill"] }],
};

const KING: Chord[] = ["D", "A", "Bb", "F", "G", "D", "Em", "A"];
const king: Song = {
  bpm: 180,
  loop: true,
  patterns,
  tracks: [
    bass(KING, DRIVE),
    {
      instrument: "brass",
      gain: 1.15,
      pan: -0.1,
      bars: [
        "d4:3 f#4 a4:2 d5:8",
        "c#5:3 a4 e4:2 a4:8",
        "a#4:3 d5 f5:2 d5:8",
        "c5:3 a4 f4:2 c5:8",
        "b4:3 d5 g5:2 d5:4 b4",
        "a4:3 d5 f#5:2 a5:8",
        "g5:4 e5 b4 e5",
        "e5:2 c#5 a4 c#5 e5 g5 a5:4",
      ],
    },
    { instrument: "twang", pan: 0.4, bars: figure(KING, "H:2 8 H 8 H 8 H 8") },
    {
      instrument: "theremin",
      layer: 1,
      bars: ["f#5:16", "e5:8 a5", "f5:16", "c5:8 f5", "d5:8 g5", "a5:16", "b5:8 g5", "a5:16"],
    },
  ],
  drums: [
    {
      bars: [
        "driveCrash",
        "drive",
        "driveCrash",
        "drive",
        "driveCrash",
        "drive",
        "drive",
        "driveFill",
      ],
    },
  ],
};

const bonus: Song = {
  bpm: 172,
  loop: false,
  patterns: {
    end: { crash: "............x...", kick: "x..x..x.x..x....", snare: "..x...x...xx...." },
  },
  tracks: [
    { instrument: "twang", bars: ["d4:2 f4 g4 a4 c5 a4 d5:4"] },
    { instrument: "bass", bars: ["d2:2 f2 g2 a2 c3 a2 d2:4"] },
    { instrument: "brass", pan: -0.3, bars: ["-:12 d3+a3+d4:4"] },
  ],
  drums: [{ bars: ["end"] }],
};
const over: Song = {
  bpm: 126,
  loop: false,
  reverb: 0.7,
  patterns: {
    slow: { kick: "x.......x.......", low: "x.....x...x....." },
    end: { crash: "x...............", kick: "x..............." },
  },
  tracks: [
    { instrument: "brass", bars: ["a4:3 g4 f4:2 e4:4 d4", "f4:3 e4 d4:2 c#4:8", "d4:16"] },
    {
      instrument: "organ",
      pan: 0.2,
      bars: ["d4+f4+a4:8 c4+e4+a4", "a#3+d4+f4:8 a3+c#4+e4", "d4+f4+a4:16"],
    },
    { instrument: "bass", bars: ["d2:8 a1", "a#1:8 a1", "d2:16"] },
  ],
  drums: [{ bars: ["slow", "slow", "end"] }],
};

const short = (bpm: number, ...tracks: Track[]): Song => ({ bpm, loop: false, tracks });
export const audio: TableAudio = {
  music: { waiting, main, battle, hurry, tower, iron, king, bonus, over },
  sounds: {
    // Open fifths on D and A, so they fit over every tune here.
    shot: short(190, { instrument: "twang", bars: ["d4:1 a4 d5:3 -:11"], gain: 1.2 }),
    combo: short(
      190,
      { instrument: "twang", bars: ["a4:1 d5 e5 a5:3 -:10"], gain: 1.1 },
      { instrument: "bell", bars: ["-:3 a6:13"], gain: 0.7 },
    ),
    award: short(
      180,
      { instrument: "bell", bars: ["d5:1 a5 d6 e6 a6:12"] },
      { instrument: "brass", bars: ["-:4 d4+a4:3 -:9"], gain: 0.9 },
    ),
    lock: short(
      170,
      { instrument: "brass", bars: ["d3+a3:2 a3+e4 d4+a4:4 -:8"], gain: 1.2 },
      { instrument: "twang", bars: ["d2:16"], gain: 0.8 },
    ),
    jackpot: short(
      172,
      { instrument: "brass", bars: ["d4+a4:1 -:1 d4+a4:1 -:1 d4+a4+d5:4 -:8"], gain: 1.3 },
      { instrument: "bell", bars: ["-:4 d6:1 a6 d6 a6 -:8"], pan: 0.3 },
    ),
    super: short(
      172,
      { instrument: "brass", bars: ["d4+a4:2 d4+a4 e4+a4 a4+d5:6 -:4"], gain: 1.5 },
      { instrument: "twang", bars: ["d5:2 e5 a5 d6:6 -:4"] },
      { instrument: "bell", bars: ["-:6 d6:1 a6 d6 a6 d6 a6 -:4"], pan: 0.3 },
    ),
    multiball: short(
      172,
      { instrument: "twang", bars: ["d3:1 d3 d3 d3 a3 a3 a3 a3 d4 d4 d4 d4 a4:4"], gain: 1.3 },
      { instrument: "brass", bars: ["-:12 d4+a4+d5:4"], gain: 1.4 },
    ),
    // Two blasts of the harbour's foghorn.
    alarm: short(
      150,
      { instrument: "brass", bars: ["d2+a2+d3:5 -:1 d2+a2+d3:7 -:3"], gain: 1.9 },
      { instrument: "bass", bars: ["d2:5 -:1 d2:7 -:3"], gain: 0.8 },
    ),
    start: short(
      172,
      { instrument: "twang", bars: ["d3:2 a3 d4 f4 a4:8"], gain: 1.2 },
      { instrument: "bell", bars: ["-:8 d6:8"] },
    ),
    // The ship's bell.
    save: short(170, { instrument: "bell", bars: ["d6:2 d6 -:4 d6:2 d6:6"], gain: 1.4 }),
    drain: short(
      140,
      { instrument: "brass", bars: ["a4:2 g#4 g4 f4 d4:8"], gain: 0.9 },
      { instrument: "bass", bars: ["d2:2 c#2 c2 b1 a#1:8"], gain: 0.8 },
    ),
  },
};
