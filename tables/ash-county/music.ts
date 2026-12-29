import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * A dance band on the radio, after the bombs: vibraphone, brushes, double bass, a clarinet and a horn, and a ghost of a theremin.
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
  brushes: { brush: "x..xx.x.x..xx.x.", kick: "x.......x......." },
  brushesTurn: { brush: "x..xx.x.x.xxx.x.", kick: "x.......x...x..." },
  swing: { ride: "x...x..xx...x..x", snare: "....x.......x...", kick: "x.......x......." },
  swingTurn: { ride: "x...x..xx...x...", snare: "....x.....x.xxxx", kick: "x.......x...x..." },
  strut: { kick: "x...x...x...x...", clave: "..x...x...x..x..", snare: "....x.......x..." },
  strutTurn: { kick: "x...x...x...x...", clave: "..x...x...x..x..", snare: "....x..x.x.xxxxx" },
  jump: { kick: "x..x..x.x..x..x.", snare: "....x..x....x..x", ride: "x.x.x.x.x.x.x.x." },
  jumpTurn: { kick: "x..x..x.x..x..x.", snare: "x.xxx.xxx.xxxxxx", crash: "x..............." },
  gallop: { kick: "x.xxx.xxx.xxx.xx", snare: "....x.......x...", tom: "x.....x...x....." },
  gallopTurn: { kick: "x.xxx.xxx.xxx.xx", snare: "....x...x.x.xxxx", crash: "x..............." },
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

