import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * The café band of the burrow: accordion, muted guitar, double bass, a whistler and a washboard.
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
  wash: { brush: "x.o.x.o.x.o.x.o.", clave: "....x.......x..." },
  washTurn: { brush: "x.o.x.o.x.oxx.xx", clave: "....x.....x.x.x." },
  polka: { kick: "x.......x.......", snare: "....x.......x...", brush: "x.o.x.o.x.o.x.o." },
  polkaTurn: { kick: "x.......x...x...", snare: "....x..x.x..xxxx", brush: "x.o.x.o.x.o....." },
  shuffle: { kick: "x.......x.x.....", snare: "....x.......x...", ride: "x...x.x.x...x.x." },
  shuffleTurn: { kick: "x.......x.x...x.", snare: "....x..x.x..xxxx", ride: "x...x.x.x......." },
  stomp: { kick: "x...x...x...x...", snare: "....x..o....x..o", tom: "x.....x...x....." },
  stompTurn: { kick: "x...x...x...x...", snare: "....x..ox.x.xxxx", tom: "x.....x...x.x..." },
  gallop: { kick: "x...x...x...x...", snare: "..xx..xx..xx..xx", hat: "x...x...x...x..." },
  gallopTurn: { kick: "x...x...x...x...", snare: "..xx..xx..xxxxxx", crash: "............x..." },
  drip: { clave: "x......o....x..." },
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

