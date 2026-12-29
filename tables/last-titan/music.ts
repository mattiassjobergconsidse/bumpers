import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * A film orchestra of 1931: low brass, strings, harp and drums from the island, and a dance band in town.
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
  far: { low: "x.......x..x....", clave: "....x.......x..." },
  farTurn: { low: "x.......x..x.x..", clave: "....x.......x.x." },
  island: { low: "x..x..x...x..x..", tom: "..x..x..x..x..x.", clave: "x..x..x...x.x..." },
  islandTurn: { low: "x..x..x...x.xxxx", tom: "..x..x..x.xxxxxx", clave: "x..x..x...x.x..." },
  march: { low: "x...x...x...x...", snare: "..xx..xx..xx.xxx", kick: "x.......x......." },
  marchTurn: { low: "x...x...x...x...", snare: "x.xxx.xxx.xxxxxx", crash: "x..............." },
  club: { ride: "x...x..xx...x..x", snare: "....x.......x...", kick: "x...x...x...x..." },
  clubTurn: { ride: "x...x..xx...x...", snare: "....x..x.x.xxxxx", kick: "x...x...x...x..." },
  rails: { snare: "x.xxx.xxx.xxx.xx", kick: "x...x...x...x...", hat: "x.x.x.x.x.x.x.x." },
  railsTurn: { snare: "x.xxx.xxxxxxxxxx", kick: "x...x...x...x...", crash: "x..............." },
  fury: { low: "x.xx..x.x.xx..x.", tom: "....x..x....x.xx", kick: "x..x..x.x..x..x." },
  furyTurn: { low: "x.xx..x.x.xxxxxx", tom: "x.x.x.x.x.x.xxxx", crash: "x..............." },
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

