import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * An adventure orchestra: horns, strings and flute, with marimba and big drums from the jungle.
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
  dew: { clave: "x.....x.........", low: "x..............." },
  dewTurn: { clave: "x.....x...x.....", low: "x.......x......." },
  trail: { low: "x..x..x.x..x..x.", clave: "x..x...x..x..x..", ride: "x...x...x...x..." },
  trailTurn: { low: "x..x..x.x.x.x.x.", clave: "x..x...x..x.xxxx", ride: "x...x...x...x..." },
  hunt: { low: "x.xx..x.x.xx..x.", tom: "..x...x...x..x.x", snare: "....x.......x..." },
  huntTurn: { low: "x.xx..x.x.xx.xxx", tom: "x.x.x.x.x.x.xxxx", crash: "x..............." },
  charge: {
    kick: "x..x..x.x..x..x.",
    snare: "....x..x....x...",
    ride: "x.x.x.x.x.x.x.x.",
    tom: "..x...x...x...x.",
  },
  chargeTurn: { kick: "x..x..x.x..x..x.", snare: "x.xxx.xxx.xxxxxx", crash: "x..............." },
  steps: { low: "x.......x.......", kick: "x.......x......." },
  stepsTurn: { low: "x.......x...x...", kick: "x.......x...x..." },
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

