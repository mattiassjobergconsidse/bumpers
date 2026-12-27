import type { Song, TableAudio, Track } from "@bumpers/format";

/**
 * A barn dance band: banjo, fiddle, double bass, washboard and spoons. All tunes are written for
 * this table. Layer 0 always plays; layers 1 and 2 join when the game gets more intense.
 */
type Chord = "G" | "C" | "D" | "Em" | "Am" | "A" | "F" | "Bm" | "B";
/** Four notes for the banjo's rolls, root and fifth for the bass, and a chord to strum. */
const CHORDS: Record<Chord, readonly [string, string, string, string, string, string, string]> = {
  G: ["g3", "b3", "d4", "g4", "g2", "d2", "b3+d4+g4"],
  C: ["g3", "c4", "e4", "g4", "c2", "g2", "c4+e4+g4"],
  D: ["a3", "d4", "f#4", "a4", "d2", "a2", "a3+d4+f#4"],
  Em: ["g3", "b3", "e4", "g4", "e2", "b2", "b3+e4+g4"],
  Am: ["a3", "c4", "e4", "a4", "a1", "e2", "a3+c4+e4"],
  A: ["a3", "c#4", "e4", "a4", "a1", "e2", "a3+c#4+e4"],
  F: ["a3", "c4", "f4", "a4", "f2", "c2", "a3+c4+f4"],
  Bm: ["f#3", "b3", "d4", "f#4", "b1", "f#2", "b3+d4+f#4"],
  B: ["f#3", "b3", "d#4", "f#4", "b1", "f#2", "b3+d#4+f#4"],
};
/** Writes the same figure for every chord: a b c d are its notes, 1 root, 5 fifth, X the chord. */
const figure = (chords: readonly Chord[], pattern: string): string[] =>
  chords.map((c) =>
    pattern.replace(
      /(?<=^| )[abcd15X](?=[: ]|$)/g,
      (k) => CHORDS[c]["abcd15X".indexOf(k)] as string,
    ),
  );
const roll = (chords: readonly Chord[], gain = 1): Track => ({
  instrument: "banjo",
  pan: -0.25,
  gain,
  bars: figure(chords, "a:2 c d b c d b d"),
});
const boom = (chords: readonly Chord[], gain = 0.85): Track => ({
  instrument: "upright",
  gain,
  bars: figure(chords, "1:4 -:4 5:4 -:4"),
});
const repeat = (n: number, ...bars: string[]): string[] =>
  Array.from({ length: n }, (_, i) => bars[i % bars.length] as string);

const patterns: Song["patterns"] = {
  soft: { spoons: "....x.......x...", wash: "o...o...o...o..." },
  barn: { wash: "x.o.x.o.x.o.x.o.", spoons: "....x.......x..o" },
  barnTurn: { wash: "x.o.x.o.x.x.x.x.", spoons: "....x...x.x.x.xx" },
  stomp: { kick: "x.......x.......", snare: "....o.......o..." },
  stompTurn: { kick: "x.......x...x...", snare: "....o...o...o.oo" },
  chase: { wash: "xoxoxoxoxoxoxoxo", kick: "x...x...x...x..." },
  chaseTurn: { wash: "xoxoxoxoxxxxxxxx", kick: "x...x...x...x..." },
  creep: { spoons: "x.....x...x.....", tom: "x.......o......." },
  crash: { crash: "o...............", kick: "x...x...x...x...", snare: "..o...o...o...o." },
  drive: { kick: "x...x...x...x...", snare: "..o...o...o...o." },
};

const WAIT: Chord[] = ["G", "Em", "C", "D"];
const waiting: Song = {
  bpm: 96,
  loop: true,
  swing: 0.6,
  patterns,
  reverb: 0.45,
  gain: 1.95,
  tracks: [
    { instrument: "banjo", gain: 0.8, pan: -0.2, bars: figure(WAIT, "a:4 c:2 d b:4 c:4") },
    { instrument: "upright", gain: 0.65, bars: figure(WAIT, "1:8 5") },
    {
      instrument: "fiddle",
      gain: 0.75,
      pan: 0.25,
      bars: ["d5:6 b4:2 g4:8", "e5:6 d5:2 b4:8", "c5:4 e5 g5:6 e5:2", "d5:8 a4"],
    },
  ],
  drums: [{ bars: repeat(4, "soft"), gain: 0.6 }],
};