/** Fog on the water. Something is keeping time on the shore. */
const waiting = piece({
  bpm: 66,
  gain: 1.53,
  reverb: 0.65,
  chords: ["Am", "F", "Dm", "E7"],
  band: [
    ["strings", "X:16", 0.55],
    ["lute", "a:4 c b d", 0.5, 0.3],
  ],
  tunes: [["brass", 0.6, 0, 0, "a3:8 e4", "f4:12 c4:4", "d4:8 a3", "g#3:16"]],
  beats: [[0.7, 0, "far", "farTurn"]],
});
/** Up the river, against advice. */
const main = piece({
  bpm: 104,
  gain: 0.85,
  chords: [
    "Am",
    "Am",
    "F",
    "E7",
    "Am",
    "Dm",
    "Bb",
    "E7",
    "C",
    "G",
    "Dm",
    "Am",
    "F",
    "Dm",
    "E7",
    "Am",
  ],
  band: [
    ["bass", "1:3 1:1 5:4 1:3 1:1 5:4", 0.95],
    ["lute", "a:2 c b d c b d c", 0.5, -0.35],
    ["strings", "X:8 X", 0.45, 0.2, 1],
  ],
  tunes: [
    [
      "brass",
      0.95,
      0,
      0,
      "a3:4 e4:6 d4:2 c4:4",
      "b3:4 c4 a3:8",
      "f4:6 e4:2 c4:4 a3",
      "b3:8 g#3",
      "a3:4 e4:6 a4:2 g4:4",
      "f4:6 e4:2 d4:8",
      "f4:4 d4 a#3:8",
      "g#3:4 b3 e4:8",
      "g4:6 e4:2 c4:8",
      "b4:6 g4:2 d4:8",
      "f4:4 a4 d5:8",
      "c5:4 a4 e4:8",
      "a4:6 g4:2 f4:8",
      "d4:4 f4 a4:8",
      "g#4:6 f4:2 e4:8",
      "a4:16",
    ],
    [
      "trumpet",
      0.6,
      -0.3,
      2,
      "e5:16",
      "c5:16",
      "c5:16",
      "b4:16",
      "e5:16",
      "d5:16",
      "d5:16",
      "b4:16",
      "e5:16",
      "d5:16",
      "f5:16",
      "e5:16",
      "f5:16",
      "f5:16",
      "d5:16",
      "c5:16",
    ],
  ],
  beats: [
    [0.85, 0, "island", "islandTurn"],
    [0.45, 1, "march", "marchTurn"],
  ],
});
/** Action! And this time, run. */
const scene = piece({
  bpm: 132,
  gain: 1.02,
  chords: ["Dm", "Dm", "Bb", "A7", "Dm", "Gm", "Bb", "A7"],
  band: [
    ["strings", "1:1 1 5 1 1 1 5 1 1 1 5 1 1 5 1 5", 0.95],
    ["lute", "a:1 b c d b c d c a b c d b c d c", 0.5, 0.35],
  ],
  tunes: [
    [
      "trumpet",
      0.95,
      -0.1,
      0,
      "d5:4 a4 f5:8",
      "e5:4 d5 a4:8",
      "d5:6 f5:2 a#5:8",
      "a5:4 g5 e5 c#5",
      "d5:4 f5 a5:8",
      "g5:6 a#5:2 d5:8",
      "f5:4 d5 a#4:8",
      "c#5:4 e5 a5 g5",
    ],
    [
      "brass",
      0.6,
      0.2,
      1,
      "d4:16",
      "a3:16",
      "a#3:16",
      "a3:16",
      "d4:16",
      "g3:16",
      "a#3:16",
      "a3:16",
    ],
  ],
  beats: [
    [0.9, 0, "island", "islandTurn"],
    [0.5, 1, "march", "marchTurn"],
  ],
});
/** The band in the ballroom has not been told. */
const city = piece({
  bpm: 148,
  gain: 1.19,
  swing: 0.62,
  chords: ["C", "A7", "D7", "G7", "C", "E7", "F", "G7"],
  band: [
    ["upright", "1:4 5 1 5", 0.95],
    ["piano", "X:2 -:2 X -:2 X -:2 X -:2", 0.65, -0.3],
  ],
  tunes: [
    [
      "clarinet",
      0.95,
      0.1,
      0,
      "e5:2 g5 a5 g5 e5:4 c5",
      "c#5:2 e5 g5 e5 a4:8",
      "f#5:2 a5 c6 a5 f#5:4 d5",
      "f5:4 d5 b4:8",
      "e5:2 g5 c6 g5 e5:8",
      "g#5:4 e5 b4:8",
      "a5:2 c6 a5 f5 c5:4 a4",
      "b4:4 d5 f5 g5",
    ],
    [
      "brass",
      0.6,
      -0.2,
      1,
      "e4:4 -:4 e4 -:4",
      "e4:4 -:4 e4 -:4",
      "f#4:4 -:4 f#4 -:4",
      "f4:4 -:4 f4 -:4",
      "e4:4 -:4 g4 -:4",
      "e4:4 -:4 g#4 -:4",
      "f4:4 -:4 a4 -:4",
      "f4:4 -:4 b4 -:4",
    ],
  ],
  beats: [[0.85, 0, "club", "clubTurn"]],
});
/** The last train is not going to make it. */
const train = piece({
  bpm: 160,
  gain: 0.93,
  chords: ["Am", "Am", "Dm", "E7", "Am", "F", "Dm", "E7"],
  band: [
    ["bass", "1:2 1 5 1 1 1 5 1", 1],
    ["strings", "a:1 c b c a c b c a c b c a c b c", 0.6, 0.3],
    ["organ", "X:16", 0.35, -0.2, 1],
  ],
  tunes: [
    [
      "brass",
      1.05,
      0,
      0,
      "a4:3 a4:1 e5:4 c5:8",
      "b4:3 a4:1 e4:4 a4:8",
      "d5:3 d5:1 f5:4 a5:8",
      "g#5:4 e5 b4:8",
      "c5:3 e5:1 a5:4 e5:8",
      "f5:4 a5 c5:8",
      "a5:4 f5 d5:8",
      "e5:4 d5 b4 g#4",
    ],
  ],
  beats: [[0.95, 0, "rails", "railsTurn"]],
});
/** Do not look down. Do not look up either. */
const pit = piece({
  bpm: 124,
  gain: 0.92,
  chords: ["Am", "Am", "C", "Am", "Am", "F", "E7", "E7"],
  band: [
    ["strings", "1:2 1:1 1 5:2 1 1:2 1:1 1 5:2 5", 0.95],
    ["organ", "X:16", 0.45, -0.2],
    ["lute", "d:1 c b a d c b a d c b a d c b a", 0.45, 0.35, 1],
  ],
  tunes: [
    [
      "theremin",
      0.8,
      0.05,
      0,
      "a4:8 c5",
      "b4:8 e4",
      "c5:8 e5",
      "e5:12 c5:4",
      "a4:8 e5",
      "f5:12 c5:4",
      "g#4:8 b4",
      "d5:16",
    ],
    [
      "brass",
      0.6,
      -0.1,
      1,
      "a3:16",
      "e3:16",
      "g3:16",
      "a3:16",
      "a3:16",
      "f3:16",
      "g#3:16",
      "e3:16",
    ],
  ],
  beats: [[0.85, 0, "fury", "furyTurn"]],
});
/** There are two of them. There were three. */
const serpents = piece({
  bpm: 152,
  gain: 0.63,
  chords: ["Dm", "Eb", "Dm", "A7", "Gm", "Dm", "Eb", "A7"],
  band: [
    ["bass", "1:1 1 1 5 1 1 1 5 1 1 1 5 1 1 5 5", 1],
    ["strings", "X:2 -:2 X -:2 X -:2 X -:2", 0.7, 0.3],
  ],
  tunes: [
    [
      "brass",
      1.05,
      0,
      0,
      "d4:4 f4 a4:8",
      "a#4:6 g4:2 d#4:8",
      "a4:4 f4 d4:8",
      "c#4:4 e4 g4 a4",
      "a#4:6 d5:2 g4:8",
      "f4:4 a4 d5:8",
      "d#5:6 a#4:2 g4:8",
      "a4:4 g4 e4 c#4",
    ],
    [
      "trumpet",
      0.65,
      -0.3,
      1,
      "a5:16",
      "a#5:16",
      "a5:16",
      "g5:16",
      "a#5:16",
      "a5:16",
      "a#5:16",
      "g5:16",
    ],
  ],
  beats: [
    [1.0, 0, "fury", "furyTurn"],
    [0.5, 1, "rails", "railsTurn"],
  ],
});
/** They come in out of the sun. */
const planes = piece({
  bpm: 146,
  gain: 1.22,
  chords: ["F", "C", "Dm", "Bb", "F", "C", "Gm", "C7"],
  band: [
    ["strings", "1:1 5 1 5 1 5 1 5 1 5 1 5 1 5 1 5", 0.85],
    ["piano", "X:2 -:2 X -:2 X -:2 X -:2", 0.5, -0.3],
  ],
  tunes: [
    [
      "trumpet",
      1.0,
      0.05,
      0,
      "c5:4 f5:6 a5:2 c6:4",
      "g5:6 e5:2 c5:8",
      "f5:4 a5 d6:8",
      "a#5:6 a5:2 f5:8",
      "c6:6 a5:2 f5:8",
      "e5:4 g5 c6:8",
      "a#5:4 g5 d5:8",
      "e5:4 g5 a#5 g5",
    ],
    ["brass", 0.6, -0.2, 1, "f4:16", "e4:16", "f4:16", "d4:16", "f4:16", "e4:16", "d4:16", "e4:16"],
  ],
  beats: [[0.9, 0, "march", "marchTurn"]],
});
/** Twelve hundred and fifty feet. It is a nice view. */
const roof = piece({
  bpm: 138,
  gain: 0.77,
  chords: ["Cm", "Ab", "Eb", "Bb", "Cm", "Fm", "G7", "G7"],
  band: [
    ["strings", "1:1 1 5 1 1 1 5 1 1 1 5 1 1 5 1 5", 0.95],
    ["organ", "X:16", 0.45, -0.2],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0,
      0,
      "c4:6 g4:2 c5:8",
      "c5:6 g#4:2 d#4:8",
      "g4:6 a#4:2 d#5:8",
      "d5:6 a#4:2 f4:8",
      "d#5:6 c5:2 g4:8",
      "g#4:4 c5 f5:8",
      "d5:6 b4:2 g4:8",
      "f5:4 d5 b4 g4",
    ],
    [
      "trumpet",
      0.6,
      0.3,
      1,
      "g5:16",
      "d#5:16",
      "a#5:16",
      "f5:16",
      "g5:16",
      "c6:16",
      "b5:16",
      "d5:16",
    ],
  ],
  beats: [[1.0, 0, "fury", "furyTurn"]],
});
/** Over the wall, all of you, now. */
const fence = piece({
  bpm: 160,
  gain: 0.63,
  chords: ["Am", "G", "F", "E7", "Am", "G", "F", "E7"],
  band: [
    ["bass", "1:2 1:1 1 5:2 1 1:2 1:1 1 5:2 5", 1],
    ["strings", "a:1 b c d c b a b c d c b a b c b", 0.55, 0.3],
  ],
  tunes: [
    [
      "trumpet",
      1.0,
      0.05,
      0,
      "a4:4 c5 e5:8",
      "g5:6 d5:2 b4:8",
      "f5:4 c5 a4:8",
      "e5:4 g#4 b4:8",
      "a5:6 e5:2 c5:8",
      "b5:4 g5 d5:8",
      "c6:4 a5 f5:8",
      "g#5:4 b5 e5:8",
    ],
    [
      "brass",
      0.65,
      -0.2,
      1,
      "a3:16",
      "g3:16",
      "f3:16",
      "e3:16",
      "a3:16",
      "g3:16",
      "f3:16",
      "e3:16",
    ],
  ],
  beats: [
    [0.95, 0, "fury", "furyTurn"],
    [0.5, 1, "march", "marchTurn"],
  ],
});
/** Opening night. Every seat is sold. */
const finale = piece({
  bpm: 150,
  gain: 0.67,
  chords: ["C", "G", "Am", "F", "C", "E7", "F", "G7"],
  band: [
    ["bass", "1:2 1 5 1 1 1 5 1", 1],
    ["strings", "X:2 -:2 X -:2 X -:2 X -:2", 0.7, 0.25],
    ["piano", "a:1 b c d c b a b c d c b a b c d", 0.45, -0.3, 1],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0,
      0,
      "c5:6 g4:2 e5:8",
      "d5:6 b4:2 g4:8",
      "c5:4 e5 a5:8",
      "a5:6 f5:2 c5:8",
      "e5:6 g5:2 c6:8",
      "b5:4 g#5 e5:8",
      "a5:4 f5 c5 a4",
      "b4:4 d5 f5 g5",
    ],
    [
      "trumpet",
      0.65,
      0.3,
      1,
      "g5:16",
      "g5:16",
      "e5:16",
      "f5:16",
      "g5:16",
      "g#5:16",
      "a5:16",
      "b5:16",
    ],
  ],
  beats: [
    [1.0, 0, "march", "marchTurn"],
    [0.6, 1, "fury", "furyTurn"],
  ],
});
const bonus: Song = {
  bpm: 120,
  loop: false,
  gain: 1.3,
  patterns: { end: { low: "x..x..x.x.......", crash: "........x......." } },
  tracks: [
    { instrument: "brass", bars: ["c4+e4+a4:3 c4+e4+a4:3 d4+f4+b4:2 e4+a4+c#5:8"] },
    { instrument: "bass", bars: ["a1:6 e2:2 a1:8"] },
  ],
  drums: [{ bars: ["end"] }],
};
/** The crowd goes home. Somebody will have to sweep the street. */
const over: Song = {
  bpm: 62,
  loop: false,
  reverb: 0.6,
  gain: 2.98,
  tracks: [
    { instrument: "trumpet", bars: ["e5:6 c5:2 a4:8", "f4:6 a4:2 b4:8", "a4:16"] },
    {
      instrument: "strings",
      gain: 0.8,
      bars: ["a2+e3+c4:16", "d3+a3+f4:8 e3+g#3+d4", "a2+e3+c4:16"],
    },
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
    scene,
    city,
    train,
    pit,
    serpents,
    planes,
    roof,
    fence,
    finale,
    bonus,
    over,
  },
  // C, D, E, G and A fit over nearly every chord here.
  sounds: {
    shot: short(200, 2.55, { instrument: "lute", bars: ["d5:1 g5 a5:2 -:12"] }),
    combo: short(
      200,
      2.89,
      { instrument: "lute", bars: ["c5:1 d5 e5 g5 a5 c6:2 -:9"] },
      { instrument: "bell", bars: ["-:4 c6:12"], gain: 0.4 },
    ),
    award: short(
      170,
      2.62,
      { instrument: "lute", bars: ["c5:1 d5 e5 g5 a5:2 c6:10"] },
      { instrument: "brass", bars: ["-:4 d5+e5+g5:10 -:2"] },
    ),
    lock: short(
      150,
      5.58,
      { instrument: "strings", bars: ["a1:2 e2:14"] },
      { instrument: "brass", bars: ["-:4 c5+d5:2 d5+e5:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      2.23,
      { instrument: "brass", bars: ["d5+e5+g5:1 -:1 d5+e5+g5:1 -:1 e5+g5+a5:6 -:6"], gain: 1.2 },
      { instrument: "lute", bars: ["-:4 g5:1 a5 g5 a5 c6:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      2.27,
      { instrument: "brass", bars: ["d5:2 d5:1 d5 e5:2 g5:6 -:4"], gain: 0.9 },
      { instrument: "brass", bars: ["-:6 d5+e5+g5+a5:8 -:2"], gain: 1.2 },
      { instrument: "lute", bars: ["-:6 e5:1 g5 a5 g5 c6 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      2.71,
      { instrument: "lute", bars: ["c5:1 d5 e5 g5 d5 e5 g5 a5 e5 g5 a5 c6 c6:4"] },
      { instrument: "brass", bars: ["-:12 d5+e5+g5:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      1.64,
      { instrument: "brass", bars: ["g#3+d4+f4:3 -:1 g#3+d4+f4:3 -:1 g#3+d4+f4:8"], gain: 1.3 },
      { instrument: "strings", bars: ["e2:4 e2 a1:8"], gain: 0.8 },
    ),
    start: short(
      150,
      1.47,
      { instrument: "brass", bars: ["d5:2 d5:1 e5 g5:4 e5:2 g5 a5:4"], gain: 1.3 },
      { instrument: "strings", bars: ["a1:4 e2 a1:8"], gain: 0.7 },
    ),
    save: short(170, 3.64, { instrument: "lute", bars: ["c6:1 a5 g5 a5 c6:12"] }),
    drain: short(
      110,
      2.67,
      { instrument: "trumpet", bars: ["a5:2 g5 e5 d5 c5:8"], gain: 1.1 },
      { instrument: "strings", bars: ["-:8 e2:2 a1:6"], gain: 0.8 },
    ),
  },
};
