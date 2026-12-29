import type { Song, TableAudio, Track } from "@bumpers/format";

/**
 * A band from the toy box: music box, toy piano, tin trumpet, bells and a wooden drum, with a
 * double bass for the mother's heavy steps. All tunes are written for this table.
 * Layer 0 always plays; layers 1 and 2 join when the game gets more intense.
 */
type Chord = "C" | "F" | "G" | "Am" | "Dm" | "Em" | "D" | "E" | "Bb" | "Fm";
/** Four notes for broken chords, root and fifth for the bass, and the chord itself. */
const CHORDS: Record<Chord, readonly [string, string, string, string, string, string, string]> = {
  C: ["c4", "e4", "g4", "c5", "c2", "g2", "c4+e4+g4"],
  F: ["c4", "f4", "a4", "c5", "f2", "c2", "c4+f4+a4"],
  G: ["b3", "d4", "g4", "b4", "g2", "d2", "b3+d4+g4"],
  Am: ["c4", "e4", "a4", "c5", "a1", "e2", "c4+e4+a4"],
  Dm: ["d4", "f4", "a4", "d5", "d2", "a2", "d4+f4+a4"],
  Em: ["b3", "e4", "g4", "b4", "e2", "b2", "b3+e4+g4"],
  D: ["d4", "f#4", "a4", "d5", "d2", "a2", "d4+f#4+a4"],
  E: ["b3", "e4", "g#4", "b4", "e2", "b2", "b3+e4+g#4"],
  Bb: ["d4", "f4", "a#4", "d5", "a#1", "f2", "d4+f4+a#4"],
  Fm: ["c4", "f4", "g#4", "c5", "f2", "c2", "c4+f4+g#4"],
};
/** Writes the same figure for every chord: a b c d are its notes, 1 root, 5 fifth, X the chord. */
const figure = (chords: readonly Chord[], pattern: string): string[] =>
  chords.map((c) =>
    pattern.replace(
      /(?<=^| )[abcd15X](?=[: ]|$)/g,
      (k) => CHORDS[c]["abcd15X".indexOf(k)] as string,
    ),
  );
const steps = (chords: readonly Chord[], gain = 0.8): Track => ({
  instrument: "upright",
  gain,
  bars: figure(chords, "1:4 -:4 5:4 -:4"),
});
const repeat = (n: number, ...bars: string[]): string[] =>
  Array.from({ length: n }, (_, i) => bars[i % bars.length] as string);

const patterns: Song["patterns"] = {
  tick: { clave: "o...o...o...o..." },
  toy: { clave: "x.....x.x...x...", jingle: "....o.......o..." },
  toyTurn: { clave: "x.....x.x.x.x.x.", jingle: "....o...o...o.oo" },
  march: { snare: "o...o.ooo...o...", kick: "x.......x......." },
  marchTurn: { snare: "o...o.ooo.oooooo", kick: "x.......x...x..." },
  sneak: { clave: "x.....o.....x...", tom: "o.......o......." },
  stomp: { low: "x.......x.......", kick: "x.......x.......", jingle: "....x.......x..." },
  stompTurn: { low: "x.......x...x...", kick: "x.......x...x...", jingle: "....x...x.x.x.x." },
  run: { kick: "x...x...x...x...", snare: "..o...o...o...o.", clave: "x.x.x.x.x.x.x.x." },
  runCrash: { crash: "o...............", kick: "x...x...x...x...", snare: "..o...o...o...o." },
};

const WAIT: Chord[] = ["C", "Am", "F", "G"];
/** The music box above the beds. */
const waiting: Song = {
  bpm: 92,
  loop: true,
  patterns,
  reverb: 0.55,
  gain: 1.3,
  tracks: [
    {
      instrument: "musicBox",
      bars: ["g5:4 e5:2 g5 c6:8", "a5:4 e5:2 a5 c6:8", "f5:4 a5:2 c6 a5:4 f5", "g5:8 d5:4 b4"],
    },
    { instrument: "musicBox", gain: 0.5, pan: -0.25, bars: figure(WAIT, "a:4 c b c") },
    { instrument: "upright", gain: 0.5, bars: figure(WAIT, "1:8 5") },
  ],
  drums: [{ bars: repeat(4, "tick"), gain: 0.35 }],
};