/** Dawn over the bay. The fences hum. */
const waiting = piece({
  bpm: 76,
  gain: 1.3,
  reverb: 0.6,
  chords: ["D", "G", "D", "A"],
  band: [
    ["strings", "X:16", 0.5],
    ["marimba", "a:4 c b d", 0.5, 0.3],
  ],
  tunes: [["flute", 0.8, -0.1, 0, "a5:6 f#5:2 d5:8", "b5:4 a5 g5:8", "f#5:6 e5:2 d5:8", "e5:16"]],
  beats: [[0.5, 0, "dew", "dewTurn"]],
});
/** Out on the perimeter road, windows up. */
const main = piece({
  bpm: 112,
  gain: 0.78,
  chords: ["D", "D", "G", "A", "Em", "D", "G", "A", "D", "C", "G", "D", "Em", "Em", "A", "D"],
  band: [
    ["bass", "1:3 1:1 5:4 1:3 1:1 5:4", 0.95],
    ["marimba", "a:2 c b d c b a c", 0.75, -0.3],
    ["strings", "X:16", 0.45, 0.2, 1],
  ],
  tunes: [
    [
      "brass",
      0.95,
      0.1,
      0,
      "d4:4 a4 d5:8",
      "c#5:4 a4 f#4:8",
      "b4:6 a4:2 g4:8",
      "a4:16",
      "b4:4 e5 g5:8",
      "f#5:6 e5:2 d5:8",
      "b4:4 d5 g5:8",
      "e5:16",
      "d5:4 a5 f#5:8",
      "g5:6 e5:2 c5:8",
      "d5:4 b4 g4:8",
      "a4:12 d5:4",
      "e5:4 g5 b5:8",
      "g5:6 f#5:2 e5:8",
      "c#5:4 e5 a5 g5",
      "d5:16",
    ],
    [
      "trumpet",
      0.6,
      -0.3,
      2,
      "f#5:16",
      "a5:16",
      "d5:16",
      "c#5:16",
      "e5:16",
      "a5:16",
      "b4:16",
      "c#5:16",
      "f#5:16",
      "e5:16",
      "b4:16",
      "f#5:16",
      "g5:16",
      "b4:16",
      "a4:16",
      "a5:16",
    ],
  ],
  beats: [
    [0.8, 0, "trail", "trailTurn"],
    [0.5, 1, "hunt", "huntTurn"],
  ],
});
/** Tracks in the mud, still filling with water. */
const hunt = piece({
  bpm: 126,
  gain: 1.01,
  chords: ["Dm", "Dm", "Bb", "C", "Dm", "Dm", "Gm", "A"],
  band: [
    ["strings", "1:1 1 5 1 1 1 5 1 1 1 5 1 1 5 1 5", 0.9],
    ["marimba", "a:1 b c b d c b c a b c b d c b c", 0.6, 0.35],
  ],
  tunes: [
    [
      "flute",
      1.0,
      -0.1,
      0,
      "d5:3 f5:1 a5:4 g5 f5",
      "e5:4 d5 a4:8",
      "d5:3 f5:1 a#5:4 a5 f5",
      "g5:4 e5 c5:8",
      "a5:3 a5:1 a5:4 g5 f5",
      "f5:4 e5 d5:8",
      "g5:4 a#5 d6:8",
      "c#6:4 a5 e5 c#5",
    ],
    [
      "brass",
      0.65,
      0.2,
      1,
      "d4:16",
      "a4:16",
      "a#4:16",
      "g4:16",
      "f4:16",
      "d4:16",
      "g4:16",
      "a4:16",
    ],
  ],
  beats: [[0.85, 0, "hunt", "huntTurn"]],
});
/** Three switches, and the manual is in the other building. */
const games = piece({
  bpm: 118,
  gain: 1.68,
  chords: ["Dm", "Am", "Dm", "Am", "Gm", "Dm", "E7", "A7"],
  band: [
    ["synth", "1:2 1 5 1 1 1 5 1", 0.8],
    ["muted", "X:1 -:3 X:1 -:3 X:1 -:3 X:1 -:3", 0.7, -0.3],
    ["marimba", "a:2 b c d c b a b", 0.5, 0.35],
  ],
  tunes: [
    [
      "clarinet",
      0.95,
      0.1,
      0,
      "a4:4 d5 f5:8",
      "e5:4 c5 a4:8",
      "d5:4 f5 a5:8",
      "g5:4 e5 c5:8",
      "a#5:4 g5 d5:8",
      "a5:4 f5 d5:8",
      "g#5:4 e5 b4 d5",
      "c#5:16",
    ],
  ],
  beats: [[0.8, 0, "trail", "trailTurn"]],
});
/** The water in the glass has started to shake. */
const feeding = piece({
  bpm: 134,
  gain: 1.04,
  chords: ["Dm", "Dm", "Eb", "Dm", "Gm", "Bb", "Eb", "A"],
  band: [
    ["strings", "1:2 1:1 1 5:2 1 1:2 1:1 1 5:2 5", 1],
    ["organ", "X:16", 0.45, -0.2],
    ["muted", "X:2 -:2 X -:2 X -:2 X -:2", 0.55, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0.05,
      0,
      "d4:6 a4:2 d5:8",
      "f5:4 e5 d5:8",
      "d#5:6 g5:2 a#5:8",
      "a5:12 f5:4",
      "g5:4 a#5 d5:8",
      "f5:6 d5:2 a#4:8",
      "g5:4 d#5 a#4:8",
      "a4:4 c#5 e5 g5",
    ],
  ],
  beats: [[0.95, 0, "charge", "chargeTurn"]],
});
/** They open doors now. */
const hunter = piece({
  bpm: 146,
  gain: 0.7,
  chords: ["Am", "Am", "F", "G", "Am", "F", "E7", "E7"],
  band: [
    ["bass", "1:1 1 5 1 1 1 5 1 1 1 5 1 1 5 1 5", 0.95],
    ["strings", "a:1 b c b a b c d c b a b c d c b", 0.6, 0.3],
  ],
  tunes: [
    [
      "trumpet",
      0.95,
      -0.1,
      0,
      "a4:2 -:2 a4 c5 e5:8",
      "d5:2 -:2 c5 b4 a4:8",
      "c5:2 -:2 f5 a5 c6:8",
      "b5:4 g5 d5:8",
      "e5:2 -:2 e5 a5 c6:8",
      "a5:4 f5 c5:8",
      "g#5:4 e5 b4 d5",
      "e5:16",
    ],
  ],
  beats: [
    [0.95, 0, "hunt", "huntTurn"],
    [0.5, 1, "charge", "chargeTurn"],
  ],
});
/** Everything with legs, in the same direction. */
const stomp = piece({
  bpm: 152,
  gain: 0.76,
  chords: ["D", "A", "G", "D", "C", "G", "A", "A"],
  band: [
    ["bass", "1:2 1 1 5 1 1 5 1", 1],
    ["marimba", "a:1 c b d a c b d a c b d a c b d", 0.65, -0.3],
    ["strings", "X:16", 0.45, 0.25, 1],
  ],
  tunes: [
    [
      "brass",
      1.05,
      0.05,
      0,
      "d5:3 d5:1 f#5:4 a5:8",
      "e5:3 c#5:1 e5:4 a5:8",
      "b5:4 a5 g5 d5",
      "f#5:16",
      "g5:3 e5:1 c5:4 g5:8",
      "b5:4 g5 d5:8",
      "a5:4 g5 e5 c#5",
      "a4:16",
    ],
  ],
  beats: [[1.0, 0, "charge", "chargeTurn"]],
});
/** The engine starts on the third try. */
const boat = piece({
  bpm: 130,
  gain: 1.08,
  chords: ["G", "D", "Em", "C", "G", "D", "C", "D"],
  band: [
    ["strings", "1:2 5 1 5 1 5 1 5", 0.9],
    ["piano", "a:1 b c d c b a b c d c b a b c d", 0.5, 0.3],
  ],
  tunes: [
    [
      "brass",
      1.0,
      0.1,
      0,
      "g4:4 b4 d5:8",
      "a4:4 d5 f#5:8",
      "g5:6 f#5:2 e5:8",
      "e5:4 c5 g4:8",
      "b4:4 d5 g5:8",
      "a5:6 f#5:2 d5:8",
      "e5:4 g5 c6:8",
      "a5:16",
    ],
  ],
  beats: [
    [0.85, 0, "trail", "trailTurn"],
    [0.5, 1, "hunt", "huntTurn"],
  ],
});
/** Run now. Look back later. */
const night = piece({
  bpm: 156,
  gain: 0.7,
  chords: ["Dm", "Bb", "C", "Dm", "Gm", "Dm", "A", "A", "Dm", "F", "C", "Gm", "Bb", "C", "A", "Dm"],
  band: [
    ["strings", "1:1 1 1 5 1 1 1 5 1 1 1 5 1 1 5 5", 1],
    ["organ", "X:16", 0.45, -0.15],
    ["marimba", "a:1 b c d c b a b c d c b a b c b", 0.5, 0.35, 1],
  ],
  tunes: [
    [
      "brass",
      1.1,
      0.05,
      0,
      "d5:8 a5",
      "a#5:6 a5:2 f5:8",
      "g5:4 e5 c5:8",
      "d5:12 a4:4",
      "a#4:4 d5 g5:8",
      "f5:6 e5:2 d5:8",
      "c#5:4 e5 a5 g5",
      "e5:16",
      "a5:8 d6",
      "c6:6 a5:2 f5:8",
      "g5:4 c6 e5:8",
      "d5:4 g5 a#5:8",
      "d6:6 a#5:2 f5:8",
      "g5:4 c6 e6 c6",
      "a5:4 e5 c#5 g5",
      "d5:16",
    ],
    [
      "trumpet",
      0.6,
      -0.3,
      1,
      "f5:16",
      "d5:16",
      "e5:16",
      "f5:16",
      "d5:16",
      "a5:16",
      "e5:16",
      "c#5:16",
      "f5:16",
      "f5:16",
      "e5:16",
      "d5:16",
      "f5:16",
      "e5:16",
      "e5:16",
      "a5:16",
    ],
  ],
  beats: [
    [0.95, 0, "charge", "chargeTurn"],
    [0.55, 1, "hunt", "huntTurn"],
  ],
});
const bonus: Song = {
  bpm: 108,
  loop: false,
  gain: 1.31,
  patterns: { end: { low: "x..x..x.x.......", crash: "........x......." } },
  tracks: [
    { instrument: "brass", bars: ["d4+f#4+a4:3 d4+f#4+a4:3 e4+a4+c#5:2 f#4+a4+d5:8"] },
    { instrument: "bass", bars: ["d2:6 a1:2 d2:8"] },
  ],
  drums: [{ bars: ["end"] }],
};
/** Rain again. */
const over: Song = {
  bpm: 66,
  loop: false,
  reverb: 0.6,
  gain: 1.35,
  tracks: [
    { instrument: "flute", bars: ["a5:6 f#5:2 d5:8", "g5:6 e5:2 c#5:8", "d5:16"] },
    { instrument: "strings", gain: 0.8, bars: ["d3+a3+f#4:16", "a2+e3+c#4:16", "d3+a3+f#4:16"] },
  ],
};
const short = (bpm: number, gain: number, ...tracks: Track[]): Song => ({
  bpm,
  loop: false,
  gain,
  tracks,
});
export const audio: TableAudio = {
  music: { waiting, main, hunt, games, feeding, hunter, stomp, boat, night, bonus, over },
  // D, E, G, A and B fit over nearly every chord here.
  sounds: {
    shot: short(200, 1.52, { instrument: "marimba", bars: ["e5:1 a5 b5:2 -:12"] }),
    combo: short(
      200,
      1.25,
      { instrument: "marimba", bars: ["d5:1 e5 g5 a5 b5 d6:2 -:9"] },
      { instrument: "bell", bars: ["-:4 d6:12"], gain: 0.4 },
    ),
    award: short(
      170,
      1.26,
      { instrument: "marimba", bars: ["d5:1 e5 g5 a5 b5:2 d6:10"] },
      { instrument: "brass", bars: ["-:4 e5+g5+a5:10 -:2"] },
    ),
    lock: short(
      150,
      5.56,
      { instrument: "strings", bars: ["d2:2 a2:14"] },
      { instrument: "brass", bars: ["-:4 d5+e5:2 e5+g5:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      1.77,
      { instrument: "brass", bars: ["e5+g5+a5:1 -:1 e5+g5+a5:1 -:1 g5+a5+b5:6 -:6"], gain: 1.2 },
      { instrument: "marimba", bars: ["-:4 a5:1 b5 a5 b5 d6:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      1.93,
      { instrument: "brass", bars: ["e5:2 e5:1 e5 g5:2 a5:6 -:4"], gain: 0.9 },
      { instrument: "brass", bars: ["-:6 e5+g5+a5+b5:8 -:2"], gain: 1.2 },
      { instrument: "marimba", bars: ["-:6 g5:1 a5 b5 a5 d6 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      1.23,
      { instrument: "marimba", bars: ["d5:1 e5 g5 a5 e5 g5 a5 b5 g5 a5 b5 d6 d6:4"] },
      { instrument: "brass", bars: ["-:12 e5+g5+a5:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      1.43,
      { instrument: "brass", bars: ["d4+g#4+c#5:3 -:1 d4+g#4+c#5:3 -:1 d4+g#4+c#5:8"], gain: 1.3 },
      { instrument: "strings", bars: ["a2:4 a2 d2:8"], gain: 0.8 },
    ),
    start: short(
      150,
      1.52,
      { instrument: "brass", bars: ["e5:2 e5:1 g5 a5:4 g5:2 a5 b5:4"], gain: 1.3 },
      { instrument: "strings", bars: ["d2:4 a2 d2:8"], gain: 0.7 },
    ),
    save: short(170, 1.35, { instrument: "marimba", bars: ["d6:1 b5 a5 b5 d6:12"] }),
    drain: short(
      110,
      1.57,
      { instrument: "brass", bars: ["b5:2 a5 g5 e5 d5:8"], gain: 1.1 },
      { instrument: "strings", bars: ["-:8 a2:2 d2:6"], gain: 0.8 },
    ),
  },
};