/** Rabbits below ground, waiting for somebody to go first. */
const waiting = piece({
  bpm: 92,
  gain: 1.7,
  swing: 0.62,
  reverb: 0.6,
  chords: ["G", "Em", "C", "D7"],
  band: [
    ["upright", "1:8 5", 0.6],
    ["muted", "a:2 b c b d c b a", 0.7, -0.2],
  ],
  tunes: [
    ["flute", 0.6, 0.25, 0, "b4:4 d5 g5:8", "e5:6 d5:2 b4:8", "c5:4 e5 g5:8", "f#5:4 a5 d5:8"],
  ],
  beats: [[0.4, 0, "drip", "drip"]],
});
/** A walk round the garden, with paws in the pockets. */
const main = piece({
  bpm: 132,
  gain: 1.31,
  swing: 0.6,
  chords: ["G", "G", "C", "G", "Em", "A7", "D7", "D7", "G", "G7", "C", "Cm", "G", "D7", "G", "D7"],
  band: [
    ["upright", "1:4 -:4 5:4 -:4", 0.9],
    ["muted", "-:4 X:3 -:1 -:4 X:3 -:1", 0.8, -0.3],
    ["accordion", "X:14 -:2", 0.6, 0.3, 1],
  ],
  tunes: [
    [
      "accordion",
      1.15,
      0.1,
      0,
      "d5:2 b4 d5 g5:4 -:2 d5:4",
      "b5:2 g5 d5 b4 d5:6 -:2",
      "e5:2 c5 e5 g5:4 -:2 e5:4",
      "d5:2 b4 g4 b4 d5:6 -:2",
      "g5:2 e5 b4 e5 g5:4 b5",
      "a5:2 e5 c#5 e5 g5:6 -:2",
      "f#5:2 a5 f#5 d5 c5:4 a4",
      "d5:4 e5:2 f#5 a5:6 -:2",
      "b5:2 d5 g5 b5:4 -:2 g5:4",
      "f5:2 d5 b4 d5 f5:6 -:2",
      "e5:2 g5 c6 g5 e5:4 c5",
      "d#5:2 g5 c6 g5 d#5:6 -:2",
      "d5:2 g5 b5 g5 d5:4 b4",
      "c5:2 d5 f#5 a5 f#5 d5 c5 a4",
      "g4:2 b4 d5 b4 g5:6 -:2",
      "d5:4 c5 a4 f#4",
    ],
    [
      "flute",
      0.75,
      -0.25,
      2,
      "-:16",
      "g5:4 b5 d6:8",
      "c6:12 g5:4",
      "b5:16",
      "-:16",
      "a5:4 c#6 e6:8",
      "d6:12 c6:4",
      "a5:16",
      "-:16",
      "d6:4 b5 g5:8",
      "e6:12 c6:4",
      "d#6:16",
      "d6:12 b5:4",
      "a5:12 f#5:4",
      "g5:16",
      "f#5:8 a5",
    ],
  ],
  beats: [
    [0.7, 0, "wash", "washTurn"],
    [0.5, 1, "shuffle", "shuffleTurn"],
  ],
});
/** The shopkeeper hums while you count your corks. */
const shop = piece({
  bpm: 104,
  gain: 1.68,
  swing: 0.64,
  chords: ["C", "A7", "Dm", "G7", "C", "A7", "D7", "G7"],
  band: [
    ["upright", "1:4 5 1 5", 0.8],
    ["muted", "-:4 X:4 -:4 X:4", 0.8, -0.25],
  ],
  tunes: [
    [
      "accordion",
      1.1,
      0.2,
      0,
      "e5:3 c5:1 g4:4 c5 e5",
      "c#5:3 a4:1 e5:8 -:4",
      "f5:3 d5:1 a4:4 d5 f5",
      "d5:3 b4:1 g5:8 -:4",
      "g5:3 e5:1 c5:4 e5 g5",
      "e5:3 c#5:1 a5:8 -:4",
      "f#5:4 d5 a4 c5",
      "b4:4 d5 g4:8",
    ],
  ],
  beats: [[0.6, 0, "wash", "washTurn"]],
});
/** A quest: pack your lunch and hurry. */
const quest = piece({
  bpm: 150,
  gain: 1.2,
  chords: ["Em", "Em", "Am", "Em", "C", "G", "Am", "D7"],
  band: [
    ["upright", "1:4 5 1 5", 0.9],
    ["muted", "a:2 c b c a c b c", 0.75, -0.3],
    ["accordion", "X:2 -:4 X:2 -:8", 0.7, 0.3, 1],
  ],
  tunes: [
    [
      "accordion",
      1.15,
      0.1,
      0,
      "e5:4 b4:2 e5 g5:4 e5",
      "g5:2 e5 b4 e5 b4:8",
      "c5:4 a4:2 c5 e5:4 c5",
      "b4:2 e5 g5 e5 b4:8",
      "e5:4 g5:2 e5 c5:4 e5",
      "d5:2 g5 b5 g5 d5:8",
      "c5:2 e5 a5 e5 c5:4 a4",
      "d5:4 f#5 a5:8",
    ],
  ],
  beats: [
    [0.75, 0, "polka", "polkaTurn"],
    [0.45, 1, "gallop", "gallopTurn"],
  ],
});
/** Small jobs, done on tiptoe. */
const side = piece({
  bpm: 126,
  gain: 1.8,
  swing: 0.6,
  chords: ["Am", "E7", "Am", "D7", "Dm", "Am", "E7", "Am"],
  band: [
    ["upright", "1:2 -:6 5:2 -:6", 0.9],
    ["muted", "-:4 b:2 c d:4 c:2 b", 0.7, -0.25],
  ],
  tunes: [
    [
      "flute",
      0.95,
      0.2,
      0,
      "a5:2 -:2 e5 -:2 c5 e5 a5:4",
      "g#5:2 -:2 e5 -:2 d5:4 b4",
      "c5:2 -:2 e5 -:2 a5 c6 a5:4",
      "f#5:2 -:2 a5 -:2 c6:8",
      "a5:2 f5 d5 f5 a5:4 d6",
      "c6:2 a5 e5 a5 c6:8",
      "b5:2 g#5 e5 g#5 d6:4 b5",
      "a5:4 e5 a4:8",
    ],
  ],
  beats: [[0.7, 0, "wash", "washTurn"]],
});
/** The station for rabbits, a little out of tune. */
const radio = piece({
  bpm: 118,
  gain: 1.64,
  swing: 0.64,
  chords: ["C", "Am", "F", "G7", "C", "Am", "Dm", "G7"],
  band: [
    ["upright", "1:4 a c:4 5", 0.7],
    ["accordion", "X:8 X", 0.45, -0.3],
    ["bell", "-:4 c:2 d -:8", 0.5, 0.4, 2],
  ],
  tunes: [
    [
      "muted",
      1.25,
      0.1,
      0,
      "e5:4 g5:2 e5 c5:8",
      "e5:4 a5:2 e5 c5:8",
      "f5:4 a5:2 c6 a5:4 f5",
      "d5:4 b4:2 d5 g5:8",
      "g5:4 e5:2 g5 c6:8",
      "a5:4 e5:2 c5 a4:8",
      "d5:2 f5 a5 f5 d5:4 a4",
      "b4:4 d5 g4:8",
    ],
    [
      "flute",
      0.6,
      0.3,
      1,
      "g5:16",
      "a5:16",
      "c6:12 a5:4",
      "b5:16",
      "c6:16",
      "e5:16",
      "f5:12 a5:4",
      "g5:16",
    ],
  ],
  beats: [[0.55, 0, "shuffle", "shuffleTurn"]],
});
/** Clever hares with clipboards, somewhere below the floor. */
const shelter = piece({
  bpm: 112,
  gain: 1.38,
  reverb: 0.55,
  chords: ["Cm", "Ab", "Fm", "G7", "Cm", "Eb", "Ab", "G7"],
  band: [
    ["upright", "1:2 -:6 1:2 -:2 5:4", 0.95],
    ["bell", "d:2 -:6 c:2 -:6", 0.6, 0.35],
    ["organ", "X:16", 0.55, -0.2],
  ],
  tunes: [
    [
      "muted",
      1.1,
      0.1,
      0,
      "c5:2 -:2 d#5 -:2 g5:4 d#5",
      "c5:2 -:2 d#5 -:2 g#5:8",
      "f5:2 -:2 c5 -:2 g#4:4 c5",
      "b4:2 -:2 d5 -:2 g5:8",
      "g5:2 -:2 d#5 -:2 c5:4 d#5",
      "a#4:2 -:2 d#5 -:2 g5:8",
      "g#5:2 -:2 d#5 -:2 c5:4 g#4",
      "g4:4 b4 d5:8",
    ],
  ],
  beats: [[0.7, 0, "stomp", "stompTurn"]],
});
/** Everybody out! A march for two hundred pairs of feet. */
const out = piece({
  bpm: 160,
  gain: 1.04,
  chords: ["G", "C", "G", "D7", "Em", "C", "Am", "D7"],
  band: [
    ["upright", "1:4 5 1 5", 0.95],
    ["accordion", "-:4 X:4 -:4 X:4", 0.6, -0.3],
    ["muted", "a:2 b c d c b a b", 0.6, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      0.85,
      0.05,
      0,
      "d5:4 b4:2 d5 g5:8",
      "e5:4 c5:2 e5 g5:8",
      "b5:4 g5:2 d5 b4:4 d5",
      "a5:4 f#5:2 d5 a4:8",
      "g5:4 e5:2 g5 b5:8",
      "c6:4 g5:2 e5 c5:4 e5",
      "a5:2 c6 a5 e5 c5:4 e5",
      "f#5:4 a5 d5:8",
    ],
    [
      "flute",
      0.75,
      0.3,
      1,
      "g5:8 b5",
      "c6:16",
      "d6:8 b5",
      "a5:16",
      "b5:8 g5",
      "e6:16",
      "c6:8 a5",
      "d6:16",
    ],
  ],
  beats: [
    [0.85, 0, "polka", "polkaTurn"],
    [0.5, 1, "gallop", "gallopTurn"],
  ],
});
/** He is very large and very ticklish. */
const badger = piece({
  bpm: 138,
  gain: 0.88,
  chords: ["Dm", "Dm", "Gm", "Dm", "Bb", "Gm", "A7", "A7"],
  band: [
    ["bass", "1:4 1:2 5 1:4 5", 0.9],
    ["brass", "1:6 -:2 5:6 -:2", 0.5, -0.2],
    ["accordion", "X:2 -:2 X:2 -:2 X -:2 X:4", 0.8, 0.3, 1],
    ["organ", "X:16", 0.8, -0.1, 2],
  ],
  tunes: [
    [
      "accordion",
      1.2,
      0.1,
      0,
      "d5:6 f5:2 a5:8",
      "a5:2 f5 d5 f5 a4:8",
      "g5:6 a#5:2 d6:8",
      "a5:4 f5 d5:8",
      "f5:6 d5:2 a#4:8",
      "d5:4 g5 a#5:8",
      "c#5:2 e5 g5 e5 a5:8",
      "g5:2 e5 c#5 e5 a4:8",
    ],
  ],
  beats: [
    [0.9, 0, "stomp", "stompTurn"],
    [0.45, 2, "gallop", "gallopTurn"],
  ],
});
/** Lanterns in the apple trees, and more guests than chairs. */
const lawn = piece({
  bpm: 146,
  gain: 1.18,
  chords: ["C", "F", "G7", "C", "Am", "Dm", "G7", "C"],
  band: [
    ["upright", "1:4 5 1 5", 0.9],
    ["muted", "-:2 X:2 -:2 X:2 -:2 X:2 -:2 X:2", 0.75, -0.3],
    ["bell", "d:2 c b c d c b c", 0.5, 0.4, 1],
  ],
  tunes: [
    [
      "accordion",
      1.25,
      0.1,
      0,
      "g5:2 e5 c5 e5 g5:4 c6",
      "a5:2 f5 c5 f5 a5:8",
      "b5:2 g5 d5 g5 f5:4 d5",
      "e5:4 g5:2 e5 c5:8",
      "c5:2 e5 a5 c6 a5:4 e5",
      "f5:2 a5 d6 a5 f5:8",
      "d5:2 f5 g5 b5 g5:4 d5",
      "e5:4 g5 c5:8",
    ],
  ],
  beats: [
    [0.85, 0, "polka", "polkaTurn"],
    [0.45, 1, "shuffle", "shuffleTurn"],
  ],
});
/** The oldest burrow of all, and who has been waiting there. */
const four = piece({
  bpm: 154,
  gain: 0.82,
  chords: ["Am", "F", "C", "G", "Am", "Dm", "E7", "E7"],
  band: [
    ["bass", "1:2 1 1 1 5 5 5 5", 0.85],
    ["accordion", "X:6 -:2 X:6 -:2", 0.75, -0.25],
    ["bell", "d:2 c b c d c b c", 0.6, 0.4, 1],
  ],
  tunes: [
    [
      "brass",
      0.85,
      0.05,
      0,
      "a4:6 c5:2 e5:8",
      "a5:6 f5:2 c5:8",
      "g5:6 e5:2 c5:8",
      "d5:4 g5 b5:8",
      "c6:6 a5:2 e5:8",
      "f5:4 a5 d6:8",
      "b5:4 g#5 e5:8",
      "d5:4 b4 g#4:8",
    ],
    [
      "flute",
      0.85,
      0.3,
      1,
      "e5:16",
      "f5:16",
      "e5:16",
      "g5:16",
      "a5:16",
      "a5:16",
      "g#5:16",
      "b5:16",
    ],
  ],
  beats: [
    [0.85, 0, "gallop", "gallopTurn"],
    [0.5, 1, "stomp", "stompTurn"],
  ],
});
const bonus: Song = {
  bpm: 144,
  loop: false,
  gain: 1.89,
  patterns: { end: { clave: "x...x...x.x.x...", crash: "............x..." } },
  tracks: [
    { instrument: "accordion", bars: ["d5:2 b4 d5 g5 b5:4 g5"] },
    { instrument: "upright", bars: ["g1:4 d2 g1:8"] },
  ],
  drums: [{ bars: ["end"], gain: 0.7 }],
};
/** Back down the ladder, and mind the third step. */
const over: Song = {
  bpm: 84,
  loop: false,
  reverb: 0.55,
  gain: 1.68,
  tracks: [
    {
      instrument: "accordion",
      bars: ["g4+b4+d5:8 g4+c5+e5", "f#4+a4+d5:8 f#4+a4+c5", "g4+b4+d5:16"],
    },
    { instrument: "flute", gain: 0.6, pan: 0.25, bars: ["g5:8 e5", "d5:8 c5", "b4:16"] },
    { instrument: "upright", gain: 0.7, bars: ["g1:8 c2", "d2:16", "g1:16"] },
  ],
};
const short = (bpm: number, gain: number, ...tracks: Track[]): Song => ({
  bpm,
  loop: false,
  gain,
  tracks,
});
export const audio: TableAudio = {
  music: { waiting, main, shop, quest, side, radio, shelter, out, badger, lawn, four, bonus, over },
  // G, A, B, D and E fit over nearly every chord here.
  sounds: {
    shot: short(200, 2.61, { instrument: "muted", bars: ["b4:1 e5 g5:2 -:12"] }),
    combo: short(
      200,
      2.29,
      { instrument: "muted", bars: ["g4:1 b4 d5 e5 g5 b5:2 -:9"] },
      { instrument: "bell", bars: ["-:4 b5:12"], gain: 0.4 },
    ),
    award: short(
      170,
      2.16,
      { instrument: "muted", bars: ["g4:1 b4 d5 e5 g5:2 b5:10"] },
      { instrument: "accordion", bars: ["-:4 b4+d5+e5:10 -:2"] },
    ),
    lock: short(
      150,
      1.24,
      { instrument: "upright", bars: ["g1:2 d2:14"] },
      { instrument: "accordion", bars: ["-:4 g4+b4:2 b4+d5:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      1.9,
      {
        instrument: "accordion",
        bars: ["b4+d5+e5:1 -:1 b4+d5+e5:1 -:1 d5+e5+g5:6 -:6"],
        gain: 1.2,
      },
      { instrument: "muted", bars: ["-:4 e5:1 g5 e5 g5 b5:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      2.12,
      { instrument: "brass", bars: ["b4:2 b4:1 b4 d5:2 e5:6 -:4"], gain: 0.9 },
      { instrument: "accordion", bars: ["-:6 b4+d5+e5+g5:8 -:2"], gain: 1.2 },
      { instrument: "muted", bars: ["-:6 d5:1 e5 g5 e5 b5 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      2.39,
      { instrument: "muted", bars: ["g4:1 b4 d5 e5 b4 d5 e5 g5 d5 e5 g5 b5 b5:4"] },
      { instrument: "accordion", bars: ["-:12 b4+d5+e5:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      1.23,
      { instrument: "accordion", bars: ["g#4+b4+d5:3 -:1 g#4+b4+d5:3 -:1 g#4+b4+d5:8"], gain: 1.3 },
      { instrument: "upright", bars: ["d2:4 d2 g1:8"], gain: 0.8 },
    ),
    start: short(
      150,
      1.11,
      { instrument: "accordion", bars: ["b4:2 b4:1 d5 e5:4 d5:2 e5 g5:4"], gain: 1.3 },
      { instrument: "upright", bars: ["g1:4 d2 g1:8"], gain: 0.7 },
    ),
    save: short(170, 2.43, { instrument: "muted", bars: ["b5:1 g5 e5 g5 b5:12"] }),
    drain: short(
      110,
      1.57,
      { instrument: "flute", bars: ["g5:2 e5 d5 b4 g4:8"], gain: 1.1 },
      { instrument: "upright", bars: ["-:8 d2:2 g1:6"], gain: 0.8 },
    ),
  },
};
