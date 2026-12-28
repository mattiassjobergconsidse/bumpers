import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * The hotel orchestra that came along on the boat: marimba, flute, horns, double bass and bongos.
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
  bongo: { tom: "x.oox.xox.oox.xo", clave: "x..x..x...x.x..." },
  bongoTurn: { tom: "x.oox.xoxxooxxxx", clave: "x..x..x...x.x..." },
  mambo: { low: "x...x..xx...x..x", spoons: "x.xxx.xxx.xxx.xx", clave: "..x.x...x..x..x." },
  mamboTurn: { low: "x...x..xx.x.xxxx", spoons: "x.xxx.xxx.xxx...", clave: "..x.x...x..x..x." },
  town: { kick: "x.......x.x.....", snare: "....x.......x...", ride: "x...x.x.x...x.x." },
  townTurn: { kick: "x.......x.x...x.", snare: "....x..x.x..xxxx", ride: "x...x.x.x......." },
  express: { kick: "x...x...x...x...", brush: "x.xxx.xxx.xxx.xx", snare: "....x.......x..." },
  expressTurn: { kick: "x...x...x...x...", brush: "x.xxx.xxx.xxx.xx", snare: "....x...x.x.xxxx" },
  drums: { tom: "x..x..x.x..x..x.", low: "x.......x.......", crash: "x..............." },
  drumsTurn: { tom: "x..x..x.x.xxxxxx", low: "x.......x...x..." },
  night: { clave: "x......x....o...", spoons: "....o.......o..." },
  nightTurn: { clave: "x......x....o...", spoons: "....o.......o..." },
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