/** A test picture, and somebody humming under it. */
const waiting = piece({
  bpm: 72,
  gain: 1.4,
  swing: 0.62,
  reverb: 0.6,
  chords: ["C", "Am", "Dm", "G7"],
  band: [
    ["upright", "1:8 5", 0.8],
    ["bell", "a:4 c b d", 0.5, 0.3],
  ],
  tunes: [["theremin", 0.45, -0.1, 0, "e5:12 g5:4", "a5:12 e5:4", "f5:8 d5", "b4:16"]],
  beats: [[0.5, 0, "brushes", "brushesTurn"]],
});
/** The best of the dance bands. They are all still on tour. */
const main = piece({
  bpm: 118,
  gain: 1.05,
  swing: 0.62,
  chords: [
    "C",
    "A7",
    "Dm",
    "G7",
    "C",
    "A7",
    "D7",
    "G7",
    "F",
    "Fm",
    "C",
    "A7",
    "Dm",
    "G7",
    "C",
    "G7",
  ],
  band: [
    ["upright", "1:4 5 1 5", 0.95],
    ["muted", "X:2 -:2 X -:2 X -:2 X -:2", 0.55, -0.3],
    ["bell", "d:4 b c a", 0.45, 0.35, 1],
  ],
  tunes: [
    [
      "clarinet",
      0.95,
      0.1,
      0,
      "g4:4 e5:6 d5:2 c5:4",
      "c#5:4 e5:6 c#5:2 a4:4",
      "f5:6 e5:2 d5:4 a4",
      "b4:12 -:4",
      "g4:4 e5:6 g5:2 e5:4",
      "g5:6 e5:2 c#5:4 a4",
      "f#5:4 e5 d5 c5",
      "b4:16",
      "a5:6 g5:2 f5:4 c5",
      "g#5:6 f5:2 c5:8",
      "g5:6 e5:2 c5:4 g4",
      "e5:4 g5 c#5:8",
      "d5:4 f5 a5 f5",
      "d5:4 b4 g4 b4",
      "c5:16",
      "-:4 b4 d5 f5",
    ],
    [
      "brass",
      0.5,
      -0.25,
      2,
      "e4:16",
      "e4:16",
      "f4:16",
      "f4:16",
      "e4:16",
      "g4:16",
      "f#4:16",
      "f4:16",
      "a4:16",
      "g#4:16",
      "g4:16",
      "e4:16",
      "f4:16",
      "f4:16",
      "e4:16",
      "f4:16",
    ],
  ],
  beats: [
    [0.7, 0, "swing", "swingTurn"],
    [0.45, 1, "strut", "strutTurn"],
  ],
});
/** The shopkeeper hums along, and counts. */
const shop = piece({
  bpm: 104,
  gain: 1.34,
  swing: 0.6,
  chords: ["F", "D7", "Gm", "C7", "F", "D7", "Gm", "C7"],
  band: [
    ["upright", "1:4 5 1 5", 0.9],
    ["bell", "a:2 c b d c b a c", 0.6, 0.3],
  ],
  tunes: [
    [
      "muted",
      0.9,
      -0.1,
      0,
      "a4:3 c5:1 f5:4 e5 d5",
      "c5:4 f#4 a4:8",
      "d5:3 a#4:1 g4:4 a#4 d5",
      "c5:4 e5 g5:8",
      "a5:3 f5:1 c5:4 a4 c5",
      "d5:4 f#5 a5:8",
      "g5:4 d5 a#4 g4",
      "c5:4 e5 g4:8",
    ],
  ],
  beats: [[0.65, 0, "strut", "strutTurn"]],
});
/** Long shadows on the county road. */
const quest = piece({
  bpm: 122,
  gain: 1.22,
  chords: ["Am", "Am", "F", "E7", "Am", "Dm", "E7", "Am"],
  band: [
    ["upright", "1:2 1 5 1 1 5 1 5", 0.95],
    ["twang", "a:2 c b c a c b c", 0.7, -0.3],
  ],
  tunes: [
    [
      "twang",
      1.0,
      0.15,
      0,
      "a4:4 e5:6 d5:2 c5:4",
      "b4:4 c5 a4:8",
      "f4:4 c5:6 a4:2 f4:4",
      "e4:4 g#4 b4:8",
      "a4:4 c5 e5 a5",
      "f5:6 e5:2 d5:8",
      "e5:4 d5 b4 g#4",
      "a4:16",
    ],
    [
      "theremin",
      0.45,
      0.3,
      1,
      "e5:16",
      "a5:16",
      "c6:16",
      "b5:16",
      "a5:16",
      "a5:16",
      "g#5:16",
      "e5:16",
    ],
  ],
  beats: [[0.8, 0, "jump", "jumpTurn"]],
});
/** A small job. They are always small jobs. */
const side = piece({
  bpm: 134,
  gain: 0.84,
  chords: ["Dm", "Dm", "Gm", "A7", "Dm", "Bb", "A7", "Dm"],
  band: [
    ["upright", "1:2 5 1 5 1 5 1 5", 0.95],
    ["muted", "X:1 -:3 X:1 -:3 X:1 -:3 X:1 -:3", 0.65, -0.3],
  ],
  tunes: [
    [
      "clarinet",
      0.95,
      0.1,
      0,
      "d5:2 f5 a5 f5 d5:4 a4",
      "f5:2 e5 d5 e5 f5:8",
      "g5:2 a#5 g5 d5 a#4:4 d5",
      "c#5:2 e5 g5 e5 a4:8",
      "a5:2 f5 d5 f5 a5:4 d6",
      "a#5:2 f5 d5 f5 a#4:8",
      "a4:2 c#5 e5 g5 e5:4 c#5",
      "d5:16",
    ],
  ],
  beats: [
    [0.8, 0, "strut", "strutTurn"],
    [0.4, 1, "swing", "swingTurn"],
  ],
});
/** A song everybody knew. It is about the weather. */
const radio = piece({
  bpm: 126,
  gain: 1.2,
  swing: 0.62,
  chords: [
    "G",
    "E7",
    "A7",
    "D7",
    "G",
    "E7",
    "A7",
    "D7",
    "C",
    "Cm",
    "G",
    "E7",
    "A7",
    "D7",
    "G",
    "G",
  ],
  band: [
    ["upright", "1:4 5 1 5", 0.95],
    ["piano", "X:2 -:2 X -:2 X -:2 X -:2", 0.6, -0.3],
    ["bell", "d:2 c b c d c b c", 0.4, 0.4, 1],
  ],
  tunes: [
    [
      "trumpet",
      0.95,
      0.05,
      0,
      "b4:4 d5 g5:6 e5:2",
      "g#5:6 e5:2 b4:8",
      "c#5:4 e5 a5:6 g5:2",
      "f#5:12 d5:4",
      "g5:4 b5:6 g5:2 d5:4",
      "e5:4 g#5 b5:8",
      "a5:6 g5:2 e5:4 c#5",
      "d5:16",
      "e5:4 g5 c6:6 g5:2",
      "d#5:4 g5 c6:8",
      "b5:6 a5:2 g5:4 d5",
      "e5:4 d5 b4 g#4",
      "c#5:4 e5 g5 a5",
      "f#5:4 d5 a4 c5",
      "g5:16",
      "-:16",
    ],
  ],
  beats: [[0.85, 0, "swing", "swingTurn"]],
});
/** The gentlemen in white are taking notes. */
const shelter = piece({
  bpm: 112,
  gain: 1.22,
  chords: ["Dm", "E7", "Am", "Am", "Dm", "E7", "F", "E7"],
  band: [
    ["organ", "X:16", 0.5, -0.2],
    ["upright", "1:4 1:2 5 1:4 5", 0.85],
    ["bell", "a:1 c b d b d c a a c b d b d c a", 0.55, 0.35],
  ],
  tunes: [
    [
      "theremin",
      0.75,
      0.1,
      0,
      "d5:8 f5",
      "e5:8 g#5",
      "a5:12 e5:4",
      "c5:16",
      "f5:8 a5",
      "g#5:8 b5",
      "c6:12 a5:4",
      "b5:16",
    ],
  ],
  beats: [[0.7, 0, "strut", "strutTurn"]],
});
/** Everybody out, and mind the doors. */
const out = piece({
  bpm: 150,
  gain: 0.95,
  chords: ["G", "G", "C", "D7", "E7", "Am", "D7", "G"],
  band: [
    ["bass", "1:2 1 5 1 1 5 1 5", 0.95],
    ["piano", "X:2 -:2 X -:2 X -:2 X -:2", 0.7, -0.3],
  ],
  tunes: [
    [
      "brass",
      1.0,
      0.05,
      0,
      "g4:4 b4 d5:8",
      "g5:6 d5:2 b4:8",
      "c5:4 e5 g5:8",
      "f#5:4 d5 a4:8",
      "g#5:6 e5:2 b4:8",
      "c5:4 e5 a5:8",
      "f#5:4 a5 c6 a5",
      "g5:16",
    ],
    [
      "clarinet",
      0.7,
      0.35,
      1,
      "d5:16",
      "b5:16",
      "e5:16",
      "a5:16",
      "b5:16",
      "e5:16",
      "a5:16",
      "b5:16",
    ],
  ],
  beats: [[0.9, 0, "jump", "jumpTurn"]],
});
/** Eleven hundred kilos, and in a mood. */
const bertha = piece({
  bpm: 140,
  gain: 0.76,
  chords: ["Am", "Am", "Bb", "Am", "Dm", "Am", "Bb", "E7"],
  band: [
    ["bass", "1:2 1:1 1 5:2 1 1:2 1:1 1 5:2 5", 1],
    ["organ", "X:16", 0.45, -0.2],
    ["twang", "a:1 a c a b a c a a a c a b a c a", 0.55, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0.05,
      0,
      "a4:6 e4:2 a4:8",
      "c5:4 b4 a4:8",
      "a#4:6 d5:2 f5:8",
      "e5:12 c5:4",
      "d5:4 f5 a4:8",
      "c5:6 a4:2 e4:8",
      "d5:4 a#4 f4:8",
      "e4:4 g#4 b4 d5",
    ],
  ],
  beats: [[1.0, 0, "gallop", "gallopTurn"]],
});
/** A party on the lawn, or where it was. */
const block = piece({
  bpm: 144,
  gain: 1.11,
  swing: 0.62,
  chords: ["F", "F", "Bb", "C7", "F", "D7", "Gm", "C7"],
  band: [
    ["upright", "1:4 5 1 5", 0.95],
    ["piano", "X:2 -:2 X -:2 X -:2 X -:2", 0.7, -0.3],
  ],
  tunes: [
    [
      "trumpet",
      0.95,
      0.1,
      0,
      "c5:4 f5:6 a5:2 f5:4",
      "a5:4 g5 f5:8",
      "a#4:4 d5:6 f5:2 d5:4",
      "e5:4 g5 c5:8",
      "f5:4 a5 c6:8",
      "a5:4 f#5 d5:8",
      "a#5:6 g5:2 d5:8",
      "e5:4 g5 a#5 g5",
    ],
  ],
  beats: [
    [0.9, 0, "swing", "swingTurn"],
    [0.45, 1, "jump", "jumpTurn"],
  ],
});
/** The oldest shelter of all. Somebody has kept the lights on. */
const four = piece({
  bpm: 156,
  gain: 0.72,
  chords: ["Am", "F", "C", "G", "Am", "Dm", "E7", "E7"],
  band: [
    ["bass", "1:1 1 1 5 1 1 1 5 1 1 1 5 1 1 5 5", 1],
    ["organ", "X:16", 0.45, -0.2],
    ["bell", "a:1 b c d c b a b c d c b a b c b", 0.45, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.05,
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
      "theremin",
      0.45,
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
  beats: [[0.95, 0, "gallop", "gallopTurn"]],
});
const bonus: Song = {
  bpm: 132,
  loop: false,
  gain: 1.79,
  patterns: { end: { ride: "x...x..xx.......", crash: "............x..." } },
  tracks: [
    { instrument: "brass", bars: ["e4+g4+c5:3 e4+g4+c5:3 f4+a4+d5:2 g4+c5+e5:8"] },
    { instrument: "upright", bars: ["c2:4 g2 c2:8"] },
  ],
  drums: [{ bars: ["end"], gain: 0.7 }],
};
/** That concludes our broadcast day. */
const over: Song = {
  bpm: 70,
  loop: false,
  reverb: 0.6,
  gain: 1.3,
  tracks: [
    { instrument: "clarinet", bars: ["e5:6 d5:2 c5:8", "a4:6 b4:2 d5:8", "c5:16"] },
    { instrument: "piano", gain: 0.7, bars: ["g3+c4+e4:16", "f3+a3+d4:8 f3+b3+d4", "g3+c4+e4:16"] },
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
    shop,
    quest,
    side,
    radio,
    shelter,
    out,
    bertha,
    block,
    four,
    bonus,
    over,
  },
  // G, A, B, D and E fit over nearly every chord here.
  sounds: {
    shot: short(200, 1.08, { instrument: "bell", bars: ["b4:1 e5 g5:2 -:12"] }),
    combo: short(
      200,
      1.05,
      { instrument: "bell", bars: ["g4:1 b4 d5 e5 g5 b5:2 -:9"] },
      { instrument: "bell", bars: ["-:4 b5:12"], gain: 0.4 },
    ),
    award: short(
      170,
      1.03,
      { instrument: "bell", bars: ["g4:1 b4 d5 e5 g5:2 b5:10"] },
      { instrument: "piano", bars: ["-:4 b4+d5+e5:10 -:2"] },
    ),
    lock: short(
      150,
      1.2,
      { instrument: "upright", bars: ["g1:2 d2:14"] },
      { instrument: "piano", bars: ["-:4 g4+b4:2 b4+d5:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      1.15,
      { instrument: "piano", bars: ["b4+d5+e5:1 -:1 b4+d5+e5:1 -:1 d5+e5+g5:6 -:6"], gain: 1.2 },
      { instrument: "bell", bars: ["-:4 e5:1 g5 e5 g5 b5:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      1.83,
      { instrument: "brass", bars: ["b4:2 b4:1 b4 d5:2 e5:6 -:4"], gain: 0.9 },
      { instrument: "piano", bars: ["-:6 b4+d5+e5+g5:8 -:2"], gain: 1.2 },
      { instrument: "bell", bars: ["-:6 d5:1 e5 g5 e5 b5 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      1.17,
      { instrument: "bell", bars: ["g4:1 b4 d5 e5 b4 d5 e5 g5 d5 e5 g5 b5 b5:4"] },
      { instrument: "piano", bars: ["-:12 b4+d5+e5:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      0.86,
      { instrument: "piano", bars: ["g#4+b4+d5:3 -:1 g#4+b4+d5:3 -:1 g#4+b4+d5:8"], gain: 1.3 },
      { instrument: "upright", bars: ["d2:4 d2 g1:8"], gain: 0.8 },
    ),
    start: short(
      150,
      0.75,
      { instrument: "piano", bars: ["b4:2 b4:1 d5 e5:4 d5:2 e5 g5:4"], gain: 1.3 },
      { instrument: "upright", bars: ["g1:4 d2 g1:8"], gain: 0.7 },
    ),
    save: short(170, 1.07, { instrument: "bell", bars: ["b5:1 g5 e5 g5 b5:12"] }),
    drain: short(
      110,
      1.52,
      { instrument: "clarinet", bars: ["g5:2 e5 d5 b4 g4:8"], gain: 1.1 },
      { instrument: "upright", bars: ["-:8 d2:2 g1:6"], gain: 0.8 },
    ),
  },
};
