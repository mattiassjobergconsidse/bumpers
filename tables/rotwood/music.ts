import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * The sound of a cheap horror film from the early eighties: synthesizer, strings, a cracked piano and bells.
 * All tunes are written for this table. Layer 0 always plays; layers 1 and 2 join when the game
 * gets more intense.
 */
/** Four notes for broken chords, root and fifth for the bass, and the chord itself. */
const CHORDS = {
  C: ["g3", "c4", "e4", "g4", "c2", "g2", "g3+c4+e4"],
  C7: ["g3", "a#3", "e4", "g4", "c2", "g2", "g3+a#3+e4"],
  Cm: ["g3", "c4", "d#4", "g4", "c2", "g2", "g3+c4+d#4"],
  D: ["a3", "d4", "f#4", "a4", "d2", "a2", "a3+d4+f#4"],
  D7: ["a3", "c4", "f#4", "a4", "d2", "a2", "a3+c4+f#4"],
  Dm: ["a3", "d4", "f4", "a4", "d2", "a2", "a3+d4+f4"],
  E7: ["g#3", "b3", "d4", "g#4", "e2", "b1", "g#3+b3+d4"],
  Em: ["g3", "b3", "e4", "g4", "e2", "b1", "g3+b3+e4"],
  F: ["a3", "c4", "f4", "a4", "f2", "c2", "a3+c4+f4"],
  Fm: ["g#3", "c4", "f4", "g#4", "f2", "c2", "g#3+c4+f4"],
  G: ["g3", "b3", "d4", "g4", "g1", "d2", "g3+b3+d4"],
  G7: ["f3", "b3", "d4", "g4", "g1", "d2", "f3+b3+d4"],
  Gm: ["g3", "a#3", "d4", "g4", "g1", "d2", "g3+a#3+d4"],
  Ab: ["g#3", "c4", "d#4", "g#4", "g#1", "d#2", "g#3+c4+d#4"],
  A: ["a3", "c#4", "e4", "a4", "a1", "e2", "a3+c#4+e4"],
  A7: ["g3", "c#4", "e4", "a4", "a1", "e2", "g3+c#4+e4"],
  Am: ["a3", "c4", "e4", "a4", "a1", "e2", "a3+c4+e4"],
  Bb: ["f3", "a#3", "d4", "f4", "a#1", "f2", "f3+a#3+d4"],
  Eb: ["g3", "a#3", "d#4", "g4", "d#2", "a#1", "g3+a#3+d#4"],
} as const;
type Chord = keyof typeof CHORDS;
/** Writes the same figure for every chord: a b c d are its notes, 1 root, 5 fifth, X the chord. */
const figure = (chords: readonly Chord[], pattern: string): string[] =>
  chords.map((c) =>
    pattern.replace(
      /(?<=^| )[abcd15X](?=[: ]|$)/g,
      (k) => CHORDS[c]["abcd15X".indexOf(k)] as string,
    ),
  );
/** A player who keeps the same figure going: instrument, figure, loudness, side, layer. */
type Layer = 0 | 1 | 2;
type Player = readonly [Instrument, string, number, number?, Layer?];
/** The one with the tune. */
type Singer = readonly [Instrument, number, number, Layer, ...string[]];
/** Drums: loudness, layer, the usual bar and the bar at the end of a line. */
type Beat = readonly [number, Layer, string, string];