const MAIN: Chord[] = [
  ...(["C", "F", "C", "G", "Am", "F", "D", "G"] as const),
  ...(["F", "C", "F", "C", "Dm", "G", "C", "C"] as const),
];
const main: Song = {
  bpm: 120,
  loop: true,
  swing: 0.6,
  patterns,
  gain: 1.7,
  tracks: [
    steps(MAIN, 0.85),
    {
      instrument: "toyPiano",
      pan: 0.1,
      bars: [
        "c5:2 e5 g5 e5 c5:4 e5",
        "f5:2 a5 f5 c5 a4:8",
        "e5:2 g5 c6 g5 e5:4 c5",
        "d5:4 b4:2 d5 g5:8",
        "a5:2 e5 c5 e5 a5:4 c6",
        "a5:2 f5 c5 f5 a5:8",
        "f#5:2 a5 d5 f#5 a5:4 f#5",
        "g5:4 b5:2 g5 d5:8",
        "c6:4 a5:2 f5 a5:4 c6",
        "g5:2 e5 c5 e5 g5:8",
        "f5:4 a5:2 f5 c5:4 f5",
        "e5:2 g5 e5 c5 g4:8",
        "d5:2 f5 a5 f5 d5:4 a4",
        "b4:2 d5 g5 b5 g5:4 d5",
        "c5:2 e5 g5 c6 g5:4 e5",
        "c5:8 -:8",
      ],
    },
    { instrument: "toyPiano", gain: 0.55, pan: -0.3, bars: figure(MAIN, "-:4 X:4 -:4 X:4") },
    { instrument: "musicBox", layer: 1, gain: 0.7, pan: 0.35, bars: figure(MAIN, "d:4 c b c") },
    {
      instrument: "trumpet",
      layer: 2,
      gain: 0.9,
      pan: -0.15,
      bars: repeat(
        16,
        "-:16",
        "-:12 c5:2 c5",
        "g4:8 -:8",
        "-:12 d5:2 d5",
        "e5:8 -:8",
        "-:12 c5:2 c5",
        "a4:8 d5",
        "b4:8 -:8",
        "-:12 c5:2 c5",
        "e5:8 -:8",
        "-:12 a4:2 a4",
        "g4:8 -:8",
        "a4:8 f4",
        "g4:8 b4",
        "c5:16",
        "-:8 e5:2 g5 c5:4",
      ),
    },
  ],
  drums: [
    { bars: repeat(16, "toy", "toy", "toy", "toyTurn"), gain: 0.7 },
    { layer: 1, bars: repeat(16, "march", "march", "march", "marchTurn"), gain: 0.55 },
  ],
};
/** On tiptoe behind a baby. */
const HUNT: Chord[] = ["Am", "Am", "Dm", "Am", "F", "Dm", "E", "E"];
const hunt: Song = {
  bpm: 136,
  loop: true,
  patterns,
  gain: 1.5,
  tracks: [
    { instrument: "upright", gain: 0.95, bars: figure(HUNT, "1:2 -:2 5 -:2 1 -:2 5 -:2") },
    {
      instrument: "toyPiano",
      pan: 0.15,
      bars: [
        "a4:2 -:2 c5 -:2 e5 c5 a4 -:2",
        "e5:2 -:2 a5 -:2 e5:8",
        "f5:2 -:2 d5 -:2 a4 d5 f5 -:2",
        "e5:2 -:2 c5 -:2 a4:8",
        "c5:2 -:2 f5 -:2 a5 f5 c5 -:2",
        "d5:2 -:2 f5 -:2 d5:8",
        "b4:2 e5 g#5 e5 b5 g#5 e5 b4",
        "g#5:4 e5 b4:8",
      ],
    },
    { instrument: "musicBox", gain: 0.6, pan: -0.3, bars: figure(HUNT, "-:2 d -:2 c -:2 d -:2 c") },
    {
      instrument: "trumpet",
      layer: 1,
      gain: 0.9,
      pan: -0.1,
      bars: [
        "-:16",
        "a4:4 c5 e5:8",
        "-:16",
        "a4:4 c5 a4:8",
        "-:16",
        "d5:4 a4 f4:8",
        "-:16",
        "e5:12 -:4",
      ],
    },
  ],
  drums: [
    { bars: repeat(8, "sneak"), gain: 0.8 },
    { layer: 1, bars: repeat(8, "march", "march", "march", "marchTurn"), gain: 0.6 },
  ],
};
/** Round and round the chairs. */
const GAMES: Chord[] = ["F", "Bb", "F", "C", "Dm", "Bb", "C", "F"];
const games: Song = {
  bpm: 144,
  loop: true,
  patterns,
  gain: 1.55,
  tracks: [
    { instrument: "upright", gain: 0.85, bars: figure(GAMES, "1:4 5 1 5") },
    {
      instrument: "toyPiano",
      pan: 0.15,
      bars: [
        "f5:2 c5 a4 c5 f5:4 a5",
        "a#5:2 f5 d5 f5 a#5:8",
        "a5:2 f5 c5 f5 a5 c6 a5 f5",
        "g5:4 e5 c5:8",
        "d5:2 f5 a5 f5 d5:4 a5",
        "a#5:4 f5 d5:8",
        "c6:2 g5 e5 g5 c6 g5 e5 c5",
        "f5:4 a5 f5:8",
      ],
    },
    { instrument: "toyPiano", gain: 0.6, pan: -0.35, bars: figure(GAMES, "-:4 X:4 -:4 X:4") },
    { instrument: "bell", layer: 1, gain: 0.8, pan: 0.4, bars: figure(GAMES, "d:4 c d c") },
  ],
  drums: [
    { bars: repeat(8, "toy", "toy", "toy", "toyTurn"), gain: 0.8 },
    { layer: 1, bars: repeat(8, "run"), gain: 0.55 },
  ],
};
/** Mother is hungry. The floor shakes. */
const LUNCH: Chord[] = ["Am", "Dm", "Am", "E", "F", "Dm", "E", "Am"];
const lunch: Song = {
  bpm: 152,
  loop: true,
  patterns,
  gain: 0.98,
  tracks: [
    { instrument: "upright", gain: 1.05, bars: figure(LUNCH, "1:4 1 5 1") },
    {
      instrument: "brass",
      gain: 0.55,
      pan: -0.2,
      bars: figure(LUNCH, "X:2 -:6 X:2 X -:4"),
    },
    {
      instrument: "trumpet",
      gain: 1.25,
      pan: 0.15,
      bars: [
        "e5:4 c5:2 a4 e5:8",
        "f5:4 d5:2 a4 f5:8",
        "e5:2 a5 e5 c5 a4:4 c5",
        "b4:4 g#4 e4:8",
        "a4:2 c5 f5 c5 a5:4 f5",
        "d5:2 f5 a5 f5 d5:8",
        "g#5:2 e5 b4 e5 g#5:4 b5",
        "a5:4 e5 a4:8",
      ],
    },
    {
      instrument: "toyPiano",
      layer: 1,
      gain: 1,
      pan: 0.35,
      bars: figure(LUNCH, "d:2 c b c d c b c"),
    },
    { instrument: "bell", layer: 2, gain: 0.8, pan: -0.4, bars: figure(LUNCH, "d:8 c") },
  ],
  drums: [
    { bars: repeat(8, "stomp", "stomp", "stomp", "stompTurn") },
    { layer: 1, bars: repeat(8, "march", "march", "march", "marchTurn"), gain: 0.75 },
  ],
};
/** Three of them, and all at once. */
const TRIPLET: Chord[] = ["C", "G", "Am", "Em", "F", "C", "D", "G"];
const triplet: Song = {
  bpm: 168,
  loop: true,
  patterns,
  gain: 0.92,
  tracks: [
    { instrument: "upright", gain: 0.95, bars: figure(TRIPLET, "1:4 5 1 5") },
    {
      instrument: "toyPiano",
      gain: 1.05,
      pan: 0.15,
      bars: [
        "g5:2 e5 c5 e5 g5 c6 g5 e5",
        "d5:2 g5 b5 g5 d5:4 b4",
        "a5:2 e5 c5 e5 a5 c6 a5 e5",
        "b5:4 g5 e5:8",
        "c6:2 a5 f5 a5 c6 a5 f5 c5",
        "e5:2 g5 c6 g5 e5:8",
        "f#5:2 a5 d6 a5 f#5 d5 a4 d5",
        "g5:4 b5 d6:8",
      ],
    },
    { instrument: "musicBox", gain: 0.8, pan: -0.3, bars: figure(TRIPLET, "d:2 c b c d c b c") },
    {
      instrument: "trumpet",
      layer: 1,
      gain: 1.1,
      bars: [
        "c5:12 e5:4",
        "d5:12 b4:4",
        "c5:12 a4:4",
        "b4:16",
        "a4:12 c5:4",
        "e5:16",
        "d5:12 a4:4",
        "b4:16",
      ],
    },
  ],
  drums: [
    { bars: repeat(8, "run"), gain: 0.85 },
    { layer: 1, bars: repeat(8, "stomp", "stomp", "stomp", "stompTurn"), gain: 0.8 },
  ],
};
/** Left, right, left, right, and mind the volcano. */
const STOMP: Chord[] = ["Dm", "Dm", "Bb", "C", "Dm", "F", "Bb", "C"];
const stomp: Song = {
  bpm: 140,
  loop: true,
  patterns,
  gain: 1.02,
  tracks: [
    { instrument: "upright", gain: 1.1, bars: figure(STOMP, "1:4 1:2 1 5:4 1") },
    { instrument: "brass", gain: 0.55, pan: -0.2, bars: figure(STOMP, "X:4 -:4 X:2 X -:4") },
    {
      instrument: "toyPiano",
      gain: 1.2,
      pan: 0.15,
      bars: [
        "d5:4 a4 d5:2 f5 d5:4",
        "a5:4 f5 d5:8",
        "f5:4 d5 a#4:2 d5 f5:4",
        "g5:4 e5 c5:8",
        "d5:2 f5 a5 f5 d6:4 a5",
        "c6:4 a5 f5:8",
        "a#5:2 f5 d5 f5 a#5:4 d6",
        "c6:4 g5 e5:8",
      ],
    },
    { instrument: "trumpet", layer: 1, gain: 1.1, pan: 0.3, bars: figure(STOMP, "-:8 d:4 d") },
  ],
  drums: [
    { bars: repeat(8, "stomp", "stomp", "stomp", "stompTurn") },
    { layer: 1, bars: repeat(8, "run"), gain: 0.7 },
  ],
};
/** Everybody smile. */
const PHOTO: Chord[] = ["F", "C", "Dm", "Am", "Bb", "F", "G", "C"];
const photo: Song = {
  bpm: 160,
  loop: true,
  patterns,
  gain: 1.12,
  tracks: [
    { instrument: "upright", gain: 0.95, bars: figure(PHOTO, "1:4 5 1 5") },
    {
      instrument: "trumpet",
      gain: 1.1,
      pan: 0.1,
      bars: [
        "a4:2 c5 f5 c5 a5:8",
        "g5:4 e5:2 c5 e5:8",
        "f5:2 a5 f5 d5 a4:4 d5",
        "e5:4 c5 a4:8",
        "d5:2 f5 a#5 f5 d5:4 f5",
        "c5:2 f5 a5 f5 c5:8",
        "b4:2 d5 g5 d5 b5:4 g5",
        "e5:4 g5 c5:8",
      ],
    },
    { instrument: "toyPiano", gain: 0.9, pan: -0.3, bars: figure(PHOTO, "-:4 X:4 -:4 X:4") },
    { instrument: "bell", layer: 1, gain: 0.9, pan: 0.4, bars: figure(PHOTO, "d:4 c d c") },
  ],
  drums: [
    { bars: repeat(8, "march", "march", "march", "marchTurn"), gain: 0.9 },
    { layer: 1, bars: repeat(8, "run"), gain: 0.65 },
  ],
};
/** Nobody wants to go to bed. */
const NIGHT: Chord[] = ["C", "F", "G", "C", "Am", "Dm", "G", "C"];
const night: Song = {
  bpm: 176,
  loop: true,
  patterns,
  gain: 0.88,
  tracks: [
    { instrument: "upright", gain: 1.05, bars: figure(NIGHT, "1:4 5 1 5") },
    { instrument: "brass", gain: 0.6, pan: -0.25, bars: figure(NIGHT, "X:4 -:2 X:2 X:4 -:4") },
    {
      instrument: "trumpet",
      gain: 1.25,
      pan: 0.1,
      bars: [
        "c5:2 e5 g5 e5 c6:4 g5",
        "a5:4 f5 c5:8",
        "b4:2 d5 g5 b5 g5:4 d5",
        "e5:4 g5 c6:8",
        "a5:2 e5 c5 e5 a5:4 c6",
        "f5:4 a5 d5:8",
        "g5:2 b5 d6 b5 g5:4 b4",
        "c6:4 g5 e5:8",
      ],
    },
    { instrument: "musicBox", gain: 1, pan: 0.35, bars: figure(NIGHT, "d:2 c b c d c b c") },
    { instrument: "bell", layer: 1, gain: 0.9, pan: -0.4, bars: figure(NIGHT, "d:4 c d c") },
  ],
  drums: [
    { bars: repeat(8, "runCrash", "run", "run", "run"), gain: 0.9 },
    { layer: 1, bars: repeat(8, "stomp", "stomp", "stomp", "stompTurn"), gain: 0.85 },
  ],
};
const bonus: Song = {
  bpm: 150,
  loop: false,
  gain: 1.6,
  patterns: { end: { clave: "x...x...x.x.x...", jingle: "............x..." } },
  tracks: [
    { instrument: "toyPiano", bars: ["g5:2 a5 b5 g5 c6 e6 c6:4"] },
    {
      instrument: "toyPiano",
      gain: 0.7,
      pan: -0.2,
      bars: ["c4+e4+g4:4 b3+d4+g4 c4+e4+g4 c4+e4+g4"],
    },
    { instrument: "upright", bars: ["c2:4 g2 e2 c2"] },
  ],
  drums: [{ bars: ["end"] }],
};
/** The music box runs down. */
const over: Song = {
  bpm: 76,
  loop: false,
  reverb: 0.6,
  gain: 1.6,
  tracks: [
    { instrument: "musicBox", bars: ["g5:4 e5:2 g5 c6:8", "a5:4 f5:2 a5 g5:8", "c5:16"] },
    {
      instrument: "musicBox",
      gain: 0.6,
      pan: -0.2,
      bars: ["c4:4 e4 g4 e4", "f4:8 b3", "c4+g4:16"],
    },
    { instrument: "upright", gain: 0.6, bars: ["c2:16", "f2:8 g2", "c2:16"] },
  ],
};