/** A warm night on deck. Somebody is snoring. */
const waiting = piece({
  bpm: 80,
  gain: 1.33,
  reverb: 0.6,
  chords: ["Am", "Dm", "G7", "C"],
  band: [
    ["upright", "1:6 5:2 1:8", 0.6],
    ["marimba", "a:4 b:2 c d:4 c:2 b", 0.7, -0.2],
  ],
  tunes: [["flute", 0.6, 0.25, 0, "e5:12 c5:4", "a5:8 f5", "d5:12 b4:4", "c5:16"]],
  beats: [[0.45, 0, "night", "nightTurn"]],
});
/** Up the coast by slow boat. */
const main = piece({
  bpm: 116,
  gain: 0.92,
  chords: [
    "Am",
    "Am",
    "Dm",
    "G7",
    "C",
    "F",
    "Dm",
    "E7",
    "Am",
    "Am",
    "F",
    "C",
    "Dm",
    "G7",
    "E7",
    "Am",
  ],
  band: [
    ["upright", "1:3 -:1 5:2 -:2 1:4 5", 0.95],
    ["marimba", "-:2 X:2 -:1 X:2 -:1 X:2 -:2 X:2 -:2", 0.55, -0.3],
    ["brass", "X:3 -:5 X:3 -:5", 0.35, 0.3, 1],
  ],
  tunes: [
    [
      "marimba",
      1.1,
      0.12,
      0,
      "a4:3 c5 e5:2 a5:4 e5",
      "c5:3 e5 a5:2 e5:8",
      "d5:3 f5 a5:2 d6:4 a5",
      "b5:3 g5 f5:2 d5:8",
      "e5:3 g5 c6:2 g5:4 e5",
      "f5:3 a5 c6:2 a5:8",
      "d5:3 a5 f5:2 d5:4 f5",
      "e5:3 g#5 b5:2 g#5:8",
      "a5:3 e5 c5:2 e5:4 a5",
      "c6:3 a5 e5:2 a5:8",
      "f5:3 a5 c6:2 f5:4 a5",
      "g5:3 e5 c5:2 g5:8",
      "a5:3 f5 d5:2 f5:4 a5",
      "g5:3 f5 d5:2 b4:8",
      "d5:3 e5 g#5:2 b5:4 e5",
      "a5:3 e5 c5:2 a4:8",
    ],
    [
      "flute",
      0.8,
      -0.2,
      2,
      "e5:16",
      "a5:12 c6:4",
      "a5:16",
      "b5:12 g5:4",
      "g5:16",
      "c6:12 a5:4",
      "f5:16",
      "e5:16",
      "a5:16",
      "e6:12 c6:4",
      "c6:16",
      "g5:16",
      "f5:12 a5:4",
      "b5:16",
      "g#5:16",
      "a5:16",
    ],
  ],
  beats: [
    [0.7, 0, "bongo", "bongoTurn"],
    [0.5, 1, "mambo", "mamboTurn"],
  ],
});
/** Action! Quiet, please, but quickly. */
const scene = piece({
  bpm: 138,
  gain: 1.01,
  chords: ["Dm", "Dm", "Am", "Am", "Bb", "F", "Gm", "A7"],
  band: [
    ["upright", "1:4 5 1 5", 0.9],
    ["marimba", "a:2 c b c a c b c", 0.7, -0.3],
    ["brass", "-:4 X:2 -:2 -:4 X:4", 0.4, 0.3, 1],
  ],
  tunes: [
    [
      "flute",
      1.05,
      0.15,
      0,
      "d5:2 f5 a5 f5 d6:4 a5",
      "f5:2 a5 d6 a5 f5:8",
      "e5:2 a5 c6 a5 e5:4 c5",
      "a5:4 e5 c5:8",
      "d5:2 f5 a#5 f5 d6:8",
      "c6:2 a5 f5 a5 c6:8",
      "a#5:2 g5 d5 g5 a#5:4 d6",
      "c#6:4 a5 e5:8",
    ],
  ],
  beats: [
    [0.8, 0, "bongo", "bongoTurn"],
    [0.45, 1, "express", "expressTurn"],
  ],
});
/** The town, where the lights never go out and neither do the horns. */
const city = piece({
  bpm: 142,
  gain: 1.25,
  swing: 0.62,
  chords: ["C", "A7", "D7", "G7", "C", "A7", "D7", "G7"],
  band: [
    ["upright", "1:4 a c:4 5", 0.85],
    ["piano", "-:4 X:2 -:4 X:2 -:4", 0.7, -0.25],
    ["marimba", "d:2 c b c d c b c", 0.55, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      0.9,
      0.1,
      0,
      "e5:3 g5 c6:2 g5:4 e5",
      "c#5:3 e5 a5:2 g5:8",
      "f#5:3 a5 d6:2 a5:4 f#5",
      "f5:3 d5 b4:2 g5:8",
      "g5:3 e5 c5:2 e5:4 g5",
      "a5:3 g5 e5:2 c#5:8",
      "d5:3 f#5 a5:2 c6:4 a5",
      "b5:4 g5 d5:8",
    ],
  ],
  beats: [
    [0.7, 0, "town", "townTurn"],
    [0.4, 1, "express", "expressTurn"],
  ],
});
/** All aboard the Banana Express. */
const train = piece({
  bpm: 164,
  gain: 0.95,
  chords: ["G", "G", "C", "G", "Em", "A7", "D7", "D7"],
  band: [
    ["bass", "1:2 1 5 5 1 1 5 5", 0.85],
    ["marimba", "a:1 c b d a c b d a c b d a c b d", 0.5, -0.35],
    ["brass", "X:2 -:2 X:2 -:2 X:2 -:2 X:4", 0.45, 0.25, 1],
  ],
  tunes: [
    [
      "brass",
      0.85,
      0.05,
      0,
      "d5:4 g5 b5:8",
      "b5:2 g5 d5 g5 b4:8",
      "e5:4 g5 c6:8",
      "b5:4 g5 d5:8",
      "g5:2 b5 e5 g5 b5:8",
      "c#6:4 a5 e5:8",
      "f#5:2 a5 d6 a5 c6:8",
      "a5:4 f#5 d5:8",
    ],
    ["flute", 0.8, 0.3, 2, "g5:16", "b5:16", "c6:16", "d6:16", "b5:16", "a5:16", "a5:16", "d6:16"],
  ],
  beats: [
    [0.85, 0, "express", "expressTurn"],
    [0.45, 1, "mambo", "mamboTurn"],
  ],
});
/** Something in the laundry has woken up. */
const pit = piece({
  bpm: 134,
  gain: 0.72,
  chords: ["Em", "Em", "C", "C", "Am", "Am", "E7", "E7"],
  band: [
    ["upright", "1:2 -:2 1 -:2 5 5 1:4", 1],
    ["marimba", "c:2 b a b c b a b", 0.7, 0.3],
    ["organ", "X:16", 0.7, -0.2, 1],
  ],
  tunes: [
    [
      "clarinet",
      1.1,
      -0.1,
      0,
      "e5:6 g5:2 b5:8",
      "b5:4 g5 e5:8",
      "g5:6 e5:2 c5:8",
      "e5:4 g5 c6:8",
      "a5:6 c6:2 e5:8",
      "c5:4 e5 a5:8",
      "g#5:6 b5:2 d6:8",
      "b5:4 g#5 e5:8",
    ],
  ],
  beats: [
    [0.85, 0, "drums", "drumsTurn"],
    [0.5, 1, "bongo", "bongoTurn"],
  ],
});
/** Two geese. Both of them want the sandwich. */
const geese = piece({
  bpm: 172,
  gain: 0.85,
  chords: ["Gm", "Gm", "Cm", "Gm", "Eb", "Cm", "D7", "D7"],
  band: [
    ["bass", "1:2 1 1 5 1 1 5 5", 0.85],
    ["brass", "-:2 X:2 -:2 X:2 -:2 X:2 -:2 X:2", 0.45, -0.25],
    ["marimba", "d:2 c b c d c b c", 0.8, 0.35, 1],
  ],
  tunes: [
    [
      "clarinet",
      1.3,
      0.1,
      0,
      "g5:2 a#5 d6 a#5 g5:4 d5",
      "a#5:2 g5 d5 g5 a#4:8",
      "c5:2 d#5 g5 c6 g5:4 d#5",
      "d5:4 g5 a#5:8",
      "g5:2 d#5 a#4 d#5 g5:4 a#5",
      "c6:2 g5 d#5 g5 c5:8",
      "a5:2 f#5 d5 f#5 c6:4 a5",
      "f#5:4 a5 d5:8",
    ],
    [
      "brass",
      0.6,
      -0.05,
      2,
      "d5:16",
      "d5:16",
      "d#5:16",
      "d5:16",
      "d#5:16",
      "c5:16",
      "c5:16",
      "d5:16",
    ],
  ],
  beats: [
    [0.85, 0, "express", "expressTurn"],
    [0.5, 1, "drums", "drumsTurn"],
  ],
});
/** Mind your hat. */
const kites = piece({
  bpm: 152,
  gain: 1.3,
  chords: ["F", "C", "Dm", "Bb", "F", "C", "Gm", "C7"],
  band: [
    ["upright", "1:4 5 1 5", 0.9],
    ["marimba", "X:2 -:2 X:2 X -:2 X:2 X:4", 0.6, -0.3],
  ],
  tunes: [
    [
      "flute",
      1.1,
      0.15,
      0,
      "a5:2 c6 f5 a5 c6:8",
      "g5:2 c6 e5 g5 c5:8",
      "f5:2 a5 d6 a5 f5:4 a5",
      "d6:4 a#5 f5:8",
      "c6:2 a5 f5 a5 c6:4 f6",
      "e6:2 c6 g5 c6 e5:8",
      "g5:2 a#5 d6 a#5 g5:4 d5",
      "e5:4 g5 c6:8",
    ],
  ],
  beats: [[0.8, 0, "mambo", "mamboTurn"]],
});
/** The top of the town. It is quite windy up here. */
const roof = piece({
  bpm: 148,
  gain: 0.89,
  chords: ["Cm", "Ab", "Eb", "Bb", "Cm", "Fm", "G7", "G7"],
  band: [
    ["bass", "1:2 1 1 1 5 5 5 5", 0.85],
    ["organ", "X:14 -:2", 1, -0.2],
    ["marimba", "d:2 c b c d c b c", 0.8, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      0.9,
      0.05,
      0,
      "c5:6 d#5:2 g5:8",
      "g#5:6 d#5:2 c5:8",
      "g5:6 d#5:2 a#4:8",
      "d5:4 f5 a#5:8",
      "c6:6 g5:2 d#5:8",
      "g#5:4 f5 c5:8",
      "b4:4 d5 g5:8",
      "f5:4 d5 b4:8",
    ],
  ],
  beats: [
    [0.85, 0, "drums", "drumsTurn"],
    [0.55, 1, "express", "expressTurn"],
  ],
});
/** Five fences, and somebody has left the gate open. */
const fence = piece({
  bpm: 168,
  gain: 0.95,
  chords: ["Am", "G", "F", "E7", "Am", "G", "F", "E7"],
  band: [
    ["bass", "1:2 5 1 5 1 5 1 5", 0.85],
    ["marimba", "a:2 c d c b c d c", 0.75, -0.3],
    ["brass", "X:4 -:4 X:4 -:4", 0.4, 0.3, 1],
  ],
  tunes: [
    [
      "brass",
      0.85,
      0.1,
      0,
      "e5:4 a5:2 e5 c6:8",
      "d5:4 g5:2 d5 b5:8",
      "c5:4 f5:2 c5 a5:8",
      "b4:4 e5:2 g#5 b5:8",
      "a5:2 c6 e5 a5 c5:4 e5",
      "g5:2 b5 d5 g5 b4:4 d5",
      "f5:2 a5 c5 f5 a4:4 c5",
      "g#4:4 b4 e5:8",
    ],
  ],
  beats: [
    [0.85, 0, "express", "expressTurn"],
    [0.5, 1, "mambo", "mamboTurn"],
  ],
});
/** The first night. The whole town has come, in its best hats. */
const finale = piece({
  bpm: 156,
  gain: 0.89,
  chords: ["C", "G", "Am", "F", "C", "G", "F", "G7"],
  band: [
    ["bass", "1:2 1 5 5 1 1 5 5", 0.85],
    ["piano", "X:4 X X X", 0.55, -0.25],
    ["marimba", "d:2 c b c d c b c", 0.8, 0.35],
    ["organ", "X:16", 0.8, -0.05, 1],
  ],
  tunes: [
    [
      "brass",
      1,
      0.05,
      0,
      "g5:6 e5:2 c6:8",
      "b5:6 g5:2 d5:8",
      "c6:6 a5:2 e5:8",
      "f5:4 a5 c6:8",
      "e5:4 g5 c6:8",
      "d6:6 b5:2 g5:8",
      "a5:4 c6 f5:8",
      "g5:4 b5 d6:8",
    ],
    ["flute", 0.8, 0.3, 1, "e6:16", "d6:16", "c6:16", "c6:16", "g5:16", "b5:16", "a5:16", "b5:16"],
  ],
  beats: [
    [0.85, 0, "express", "expressTurn"],
    [0.5, 1, "town", "townTurn"],
  ],
});
const bonus: Song = {
  bpm: 140,
  loop: false,
  gain: 1.19,
  patterns: { end: { tom: "x.oox.xox.x.x...", crash: "............x..." } },
  tracks: [
    { instrument: "marimba", bars: ["a4:2 c5 e5 a5 c6:4 a5"] },
    { instrument: "brass", gain: 0.6, pan: -0.2, bars: ["-:8 c4+e4:2 -:2 a3+c4+e4:4"] },
    { instrument: "upright", bars: ["a1:4 e2 a1:8"] },
  ],
  drums: [{ bars: ["end"], gain: 0.7 }],
};
/** The end. He is asleep again before the lights go up. */
const over: Song = {
  bpm: 76,
  loop: false,
  reverb: 0.6,
  gain: 1.66,
  tracks: [
    {
      instrument: "marimba",
      bars: ["a3:2 c4 e4 a4 d4 f4 a4:4", "f4:2 b4 d5 b4 e4 g#4 b4:4", "a3+e4+a4:16"],
    },
    { instrument: "flute", gain: 0.7, pan: 0.2, bars: ["e5:8 f5", "d5:8 b4", "a4:16"] },
    { instrument: "upright", gain: 0.7, bars: ["a1:8 d2", "g1:8 e2", "a1:16"] },
  ],
};
const short = (bpm: number, gain: number, ...tracks: Track[]): Song => ({
  bpm,
  loop: false,
  gain,
  tracks,
});
export const audio: TableAudio = {
  music: { waiting, main, scene, city, train, pit, geese, kites, roof, fence, finale, bonus, over },
  // C, D, E, G and A fit over nearly every chord here.
  sounds: {
    shot: short(200, 1.28, { instrument: "marimba", bars: ["c5:1 g5 a5:2 -:12"] }),
    combo: short(
      200,
      1.18,
      { instrument: "marimba", bars: ["a4:1 c5 e5 g5 a5 c6:2 -:9"] },
      { instrument: "bell", bars: ["-:4 c6:12"], gain: 0.4 },
    ),
    award: short(
      170,
      1.3,
      { instrument: "marimba", bars: ["a4:1 c5 e5 g5 a5:2 c6:10"] },
      { instrument: "brass", bars: ["-:4 c5+e5+g5:10 -:2"] },
    ),
    lock: short(
      150,
      1.24,
      { instrument: "upright", bars: ["c2:2 g2:14"] },
      { instrument: "brass", bars: ["-:4 a4+c5:2 c5+e5:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      1.84,
      { instrument: "brass", bars: ["c5+e5+g5:1 -:1 c5+e5+g5:1 -:1 e5+g5+a5:6 -:6"], gain: 1.2 },
      { instrument: "marimba", bars: ["-:4 g5:1 a5 g5 a5 c6:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      2.14,
      { instrument: "brass", bars: ["c5:2 c5:1 c5 e5:2 g5:6 -:4"], gain: 0.9 },
      { instrument: "brass", bars: ["-:6 c5+e5+g5+a5:8 -:2"], gain: 1.2 },
      { instrument: "marimba", bars: ["-:6 e5:1 g5 a5 g5 c6 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      1.38,
      { instrument: "marimba", bars: ["a4:1 c5 e5 g5 c5 e5 g5 a5 e5 g5 a5 c6 c6:4"] },
      { instrument: "brass", bars: ["-:12 c5+e5+g5:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      1.12,
      { instrument: "brass", bars: ["g#4+b4+f5:3 -:1 g#4+b4+f5:3 -:1 g#4+b4+f5:8"], gain: 1.3 },
      { instrument: "upright", bars: ["g2:4 g2 c2:8"], gain: 0.8 },
    ),
    start: short(
      150,
      1.3,
      { instrument: "brass", bars: ["c5:2 c5:1 e5 g5:4 e5:2 g5 a5:4"], gain: 1.3 },
      { instrument: "upright", bars: ["c2:4 g2 c2:8"], gain: 0.7 },
    ),
    save: short(170, 1.4, { instrument: "marimba", bars: ["c6:1 a5 g5 a5 c6:12"] }),
    drain: short(
      110,
      1.57,
      { instrument: "marimba", bars: ["a5:2 g5 e5 c5 a4:8"], gain: 1.1 },
      { instrument: "upright", bars: ["-:8 g2:2 c2:6"], gain: 0.8 },
    ),
  },
};