const MAIN: Chord[] = [
  ...(["G", "G", "C", "G", "G", "Em", "A", "D"] as const),
  ...(["C", "G", "C", "G", "Em", "C", "D", "G"] as const),
];
const main: Song = {
  bpm: 126,
  loop: true,
  swing: 0.56,
  patterns,
  gain: 1.7,
  tracks: [
    roll(MAIN),
    boom(MAIN),
    {
      instrument: "fiddle",
      gain: 0.85,
      pan: 0.2,
      bars: [
        "g4:2 a4 b4 d5 b4:4 d5",
        "g5:2 e5 d5 b4 d5:8",
        "e5:2 g5 e5 c5 e5:4 c5",
        "d5:2 b4 g4 b4 d5:8",
        "g4:2 a4 b4 d5 g5:4 d5",
        "e5:2 g5 e5 b4 g4:8",
        "a4:2 c#5 e5 a5 g5:2 e5 c#5 a4",
        "d5:4 f#5 a5:4 f#5",
        "g5:4 e5:2 c5 e5:4 g5",
        "d5:2 g5 d5 b4 g4:8",
        "e5:4 c5:2 e5 g5:4 e5",
        "d5:2 b4 a4 g4 b4:8",
        "e5:2 g5 b5 g5 e5:4 b4",
        "c5:2 e5 g5 e5 c5:8",
        "d5:2 f#5 a5 f#5 d5:4 a4",
        "g4:4 b4 g4:8",
      ],
    },
    // A second fiddle a third below, and strumming.
    {
      instrument: "banjo",
      layer: 1,
      gain: 0.75,
      pan: 0.35,
      bars: figure(MAIN, "-:4 X:4 -:4 X:2 X"),
    },
    {
      instrument: "fiddle",
      layer: 2,
      gain: 0.65,
      pan: -0.35,
      bars: [
        "b4:8 g4",
        "d5:8 g4",
        "c5:8 g4",
        "b4:8 g4",
        "d5:8 b4",
        "b4:8 e4",
        "c#5:8 a4",
        "a4:8 d5",
        "c5:8 g4",
        "b4:8 d5",
        "c5:8 g4",
        "g4:8 d5",
        "g4:8 b4",
        "e5:8 g4",
        "a4:8 f#4",
        "b4:8 d5",
      ],
    },
  ],
  drums: [
    { bars: repeat(16, "barn", "barn", "barn", "barnTurn"), gain: 0.9 },
    { layer: 1, bars: repeat(16, "stomp", "stomp", "stomp", "stompTurn"), gain: 0.5 },
  ],
};