const short = (bpm: number, gain: number, ...tracks: Track[]): Song => ({
  bpm,
  loop: false,
  gain,
  tracks,
});
export const audio: TableAudio = {
  music: { waiting, main, hunt, games, lunch, triplet, stomp, photo, night, bonus, over },
  sounds: {
    // C, D, E, G and A fit over nearly every chord here.
    shot: short(200, 1.5, { instrument: "toyPiano", bars: ["g5:1 c6:3 -:12"] }),
    combo: short(
      200,
      1.4,
      { instrument: "toyPiano", bars: ["g5:1 c6 e6:3 -:11"] },
      { instrument: "bell", bars: ["-:2 g6:14"], gain: 0.4 },
    ),
    award: short(
      190,
      1,
      { instrument: "musicBox", bars: ["c5:1 e5 g5 c6 e6 g6:11"] },
      { instrument: "trumpet", bars: ["-:4 e5:2 g5:6 -:4"] },
    ),
    // A gate that closes, and a small hoot.
    lock: short(
      170,
      1.3,
      { instrument: "upright", bars: ["c2:2 g1:14"], gain: 0.9 },
      { instrument: "trumpet", bars: ["-:3 g5:1 -:1 g5:3 -:8"] },
    ),
    jackpot: short(
      184,
      2,
      { instrument: "trumpet", bars: ["e5+g5:1 -:1 e5+g5:1 -:1 g5+c6:5 -:7"], gain: 1.1 },
      { instrument: "bell", bars: ["-:4 c6:1 e6 c6 e6 c6:8"], pan: 0.3 },
    ),
    super: short(
      184,
      1.6,
      { instrument: "brass", bars: ["c4+e4:2 c4+e4:1 c4+e4 e4+g4:2 g4+c5:6 -:4"], gain: 1.1 },
      { instrument: "trumpet", bars: ["-:6 c5:1 e5 g5 c6:5 -:2"], gain: 1.2 },
      { instrument: "bell", bars: ["-:6 c6:1 g5 c6 e6 -:6"], pan: 0.3 },
    ),
    multiball: short(
      190,
      1.2,
      { instrument: "toyPiano", bars: ["c4:1 e4 g4 c5 e4 g4 c5 e5 g4 c5 e5 g5 c6:4"] },
      { instrument: "trumpet", bars: ["-:12 e5+g5+c6:4"] },
    ),
    // Heavy steps in the corridor.
    alarm: short(
      140,
      1,
      { instrument: "upright", bars: ["a1:4 a1 a1:8"], gain: 1.3 },
      { instrument: "brass", bars: ["a2:4 a2 g#2:8"], gain: 0.8 },
    ),
    start: short(
      160,
      1.9,
      { instrument: "trumpet", bars: ["c5:2 c5 g5:4 -:8"] },
      { instrument: "toyPiano", bars: ["-:8 c5+e5+g5:8"] },
    ),
    save: short(170, 1.5, { instrument: "musicBox", bars: ["e6:1 c6 g5 c6 e6:12"] }),
    drain: short(
      120,
      1.4,
      { instrument: "trumpet", bars: ["g5:2 f#5 f5 e5 d#5:8"] },
      { instrument: "upright", bars: ["c3:2 b2 a#2 a2 g#2:8"], gain: 0.6 },
    ),
  },
};