const patterns: Song["patterns"] = {
  heart: { low: "x.x.............", clave: "............o..." },
  heartTurn: { low: "x.x...........x.", clave: "............o..." },
  pulse: { kick: "x...x...x...x...", hat: "..x...x...x...x." },
  pulseTurn: { kick: "x...x...x...x.x.", hat: "..x...x...x.xxxx" },
  drive: { kick: "x..x..x.x..x..x.", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." },
  driveTurn: { kick: "x..x..x.x..x....", snare: "....x.......xxxx", tom: "..........x.x.x." },
  run: { kick: "x.x.x.x.x.x.x.x.", snare: "....x.......x...", tom: "x..x..x.x..x..x." },
  runTurn: { kick: "x.x.x.x.x.x.x.x.", snare: "....x..xx.xxxxxx", tom: "x..x..x........." },
  slam: { low: "x.......x.......", snare: "........x.......", crash: "x..............." },
  slamTurn: { low: "x.......x...x...", snare: "........x..xx.xx", tom: "....x.x.....x.x." },
};
interface Piece {
  bpm: number;
  gain: number;
  swing?: number;
  reverb?: number;
  chords: readonly Chord[];
  band: readonly Player[];
  tunes: readonly Singer[];
  beats: readonly Beat[];
}
const piece = ({ chords, band, tunes, beats, ...rest }: Piece): Song => ({
  loop: true,
  patterns,
  ...rest,
  tracks: [
    ...band.map(
      ([instrument, pattern, gain, pan = 0, layer = 0]): Track => ({
        instrument,
        gain,
        pan,
        layer,
        bars: figure(chords, pattern),
      }),
    ),
    ...tunes.map(
      ([instrument, gain, pan, layer, ...bars]): Track => ({ instrument, gain, pan, layer, bars }),
    ),
  ],
  drums: beats.map(([gain, layer, usual, turn]) => ({
    gain,
    layer,
    bars: chords.map((_, i) => (i % 4 === 3 ? turn : usual)),
  })),
});

/** Nobody has been here for years. Something breathes anyway. */
const waiting = piece({
  bpm: 62,
  gain: 1.75,
  reverb: 0.7,
  chords: ["Am", "F", "Dm", "E7"],
  band: [
    ["strings", "X:16", 0.7],
    ["bell", "d:4 -:12", 0.5, 0.35],
  ],
  tunes: [
    [
      "piano",
      0.8,
      -0.1,
      0,
      "e5:4 -:4 c5:4 -:4",
      "-:4 c5:2 b4 a4:8",
      "f5:4 -:4 d5 -:4",
      "-:4 d5:2 c5 b4:8",
    ],
  ],
  beats: [[0.6, 0, "heart", "heartTurn"]],
});
/** The road in. The trees are closer than they were. */
const main = piece({
  bpm: 104,
  gain: 1.07,
  chords: [
    "Am",
    "Am",
    "F",
    "F",
    "Dm",
    "Dm",
    "E7",
    "E7",
    "Am",
    "Am",
    "Bb",
    "F",
    "Dm",
    "Am",
    "E7",
    "Am",
  ],
  band: [
    ["synth", "1:1 1 5 1 1 1 5 1 1 1 5 1 1 5 1 5", 0.9],
    ["strings", "X:16", 0.55, -0.25],
    ["synth", "a:1 c b d a c b d a c b d a c b d", 0.38, 0.35, 1],
  ],
  tunes: [
    [
      "piano",
      1.05,
      0.1,
      0,
      "e5:6 d#5:2 e5:4 a4",
      "c5:6 b4:2 a4:8",
      "c5:6 b4:2 c5:4 f5",
      "a4:16",
      "f5:6 e5:2 d5:4 a4",
      "d5:6 c5:2 a4:8",
      "b4:6 c5:2 d5:4 e5",
      "g#4:16",
      "a5:6 g#5:2 a5:4 e5",
      "c5:6 b4:2 a4:8",
      "d5:6 c5:2 a#4:4 d5",
      "c5:6 a4:2 f4:8",
      "f5:4 e5 d5 a4",
      "c5:4 b4 a4 e4",
      "d5:4 b4 g#4 b4",
      "a4:16",
    ],
    [
      "strings",
      0.7,
      -0.15,
      2,
      "e5:16",
      "e5:16",
      "f5:16",
      "c5:16",
      "a5:16",
      "f5:16",
      "g#5:16",
      "b5:16",
      "a5:16",
      "c6:16",
      "a#5:16",
      "a5:16",
      "a5:16",
      "e5:16",
      "g#5:16",
      "a5:16",
    ],
  ],
  beats: [
    [0.75, 0, "pulse", "pulseTurn"],
    [0.55, 1, "drive", "driveTurn"],
  ],
});
/** Somebody is reading aloud, and it will not stop. */
const pattern = piece({
  bpm: 126,
  gain: 1.51,
  chords: ["Dm", "Dm", "Bb", "A7", "Dm", "Gm", "A7", "A7"],
  band: [
    ["synth", "1:2 1:1 1 5:2 1 1:2 1:1 1 5:2 5", 1],
    ["synth", "d:1 c a c d c a c d c b c d c b c", 0.45, 0.3],
    ["strings", "X:16", 0.6, -0.3, 1],
  ],
  tunes: [
    [
      "strings",
      0.95,
      0.05,
      0,
      "d5:8 f5:4 e5",
      "d5:8 a4",
      "a#4:8 d5:4 f5",
      "e5:8 c#5",
      "f5:8 a5:4 g5",
      "g5:8 a#5",
      "a5:8 g5:4 e5",
      "c#5:16",
    ],
    [
      "bell",
      0.6,
      0.35,
      1,
      "a5:4 -:12",
      "f5:4 -:12",
      "f5:4 -:12",
      "e5:4 -:12",
      "a5:4 -:12",
      "d6:4 -:12",
      "c#6:4 -:12",
      "e6:4 -:12",
    ],
  ],
  beats: [[0.85, 0, "drive", "driveTurn"]],
});
/** Down there something has started to hum. */
const small = piece({
  bpm: 92,
  gain: 1.58,
  reverb: 0.5,
  chords: ["Am", "Ab", "Am", "Ab", "Dm", "Ab", "E7", "E7"],
  band: [
    ["synth", "1:4 -:2 1 5:4 -:4", 1],
    ["organ", "X:16", 0.6, -0.2],
    ["piano", "-:8 d:1 -:1 d -:5", 0.5, 0.4],
  ],
  tunes: [
    [
      "theremin",
      0.75,
      0.1,
      0,
      "e5:12 d#5:4",
      "d#5:12 c5:4",
      "e5:8 a5",
      "g#5:16",
      "a5:12 f5:4",
      "d#5:16",
      "d5:8 b4",
      "g#4:16",
    ],
  ],
  beats: [
    [0.9, 0, "slam", "slamTurn"],
    [0.5, 1, "pulse", "pulseTurn"],
  ],
});
/** They got up again. */
const hollows = piece({
  bpm: 148,
  gain: 0.96,
  chords: ["Em", "Em", "C", "C", "Am", "Am", "E7", "E7"],
  band: [
    ["synth", "1:1 1 1 5 1 1 1 5 1 1 1 5 1 5 1 5", 0.9],
    ["strings", "X:2 -:2 X -:2 X -:2 X -:2", 0.8, -0.25],
    ["synth", "d:1 a c b d a c b d a c b d a c b", 0.4, 0.35, 1],
  ],
  tunes: [
    [
      "strings",
      1,
      0.1,
      0,
      "e5:4 g5 f#5:2 g5 e5:4",
      "b4:12 e5:4",
      "g5:4 e5 f#5:2 g5 c5:4",
      "e5:16",
      "a5:4 c6 b5:2 c6 a5:4",
      "e5:16",
      "g#5:4 b5 a5:2 b5 g#5:4",
      "e5:16",
    ],
  ],
  beats: [[0.9, 0, "run", "runTurn"]],
});
/** Two shells, and no more patience. */
const shotgun = piece({
  bpm: 160,
  gain: 0.76,
  chords: ["Am", "G", "F", "E7", "Am", "G", "Dm", "E7"],
  band: [
    ["bass", "1:2 1 1 1 1 1 5 5", 0.95],
    ["muted", "a:1 a a a d a a a c a a a d a a a", 0.7, -0.3],
    ["synth", "1:4 5 1 5", 0.6],
    ["strings", "X:16", 0.55, 0.25, 1],
  ],
  tunes: [
    [
      "synth",
      1.1,
      0.15,
      0,
      "a4:2 c5 e5 a5 g5:4 e5",
      "d5:2 b4 d5 g5 b4:8",
      "c5:2 f5 a5 c6 a5:4 f5",
      "e5:2 g#5 b5 g#5 e5:8",
      "a5:2 e5 c5 e5 a5:4 c6",
      "b5:2 g5 d5 g5 b5:8",
      "a5:2 f5 d5 f5 a5:4 d6",
      "b5:4 g#5 e5:8",
    ],
  ],
  beats: [
    [0.9, 0, "drive", "driveTurn"],
    [0.5, 1, "run", "runTurn"],
  ],
});
/** No one leaves. */
const porch = piece({
  bpm: 136,
  gain: 0.98,
  chords: ["Dm", "Bb", "Gm", "A7", "Dm", "F", "Gm", "A7"],
  band: [
    ["synth", "1:2 -:1 1 -:2 1 5 -:1 5 -:2 1", 1],
    ["organ", "X:4 -:4 X:4 -:4", 0.6, -0.2],
    ["bell", "d:4 c b c", 0.5, 0.35, 1],
  ],
  tunes: [
    [
      "piano",
      1.1,
      0.1,
      0,
      "d5:2 -:2 a5 -:2 f5:4 e5:4",
      "d5:2 -:2 f5 -:2 a#4:8",
      "g5:2 -:2 d5 -:2 a#4:4 d5",
      "c#5:8 e5",
      "d5:2 -:2 a5 -:2 d6:4 a5",
      "c6:2 -:2 a5 -:2 f5:8",
      "a#5:4 a5 g5 d5",
      "e5:4 c#5 a4:8",
    ],
  ],
  beats: [
    [0.85, 0, "pulse", "pulseTurn"],
    [0.5, 1, "run", "runTurn"],
  ],
});
/** The last hymn, sung by everything in the woods. */
const big = piece({
  bpm: 142,
  gain: 0.81,
  chords: ["Am", "F", "Dm", "E7", "Am", "Bb", "Dm", "E7"],
  band: [
    ["synth", "1:1 1 5 1 1 5 1 5 1 1 5 1 1 5 1 5", 0.9],
    ["organ", "X:16", 0.8, -0.1],
    ["strings", "a:2 b c d c b a b", 0.6, 0.3],
  ],
  tunes: [
    [
      "strings",
      1.05,
      0.05,
      0,
      "a5:8 e5:4 c5",
      "a5:8 c6",
      "a5:6 g5:2 f5:4 d5",
      "e5:16",
      "c6:8 a5:4 e5",
      "d6:8 a#5",
      "a5:6 f5:2 d5:4 f5",
      "g#5:8 b5",
    ],
    [
      "brass",
      0.75,
      -0.2,
      1,
      "e5:16",
      "f5:16",
      "f5:12 d5:4",
      "b4:16",
      "e5:16",
      "f5:16",
      "a4:16",
      "e5:16",
    ],
  ],
  beats: [
    [0.95, 0, "drive", "driveTurn"],
    [0.6, 1, "run", "runTurn"],
  ],
});
const bonus: Song = {
  bpm: 96,
  loop: false,
  gain: 2.58,
  patterns: { end: { low: "x.......x.......", crash: "........x......." } },
  tracks: [
    { instrument: "strings", bars: ["a4+c5+e5:8 a4+c5+a5"] },
    { instrument: "synth", bars: ["a1:2 a1 e2 e2 a1:8"] },
  ],
  drums: [{ bars: ["end"], gain: 0.8 }],
};
/** The tape runs out. */
const over: Song = {
  bpm: 60,
  loop: false,
  reverb: 0.7,
  gain: 2.11,
  tracks: [
    { instrument: "piano", bars: ["e5:4 c5 b4 a4", "f4:8 d#4", "e4:16"] },
    {
      instrument: "strings",
      gain: 0.7,
      pan: 0.2,
      bars: ["a3+c4+e4:16", "a3+c4+f4:8 a3+c4+d#4", "g#3+b3+e4:16"],
    },
    { instrument: "synth", gain: 0.6, bars: ["a1:16", "f2:16", "e2:16"] },
  ],
};
const short = (bpm: number, gain: number, ...tracks: Track[]): Song => ({
  bpm,
  loop: false,
  gain,
  tracks,
});
export const audio: TableAudio = {
  music: { waiting, main, pattern, small, big, shotgun, porch, hollows, bonus, over },
  // A, C, D, E and G fit over nearly every chord here.
  sounds: {
    shot: short(200, 1.28, { instrument: "piano", bars: ["c5:1 e5 g5:2 -:12"] }),
    combo: short(
      200,
      1.2,
      { instrument: "piano", bars: ["a4:1 c5 d5 e5 g5 a5:2 -:9"] },
      { instrument: "bell", bars: ["-:4 a5:12"], gain: 0.4 },
    ),
    award: short(
      170,
      1.23,
      { instrument: "piano", bars: ["a4:1 c5 d5 e5 g5:2 a5:10"] },
      { instrument: "strings", bars: ["-:4 c5+d5+e5:10 -:2"] },
    ),
    lock: short(
      150,
      3.31,
      { instrument: "synth", bars: ["a1:2 e2:14"] },
      { instrument: "strings", bars: ["-:4 a4+c5:2 c5+d5:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      3.0,
      { instrument: "strings", bars: ["c5+d5+e5:1 -:1 c5+d5+e5:1 -:1 d5+e5+g5:6 -:6"], gain: 1.2 },
      { instrument: "piano", bars: ["-:4 e5:1 g5 e5 g5 a5:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      2.4,
      { instrument: "brass", bars: ["c5:2 c5:1 c5 d5:2 e5:6 -:4"], gain: 0.9 },
      { instrument: "strings", bars: ["-:6 c5+d5+e5+g5:8 -:2"], gain: 1.2 },
      { instrument: "piano", bars: ["-:6 d5:1 e5 g5 e5 a5 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      1.24,
      { instrument: "piano", bars: ["a4:1 c5 d5 e5 c5 d5 e5 g5 d5 e5 g5 a5 a5:4"] },
      { instrument: "strings", bars: ["-:12 c5+d5+e5:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      3.58,
      {
        instrument: "strings",
        bars: ["g#4+a4+d#5:3 -:1 g#4+a4+d#5:3 -:1 g#4+a4+d#5:8"],
        gain: 1.3,
      },
      { instrument: "synth", bars: ["e2:4 e2 a1:8"], gain: 0.8 },
    ),
    start: short(
      150,
      4.0,
      { instrument: "strings", bars: ["c5:2 c5:1 d5 e5:4 d5:2 e5 g5:4"], gain: 1.3 },
      { instrument: "synth", bars: ["a1:4 e2 a1:8"], gain: 0.7 },
    ),
    save: short(170, 1.17, { instrument: "piano", bars: ["a5:1 g5 e5 g5 a5:12"] }),
    drain: short(
      110,
      5.09,
      { instrument: "strings", bars: ["g5:2 e5 d5 c5 a4:8"], gain: 1.1 },
      { instrument: "synth", bars: ["-:8 e2:2 a1:6"], gain: 0.8 },
    ),
  },
};