/** Visitors in the garden: a waltzing walk that keeps getting interrupted. */
const VISIT: Chord[] = ["Em", "Em", "Am", "Em", "C", "G", "B", "Em"];
const visit: Song = {
  bpm: 138,
  gain: 1.9,
  loop: true,
  patterns,
  tracks: [
    roll(VISIT, 0.95),
    boom(VISIT),
    {
      instrument: "fiddle",
      gain: 0.95,
      pan: 0.2,
      bars: [
        "e5:2 b4 g4 b4 e5:4 g5",
        "b5:4 g5 e5:8",
        "a5:2 e5 c5 e5 a5:4 e5",
        "g5:4 e5 b4:8",
        "c5:2 e5 g5 e5 c5:4 e5",
        "d5:4 b4 g5:8",
        "f#5:2 d#5 b4 d#5 f#5:4 b5",
        "e5:4 g5 e5:8",
      ],
    },
    { instrument: "banjo", layer: 1, gain: 0.8, pan: 0.35, bars: figure(VISIT, "-:4 X:4 -:4 X:4") },
  ],
  drums: [
    { bars: repeat(8, "barn", "barn", "barn", "barnTurn") },
    { layer: 1, bars: repeat(8, "stomp", "stomp", "stomp", "stompTurn"), gain: 0.6 },
  ],
};
/** After the snail. It is quicker than it looks. */
const HUNT: Chord[] = ["G", "F", "C", "G", "G", "F", "D", "D"];
const hunt: Song = {
  bpm: 152,
  gain: 1.15,
  loop: true,
  patterns,
  tracks: [
    roll(HUNT),
    { instrument: "upright", gain: 0.85, bars: figure(HUNT, "1:4 5 1 5") },
    {
      instrument: "fiddle",
      gain: 0.95,
      pan: 0.2,
      bars: [
        "d5:2 b4 d5 g5 d5 b4 d5 g5",
        "c5:2 a4 c5 f5 c5 a4 f4 a4",
        "e5:2 c5 e5 g5 e5 c5 g4 c5",
        "d5:4 b4 g4:8",
        "g5:2 d5 b4 d5 g5:4 b5",
        "a5:2 f5 c5 f5 a5:4 f5",
        "f#5:2 d5 a4 d5 f#5 a5 f#5 d5",
        "a5:4 f#5 d5:8",
      ],
    },
    { instrument: "banjo", layer: 1, gain: 0.8, pan: 0.35, bars: figure(HUNT, "-:4 X:4 -:4 X:4") },
  ],
  drums: [
    { bars: repeat(8, "chase", "chase", "chase", "chaseTurn"), gain: 0.8 },
    { layer: 1, bars: repeat(8, "stomp"), gain: 0.6 },
  ],
};
/** Hush. It is right under us. */
const BAIT: Chord[] = ["Em", "Am", "Em", "B"];
const bait: Song = {
  bpm: 112,
  loop: true,
  patterns,
  reverb: 0.5,
  gain: 1.3,
  tracks: [
    { instrument: "upright", gain: 1, bars: figure(BAIT, "1:2 -:2 5 -:2 1 -:2 5 1") },
    { instrument: "banjo", gain: 0.9, pan: -0.2, bars: figure(BAIT, "-:4 c:2 b -:4 d:2 c") },
    {
      instrument: "fiddle",
      gain: 0.7,
      pan: 0.25,
      bars: ["e4:12 g4:4", "a4:12 c5:4", "b4:12 g4:4", "f#4:8 d#5"],
    },
  ],
  drums: [{ bars: repeat(4, "creep") }],
};
/** Bells on its tail, and three balls after it. */
const MOLE: Chord[] = ["G", "C", "G", "D", "Em", "C", "D", "G"];
const mole: Song = {
  bpm: 166,
  loop: true,
  patterns,
  tracks: [
    roll(MOLE, 1.05),
    { instrument: "upright", gain: 0.95, bars: figure(MOLE, "1:4 5 1 5") },
    {
      instrument: "fiddle",
      pan: 0.15,
      bars: [
        "g5:2 d5 b4 d5 g5 b5 g5 d5",
        "e5:2 g5 e5 c5 e5:4 g5",
        "d5:2 b4 g4 b4 d5 g5 b5 g5",
        "a5:4 f#5 d5:8",
        "b5:2 g5 e5 g5 b5:4 g5",
        "c5:2 e5 g5 e5 c5:4 g5",
        "a5:2 f#5 d5 f#5 a5 f#5 d5 a4",
        "g4:4 b4 g5:8",
      ],
    },
    { instrument: "bell", gain: 0.8, pan: 0.4, bars: figure(MOLE, "-:12 d:2 d") },
    { instrument: "banjo", layer: 1, gain: 0.85, pan: 0.35, bars: figure(MOLE, "-:4 X:4 -:4 X:4") },
    {
      instrument: "fiddle",
      layer: 2,
      gain: 0.75,
      pan: -0.35,
      bars: ["b4:16", "c5:16", "d5:16", "f#4:8 a4", "g4:16", "e5:16", "a4:16", "d5:8 b4"],
    },
  ],
  drums: [
    { bars: repeat(8, "chase", "chase", "chase", "chaseTurn"), gain: 0.85 },
    { layer: 1, bars: repeat(8, "drive"), gain: 0.7 },
  ],
};
/** Lanterns between the stalls. */
const MARKET: Chord[] = ["Am", "G", "F", "G", "Am", "G", "F", "Am"];
const market: Song = {
  bpm: 130,
  gain: 1.85,
  loop: true,
  swing: 0.6,
  patterns,
  tracks: [
    roll(MARKET, 0.9),
    boom(MARKET, 0.95),
    {
      instrument: "fiddle",
      gain: 0.95,
      pan: 0.2,
      bars: [
        "a4:4 c5:2 e5 a5:8",
        "g5:4 d5:2 b4 d5:8",
        "f5:4 c5:2 a4 c5:8",
        "b4:2 d5 g5 d5 b4:8",
        "e5:2 a5 e5 c5 a4:4 c5",
        "d5:2 g5 d5 b4 g4:4 b4",
        "a4:2 c5 f5 c5 a5:4 f5",
        "e5:4 c5 a4:8",
      ],
    },
    { instrument: "bell", layer: 1, gain: 0.7, pan: 0.4, bars: figure(MARKET, "-:8 d:4 c") },
  ],
  drums: [
    { bars: repeat(8, "barn", "barn", "barn", "barnTurn") },
    { layer: 1, bars: repeat(8, "stomp"), gain: 0.6 },
  ],
};
/** Everything blooms at once. */
const FAIR: Chord[] = ["C", "G", "Am", "F", "C", "G", "F", "G"];
const fair: Song = {
  bpm: 158,
  loop: true,
  patterns,
  tracks: [
    roll(FAIR, 1.05),
    { instrument: "upright", gain: 0.95, bars: figure(FAIR, "1:4 5 1 5") },
    {
      instrument: "fiddle",
      pan: 0.15,
      bars: [
        "g5:4 e5:2 g5 c6:8",
        "b5:4 g5:2 d5 g5:8",
        "a5:4 e5:2 c5 e5:8",
        "f5:2 a5 c6 a5 f5:8",
        "e5:2 g5 c6 g5 e5:4 c5",
        "d5:2 g5 b5 g5 d5:4 b4",
        "c5:2 f5 a5 f5 c6:4 a5",
        "g5:4 b5 d6:8",
      ],
    },
    { instrument: "bell", gain: 0.8, pan: 0.4, bars: figure(FAIR, "d:4 c b c") },
    { instrument: "banjo", layer: 1, gain: 0.85, pan: 0.35, bars: figure(FAIR, "-:4 X:4 -:4 X:4") },
  ],
  drums: [
    { bars: repeat(8, "chase", "chase", "chase", "chaseTurn"), gain: 0.8 },
    { layer: 1, bars: repeat(8, "drive"), gain: 0.7 },
  ],
};
/** The biggest turnip anybody has ever seen. */
const PRIZE: Chord[] = ["G", "Bm", "C", "D", "G", "Em", "C", "D"];
const prize: Song = {
  bpm: 174,
  loop: true,
  patterns,
  gain: 0.95,
  tracks: [
    roll(PRIZE, 1.05),
    { instrument: "upright", gain: 1, bars: figure(PRIZE, "1:4 5 1 5") },
    {
      instrument: "brass",
      gain: 0.75,
      pan: -0.15,
      bars: figure(PRIZE, "X:4 -:2 X:2 X:4 -:4"),
    },
    {
      instrument: "fiddle",
      gain: 1.1,
      pan: 0.2,
      bars: [
        "g5:2 b5 d6 b5 g5:4 d5",
        "f#5:2 b5 d6 b5 f#5:4 d5",
        "e5:2 g5 c6 g5 e5:4 c5",
        "f#5:2 a5 d6 a5 f#5:8",
        "b5:2 d6 g5 b5 d5:4 g5",
        "e5:2 g5 b5 g5 e5:4 b4",
        "c5:2 e5 g5 c6 g5:4 e5",
        "a5:4 f#5 d6:8",
      ],
    },
    { instrument: "bell", layer: 1, gain: 0.9, pan: 0.4, bars: figure(PRIZE, "d:4 c d c") },
  ],
  drums: [
    { bars: repeat(8, "crash", "drive", "drive", "drive"), gain: 0.85 },
    { layer: 1, bars: repeat(8, "chase", "chase", "chase", "chaseTurn"), gain: 0.8 },
  ],
};
const bonus: Song = {
  bpm: 150,
  gain: 1.7,
  loop: false,
  patterns: { end: { spoons: "x...x...x.x.x...", wash: "x.o.x.o.x......." } },
  tracks: [
    { instrument: "fiddle", bars: ["d5:2 e5 g5 b5 a5 f#5 g5:4"] },
    { instrument: "banjo", pan: -0.2, bars: ["b3+d4+g4:4 c4+e4+g4 a3+d4+f#4 b3+d4+g4"] },
    { instrument: "upright", bars: ["g2:4 c2 d2 g1"] },
  ],
  drums: [{ bars: ["end"] }],
};
/** Lights out in the shed. */
const over: Song = {
  bpm: 88,
  gain: 1.7,
  loop: false,
  reverb: 0.5,
  tracks: [
    { instrument: "fiddle", bars: ["b4:4 d5 g5:8", "e5:4 c5 a4:8", "g4:16"] },
    { instrument: "banjo", pan: -0.2, bars: ["g3:4 b3 d4 g4", "a3:4 c4 d4 f#4", "g3+b3+d4+g4:16"] },
    { instrument: "upright", bars: ["g2:8 e2", "a1:8 d2", "g1:16"] },
  ],
};

