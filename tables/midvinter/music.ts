import type { Instrument, Song, TableAudio, Track } from "@bumpers/format";

/**
 * A band from the farms: a keyed fiddle with a drone, bone flute, harp, bells and a big drum. Polskas in three, turned dark.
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
  snow: { low: "x...............", clave: "............x..." },
  snowTurn: { low: "x.......x.......", clave: "............x.x." },
  walk: { low: "x.......x..x....", tom: "....x.......x..." },
  walkTurn: { low: "x.......x..x....", tom: "....x...x.x.xxxx" },
  stamp: { low: "x..x..x...x..x..", clave: "x.....x.....x..." },
  stampTurn: { low: "x..x..x...x.x.x.", tom: "........x.x.xxxx", clave: "x.....x.....x..." },
  wolf: { low: "x.x...x.x.x...x.", tom: "...x.x.....x.x.." },
  wolfTurn: { low: "x.x...x.x.x...x.", tom: "...x.x..xxxxxxxx" },
  ride: { low: "x..xx..xx..xx..x", snare: "..x..x..x..x..x." },
  rideTurn: { low: "x..xx..xx..xx.xx", snare: "..x..x..xxxxxxxx", crash: "x..............." },
  dawn: { low: "x...x...x...x...", snare: "....x..x....x.xx", hat: "x.x.x.x.x.x.x.x." },
  dawnTurn: { low: "x...x...x...x...", snare: "....x..xx.xxxxxx", crash: "x..............." },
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

/** Snow, and nobody on the road. */
const waiting = piece({
  bpm: 60,
  gain: 2.0,
  reverb: 0.7,
  chords: ["Dm", "C", "Gm", "Dm"],
  band: [
    ["strings", "X:16", 0.5],
    ["lute", "a:4 c b d", 0.45, 0.3],
  ],
  tunes: [["flute", 0.6, 0.1, 0, "d5:10 e5:2 f5:4", "e5:8 c5", "d5:6 a#4:2 g4:8", "a4:16"]],
  beats: [[0.6, 0, "snow", "snowTurn"]],
});
/** A polska to keep awake by. The drone never stops. */
const main = piece({
  bpm: 112,
  gain: 1.04,
  chords: [
    "Dm",
    "Dm",
    "C",
    "Dm",
    "Dm",
    "F",
    "C",
    "Am",
    "F",
    "C",
    "Dm",
    "A7",
    "Gm",
    "Dm",
    "Am",
    "Dm",
  ],
  band: [
    ["hurdy", "1:16", 0.4, -0.15],
    ["lute", "a:2 c d c b c d c", 0.5, 0.35],
    ["bass", "1:6 1:2 5:4 1", 0.8, 0, 1],
  ],
  tunes: [
    [
      "hurdy",
      0.9,
      0.05,
      0,
      "d4:3 e4:1 f4:4 a4:3 g4:1 f4:4",
      "e4:2 f4 g4 e4 d4:8",
      "c4:3 d4:1 e4:4 g4:3 e4:1 c4:4",
      "d4:2 e4 f4 e4 d4:8",
      "d4:3 f4:1 a4:4 d5:3 c5:1 a4:4",
      "c5:2 a4 f4 a4 c5:8",
      "e4:3 g4:1 c5:4 b4:2 a4 g4 e4",
      "a4:12 -:4",
      "a4:3 c5:1 f5:4 e5:2 d5 c5 a4",
      "g4:3 c5:1 e5:4 d5:2 c5 b4 g4",
      "f4:3 a4:1 d5:4 c5:2 a#4 a4 f4",
      "e4:2 g4 c#5 e5 a4:8",
      "g4:3 a#4:1 d5:4 a#4:2 a4 g4 a#4",
      "a4:3 f4:1 d4:4 f4:2 e4 d4 f4",
      "e4:2 c4 e4 a4 c5:4 a4",
      "d4:12 -:4",
    ],
    [
      "flute",
      0.5,
      -0.35,
      1,
      "a5:16",
      "g5:16",
      "g5:16",
      "f5:16",
      "a5:16",
      "c6:16",
      "g5:16",
      "e5:16",
      "f5:16",
      "g5:16",
      "a5:16",
      "g5:16",
      "a#5:16",
      "a5:16",
      "c6:16",
      "a5:16",
    ],
    [
      "strings",
      0.5,
      0.3,
      2,
      "d4:16",
      "d4:16",
      "c4:16",
      "d4:16",
      "f4:16",
      "f4:16",
      "e4:16",
      "e4:16",
      "a4:16",
      "g4:16",
      "f4:16",
      "e4:16",
      "g4:16",
      "f4:16",
      "e4:16",
      "d4:16",
    ],
  ],
  beats: [
    [0.75, 0, "walk", "walkTurn"],
    [0.5, 1, "stamp", "stampTurn"],
  ],
});
/** He plays the eleventh tune. Do not listen to the end. */
const nacken = piece({
  bpm: 138,
  gain: 1.61,
  reverb: 0.45,
  chords: ["Am", "Am", "Dm", "E7", "Am", "F", "Dm", "E7"],
  band: [
    ["hurdy", "1:16", 0.42, 0.2],
    ["bass", "1:4 1 5 1", 0.8],
  ],
  tunes: [
    [
      "hurdy",
      0.95,
      -0.05,
      0,
      "a4:1 b4 c5 b4 a4 e4 a4 b4 c5 d5 e5 d5 c5 b4 a4 e4",
      "a4:1 c5 e5 a5 e5 c5 a4 c5 b4 a4 g#4 b4 a4:4",
      "d5:1 f5 a5 f5 d5 a4 d5 f5 e5 d5 c5 b4 a4:4",
      "g#4:1 b4 d5 e5 d5 b4 g#4 e4 g#4 b4 e5 d5 b4:4",
      "a4:1 b4 c5 d5 e5 f5 e5 d5 c5 b4 a4 b4 c5 d5 e5 c5",
      "f5:1 e5 d5 c5 a4 c5 f5 a5 g5 f5 e5 d5 c5:4",
      "d5:1 e5 f5 g5 a5 f5 d5 a4 f4 a4 d5 f5 a5:4",
      "g#5:1 e5 b4 e5 g#4 b4 d5 f5 e5 d5 b4 g#4 e4:4",
    ],
    [
      "flute",
      0.45,
      0.35,
      1,
      "e5:16",
      "c5:16",
      "a4:16",
      "b4:16",
      "e5:16",
      "f5:16",
      "f5:16",
      "e5:16",
    ],
  ],
  beats: [[0.75, 0, "stamp", "stampTurn"]],
});
/** A voice between the trees, always a little further in. */
const huldra = piece({
  bpm: 84,
  gain: 2.51,
  reverb: 0.65,
  chords: ["Dm", "Gm", "A7", "Dm", "F", "Gm", "A7", "Dm"],
  band: [
    ["lute", "a:2 b c d c b c b", 0.65, -0.3],
    ["strings", "X:16", 0.4],
  ],
  tunes: [
    [
      "flute",
      0.85,
      0.1,
      0,
      "a4:6 d5:2 f5:8",
      "g5:6 f5:2 d5:8",
      "e5:4 c#5 a4:8",
      "d5:12 -:4",
      "c5:6 f5:2 a5:8",
      "a#5:6 g5:2 d5:8",
      "e5:2 g5 f5 e5 c#5:4 a4",
      "d5:12 -:4",
    ],
    ["bell", 0.45, 0.4, 1, "d6:16", "g5:16", "a5:16", "d6:16", "c6:16", "d6:16", "a5:16", "f5:16"],
  ],
  beats: [[0.6, 0, "snow", "snowTurn"]],
});
/** They run in a line, each in the tracks of the one in front. */
const wolves = piece({
  bpm: 152,
  gain: 0.93,
  chords: ["Dm", "Dm", "Eb", "Dm", "Gm", "Dm", "Eb", "A7"],
  band: [
    ["bass", "1:2 1:1 1 1:2 5 1:2 1:1 1 1:2 5", 1],
    ["hurdy", "1:3 1:3 1:2 1:3 1:3 1:2", 0.45, 0.25],
  ],
  tunes: [
    [
      "hurdy",
      0.9,
      -0.05,
      0,
      "d4:2 f4 a4:4 g4:2 f4 d4:4",
      "d4:2 f4 a4 d5 c5:4 a4",
      "d#4:2 g4 a#4:4 d#5:2 d5 a#4:4",
      "a4:2 g4 f4 e4 d4:8",
      "g4:2 a#4 d5:4 g5:2 f5 d5:4",
      "f5:2 d5 a4 f4 d4:8",
      "d#5:2 d5 a#4 g4 d#4:4 g4",
      "a4:2 c#5 e5 g5 a5:8",
    ],
    [
      "strings",
      0.55,
      0.3,
      1,
      "a4:16",
      "a4:16",
      "a#4:16",
      "a4:16",
      "d5:16",
      "a4:16",
      "g4:16",
      "e4:16",
    ],
  ],
  beats: [[0.95, 0, "wolf", "wolfTurn"]],
});
/** Somebody is ringing in the empty church. */
const grim = piece({
  bpm: 92,
  gain: 2.04,
  reverb: 0.65,
  chords: ["Gm", "Dm", "Eb", "D7", "Gm", "Cm", "D7", "Gm"],
  band: [
    ["organ", "X:16", 0.6, -0.1],
    ["bass", "1:8 5", 0.85],
  ],
  tunes: [
    [
      "bell",
      0.8,
      0.1,
      0,
      "g4:4 a#4 d5:8",
      "f4:4 a4 d5:8",
      "d#5:4 a#4 g4:8",
      "f#4:4 a4 c5:8",
      "g5:4 d5 a#4:8",
      "c5:4 d#5 g5:8",
      "f#5:4 d5 a4:8",
      "g4:16",
    ],
    [
      "hurdy",
      0.6,
      -0.25,
      1,
      "g3:16",
      "d3:16",
      "d#3:16",
      "d3:16",
      "g3:16",
      "c4:16",
      "d4:16",
      "g3:16",
    ],
  ],
  beats: [[0.7, 0, "walk", "walkTurn"]],
});
/** The weight on your chest has a name. */
const mara = piece({
  bpm: 70,
  gain: 3.42,
  reverb: 0.7,
  chords: ["Dm", "Eb", "Dm", "Ab", "Dm", "Eb", "Gm", "A7"],
  band: [
    ["strings", "1:3 -:1 1:3 -:1 1:3 -:1 1:3 -:1", 0.8],
    ["hurdy", "1:16", 0.35],
  ],
  tunes: [
    [
      "flute",
      0.7,
      0.2,
      0,
      "d4:12 d#4:4",
      "g4:12 d#4:4",
      "f4:12 e4:4",
      "d#4:16",
      "a4:12 g#4:4",
      "a#4:12 g4:4",
      "d5:12 a#4:4",
      "c#5:16",
    ],
    [
      "bell",
      0.35,
      -0.4,
      0,
      "-:8 a5:8",
      "-:8 a#5:8",
      "-:8 a5:8",
      "-:8 g#5:8",
      "-:8 f5:8",
      "-:8 g5:8",
      "-:8 a#5:8",
      "-:8 g5:8",
    ],
  ],
  beats: [[0.7, 0, "snow", "snowTurn"]],
});
/** Lie down in the road, and do not look up. */
const hunt = piece({
  bpm: 168,
  gain: 0.9,
  chords: ["Dm", "C", "Dm", "C", "F", "C", "Gm", "A7"],
  band: [
    ["bass", "1:1 1 1 5 1 1 1 5 1 1 1 5 1 1 5 5", 1],
    ["hurdy", "1:2 1:1 1 1:2 1:1 1 1:2 1:1 1 1:2 1:1 1", 0.45, 0.25],
  ],
  tunes: [
    [
      "brass",
      1.0,
      0,
      0,
      "d4:6 a4:2 d5:8",
      "e5:4 c5 g4:8",
      "f5:6 e5:2 d5:8",
      "c5:4 g4 e4:8",
      "a4:6 c5:2 f5:8",
      "g5:4 e5 c5:8",
      "d5:4 a#4 g4:8",
      "a4:4 c#5 e5 g5",
    ],
    [
      "hurdy",
      0.7,
      -0.3,
      1,
      "d5:1 f5 a5 f5 d5 f5 a5 f5 d5 f5 a5 f5 d5 e5 f5 g5",
      "e5:1 g5 c6 g5 e5 g5 c6 g5 e5 d5 c5 d5 e5:4",
      "f5:1 a5 d6 a5 f5 a5 d6 a5 f5 e5 d5 e5 f5:4",
      "e5:1 g5 c6 g5 e5 g5 c6 g5 e5 d5 c5 b4 c5:4",
      "f5:1 a5 c6 a5 f5 a5 c6 a5 f5 g5 a5 g5 f5:4",
      "e5:1 g5 c6 g5 e5 g5 c6 g5 g5 e5 d5 e5 c5:4",
      "d5:1 g5 a#5 g5 d5 g5 a#5 g5 d5 c5 a#4 c5 d5:4",
      "c#5:1 e5 g5 e5 a4 c#5 e5 g5 a5 g5 e5 c#5 a4:4",
    ],
  ],
  beats: [[1.0, 0, "ride", "rideTurn"]],
});
/** They dance in there. A night with them is a hundred years. */
const mountain = piece({
  bpm: 144,
  gain: 1.03,
  chords: ["Gm", "Gm", "F", "Dm", "Gm", "Bb", "F", "D7"],
  band: [
    ["bass", "1:2 1 5 1 1 1 5 1", 1],
    ["hurdy", "1:4 1 1 1", 0.5, -0.2],
  ],
  tunes: [
    [
      "hurdy",
      0.95,
      0.1,
      0,
      "g4:3 a#4:1 d5:4 d5:2 c5 a#4 a4",
      "g4:2 a4 a#4 c5 d5:8",
      "c5:3 a4:1 f4:4 a4:2 c5 f5 e5",
      "d5:2 a4 f4 a4 d4:8",
      "g5:3 f5:1 d5:4 a#4:2 c5 d5 f5",
      "d5:2 a#4 f4 a#4 d5:8",
      "c5:2 f5 a5 g5 f5 e5 c5 a4",
      "f#4:2 a4 d5 c5 a4:8",
    ],
    [
      "brass",
      0.6,
      -0.25,
      1,
      "g3:8 d4",
      "g3:16",
      "f3:8 c4",
      "d3:16",
      "g3:8 d4",
      "a#3:16",
      "f3:16",
      "d4:16",
    ],
  ],
  beats: [
    [0.95, 0, "stamp", "stampTurn"],
    [0.55, 1, "dawn", "dawnTurn"],
  ],
});
/** The sky moves, and there is a sound like silk. */
const lights = piece({
  bpm: 126,
  gain: 1.74,
  reverb: 0.5,
  chords: ["D", "A7", "Em", "G", "D", "A7", "G", "A7"],
  band: [
    ["synth", "X:16", 0.5, -0.2],
    ["lute", "a:1 c b d c a b c d c b a c b d c", 0.55, 0.3],
  ],
  tunes: [
    [
      "bell",
      0.8,
      0.1,
      0,
      "f#5:4 a5 d6:8",
      "e5:4 a5 c#6:8",
      "g5:4 b5 e6:8",
      "d6:4 b5 g5:8",
      "a5:4 f#5 d5:8",
      "c#6:4 a5 e5:8",
      "b5:4 g5 d5:8",
      "e5:4 a5 c#6 e6",
    ],
    [
      "flute",
      0.55,
      -0.3,
      1,
      "d5:16",
      "c#5:16",
      "b4:16",
      "d5:16",
      "f#5:16",
      "e5:16",
      "d5:16",
      "c#5:16",
    ],
  ],
  beats: [[0.7, 0, "dawn", "dawnTurn"]],
});
/** Seven candles, twelve hours, no sleep. */
const lussi = piece({
  bpm: 134,
  gain: 1.36,
  chords: ["Dm", "Bb", "C", "Dm", "Gm", "Dm", "A7", "A7"],
  band: [
    ["organ", "X:16", 0.45, -0.15],
    ["strings", "1:1 5 1 5 1 5 1 5 1 5 1 5 1 5 1 5", 0.8],
  ],
  tunes: [
    [
      "hurdy",
      0.95,
      0,
      0,
      "a4:4 a4:2 d5 f5:4 e5",
      "d5:4 a#4 f4:8",
      "g4:4 g4:2 c5 e5:4 d5",
      "a4:12 -:4",
      "a#4:4 d5 g5:8",
      "f5:4 d5 a4:8",
      "g4:4 a4 c#5 e5",
      "a5:12 -:4",
    ],
    ["bell", 0.6, 0.3, 1, "d6:16", "d6:16", "c6:16", "a5:16", "a#5:16", "a5:16", "g5:16", "a5:16"],
  ],
  beats: [
    [0.9, 0, "stamp", "stampTurn"],
    [0.5, 1, "ride", "rideTurn"],
  ],
});
/** She turned. From tomorrow, a rooster step longer each day. */
const sunrise = piece({
  bpm: 140,
  gain: 1.1,
  chords: ["D", "G", "D", "A7", "D", "G", "Em", "A7"],
  band: [
    ["bass", "1:2 1 5 1 1 1 5 1", 1],
    ["hurdy", "1:16", 0.4, -0.2],
    ["lute", "a:1 b c d c b a b c d c b a b c d", 0.5, 0.3],
  ],
  tunes: [
    [
      "hurdy",
      0.95,
      0.05,
      0,
      "d5:3 e5:1 f#5:4 a5:3 g5:1 f#5:4",
      "g5:2 f#5 e5 d5 b4:8",
      "a4:3 d5:1 f#5:4 e5:2 d5 c#5 d5",
      "e5:12 -:4",
      "f#5:3 g5:1 a5:4 d6:3 c#6:1 a5:4",
      "b5:2 a5 g5 f#5 g5:8",
      "e5:2 g5 b5 a5 g5 f#5 e5 g5",
      "c#5:4 e5 a5 g5",
    ],
    [
      "brass",
      0.75,
      -0.25,
      0,
      "d4:16",
      "g4:16",
      "f#4:16",
      "e4:16",
      "a4:16",
      "b4:16",
      "g4:16",
      "a4:16",
    ],
    [
      "flute",
      0.5,
      0.35,
      1,
      "a5:16",
      "b5:16",
      "a5:16",
      "c#6:16",
      "d6:16",
      "d6:16",
      "b5:16",
      "a5:16",
    ],
  ],
  beats: [[1.0, 0, "dawn", "dawnTurn"]],
});
const bonus: Song = {
  bpm: 112,
  loop: false,
  gain: 1.59,
  patterns: { end: { low: "x..x..x.x.......", crash: "........x......." } },
  tracks: [
    { instrument: "hurdy", bars: ["d4+a4:3 f4+a4:1 g4+a#4:4 d4+a4+d5:8"] },
    { instrument: "bass", bars: ["d2:6 a2:2 d2:8"] },
  ],
  drums: [{ bars: ["end"] }],
};
/** The candles are out. Somebody closes the door from outside. */
const over: Song = {
  bpm: 58,
  loop: false,
  reverb: 0.65,
  gain: 1.44,
  tracks: [
    { instrument: "flute", bars: ["a4:6 f4:2 d4:8", "g4:4 f4 e4:8", "d4:16"] },
    {
      instrument: "strings",
      gain: 0.8,
      bars: ["d3+a3+f4:16", "a#2+g3+d4:8 a2+e3+c#4", "d3+a3+d4:16"],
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
    nacken,
    huldra,
    wolves,
    grim,
    mara,
    hunt,
    mountain,
    lights,
    lussi,
    sunrise,
    bonus,
    over,
  },
  // D, E, G, A and C fit over nearly every chord here.
  sounds: {
    shot: short(200, 1.11, { instrument: "bell", bars: ["e5:1 a5 c6:2 -:12"] }),
    combo: short(
      200,
      0.99,
      { instrument: "bell", bars: ["d5:1 e5 g5 a5 c6 d6:2 -:9"] },
      { instrument: "bell", bars: ["-:4 d6:12"], gain: 0.4 },
    ),
    award: short(
      170,
      1.03,
      { instrument: "bell", bars: ["d5:1 e5 g5 a5 c6:2 d6:10"] },
      { instrument: "hurdy", bars: ["-:4 e5+g5+a5:10 -:2"] },
    ),
    lock: short(
      150,
      6.29,
      { instrument: "strings", bars: ["d2:2 a2:14"] },
      { instrument: "hurdy", bars: ["-:4 d5+e5:2 e5+g5:6 -:4"], gain: 0.8 },
    ),
    jackpot: short(
      180,
      1.9,
      { instrument: "hurdy", bars: ["e5+g5+a5:1 -:1 e5+g5+a5:1 -:1 g5+a5+c6:6 -:6"], gain: 1.2 },
      { instrument: "bell", bars: ["-:4 a5:1 c6 a5 c6 d6:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      2.14,
      { instrument: "brass", bars: ["e5:2 e5:1 e5 g5:2 a5:6 -:4"], gain: 0.9 },
      { instrument: "hurdy", bars: ["-:6 e5+g5+a5+c6:8 -:2"], gain: 1.2 },
      { instrument: "bell", bars: ["-:6 g5:1 a5 c6 a5 d6 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      1.02,
      { instrument: "bell", bars: ["d5:1 e5 g5 a5 e5 g5 a5 c6 g5 a5 c6 d6 d6:4"] },
      { instrument: "hurdy", bars: ["-:12 e5+g5+a5:4"], gain: 1.3 },
    ),
    alarm: short(
      140,
      2.72,
      { instrument: "hurdy", bars: ["g#3+d4+f4:3 -:1 g#3+d4+f4:3 -:1 g#3+d4+f4:8"], gain: 1.3 },
      { instrument: "strings", bars: ["a2:4 a2 d2:8"], gain: 0.8 },
    ),
    start: short(
      150,
      2.05,
      { instrument: "hurdy", bars: ["e5:2 e5:1 g5 a5:4 g5:2 a5 c6:4"], gain: 1.3 },
      { instrument: "strings", bars: ["d2:4 a2 d2:8"], gain: 0.7 },
    ),
    save: short(170, 0.9, { instrument: "bell", bars: ["d6:1 c6 a5 c6 d6:12"] }),
    drain: short(
      110,
      1.43,
      { instrument: "flute", bars: ["c6:2 a5 g5 e5 d5:8"], gain: 1.1 },
      { instrument: "strings", bars: ["-:8 a2:2 d2:6"], gain: 0.8 },
    ),
    troll: short(
      120,
      5.2,
      { instrument: "strings", bars: ["d2+g#2:2 d2:2 c#2:12"], gain: 1.3 },
      { instrument: "hurdy", bars: ["d3+d#3:3 -:13"], gain: 0.8 },
    ),
    howl: short(90, 1.46, {
      instrument: "flute",
      bars: ["a4:1 c5 d5:4 d#5:4 d5:2 a4:4"],
      gain: 1.1,
    }),
    bell: short(
      110,
      1.62,
      { instrument: "bell", bars: ["d5+a5:6 g4+d5:10"], gain: 1.2 },
      { instrument: "organ", bars: ["d3+a3:10 -:6"], gain: 0.4 },
    ),
  },
};
