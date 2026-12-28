import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * A film orchestra in a cold stone hall: strings, piano, flute, organ and bells, with drums far below.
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
  still: { ride: "x..............." },
  stillTurn: { ride: "x.......x......." },
  pulse: { low: "x.....x...x.....", ride: "x...x...x...x..." },
  pulseTurn: { low: "x.....x...x.x...", ride: "x...x...x.x.x.x." },
  chase: { low: "x..x..x.x..x..x.", tom: "..x..x....x..x..", ride: "x.x.x.x.x.x.x.x." },
  chaseTurn: { low: "x..x..x.x.x.x.x.", tom: "..x..x..x.x.xxxx", crash: "x..............." },
  storm: { kick: "x..x..x.x..x..x.", snare: "....x.......x...", ride: "x.x.x.x.x.x.x.x." },
  stormTurn: { kick: "x..x..x.x..x..x.", snare: "x..x..x.x.x.xxxx", crash: "x..............." },
  knock: { clave: "x..x........x...", low: "x..............." },
  knockTurn: { clave: "x..x..x.x.x.x.x.", low: "x.......x......." },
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

/** Snow on the moor. One window is lit. */
const waiting = piece({
  bpm: 72,
  gain: 1.21,
  reverb: 0.7,
  chords: ["Cm", "Ab", "Fm", "G7"],
  band: [
    ["strings", "X:16", 0.45],
    ["piano", "a:2 c d c b c d c", 0.6, 0.3],
  ],
  tunes: [["flute", 0.75, -0.1, 0, "g5:8 d#5", "c5:12 d#5:4", "g#5:8 f5:4 g5", "d5:16"]],
  beats: [[0.4, 0, "still", "stillTurn"]],
});
/** Down the cloister, with a candle that keeps going out. */
const main = piece({
  bpm: 104,
  gain: 1.09,
  chords: [
    "Cm",
    "Cm",
    "Ab",
    "Ab",
    "Fm",
    "Gm",
    "G7",
    "G7",
    "Cm",
    "Eb",
    "Bb",
    "Fm",
    "Ab",
    "Fm",
    "G7",
    "Cm",
  ],
  band: [
    ["strings", "1:4 5 1 5", 0.75, -0.2],
    ["piano", "a:2 b c d c b c b", 0.7, 0.3],
    ["strings", "X:16", 0.45, 0.2, 1],
    ["bass", "1:3 1:1 -:4 5:4 1", 0.8, 0, 2],
  ],
  tunes: [
    [
      "clarinet",
      0.85,
      0.1,
      0,
      "c5:6 d5:2 d#5:4 g5",
      "f5:6 d#5:2 d5:8",
      "c5:6 d#5:2 g#5:8",
      "g5:12 d#5:4",
      "f5:4 g#5 c6:8",
      "a#5:4 g5 d5:8",
      "b4:4 d5 f5 g#5",
      "g5:16",
      "d#5:6 f5:2 g5:4 c6",
      "a#5:8 g5",
      "d5:6 f5:2 a#5:8",
      "c6:4 g#5 f5:8",
      "g#5:6 g5:2 d#5:8",
      "f5:6 d#5:2 c5:8",
      "d5:4 f5 g5 b4",
      "c5:16",
    ],
    [
      "trumpet",
      0.5,
      -0.3,
      2,
      "g5:16",
      "c5:16",
      "d#5:16",
      "c5:16",
      "c5:16",
      "d5:16",
      "d5:16",
      "b4:16",
      "c5:16",
      "g5:16",
      "f5:16",
      "g#5:16",
      "d#5:16",
      "c5:16",
      "b4:16",
      "g4:16",
    ],
  ],
  beats: [
    [0.55, 0, "pulse", "pulseTurn"],
    [0.5, 2, "chase", "chaseTurn"],
  ],
});
/** The trial begins when the door shuts. */
const night = piece({
  bpm: 132,
  gain: 1.1,
  chords: ["Cm", "Cm", "Fm", "Fm", "Ab", "Fm", "G7", "G7"],
  band: [
    ["strings", "1:1 1 5 1 1 1 5 1 1 1 5 1 1 5 1 5", 0.95],
    ["piano", "X:2 -:2 X -:2 X -:2 X -:2", 0.7, 0.3],
  ],
  tunes: [
    [
      "flute",
      0.95,
      -0.1,
      0,
      "g5:3 d#5:1 c5:4 g5:8",
      "g#5:3 g5:1 d#5:4 c5:8",
      "c6:3 g#5:1 f5:4 c6:8",
      "a#5:4 g#5 f5:8",
      "d#5:4 g#5 c6:8",
      "c6:3 a#5:1 g#5:4 f5:8",
      "g5:4 b4 d5 f5",
      "g5:16",
    ],
    [
      "brass",
      0.7,
      0.2,
      1,
      "c4:16",
      "d#4:16",
      "f4:16",
      "c4:16",
      "d#4:16",
      "f4:16",
      "g4:16",
      "d4:16",
    ],
  ],
  beats: [[0.85, 0, "chase", "chaseTurn"]],
});
/** He does not raise his voice. */
const duel = piece({
  bpm: 92,
  gain: 1.59,
  chords: ["Cm", "Cm", "Fm", "G7", "Cm", "Ab", "Fm", "G7"],
  band: [
    ["organ", "X:16", 0.6, -0.1],
    ["strings", "1:2 -:2 1:1 1 -:2 5:2 -:2 1:1 1 -:2", 1],
  ],
  tunes: [
    [
      "brass",
      1.0,
      0.1,
      0,
      "c4:6 d#4:2 g4:8",
      "f#4:4 g4 d#4:8",
      "f4:6 g#4:2 c5:8",
      "b4:12 g4:4",
      "c5:6 d5:2 d#5:8",
      "c5:4 g#4 d#4:8",
      "f4:4 g#4 c5 d5",
      "b4:16",
    ],
  ],
  beats: [
    [0.9, 0, "pulse", "pulseTurn"],
    [0.6, 1, "storm", "stormTurn"],
  ],
});
/** The stairs turn, and the school turns with them. */
const floors = piece({
  bpm: 126,
  gain: 1.02,
  chords: ["Cm", "Bb", "Ab", "G7", "Cm", "Bb", "Ab", "G7"],
  band: [
    ["piano", "a:1 b c d c b a b c d c b a b c d", 0.8, 0.3],
    ["strings", "1:2 1 5 1 1 5 1 5", 0.9],
    ["strings", "X:16", 0.45, -0.2, 1],
  ],
  tunes: [
    [
      "trumpet",
      0.8,
      -0.1,
      0,
      "g5:4 d#5 c5:8",
      "f5:4 d5 a#4:8",
      "d#5:4 c5 g#4:8",
      "d5:4 b4 g4:8",
      "c6:6 a#5:2 g5:8",
      "a#5:6 g#5:2 f5:8",
      "g#5:4 g5 d#5 c5",
      "b4:8 d5",
    ],
  ],
  beats: [
    [0.85, 0, "chase", "chaseTurn"],
    [0.6, 1, "storm", "stormTurn"],
  ],
});
/** It is not supposed to be that colour. */
const brew = piece({
  bpm: 100,
  gain: 1.51,
  chords: ["Fm", "Fm", "C7", "C7", "Fm", "Ab", "C7", "Fm"],
  band: [
    ["bass", "1:3 -:1 5:2 -:2 1:3 -:1 5:2 -:2", 0.95],
    ["marimba", "a:2 c b c d c b c", 0.8, 0.3],
    ["strings", "X:16", 0.4, -0.2, 1],
  ],
  tunes: [
    [
      "clarinet",
      1.0,
      -0.1,
      0,
      "c5:3 g#4:1 f4:4 c5:8",
      "c#5:4 c5 g#4:8",
      "e5:3 c5:1 g4:4 a#4:8",
      "c5:4 a#4 g4:8",
      "f5:3 c5:1 g#4:4 f5:8",
      "d#5:4 c5 g#4:8",
      "a#4:4 g4 e4 g4",
      "f4:16",
    ],
  ],
  beats: [[0.85, 0, "pulse", "pulseTurn"]],
});
/** Twelve strokes, and then one more. */
const midnight = piece({
  bpm: 144,
  gain: 1.22,
  chords: ["Cm", "Fm", "G7", "Cm", "Ab", "Fm", "G7", "G7"],
  band: [
    ["strings", "1:2 1:1 1 5:2 1 1:2 1:1 1 5:2 5", 1],
    ["organ", "X:16", 0.5, -0.2],
    ["bell", "-:12 c5:4", 0.4, 0.3],
  ],
  tunes: [
    [
      "brass",
      1.05,
      0.05,
      0,
      "g4:4 c5 d#5:8",
      "f5:4 d#5 c5:8",
      "d5:4 f5 g5:8",
      "d#5:4 d5 c5:8",
      "g#5:6 g5:2 d#5:8",
      "f5:4 g#5 c6:8",
      "b5:4 g5 f5 d5",
      "g5:16",
    ],
  ],
  beats: [[0.95, 0, "storm", "stormTurn"]],
});
/** Up on the roof, with the wind against you. */
const cup = piece({
  bpm: 150,
  gain: 1.25,
  chords: ["Eb", "Bb", "Cm", "Ab", "Eb", "Bb", "Ab", "Bb"],
  band: [
    ["strings", "1:1 1 1 5 1 1 1 5 1 1 1 5 1 1 5 5", 0.9],
    ["piano", "a:1 b c d a b c d a b c d a b c d", 0.55, 0.35],
  ],
  tunes: [
    [
      "trumpet",
      1.0,
      -0.05,
      0,
      "a#4:3 d#5:1 g5:4 a#5:8",
      "f5:3 d5:1 f5:4 a#5:8",
      "g5:3 d#5:1 c5:4 g5:8",
      "g#5:4 g5 d#5:8",
      "a#5:3 g5:1 a#5:4 d#6:8",
      "d6:4 a#5 f5:8",
      "c6:4 g#5 d#5 g#5",
      "a#5:16",
    ],
  ],
  beats: [[0.95, 0, "storm", "stormTurn"]],
});
/** Something in there is counting too. */
const room13 = piece({
  bpm: 76,
  gain: 3.01,
  reverb: 0.7,
  chords: ["Cm", "Cm", "Fm", "G7"],
  band: [
    ["strings", "1:16", 0.8],
    ["piano", "-:12 a:2 b", 0.5, 0.3],
  ],
  tunes: [["theremin", 0.5, 0.1, 0, "c5:12 b4:4", "c5:16", "g#4:12 g4:4", "f#4:8 g4"]],
  beats: [[0.95, 0, "knock", "knockTurn"]],
});
/** All four towers, all the bells, and nobody asleep. */
const reckoning = piece({
  bpm: 148,
  gain: 0.89,
  chords: [
    "Cm",
    "Ab",
    "Eb",
    "Bb",
    "Fm",
    "Cm",
    "G7",
    "G7",
    "Cm",
    "Ab",
    "Fm",
    "Bb",
    "Eb",
    "Ab",
    "G7",
    "Cm",
  ],
  band: [
    ["strings", "1:2 1:1 1 5:2 1 1:2 1:1 1 5:2 5", 1],
    ["organ", "X:16", 0.55, -0.15],
    ["piano", "a:1 b c d c b a b c d c b a b c b", 0.5, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0.05,
      0,
      "c5:8 g5",
      "d#5:6 d5:2 c5:8",
      "a#4:4 d#5 g5:8",
      "f5:12 d5:4",
      "g#5:6 g5:2 f5:8",
      "g5:6 d#5:2 c5:8",
      "d5:4 g5 b5 g5",
      "g5:16",
      "g5:8 c6",
      "c6:6 a#5:2 g#5:8",
      "c6:4 g#5 f5:8",
      "a#5:6 g#5:2 f5:8",
      "g5:4 a#5 d#6 a#5",
      "c6:6 a#5:2 g#5:8",
      "b5:4 g5 f5 d5",
      "c5:16",
    ],
    [
      "trumpet",
      0.6,
      -0.3,
      1,
      "d#5:16",
      "c5:16",
      "g5:16",
      "d5:16",
      "c5:16",
      "d#5:16",
      "b4:16",
      "d5:16",
      "d#5:16",
      "d#5:16",
      "f5:16",
      "d5:16",
      "d#5:16",
      "d#5:16",
      "d5:16",
      "g5:16",
    ],
  ],
  beats: [
    [0.95, 0, "storm", "stormTurn"],
    [0.6, 1, "chase", "chaseTurn"],
  ],
});
const bonus: Song = {
  bpm: 96,
  loop: false,
  gain: 3.51,
  patterns: { end: { low: "x.......x......." } },
  tracks: [
    { instrument: "strings", bars: ["c4+d#4+g4:4 d4+f4+g#4 d#4+g4+c5:8"] },
    { instrument: "bell", gain: 0.6, bars: ["-:8 c6:8"] },
  ],
  drums: [{ bars: ["end"], gain: 0.8 }],
};
/** The last candle. */
const over: Song = {
  bpm: 60,
  loop: false,
  reverb: 0.7,
  gain: 1.43,
  tracks: [
    { instrument: "flute", bars: ["g5:6 d#5:2 c5:8", "d5:6 b4:2 g4:8", "c5:16"] },
    { instrument: "strings", gain: 0.8, bars: ["c3+g3+d#4:16", "g2+d3+b3:16", "c3+g3+d#4:16"] },
  ],
};
const short = (bpm: number, gain: number, ...tracks: Track[]): Song => ({
  bpm,
  loop: false,
  gain,
  tracks,
});
export const audio: TableAudio = {
  music: {
    waiting,
    main,
    night,
    duel,
    floors,
    brew,
    midnight,
    cup,
    room13,
    reckoning,
    bonus,
    over,
  },
  // C, D sharp, F, G and A sharp fit over nearly every chord here.
  sounds: {
    shot: short(200, 2.22, { instrument: "flute", bars: ["d#5:1 g5 a#5:2 -:12"] }),
    combo: short(
      200,
      2.0,
      { instrument: "flute", bars: ["c5:1 d#5 f5 g5 a#5 c6:2 -:9"] },
      { instrument: "bell", bars: ["-:4 c6:12"], gain: 0.4 },
    ),
    award: short(
      170,
      1.6,
      { instrument: "flute", bars: ["c5:1 d#5 f5 g5 a#5:2 c6:10"] },
      { instrument: "piano", bars: ["-:4 d#5+f5+g5:10 -:2"] },
    ),
    lock: short(
      150,
      3.13,
      { instrument: "strings", bars: ["c3:2 g3:14"] },
      { instrument: "piano", bars: ["-:4 c5+d#5:2 d#5+f5:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      1.17,
      { instrument: "piano", bars: ["d#5+f5+g5:1 -:1 d#5+f5+g5:1 -:1 f5+g5+a#5:6 -:6"], gain: 1.2 },
      { instrument: "flute", bars: ["-:4 g5:1 a#5 g5 a#5 c6:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      1.89,
      { instrument: "brass", bars: ["d#5:2 d#5:1 d#5 f5:2 g5:6 -:4"], gain: 0.9 },
      { instrument: "piano", bars: ["-:6 d#5+f5+g5+a#5:8 -:2"], gain: 1.2 },
      { instrument: "flute", bars: ["-:6 f5:1 g5 a#5 g5 c6 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      1.99,
      { instrument: "flute", bars: ["c5:1 d#5 f5 g5 d#5 f5 g5 a#5 f5 g5 a#5 c6 c6:4"] },
      { instrument: "piano", bars: ["-:12 d#5+f5+g5:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      0.99,
      { instrument: "piano", bars: ["c4+f#4+b4:3 -:1 c4+f#4+b4:3 -:1 c4+f#4+b4:8"], gain: 1.3 },
      { instrument: "strings", bars: ["g3:4 g3 c3:8"], gain: 0.8 },
    ),
    start: short(
      150,
      0.87,
      { instrument: "piano", bars: ["d#5:2 d#5:1 f5 g5:4 f5:2 g5 a#5:4"], gain: 1.3 },
      { instrument: "strings", bars: ["c3:4 g3 c3:8"], gain: 0.7 },
    ),
    save: short(170, 1.95, { instrument: "flute", bars: ["c6:1 a#5 g5 a#5 c6:12"] }),
    drain: short(
      110,
      6.63,
      { instrument: "strings", bars: ["a#5:2 g5 f5 d#5 c5:8"], gain: 1.1 },
      { instrument: "strings", bars: ["-:8 g3:2 c3:6"], gain: 0.8 },
    ),
  },
};
