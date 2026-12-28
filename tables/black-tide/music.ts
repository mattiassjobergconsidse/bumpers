import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * A heavy band and a brass section: low strings, trombones, two guitars and big drums. Slow feet, loud steps.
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
  steps: { low: "x...............", kick: "x..............." },
  stepsTurn: { low: "x.......x.......", kick: "x.......x......." },
  march: { kick: "x.......x..x....", snare: "....x.......x...", low: "x.......x......." },
  marchTurn: { kick: "x.......x..x....", snare: "....x...x.xxx.xx", low: "x.......x.x.x.x." },
  riff: { kick: "x..x..x...x.....", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." },
  riffTurn: { kick: "x..x..x...x.x...", snare: "....x...x.xxxxxx", crash: "x..............." },
  drive: { kick: "x...x...x...x...", snare: "....x.......x..x", hat: "xoxoxoxoxoxoxoxo" },
  driveTurn: { kick: "x...x...x...x...", snare: "x.xxx.xxx.xxxxxx", crash: "x..............." },
  factory: { kick: "x.x...x.x.x...x.", clave: "x..x..x..x..x.x.", snare: "....x.......x..." },
  factoryTurn: { kick: "x.x...x.x.x...x.", clave: "xxxxxxxx........", snare: "........xxxxxxxx" },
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

/** Something large turns over at the bottom of the bay. */
const waiting = piece({
  bpm: 60,
  gain: 1.27,
  reverb: 0.7,
  chords: ["Em", "C", "Am", "E7"],
  band: [
    ["strings", "1:16", 0.8],
    ["strings", "-:8 X:8", 0.4, 0.25],
  ],
  tunes: [["brass", 0.7, -0.1, 0, "e3:8 g3", "c4:12 b3:4", "a3:8 c4", "g#3:16"]],
  beats: [[0.8, 0, "steps", "stepsTurn"]],
});
/** It walks. The band has to keep up. */
const main = piece({
  bpm: 112,
  gain: 0.87,
  chords: [
    "Em",
    "Em",
    "C",
    "D",
    "Em",
    "Em",
    "Am",
    "E7",
    "Em",
    "Em",
    "C",
    "D",
    "Am",
    "C",
    "E7",
    "Em",
  ],
  band: [
    ["bass", "1:3 1:1 -:2 1:2 5:2 1:2 1:3 -:1", 1],
    ["muted", "1:3 1:1 -:2 1:2 5:2 1:2 1:3 -:1", 0.85, -0.35],
    ["muted", "X:1 -:3 X:1 -:3 X:1 -:1 X:1 -:3 X:1 -:1", 0.55, 0.35, 1],
    ["strings", "X:16", 0.4, 0.2, 2],
  ],
  tunes: [
    [
      "brass",
      1.05,
      0.1,
      0,
      "e4:6 g4:2 b4:8",
      "a#4:4 b4:4 g4:8",
      "c5:6 b4:2 g4:8",
      "a4:4 f#4 d4:8",
      "e4:6 g4:2 b4:4 d5",
      "e5:8 b4",
      "c5:4 a4 e4 c5",
      "b4:12 g#4:4",
      "e5:6 d5:2 b4:8",
      "g4:4 b4 e5:8",
      "g5:6 f#5:2 e5:4 c5",
      "d5:8 a4",
      "c5:6 b4:2 a4:4 e5",
      "g5:4 e5 c5 g4",
      "b4:4 d5 g#4 b4",
      "e4:16",
    ],
    [
      "twang",
      0.7,
      -0.25,
      2,
      "b4:16",
      "e5:16",
      "g4:16",
      "f#4:16",
      "b4:16",
      "g4:16",
      "e5:16",
      "d5:16",
      "b4:16",
      "e5:16",
      "g5:16",
      "a5:16",
      "e5:16",
      "e5:16",
      "d5:16",
      "e5:16",
    ],
  ],
  beats: [
    [0.85, 0, "march", "marchTurn"],
    [0.55, 1, "riff", "riffTurn"],
  ],
});
/** Two of them, and one city. */
const battle = piece({
  bpm: 140,
  gain: 1.02,
  chords: ["Em", "Em", "G", "A", "Em", "C", "D", "E7"],
  band: [
    ["bass", "1:2 1:1 1 5:2 1 1:1 1 1:2 5 1", 1],
    ["muted", "1:1 1 X:2 1:1 1 X:2 1:1 1 X:2 5:2 1", 0.85, -0.3],
    ["muted", "X:2 -:2 X -:2 X -:2 X -:2", 0.5, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0.1,
      0,
      "b4:3 e5:1 g5:4 f#5 e5",
      "d5:3 b4:1 e5:8 b4:4",
      "d5:3 g5:1 b5:4 a5 g5",
      "a5:6 g5:2 e5:4 c#5",
      "b4:3 e5:1 g5:4 b5 g5",
      "e5:6 g5:2 c5:8",
      "f#5:4 d5 a5 f#5",
      "g#5:4 e5 d5 b4",
    ],
  ],
  beats: [[0.95, 0, "riff", "riffTurn"]],
});
/** Everybody off the bridge. */
const hurry = piece({
  bpm: 156,
  gain: 1.18,
  chords: ["Am", "Am", "F", "G", "Am", "F", "E7", "E7"],
  band: [
    ["bass", "1:1 1 5 1 1 1 5 1 1 1 5 1 1 5 1 5", 0.9],
    ["strings", "a:1 b c b a b c d c b a b c d c b", 0.6, 0.3],
  ],
  tunes: [
    [
      "trumpet",
      0.95,
      -0.1,
      0,
      "e5:2 -:2 e5:1 e5 e5:2 a5:4 e5",
      "c5:2 -:2 c5:1 c5 c5:2 e5:8",
      "f5:2 -:2 f5:1 f5 f5:2 a5:4 c6",
      "b5:4 g5 d5:8",
      "e5:2 -:2 e5:1 e5 e5:2 c6:4 a5",
      "a5:4 f5 c5 f5",
      "e5:2 g#5 b5:4 g#5:2 e5 d5:4",
      "e5:2 -:2 e5 -:2 e5:8",
    ],
  ],
  beats: [[0.8, 0, "drive", "driveTurn"]],
});
/** Forty floors, coming down one at a time. */
const tower = piece({
  bpm: 146,
  gain: 0.91,
  chords: ["Em", "G", "D", "A", "Em", "G", "C", "E7", "Am", "Em", "C", "D", "Em", "C", "E7", "Em"],
  band: [
    ["bass", "1:2 1 1 5 1 1 5 1", 1],
    ["twang", "X:3 X:1 -:2 X:2 X:3 X:1 -:2 X:2", 0.7, -0.35],
    ["organ", "X:16", 0.4, 0.3, 1],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0.05,
      0,
      "e5:6 d5:2 b4:4 g4",
      "b4:6 a4:2 g4:8",
      "f#4:4 a4 d5 f#5",
      "e5:12 c#5:4",
      "e5:6 g5:2 b5:4 g5",
      "d5:6 e5:2 g5:8",
      "e5:4 g5 c6 g5",
      "g#5:16",
      "a5:6 g5:2 e5:4 c5",
      "b4:6 e5:2 g5:8",
      "c5:4 e5 g5 e5",
      "f#5:4 a5 d5:8",
      "e5:6 d5:2 b4:4 g5",
      "e5:4 c5 g4 c5",
      "d5:4 b4 g#4 b4",
      "e5:16",
    ],
    [
      "trumpet",
      0.6,
      -0.3,
      2,
      "b5:16",
      "b5:16",
      "a5:16",
      "a5:16",
      "g5:16",
      "b5:16",
      "g5:16",
      "b5:16",
      "c6:16",
      "b5:16",
      "c6:16",
      "a5:16",
      "b5:16",
      "c6:16",
      "b5:16",
      "b5:16",
    ],
  ],
  beats: [
    [0.95, 0, "drive", "driveTurn"],
    [0.4, 1, "riff", "riffTurn"],
  ],
});
/** It has your face, and no pulse. */
const iron = piece({
  bpm: 128,
  gain: 1.32,
  chords: ["Em", "Em", "F", "Em", "Em", "F", "Gm", "E7"],
  band: [
    ["synth", "1:1 1 -:1 1 1 -:1 1 1 -:1 1 1 -:1 5 5 1:2", 0.9],
    ["muted", "X:1 -:1 X:1 -:5 X:1 -:1 X:1 -:5", 0.75, -0.3],
    ["synth", "a:1 b a c a b a d a b a c a d a b", 0.4, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.0,
      0.1,
      0,
      "e4:4 a#4 b4:8",
      "b4:4 a#4 e4:8",
      "f4:4 c5 a4:8",
      "e4:4 g4 b4:8",
      "e5:4 a#4 b4:8",
      "c5:4 a4 f4:8",
      "a#4:4 d5 g5:8",
      "g#4:4 b4 d5 e5",
    ],
    [
      "strings",
      0.6,
      -0.2,
      2,
      "e5:8 f5",
      "e5:8 d#5",
      "f5:8 e5",
      "e5:16",
      "b5:8 a#5",
      "a5:8 f5",
      "g5:8 a#5",
      "b5:8 g#5",
    ],
  ],
  beats: [[0.9, 0, "factory", "factoryTurn"]],
});
/** The tide comes in, and it is black. */
const king = piece({
  bpm: 152,
  gain: 0.82,
  chords: ["Em", "C", "G", "D", "Am", "Em", "F", "E7", "Em", "G", "D", "A", "C", "D", "E7", "Em"],
  band: [
    ["bass", "1:1 1 1 1 5:2 1 1:1 1 1 1 5:2 5", 1],
    ["muted", "X:2 1 X 1 X 1 X 1", 0.7, -0.35],
    ["strings", "X:16", 0.5, 0.25],
    ["organ", "X:16", 0.4, -0.1, 1],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0.05,
      0,
      "e5:8 b5",
      "g5:6 e5:2 c5:8",
      "d5:8 b5:4 g5",
      "a5:12 f#5:4",
      "c6:6 b5:2 a5:4 e5",
      "g5:8 e5:4 b4",
      "a5:4 f5 c5 a5",
      "g#5:12 b5:4",
      "b5:8 e5",
      "d5:6 g5:2 b5:8",
      "a5:4 f#5 d5 a5",
      "c#6:8 a5",
      "g5:4 c6 e6 c6",
      "d6:6 a5:2 f#5:8",
      "e6:4 d6 b5 g#5",
      "e5:16",
    ],
    [
      "trumpet",
      0.7,
      -0.3,
      1,
      "g5:16",
      "e5:16",
      "b5:16",
      "d5:16",
      "e5:16",
      "b4:16",
      "c5:16",
      "e5:16",
      "g5:16",
      "b5:16",
      "f#5:16",
      "e5:16",
      "e5:16",
      "f#5:16",
      "b5:16",
      "b5:16",
    ],
  ],
  beats: [
    [1.0, 0, "drive", "driveTurn"],
    [0.5, 1, "march", "marchTurn"],
  ],
});
const bonus: Song = {
  bpm: 112,
  loop: false,
  gain: 1.2,
  patterns: { end: { kick: "x..x..x.x.......", crash: "........x......." } },
  tracks: [
    { instrument: "brass", bars: ["e4+g4+b4:3 e4+g4+b4:3 d4+f#4+a4:2 e4+g4+b4:8"] },
    { instrument: "bass", bars: ["e2:3 e2 d2:2 e2:8"] },
  ],
  drums: [{ bars: ["end"] }],
};
/** It goes back down. */
const over: Song = {
  bpm: 66,
  loop: false,
  reverb: 0.7,
  gain: 1.29,
  patterns: { steps: { low: "x.......x.......", kick: "x.......x......." } },
  tracks: [
    { instrument: "brass", bars: ["b4:6 g4:2 e4:8", "c5:6 a4:2 e4:8", "e4:16"] },
    { instrument: "strings", gain: 0.8, bars: ["e3+b3:16", "a3+c4+e4:16", "e3+g3+b3:16"] },
    { instrument: "bass", bars: ["e2:16", "a1:16", "e2:16"] },
  ],
  drums: [{ bars: ["steps", "steps", "steps"], gain: 0.8 }],
};
const short = (bpm: number, gain: number, ...tracks: Track[]): Song => ({
  bpm,
  loop: false,
  gain,
  tracks,
});
export const audio: TableAudio = {
  music: { waiting, main, battle, hurry, tower, iron, king, bonus, over },
  // E, G, A, B and D fit over nearly every chord here.
  sounds: {
    shot: short(200, 3.94, { instrument: "trumpet", bars: ["g4:1 b4 d5:2 -:12"] }),
    combo: short(
      200,
      3.68,
      { instrument: "trumpet", bars: ["e4:1 g4 a4 b4 d5 e5:2 -:9"] },
      { instrument: "bell", bars: ["-:4 e5:12"], gain: 0.4 },
    ),
    award: short(
      170,
      2.84,
      { instrument: "trumpet", bars: ["e4:1 g4 a4 b4 d5:2 e5:10"] },
      { instrument: "brass", bars: ["-:4 g4+a4+b4:10 -:2"] },
    ),
    lock: short(
      150,
      2.91,
      { instrument: "synth", bars: ["e2:2 b2:14"] },
      { instrument: "brass", bars: ["-:4 e4+g4:2 g4+a4:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      2.04,
      { instrument: "brass", bars: ["g4+a4+b4:1 -:1 g4+a4+b4:1 -:1 a4+b4+d5:6 -:6"], gain: 1.2 },
      { instrument: "trumpet", bars: ["-:4 b4:1 d5 b4 d5 e5:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      2.08,
      { instrument: "brass", bars: ["g4:2 g4:1 g4 a4:2 b4:6 -:4"], gain: 0.9 },
      { instrument: "brass", bars: ["-:6 g4+a4+b4+d5:8 -:2"], gain: 1.2 },
      { instrument: "trumpet", bars: ["-:6 a4:1 b4 d5 b4 e5 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      2.84,
      { instrument: "trumpet", bars: ["e4:1 g4 a4 b4 g4 a4 b4 d5 a4 b4 d5 e5 e5:4"] },
      { instrument: "brass", bars: ["-:12 g4+a4+b4:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      1.46,
      { instrument: "brass", bars: ["e4+a#4+d#5:3 -:1 e4+a#4+d#5:3 -:1 e4+a#4+d#5:8"], gain: 1.3 },
      { instrument: "synth", bars: ["b2:4 b2 e2:8"], gain: 0.8 },
    ),
    start: short(
      150,
      1.37,
      { instrument: "brass", bars: ["g4:2 g4:1 a4 b4:4 a4:2 b4 d5:4"], gain: 1.3 },
      { instrument: "synth", bars: ["e2:4 b2 e2:8"], gain: 0.7 },
    ),
    save: short(170, 3.56, { instrument: "trumpet", bars: ["e5:1 d5 b4 d5 e5:12"] }),
    drain: short(
      110,
      1.5,
      { instrument: "brass", bars: ["d5:2 b4 a4 g4 e4:8"], gain: 1.1 },
      { instrument: "synth", bars: ["-:8 b2:2 e2:6"], gain: 0.8 },
    ),
  },
};
