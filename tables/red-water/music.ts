import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * A film orchestra from the seventies, a small one: low strings, horn, piano, flute and a drum far away.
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
  swell: { ride: "x.......x......." },
  swellTurn: { ride: "x.......x...x.x." },
  watch: { low: "x.....x.........", clave: "......x.......x." },
  watchTurn: { low: "x.....x...x.....", clave: "......x...x...x." },
  chase: { low: "x..x..x.x..x..x.", tom: "....x.......x..x", ride: "x.x.x.x.x.x.x.x." },
  chaseTurn: { low: "x..x..x.x.x.x.x.", tom: "....x...x.x.xxxx", ride: "x.x.x.x.x......." },
  attack: { kick: "x...x..xx...x...", snare: "....x.......x.xx", hat: "x.x.x.x.x.x.x.x." },
  attackTurn: { kick: "x...x..xx...x...", snare: "....x..xx.x.xxxx", crash: "x..............." },
  parade: { kick: "x.......x.......", snare: "x..xx.x.x..xx.xx" },
  paradeTurn: { kick: "x.......x...x...", snare: "x..xx.x.xxxxxxxx" },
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

/** Early morning. One light out at sea. */
const waiting = piece({
  bpm: 66,
  gain: 1.23,
  reverb: 0.6,
  chords: ["Dm", "Bb", "Gm", "A7"],
  band: [
    ["strings", "X:16", 0.6],
    ["piano", "a:2 c d c b c d c", 0.55, 0.3],
  ],
  tunes: [["flute", 0.75, -0.1, 0, "a5:12 f5:4", "d5:12 f5:4", "g5:8 a#5:4 a5", "c#5:16"]],
  beats: [[0.4, 0, "swell", "swellTurn"]],
});
/** The town pretends that nothing has happened. */
const main = piece({
  bpm: 96,
  gain: 0.99,
  chords: [
    "Dm",
    "Dm",
    "Gm",
    "Gm",
    "Bb",
    "F",
    "Gm",
    "A7",
    "Dm",
    "Dm",
    "Gm",
    "C",
    "Bb",
    "F",
    "A7",
    "Dm",
  ],
  band: [
    ["bass", "1:3 1:1 -:2 5:2 1:3 1:1 -:2 5:2", 0.95],
    ["muted", "-:4 X:1 -:3 -:4 X:1 -:3", 0.75, -0.3],
    ["strings", "X:16", 0.42, 0.2, 1],
    ["piano", "a:2 b c d c b a b", 0.42, 0.3, 1],
  ],
  tunes: [
    [
      "clarinet",
      0.95,
      0.1,
      0,
      "a4:6 d5:2 f5:4 e5",
      "d5:12 a4:4",
      "a#4:6 d5:2 g5:4 f5",
      "d5:16",
      "f5:6 d5:2 a#4:4 d5",
      "c5:12 a4:4",
      "a#4:6 a4:2 g4:4 d5",
      "c#5:16",
      "f5:6 e5:2 d5:4 a5",
      "f5:12 d5:4",
      "g5:6 f5:2 d5:4 a#4",
      "e5:16",
      "d5:6 f5:2 a#5:4 f5",
      "a5:8 f5:4 c5",
      "e5:6 d5:2 c#5:4 e5",
      "d5:16",
    ],
    [
      "brass",
      0.7,
      -0.2,
      2,
      "d4:16",
      "f4:16",
      "g4:16",
      "d4:16",
      "d4:16",
      "c4:16",
      "g4:16",
      "e4:16",
      "d4:16",
      "a4:16",
      "a#4:16",
      "g4:16",
      "f4:16",
      "f4:16",
      "e4:16",
      "d4:16",
    ],
  ],
  beats: [
    [0.55, 0, "watch", "watchTurn"],
    [0.45, 1, "swell", "swellTurn"],
    [0.55, 2, "chase", "chaseTurn"],
  ],
});
/** Somebody screams, and everybody runs the wrong way. */
const attack = piece({
  bpm: 138,
  gain: 1.41,
  chords: ["Dm", "Dm", "Bb", "Bb", "Gm", "Gm", "A7", "A7"],
  band: [
    ["strings", "1:2 1 5 1 1 5 1 5", 1],
    ["strings", "X:2 -:2 X -:2 X -:2 X -:2", 0.7, -0.3],
    ["piano", "d:1 -:1 c -:1 d -:1 c -:1 b -:1 c -:1 d -:1 c -:1", 0.5, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.05,
      0.1,
      0,
      "d5:4 f5 -:4 e5",
      "d5:12 a4:4",
      "a#4:4 d5 -:4 f5",
      "a#4:16",
      "g4:4 a#4 d5 g5",
      "f5:12 d5:4",
      "e5:4 g5 -:4 a5",
      "c#5:16",
    ],
  ],
  beats: [[0.85, 0, "attack", "attackTurn"]],
});
/** The line runs out, and out, and out. */
const hunt = piece({
  bpm: 124,
  gain: 1.24,
  chords: ["Gm", "Eb", "Cm", "D7", "Gm", "Bb", "Cm", "D7"],
  band: [
    ["bass", "1:2 1 5 1 1 5 1 5", 0.95],
    ["muted", "a:2 b c b d c b c", 0.8, -0.3],
    ["strings", "X:16", 0.45, 0.25, 1],
  ],
  tunes: [
    [
      "fiddle",
      1.0,
      0.1,
      0,
      "g5:4 d5:2 g5 a#5:4 g5",
      "g5:4 d#5:2 g5 a#5:8",
      "c6:4 g5:2 d#5 c5:4 d#5",
      "d5:8 f#5",
      "a#5:4 a5:2 g5 d5:4 g5",
      "f5:4 d5:2 f5 a#5:8",
      "g5:4 d#5:2 c5 g4:4 c5",
      "d5:4 c5 a4 f#4",
    ],
  ],
  beats: [[0.7, 0, "chase", "chaseTurn"]],
});
/** Nobody moves. The water is flat. */
const bait = piece({
  bpm: 74,
  gain: 2.96,
  reverb: 0.6,
  chords: ["Dm", "Dm", "Gm", "A7"],
  band: [
    ["bass", "1:2 -:6 1:2 -:2 5:2 -:2", 1],
    ["strings", "-:8 X:8", 0.5, 0.2],
  ],
  tunes: [
    [
      "piano",
      0.8,
      -0.1,
      0,
      "a4:2 -:6 f4:2 -:6",
      "d4:2 -:14",
      "a#4:2 -:6 g4:2 -:6",
      "e4:2 -:6 c#5:2 -:6",
    ],
  ],
  beats: [[0.6, 0, "watch", "watchTurn"]],
});
/** It has come back, and it knows the boat. */
const fin = piece({
  bpm: 152,
  gain: 1.01,
  chords: ["Dm", "Dm", "F", "F", "Gm", "Gm", "A7", "A7"],
  band: [
    ["strings", "1:1 1 1 -:1 1 1 1 -:1 1 1 5 -:1 1 1 5 -:1", 1],
    ["organ", "X:16", 0.45, -0.2],
    ["strings", "d:2 c b c d c b c", 0.5, 0.3, 1],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0.05,
      0,
      "d5:3 a4:1 d5:4 f5:8",
      "e5:3 d5:1 c5:4 a4:8",
      "f5:3 c5:1 f5:4 a5:8",
      "g5:3 f5:1 e5:4 c5:8",
      "a#5:3 g5:1 d5:4 g5:8",
      "f5:3 d5:1 a#4:4 d5:8",
      "c#5:3 e5:1 g5:4 a5:8",
      "a5:4 g5 e5 c#5",
    ],
  ],
  beats: [
    [0.95, 0, "attack", "attackTurn"],
    [0.55, 1, "chase", "chaseTurn"],
  ],
});
/** Down in the dark with one lamp. */
const dive = piece({
  bpm: 88,
  gain: 1.66,
  reverb: 0.55,
  chords: ["Gm", "Eb", "Gm", "D7"],
  band: [
    ["synth", "1:8 5:8", 0.75],
    ["strings", "X:16", 0.55, -0.2],
    ["piano", "d:4 -:4 c -:4", 0.5, 0.4],
  ],
  tunes: [["theremin", 0.7, 0.1, 0, "d5:12 g5:4", "a#5:8 g5", "d5:12 c5:4", "a4:8 f#4"]],
  beats: [
    [0.6, 0, "watch", "watchTurn"],
    [0.5, 1, "chase", "chaseTurn"],
  ],
});
/** Regatta day. The mayor has ordered good weather. */
const season = piece({
  bpm: 116,
  gain: 1.36,
  chords: ["F", "F", "Bb", "F", "Gm", "C7", "F", "C7"],
  band: [
    ["bass", "1:4 5 1 5", 0.95],
    ["accordion", "-:4 X:2 -:6 X:2 -:2", 0.8, -0.25],
  ],
  tunes: [
    [
      "brass",
      0.9,
      0.1,
      0,
      "c5:3 c5:1 f5:4 a5:4 f5",
      "c6:8 a5",
      "d5:3 d5:1 f5:4 a#5:4 f5",
      "a5:12 f5:4",
      "g5:3 a5:1 a#5:4 d6:4 a#5",
      "g5:8 e5",
      "f5:3 g5:1 a5:4 c6 a5",
      "g5:8 c5",
    ],
    [
      "flute",
      0.6,
      -0.2,
      1,
      "a5:2 c6 a5 f5 a5 c6 f6:4",
      "a5:2 c6 a5 f5 c6:8",
      "f5:2 a#5 d6 a#5 f5 a#5 d6:4",
      "c6:2 a5 f5 a5 c6:8",
      "a#5:2 d6 g5 a#5 d6:8",
      "e5:2 g5 c6 g5 e5:8",
      "a5:2 c6 a5 f5 a5 c6 f6:4",
      "e6:2 d6 c6 a#5 g5:8",
    ],
  ],
  beats: [[0.8, 0, "parade", "paradeTurn"]],
});
/** One boat, one harpoon, and no radio. */
const last = piece({
  bpm: 146,
  gain: 1.0,
  chords: ["Dm", "Bb", "F", "A7", "Dm", "Gm", "A7", "Dm"],
  band: [
    ["strings", "1:2 1:1 1 5:2 1 1:2 1:1 1 5:2 5", 1],
    ["organ", "X:16", 0.55, -0.15],
    ["piano", "a:1 b c d c b a b c d c b a b c b", 0.42, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.05,
      0.05,
      0,
      "d5:8 a5",
      "a#5:6 a5:2 f5:8",
      "c6:8 a5:4 f5",
      "e5:12 c#5:4",
      "f5:6 e5:2 d5:4 a5",
      "a#5:8 g5:4 d5",
      "c#5:4 e5 a5 g5",
      "f5:4 e5 d5:8",
    ],
    [
      "strings",
      0.7,
      -0.15,
      1,
      "f5:16",
      "f5:16",
      "a5:16",
      "g5:16",
      "a5:16",
      "d6:16",
      "c#6:16",
      "a5:16",
    ],
  ],
  beats: [
    [0.95, 0, "attack", "attackTurn"],
    [0.6, 1, "chase", "chaseTurn"],
  ],
});
const bonus: Song = {
  bpm: 100,
  loop: false,
  gain: 1.56,
  patterns: { end: { low: "x.......x.......", crash: "........x......." } },
  tracks: [
    { instrument: "brass", bars: ["d4+f4+a4:4 g4+a#4 a4+d5:8"] },
    { instrument: "bass", bars: ["d2:4 g1 d2:8"] },
  ],
  drums: [{ bars: ["end"], gain: 0.8 }],
};
/** The sea is empty again. */
const over: Song = {
  bpm: 60,
  loop: false,
  reverb: 0.6,
  gain: 1.21,
  tracks: [
    { instrument: "flute", bars: ["a5:6 f5:2 d5:8", "g5:6 f5:2 d5:8", "d5:16"] },
    { instrument: "strings", gain: 0.8, bars: ["d3+a3+f4:16", "g3+a#3+d4:16", "d3+a3+f4:16"] },
  ],
};
const short = (bpm: number, gain: number, ...tracks: Track[]): Song => ({
  bpm,
  loop: false,
  gain,
  tracks,
});
export const audio: TableAudio = {
  music: { waiting, main, attack, hunt, bait, fin, dive, season, last, bonus, over },
  // D, F, G, A and C fit over nearly every chord here.
  sounds: {
    shot: short(200, 10.87, { instrument: "strings", bars: ["f5:1 a5 c6:2 -:12"] }),
    combo: short(
      200,
      5.57,
      { instrument: "strings", bars: ["d5:1 f5 g5 a5 c6 d6:2 -:9"] },
      { instrument: "bell", bars: ["-:4 d6:12"], gain: 0.4 },
    ),
    award: short(
      170,
      3.59,
      { instrument: "strings", bars: ["d5:1 f5 g5 a5 c6:2 d6:10"] },
      { instrument: "brass", bars: ["-:4 f5+g5+a5:10 -:2"] },
    ),
    lock: short(
      150,
      1.13,
      { instrument: "piano", bars: ["d2:2 a2:14"] },
      { instrument: "brass", bars: ["-:4 d5+f5:2 f5+g5:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      2.21,
      { instrument: "brass", bars: ["f5+g5+a5:1 -:1 f5+g5+a5:1 -:1 g5+a5+c6:6 -:6"], gain: 1.2 },
      { instrument: "strings", bars: ["-:4 a5:1 c6 a5 c6 d6:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      2.12,
      { instrument: "brass", bars: ["f5:2 f5:1 f5 g5:2 a5:6 -:4"], gain: 0.9 },
      { instrument: "brass", bars: ["-:6 f5+g5+a5+c6:8 -:2"], gain: 1.2 },
      { instrument: "strings", bars: ["-:6 g5:1 a5 c6 a5 d6 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      2.86,
      { instrument: "strings", bars: ["d5:1 f5 g5 a5 f5 g5 a5 c6 g5 a5 c6 d6 d6:4"] },
      { instrument: "brass", bars: ["-:12 f5+g5+a5:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      0.94,
      { instrument: "brass", bars: ["c#5+d5+g#5:3 -:1 c#5+d5+g#5:3 -:1 c#5+d5+g#5:8"], gain: 1.3 },
      { instrument: "piano", bars: ["a2:4 a2 d2:8"], gain: 0.8 },
    ),
    start: short(
      150,
      1.14,
      { instrument: "brass", bars: ["f5:2 f5:1 g5 a5:4 g5:2 a5 c6:4"], gain: 1.3 },
      { instrument: "piano", bars: ["d2:4 a2 d2:8"], gain: 0.7 },
    ),
    save: short(170, 9.61, { instrument: "strings", bars: ["d6:1 c6 a5 c6 d6:12"] }),
    drain: short(
      110,
      1.54,
      { instrument: "brass", bars: ["c6:2 a5 g5 f5 d5:8"], gain: 1.1 },
      { instrument: "piano", bars: ["-:8 a2:2 d2:6"], gain: 0.8 },
    ),
  },
};