const short = (bpm: number, ...tracks: Track[]): Song => ({
  bpm,
  loop: false,
  gain: 1.7,
  tracks,
});
export const audio: TableAudio = {
  music: { waiting, main, visit, hunt, bait, mole, market, fair, prize, bonus, over },
  sounds: {
    // G, A, B, D and E fit over nearly every chord here.
    shot: short(200, { instrument: "banjo", bars: ["g4:1 b4 d5:4 -:10"], gain: 1.3 }),
    combo: short(
      200,
      { instrument: "banjo", bars: ["g4:1 b4 d5 g5:4 -:9"], gain: 1.3 },
      { instrument: "bell", bars: ["-:3 d6:13"], gain: 0.5 },
    ),
    award: short(
      190,
      { instrument: "banjo", bars: ["d4:1 g4 b4 d5 g5:12"], gain: 1.3 },
      { instrument: "fiddle", bars: ["-:3 b5:1 d6:6 -:6"], gain: 1.1 },
    ),
    // Ding, on the mole's tail.
    lock: short(170, { instrument: "bell", bars: ["d6:2 d6 g6:12"], gain: 0.9 }),
    jackpot: short(
      180,
      { instrument: "fiddle", bars: ["b4+d5:1 -:1 b4+d5:1 -:1 d5+g5:5 -:7"], gain: 1.6 },
      { instrument: "banjo", bars: ["-:4 g5:1 b5 g5 b5 g5:8"], pan: 0.3, gain: 1.2 },
    ),
    super: short(
      180,
      { instrument: "brass", bars: ["g4+b4:2 g4+b4:1 g4+b4 b4+d5:2 d5+g5:6 -:4"], gain: 1.6 },
      { instrument: "fiddle", bars: ["-:6 g5:1 b5 d6 g6:5 -:2"], gain: 1.6 },
      { instrument: "bell", bars: ["-:6 g6:1 d6 g6 b6 -:6"], pan: 0.3 },
    ),
    multiball: short(
      184,
      { instrument: "banjo", bars: ["g3:1 b3 d4 g4 b3 d4 g4 b4 d4 g4 b4 d5 g5:4"], gain: 1.5 },
      { instrument: "fiddle", bars: ["-:12 b4+d5+g5:4"], gain: 1.4 },
    ),
    // Something moves under the lawn.
    alarm: short(
      150,
      { instrument: "upright", bars: ["e2:1 f2 e2 f2 e2 f2 e2 f2:9"], gain: 0.7 },
      { instrument: "fiddle", bars: ["-:4 e4:1 f4 e4 f4 -:8"], gain: 0.7 },
    ),
    start: short(
      160,
      { instrument: "banjo", bars: ["g3:2 b3 d4 g4 b3+d4+g4:8"], gain: 1.5 },
      { instrument: "fiddle", bars: ["-:6 b4:1 c#5 d5:8"], gain: 1.1 },
    ),
    save: short(170, { instrument: "banjo", bars: ["d5:1 b4 g4 b4 d5:12"], gain: 1.3 }),
    drain: short(
      120,
      { instrument: "fiddle", bars: ["g5:2 f#5 f5 e5 d#5:8"], gain: 0.9 },
      { instrument: "upright", bars: ["g2:2 f#2 f2 e2 d#2:8"], gain: 0.55 },
    ),
  },
};
