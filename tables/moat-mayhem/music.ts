import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * War music from an old age: hurdy-gurdy, lute and war horns, big skin drums, and a rock band that
 * has come over the wall.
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
  watch: { low: "x...............", tabor: "........x..x...." },
  watchTurn: { low: "x.......x.......", tabor: "........x..x.x.x" },
  walk: { tabor: "x..x..x.x..x..x.", low: "x.......x.......", jingle: "....x.......x..." },
  walkTurn: { tabor: "x..x..x.x.xxx.xx", low: "x.......x...x...", jingle: "....x.......x..." },
  war: { low: "x..x..x.x..x..x.", tom: "....x.......x...", kick: "x.......x......." },
  warTurn: { low: "x..x..x.x.x.x.x.", tom: "....x...x.x.xxxx", kick: "x.......x......." },
  rock: { kick: "x..x..x.x..x....", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." },
  rockTurn: { kick: "x..x..x.x..x....", snare: "....x..xx.xxxxxx", crash: "x..............." },
  ride: { kick: "x...x...x...x...", tabor: "x.xxx.xxx.xxx.xx", snare: "....x.......x..." },
  rideTurn: { kick: "x...x...x...x...", tabor: "x.xxx.xxx.xxx.xx", snare: "x.x.x.xxx.xxxxxx" },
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

/** A cold morning before the siege. One horn, far away. */
const waiting = piece({
  bpm: 60,
  gain: 1.53,
  reverb: 0.7,
  chords: ["Dm", "Dm", "C", "Am"],
  band: [
    ["hurdy", "1:16", 0.5],
    ["lute", "a:4 b c b", 0.6, 0.3],
  ],
  tunes: [["brass", 0.65, -0.1, 0, "d4:8 a4", "g4:4 f4 d4:8", "e4:8 g4", "a4:4 e4 c4:8"]],
  beats: [[0.7, 0, "watch", "watchTurn"]],
});
/** The army is on the road, and it has been paid. */
const main = piece({
  bpm: 108,
  gain: 0.97,
  chords: [
    "Dm",
    "Dm",
    "C",
    "Dm",
    "F",
    "C",
    "Dm",
    "Am",
    "Bb",
    "C",
    "Dm",
    "Dm",
    "Gm",
    "Dm",
    "Am",
    "Dm",
  ],
  band: [
    ["hurdy", "1:16", 0.38, 0.3],
    ["bass", "1:3 1:1 -:2 5:2 1:3 1:1 -:2 5:2", 0.95],
    ["lute", "a:2 c b c d c b c", 0.7, -0.35],
    ["muted", "1:2 1:1 1 X:2 1 1:2 1:1 1 X:2 5", 0.7, 0.35, 1],
  ],
  tunes: [
    [
      "lute",
      0.9,
      0.1,
      0,
      "d5:3 e5:1 f5:4 e5:2 d5 c5:4",
      "d5:8 a4",
      "c5:3 d5:1 e5:4 g5:2 e5 c5:4",
      "d5:16",
      "f5:3 g5:1 a5:4 g5:2 f5 e5:4",
      "e5:8 c5",
      "d5:3 e5:1 f5:4 d5:2 c5 a4:4",
      "a4:16",
      "f5:4 d5 a#4:8",
      "g5:4 e5 c5:8",
      "a5:6 g5:2 f5:4 e5",
      "d5:12 a4:4",
      "a#5:6 a5:2 g5:4 d5",
      "f5:6 e5:2 d5:4 a4",
      "c5:4 b4 a4 e5",
      "d5:16",
    ],
    [
      "brass",
      0.75,
      -0.2,
      2,
      "d4:16",
      "a4:16",
      "g4:16",
      "a4:16",
      "c5:16",
      "g4:16",
      "a4:16",
      "e4:16",
      "f4:16",
      "g4:16",
      "a4:16",
      "d4:16",
      "g4:16",
      "f4:16",
      "e4:16",
      "d4:16",
    ],
  ],
  beats: [
    [0.8, 0, "walk", "walkTurn"],
    [0.6, 1, "rock", "rockTurn"],
  ],
});
/** Hold the shields up. Something is burning, and it is pitch. */
const siege = piece({
  bpm: 132,
  gain: 0.88,
  chords: ["Dm", "Dm", "Bb", "C", "Dm", "Dm", "Gm", "A"],
  band: [
    ["strings", "1:2 1:1 1 1:2 5 1 1:1 1 1:2 5", 0.95],
    ["hurdy", "1:16", 0.4, -0.2],
    ["muted", "X:2 -:2 X -:2 X -:2 X -:2", 0.6, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.05,
      0.05,
      0,
      "d4:4 a4 d5:8",
      "c5:4 a4 f4:8",
      "d5:4 f5 a#4:8",
      "e5:4 g5 c5:8",
      "a5:6 g5:2 f5:4 d5",
      "f5:4 e5 d5:8",
      "g5:4 a#5 d5:8",
      "c#5:4 e5 a5:8",
    ],
  ],
  beats: [
    [0.95, 0, "war", "warTurn"],
    [0.6, 1, "rock", "rockTurn"],
  ],
});
/** Do not put your hand in the water. */
const crocs = piece({
  bpm: 96,
  gain: 1.45,
  reverb: 0.5,
  chords: ["Dm", "Dm", "Eb", "Dm", "Dm", "Eb", "Gm", "A"],
  band: [
    ["bass", "1:3 -:1 1:2 -:2 1:1 1 -:2 5:2 -:2", 1],
    ["strings", "X:16", 0.4, 0.25],
  ],
  tunes: [
    [
      "clarinet",
      0.95,
      -0.1,
      0,
      "d4:2 -:2 d4 d#4 f4:4 d#4",
      "d4:12 a3:4",
      "g4:2 -:2 g4 a#4 d#4:8",
      "d4:16",
      "a4:2 -:2 a4 a#4 a4:4 f4",
      "g4:4 a#4 d#4:8",
      "d4:4 g4 a#4 g4",
      "a4:8 c#4",
    ],
  ],
  beats: [[0.8, 0, "walk", "walkTurn"]],
});
/** Three cells, one key, and the key has a grudge. */
const dungeon = piece({
  bpm: 124,
  gain: 1.17,
  chords: ["Gm", "Gm", "Eb", "D7", "Gm", "Cm", "D7", "Gm"],
  band: [
    ["bass", "1:2 1 5 1 1 5 1 5", 1],
    ["organ", "X:16", 0.45, -0.2],
    ["harpsichord", "a:1 b c d c b a b c d c b a b c b", 0.5, 0.35, 1],
  ],
  tunes: [
    [
      "hurdy",
      0.95,
      0.1,
      0,
      "g4:4 a#4 d5:8",
      "d5:3 c5:1 a#4:4 g4:8",
      "d#5:4 g5 a#4:8",
      "a4:4 c5 f#4:8",
      "g5:4 d5 a#4:8",
      "c5:4 d#5 g5:8",
      "f#5:4 d5 a4:4 c5",
      "g4:16",
    ],
    [
      "brass",
      0.7,
      -0.2,
      2,
      "g4:16",
      "d5:16",
      "d#5:16",
      "d5:16",
      "g5:16",
      "g5:16",
      "f#5:16",
      "g5:16",
    ],
  ],
  beats: [[0.85, 0, "rock", "rockTurn"]],
});
/** Every gate is open, and everybody runs both ways. */
const mayhem = piece({
  bpm: 150,
  gain: 0.76,
  chords: ["Dm", "F", "C", "G", "Dm", "F", "C", "A"],
  band: [
    ["muted", "1:1 1 X:2 1:1 1 X:2 1:1 1 X:2 1:1 1 X:2", 0.85, -0.3],
    ["bass", "1:2 1 1 1 1 1 5 5", 0.95],
    ["lute", "a:1 c b c d c b c a c b c d c b c", 0.6, 0.35],
  ],
  tunes: [
    [
      "brass",
      1.0,
      0.05,
      0,
      "d5:3 e5:1 f5:4 a5:8",
      "a5:3 g5:1 f5:4 c5:8",
      "e5:3 f5:1 g5:4 e5 c5",
      "d5:4 b4 g4:8",
      "a5:3 g5:1 f5:4 d5 a4",
      "c6:4 a5 f5:8",
      "g5:4 e5 c5 g5",
      "a5:4 e5 c#5 e5",
    ],
    ["hurdy", 0.7, -0.2, 1, "d5:16", "f5:16", "e5:16", "d5:16", "a5:16", "a5:16", "g5:16", "e5:16"],
  ],
  beats: [
    [0.95, 0, "ride", "rideTurn"],
    [0.5, 1, "rock", "rockTurn"],
  ],
});
/** A long table, black candles, and a very good wine. */
const feast = piece({
  bpm: 116,
  gain: 1.53,
  chords: ["Dm", "C", "Dm", "Am", "Dm", "C", "Am", "Dm"],
  band: [
    ["hurdy", "1:16", 0.45, -0.2],
    ["lute", "X:4 X:2 X X:4 X:2 X", 0.8, 0.25],
    ["bass", "1:4 5 1 5", 0.8],
  ],
  tunes: [
    [
      "flute",
      0.95,
      0.1,
      0,
      "d5:2 e5 f5 e5 d5:4 a4",
      "c5:2 d5 e5 d5 c5:4 g4",
      "d5:2 e5 f5 g5 a5:4 f5",
      "e5:8 a4",
      "a5:2 g5 f5 e5 d5:4 f5",
      "g5:2 f5 e5 d5 c5:4 e5",
      "c5:2 b4 a4 b4 c5:4 e5",
      "d5:16",
    ],
  ],
  beats: [[0.9, 0, "walk", "walkTurn"]],
});
/** The last gate. Behind it sits a man who does not sleep. */
const crown = piece({
  bpm: 144,
  gain: 0.79,
  chords: [
    "Dm",
    "Dm",
    "Bb",
    "F",
    "Gm",
    "Dm",
    "A",
    "A",
    "Dm",
    "C",
    "Bb",
    "F",
    "Gm",
    "Dm",
    "A",
    "Dm",
  ],
  band: [
    ["strings", "1:2 1:1 1 5:2 1 1:2 1:1 1 5:2 5", 1],
    ["organ", "X:16", 0.5, -0.15],
    ["muted", "X:2 1 X 1 X 1 X 1", 0.65, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0.05,
      0,
      "d5:8 a5",
      "f5:6 e5:2 d5:8",
      "a#5:8 f5",
      "a5:12 c5:4",
      "d5:6 g5:2 a#5:8",
      "a5:6 f5:2 d5:8",
      "c#5:4 e5 a5 g5",
      "e5:16",
      "a5:8 d6",
      "c6:6 g5:2 e5:8",
      "d6:8 a#5",
      "c6:6 a5:2 f5:8",
      "a#5:4 a5 g5 d5",
      "a5:4 g5 f5 d5",
      "e5:4 g5 c#5 a4",
      "d5:16",
    ],
    [
      "trumpet",
      0.6,
      -0.3,
      1,
      "f5:16",
      "a5:16",
      "d5:16",
      "f5:16",
      "g5:16",
      "f5:16",
      "e5:16",
      "c#5:16",
      "f5:16",
      "e5:16",
      "f5:16",
      "a5:16",
      "d5:16",
      "f5:16",
      "e5:16",
      "f5:16",
    ],
  ],
  beats: [
    [0.95, 0, "ride", "rideTurn"],
    [0.65, 1, "war", "warTurn"],
  ],
});
const bonus: Song = {
  bpm: 108,
  loop: false,
  gain: 1.43,
  patterns: { end: { low: "x..x..x.x.......", crash: "........x......." } },
  tracks: [
    { instrument: "brass", bars: ["d4+f4+a4:3 c4+e4+g4:3 e4+g4+c5:2 d4+a4+d5:8"] },
    { instrument: "hurdy", bars: ["d3:16"] },
  ],
  drums: [{ bars: ["end"] }],
};
/** They carry the king home. */
const over: Song = {
  bpm: 60,
  loop: false,
  reverb: 0.7,
  gain: 1.22,
  patterns: { steps: { low: "x.......x.......", tabor: "............x.x." } },
  tracks: [
    { instrument: "flute", bars: ["a5:6 g5:2 f5:8", "e5:6 d5:2 c5:8", "d5:16"] },
    { instrument: "hurdy", gain: 0.7, bars: ["d3+a3:16", "c3+g3:16", "d3+a3:16"] },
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
  music: { waiting, main, siege, crocs, dungeon, mayhem, feast, crown, bonus, over },
  // D, F, G, A and C fit over nearly every chord here.
  sounds: {
    shot: short(200, 3.75, { instrument: "lute", bars: ["f5:1 a5 c6:2 -:12"] }),
    combo: short(
      200,
      2.2,
      { instrument: "lute", bars: ["d5:1 f5 g5 a5 c6 d6:2 -:9"] },
      { instrument: "bell", bars: ["-:4 d6:12"], gain: 0.4 },
    ),
    award: short(
      170,
      2.21,
      { instrument: "lute", bars: ["d5:1 f5 g5 a5 c6:2 d6:10"] },
      { instrument: "brass", bars: ["-:4 f5+g5+a5:10 -:2"] },
    ),
    lock: short(
      150,
      5.56,
      { instrument: "strings", bars: ["d2:2 a2:14"] },
      { instrument: "brass", bars: ["-:4 d5+f5:2 f5+g5:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      1.92,
      { instrument: "brass", bars: ["f5+g5+a5:1 -:1 f5+g5+a5:1 -:1 g5+a5+c6:6 -:6"], gain: 1.2 },
      { instrument: "lute", bars: ["-:4 a5:1 c6 a5 c6 d6:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      2.17,
      { instrument: "brass", bars: ["f5:2 f5:1 f5 g5:2 a5:6 -:4"], gain: 0.9 },
      { instrument: "brass", bars: ["-:6 f5+g5+a5+c6:8 -:2"], gain: 1.2 },
      { instrument: "lute", bars: ["-:6 g5:1 a5 c6 a5 d6 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      2.39,
      { instrument: "lute", bars: ["d5:1 f5 g5 a5 f5 g5 a5 c6 g5 a5 c6 d6 d6:4"] },
      { instrument: "brass", bars: ["-:12 f5+g5+a5:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      1.43,
      { instrument: "brass", bars: ["d4+g#4+c#5:3 -:1 d4+g#4+c#5:3 -:1 d4+g#4+c#5:8"], gain: 1.3 },
      { instrument: "strings", bars: ["a2:4 a2 d2:8"], gain: 0.8 },
    ),
    start: short(
      150,
      1.5,
      { instrument: "brass", bars: ["f5:2 f5:1 g5 a5:4 g5:2 a5 c6:4"], gain: 1.3 },
      { instrument: "strings", bars: ["d2:4 a2 d2:8"], gain: 0.7 },
    ),
    save: short(170, 3.21, { instrument: "lute", bars: ["d6:1 c6 a5 c6 d6:12"] }),
    drain: short(
      110,
      1.54,
      { instrument: "brass", bars: ["c6:2 a5 g5 f5 d5:8"], gain: 1.1 },
      { instrument: "strings", bars: ["-:8 a2:2 d2:6"], gain: 0.8 },
    ),
  },
};
