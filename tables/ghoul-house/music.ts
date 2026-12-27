import type { Song, TableAudio, Track } from "@bumpers/format";

/**
 * The band of a haunted cinema: theatre organ, harpsichord, a xylophone made of bones, double
 * bass, and something that sings in the attic. All tunes are written for this table.
 * Layer 0 always plays; layers 1 and 2 join when the game gets more intense.
 */
type Chord = "Am" | "Dm" | "E" | "F" | "C" | "G" | "Bb" | "Gm" | "A" | "Em" | "Go";
/** Four notes for broken chords, root and fifth for the bass, and the chord itself. */
const CHORDS: Record<Chord, readonly [string, string, string, string, string, string, string]> = {
  Am: ["a3", "c4", "e4", "a4", "a1", "e2", "a3+c4+e4"],
  Dm: ["a3", "d4", "f4", "a4", "d2", "a2", "a3+d4+f4"],
  E: ["g#3", "b3", "e4", "g#4", "e2", "b1", "g#3+b3+e4"],
  F: ["a3", "c4", "f4", "a4", "f2", "c2", "a3+c4+f4"],
  C: ["g3", "c4", "e4", "g4", "c2", "g2", "g3+c4+e4"],
  G: ["g3", "b3", "d4", "g4", "g1", "d2", "g3+b3+d4"],
  Bb: ["f3", "a#3", "d4", "f4", "a#1", "f2", "f3+a#3+d4"],
  Gm: ["g3", "a#3", "d4", "g4", "g1", "d2", "g3+a#3+d4"],
  A: ["a3", "c#4", "e4", "a4", "a1", "e2", "a3+c#4+e4"],
  Em: ["g3", "b3", "e4", "g4", "e2", "b1", "g3+b3+e4"],
  // The chord that plays when somebody opens the wrong door.
  Go: ["g#3", "b3", "d4", "f4", "g#1", "d2", "g#3+b3+d4+f4"],
};
/** Writes the same figure for every chord: a b c d are its notes, 1 root, 5 fifth, X the chord. */
const figure = (chords: readonly Chord[], pattern: string): string[] =>
  chords.map((c) =>
    pattern.replace(
      /(?<=^| )[abcd15X](?=[: ]|$)/g,
      (k) => CHORDS[c]["abcd15X".indexOf(k)] as string,
    ),
  );
const repeat = (n: number, ...bars: string[]): string[] =>
  Array.from({ length: n }, (_, i) => bars[i % bars.length] as string);

const patterns: Song["patterns"] = {
  tock: { clave: "x.......o......." },
  creep: { kick: "x.......x.......", clave: "....x.......x.o.", brush: "x.o.x.o.x.o.x.o." },
  creepTurn: { kick: "x.......x...x...", clave: "....x...x.x.xxxx", brush: "x.o.x.o.x.o.x.o." },
  swing: { snare: "....x.......x...", ride: "x...x..ox...x..o", kick: "x.......x......." },
  swingTurn: { snare: "....x.....o.xxxx", ride: "x...x..ox...x...", kick: "x.......x...x..." },
  skate: { kick: "x...x...x...x...", snare: "....x.......x...", open: "..x...x...x...x." },
  skateTurn: { kick: "x...x...x...x...", snare: "....x..x.x.xxxxx", open: "..x...x...x....." },
  rock: { kick: "x.....x.x.x.....", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." },
  rockTurn: { kick: "x.....x.x.x.....", snare: "....x...x.x.xxxx", tom: "........x.x.x.x." },
  chase: { kick: "x...x...x...x...", snare: "..o...x...o...x.", tom: "x..x..x.x..x..x." },
  crash: { crash: "x...............", kick: "x...x...x...x...", snare: "..o...x...o...x." },
};

const WAIT: Chord[] = ["Am", "F", "Dm", "E"];
/** Granny's clock, and somebody practising in the cellar. */
const waiting: Song = {
  bpm: 84,
  loop: true,
  patterns,
  reverb: 0.6,
  gain: 1.6,
  tracks: [
    { instrument: "harpsichord", gain: 0.8, pan: -0.2, bars: figure(WAIT, "a:2 b c d c b a b") },
    {
      instrument: "theremin",
      gain: 0.5,
      pan: 0.2,
      bars: ["e5:12 d5:2 c5", "a4:16", "f5:8 e5:4 d5", "b4:16"],
    },
    { instrument: "upright", gain: 0.5, bars: figure(WAIT, "1:8 5") },
  ],
  drums: [{ bars: repeat(4, "tock"), gain: 0.5 }],
};

const MAIN: Chord[] = [
  ...(["Am", "Am", "Dm", "Am", "F", "Dm", "E", "E"] as const),
  ...(["C", "G", "Am", "E", "F", "Dm", "E", "Am"] as const),
];
/** The house at night, on tiptoe and in slippers. */
const main: Song = {
  bpm: 124,
  loop: true,
  swing: 0.62,
  patterns,
  reverb: 0.35,
  gain: 1.18,
  tracks: [
    { instrument: "upright", gain: 0.9, bars: figure(MAIN, "1:4 -:2 5 1:4 5") },
    {
      instrument: "bones",
      pan: 0.15,
      bars: [
        "a4:2 -:2 e5 a4 c5:4 b4:2 a4",
        "e5:4 d#5:2 e5 a4:8",
        "d5:2 -:2 a5 d5 f5:4 e5:2 d5",
        "c5:4 b4:2 c5 a4:8",
        "a5:2 f5 c5 f5 a5:4 g5:2 f5",
        "f5:2 d5 a4 d5 f5:8",
        "e5:2 d5 b4 g#4 e5:4 g#5",
        "b5:2 g#5 e5 d5 b4:8",
        "g5:4 e5:2 g5 c6:4 g5",
        "d5:4 b4:2 d5 g5:8",
        "a5:2 e5 c5 e5 a5:4 c6:2 a5",
        "g#5:4 e5:2 g#5 b5:8",
        "a5:2 c6 a5 f5 c5:4 f5",
        "d5:2 f5 a5 f5 d5:4 a4",
        "b4:2 e5 g#5 b5 g#5 e5 d5 b4",
        "a4:4 e4 a4:8",
      ],
    },
    { instrument: "harpsichord", gain: 0.55, pan: -0.3, bars: figure(MAIN, "-:4 X:4 -:4 X:4") },
    { instrument: "organ", layer: 1, gain: 0.7, pan: -0.1, bars: figure(MAIN, "X:14 -:2") },
    {
      instrument: "theremin",
      layer: 2,
      gain: 0.75,
      pan: 0.3,
      bars: [
        "-:16",
        "-:8 e5",
        "f5:12 e5:4",
        "e5:16",
        "-:16",
        "-:8 a5",
        "g#5:12 f5:4",
        "e5:16",
        "e5:16",
        "d5:12 b4:4",
        "c5:16",
        "b4:16",
        "a5:12 f5:4",
        "d5:16",
        "e5:12 g#5:4",
        "a5:12 -:4",
      ],
    },
  ],
  drums: [
    { bars: repeat(16, "creep", "creep", "creep", "creepTurn"), gain: 0.75 },
    { layer: 1, bars: repeat(16, "swing", "swing", "swing", "swingTurn"), gain: 0.5 },
  ],
};
/** The pianist at the silent films, who has only one hurry. */
const FILM: Chord[] = ["Am", "E", "Am", "Go", "Dm", "Am", "Go", "E"];
const film: Song = {
  bpm: 152,
  loop: true,
  patterns,
  reverb: 0.3,
  gain: 0.94,
  tracks: [
    { instrument: "upright", gain: 0.85, bars: figure(FILM, "1:4 5 1 5") },
    {
      instrument: "piano",
      pan: 0.1,
      bars: [
        "a4:1 c5 e5 a5 e5:2 c5 a4:4 e5",
        "g#4:1 b4 e5 g#5 e5:2 b4 g#4:4 b4",
        "a4:1 c5 e5 a5 c6:2 a5 e5:4 c5",
        "b4:2 d5 f5 g#5 f5:4 d5",
        "f5:1 a5 d6 a5 f5:2 d5 a4:4 d5",
        "e5:1 a5 c6 a5 e5:2 c5 a4:4 c5",
        "d5:2 f5 g#5 b5 g#5 f5 d5 b4",
        "e5:2 g#5 b5 g#5 e5:4 e4",
      ],
    },
    { instrument: "piano", gain: 0.5, pan: -0.25, bars: figure(FILM, "-:4 X:2 -:2 -:4 X:2 -:2") },
    { instrument: "organ", layer: 1, gain: 1.5, pan: -0.15, bars: figure(FILM, "X:6 -:2 X:6 -:2") },
    {
      instrument: "theremin",
      layer: 2,
      gain: 0.45,
      pan: 0.3,
      bars: [
        "a4:4 e5:12",
        "g#5:12 e5:4",
        "a5:16",
        "g#5:8 f5",
        "f5:4 a5:12",
        "e5:16",
        "d5:8 f5",
        "e5:16",
      ],
    },
  ],
  drums: [
    { bars: repeat(8, "swing", "swing", "swing", "swingTurn"), gain: 0.6 },
    { layer: 2, bars: repeat(8, "chase"), gain: 0.7 },
  ],
};
/** Ghouls on roller skates. */
const GARAGE: Chord[] = ["Dm", "Dm", "Gm", "Dm", "Bb", "C", "Dm", "A"];
const garage: Song = {
  bpm: 128,
  loop: true,
  patterns,
  gain: 1,
  tracks: [
    { instrument: "bass", gain: 0.85, bars: figure(GARAGE, "1:2 1 5 1 1 1 5 5") },
    {
      instrument: "organ",
      gain: 1.1,
      pan: -0.2,
      bars: figure(GARAGE, "-:2 X:2 -:2 X:1 -:1 X:2 -:2 X:2 -:2"),
    },
    {
      instrument: "bones",
      gain: 1.15,
      pan: 0.2,
      bars: [
        "d5:3 f5 a5:2 d5 f5:2 a5:4",
        "d6:4 a5:2 f5 d5:8",
        "g5:3 a#5 d6:2 a#5 g5 d5:4",
        "f5:4 d5:2 f5 a5:8",
        "a#5:3 f5 d5:2 f5 a#5 d6:4",
        "c6:3 g5 e5:2 g5 c6 g5:4",
        "a5:2 f5 d5 f5 a5 d6 a5 f5",
        "e5:2 a5 c#6 a5 e5:8",
      ],
    },
    {
      instrument: "brass",
      layer: 1,
      gain: 0.75,
      pan: -0.1,
      bars: figure(GARAGE, "X:2 -:4 X:2 -:4 X:4"),
    },
    {
      instrument: "theremin",
      layer: 2,
      gain: 1,
      pan: 0.3,
      bars: ["a5:16", "f5:16", "g5:16", "a5:16", "f5:16", "g5:16", "f5:16", "e5:16"],
    },
  ],
  drums: [
    { bars: repeat(8, "skate", "skate", "skate", "skateTurn"), gain: 0.85 },
    { layer: 1, bars: repeat(8, "crash", "chase", "chase", "chase"), gain: 0.4 },
  ],
};
/** Rummaging in the chest while the telephone rings. */
const CHEST: Chord[] = ["C", "Am", "F", "G", "Em", "Am", "Dm", "G"];
const chest: Song = {
  bpm: 156,
  loop: true,
  patterns,
  gain: 1.1,
  tracks: [
    { instrument: "upright", gain: 0.95, bars: figure(CHEST, "1:4 5 1 5") },
    {
      instrument: "harpsichord",
      gain: 1.1,
      pan: 0.1,
      bars: [
        "c5:2 e5 g5 e5 c6:4 g5",
        "a5:2 e5 c5 e5 a5:8",
        "f5:2 a5 c6 a5 f5:4 c5",
        "b4:2 d5 g5 d5 b5:8",
        "g5:2 b5 e5 g5 b4:4 e5",
        "c5:2 e5 a5 e5 c5:8",
        "d5:2 f5 a5 f5 d6:4 a5",
        "g5:2 b5 d6 b5 g5:4 g4",
      ],
    },
    { instrument: "bones", gain: 0.6, pan: -0.3, bars: figure(CHEST, "-:4 X:2 X -:4 X:4") },
    {
      instrument: "bell",
      layer: 1,
      gain: 0.7,
      pan: 0.4,
      bars: figure(CHEST, "d:1 c d c d c d c -:8"),
    },
  ],
  drums: [
    { bars: repeat(8, "swing", "swing", "swing", "swingTurn"), gain: 0.75 },
    { layer: 1, bars: repeat(8, "chase"), gain: 0.55 },
  ],
};
/** The gargoyles plug in. */
const ROCK: Chord[] = ["Em", "Em", "G", "A", "Em", "C", "Am", "Em"];
const rock: Song = {
  bpm: 144,
  loop: true,
  patterns,
  gain: 0.95,
  tracks: [
    { instrument: "bass", gain: 0.9, bars: figure(ROCK, "1:2 1 1 5 1 1 5 1") },
    { instrument: "muted", gain: 1.1, pan: -0.35, bars: figure(ROCK, "a:2 a c a a c b a") },
    {
      instrument: "twang",
      gain: 0.85,
      pan: 0.2,
      bars: [
        "e4:2 g4 b4:4 e5:2 d5 b4:4",
        "g4:2 e4 g4 b4 e5:8",
        "d5:2 b4 g4 b4 d5:4 g5",
        "e5:4 c#5:2 e5 a4:8",
        "e4:2 g4 b4 e5 g5:4 e5",
        "e5:2 c5 g4 c5 e5:8",
        "c5:2 e5 a5 e5 c5:4 a4",
        "b4:4 g4 e4:8",
      ],
    },
    { instrument: "organ", gain: 0.7, pan: 0.1, bars: figure(ROCK, "X:16") },
  ],
  drums: [{ bars: repeat(8, "rock", "rock", "rock", "rockTurn") }],
};
/** Something green is coming up the stairs. */
const GLOOP: Chord[] = ["Dm", "Go", "Dm", "A", "Bb", "Gm", "Go", "A"];
const gloop: Song = {
  bpm: 138,
  loop: true,
  patterns,
  gain: 0.82,
  tracks: [
    { instrument: "upright", gain: 1.1, bars: figure(GLOOP, "1:2 -:2 1 -:2 5 5 1:4") },
    { instrument: "brass", gain: 0.6, pan: -0.2, bars: figure(GLOOP, "1:6 -:2 5:6 -:2") },
    {
      instrument: "theremin",
      gain: 1,
      pan: 0.15,
      bars: [
        "d5:6 f5:2 a5:8",
        "g#5:6 f5:2 d5:8",
        "d5:6 f5:2 a5:8",
        "g5:4 e5 c#5:8",
        "f5:6 d5:2 a#4:8",
        "d5:6 a#4:2 g4:8",
        "b4:4 d5 f5 g#5",
        "a5:12 -:4",
      ],
    },
    {
      instrument: "bones",
      layer: 1,
      gain: 0.9,
      pan: 0.35,
      bars: figure(GLOOP, "d:2 c b c d c b c"),
    },
    {
      instrument: "organ",
      layer: 2,
      gain: 1.1,
      pan: -0.1,
      bars: figure(GLOOP, "X:2 -:2 X:2 X -:2 X:2 X:4"),
    },
  ],
  drums: [
    { bars: repeat(8, "creep", "creep", "creep", "creepTurn") },
    { layer: 1, bars: repeat(8, "rock", "rock", "rock", "rockTurn"), gain: 0.6 },
    { layer: 2, bars: repeat(8, "chase"), gain: 0.6 },
  ],
};
/** Everybody is invited, and nobody goes home. */
const PARTY: Chord[] = ["A", "A", "Dm", "A", "F", "C", "G", "E"];
const party: Song = {
  bpm: 164,
  loop: true,
  patterns,
  gain: 0.85,
  tracks: [
    { instrument: "bass", gain: 0.85, bars: figure(PARTY, "1:4 5 1 5") },
    {
      instrument: "organ",
      gain: 1.6,
      pan: 0.05,
      bars: [
        "a4:2 c#5 e5 c#5 a5:4 e5",
        "c#5:2 e5 a5 e5 c#5:8",
        "d5:2 f5 a5 f5 d5:4 a4",
        "e5:4 c#5:2 e5 a5:8",
        "a5:2 f5 c5 f5 a5:4 c6",
        "g5:2 e5 c5 e5 g5:8",
        "b5:2 g5 d5 g5 b5:4 d6",
        "b5:2 g#5 e5 g#5 e5:8",
      ],
    },
    { instrument: "brass", gain: 0.55, pan: -0.25, bars: figure(PARTY, "-:4 X:2 -:2 -:4 X:4") },
    { instrument: "bones", layer: 1, gain: 1, pan: 0.35, bars: figure(PARTY, "d:2 b c b d b c d") },
  ],
  drums: [
    { bars: repeat(8, "crash", "skate", "skate", "skateTurn"), gain: 0.85 },
    { layer: 1, bars: repeat(8, "chase"), gain: 0.6 },
  ],
};
/** They are very polite, and they are from very far away. */
const TEA: Chord[] = ["F", "Dm", "Bb", "C", "Am", "Dm", "Gm", "C"];
const tea: Song = {
  bpm: 170,
  loop: true,
  patterns,
  gain: 0.85,
  tracks: [
    { instrument: "bass", gain: 0.85, bars: figure(TEA, "1:2 1 5 5 1 1 5 5") },
    {
      instrument: "harpsichord",
      gain: 1.2,
      pan: -0.15,
      bars: [
        "f5:2 a5 c6 a5 f5 c5 a4 c5",
        "d5:2 f5 a5 f5 d6:4 a5",
        "a#5:2 f5 d5 f5 a#5:8",
        "g5:2 c6 e5 g5 c5:4 e5",
        "a5:2 e5 c5 e5 a5 c6 a5 e5",
        "f5:2 d5 a4 d5 f5:4 a5",
        "g5:2 a#5 d6 a#5 g5:4 d5",
        "e5:4 g5 c6:8",
      ],
    },
    {
      instrument: "theremin",
      gain: 0.8,
      pan: 0.25,
      bars: ["c5:16", "a4:16", "d5:16", "e5:8 c5", "c5:16", "d5:16", "a#4:8 d5", "e5:16"],
    },
    {
      instrument: "brass",
      layer: 1,
      gain: 0.7,
      pan: -0.3,
      bars: figure(TEA, "X:2 -:4 X:2 X:4 -:4"),
    },
    { instrument: "bones", layer: 2, gain: 1, pan: 0.4, bars: figure(TEA, "d:2 c b c d c b c") },
  ],
  drums: [
    { bars: repeat(8, "crash", "chase", "chase", "chase"), gain: 0.8 },
    { layer: 1, bars: repeat(8, "rock", "rock", "rock", "rockTurn"), gain: 0.6 },
  ],
};
/** The scenes that were cut out, all of them at once. */
const FINAL: Chord[] = ["Am", "F", "C", "G", "Dm", "Am", "Go", "E"];
const final: Song = {
  bpm: 160,
  loop: true,
  patterns,
  reverb: 0.4,
  gain: 0.85,
  tracks: [
    { instrument: "bass", gain: 0.85, bars: figure(FINAL, "1:2 1 1 1 5 5 5 5") },
    {
      instrument: "organ",
      gain: 1.6,
      bars: [
        "a4+c5+e5:6 c5+e5+a5:6 e5:4",
        "a4+c5+f5:8 c5+f5+a5",
        "c5+e5+g5:6 e5+g5+c6:6 g5:4",
        "b4+d5+g5:8 d5+g5+b5",
        "a4+d5+f5:6 d5+f5+a5:6 f5:4",
        "a4+c5+e5:8 c5+e5+a5",
        "b4+d5+f5:4 d5+f5+g#5 f5+g#5+b5:8",
        "g#4+b4+e5:12 b4:2 e5",
      ],
    },
    { instrument: "bones", gain: 0.9, pan: 0.35, bars: figure(FINAL, "d:2 c b c d c b c") },
    {
      instrument: "theremin",
      layer: 1,
      gain: 0.9,
      pan: -0.3,
      bars: ["e5:16", "f5:16", "g5:16", "g5:16", "f5:16", "e5:16", "f5:16", "e5:16"],
    },
  ],
  drums: [
    { bars: repeat(8, "crash", "chase", "chase", "chase"), gain: 0.85 },
    { layer: 1, bars: repeat(8, "rock", "rock", "rock", "rockTurn"), gain: 0.5 },
  ],
};
const bonus: Song = {
  bpm: 144,
  loop: false,
  gain: 1.5,
  patterns: { end: { clave: "x...x...x.x.x...", crash: "............x..." } },
  tracks: [
    { instrument: "bones", bars: ["a4:2 c5 e5 g#5 a5:4 a4"] },
    { instrument: "organ", gain: 1, pan: -0.2, bars: ["a3+c4+e4:4 g#3+b3+e4 a3+c4+e4:8"] },
    { instrument: "upright", bars: ["a1:4 e2 a1:8"] },
  ],
  drums: [{ bars: ["end"], gain: 0.7 }],
};
/** The lights go up. Somebody is still in the front row. */
const over: Song = {
  bpm: 80,
  loop: false,
  reverb: 0.6,
  gain: 1.6,
  tracks: [
    {
      instrument: "organ",
      gain: 0.9,
      bars: ["a3+c4+e4:8 a3+d4+f4", "g#3+b3+e4:8 g#3+b3+d4+f4", "a3+c4+e4+a4:16"],
    },
    {
      instrument: "theremin",
      gain: 0.7,
      pan: 0.2,
      bars: ["e5:8 f5:4 d5", "b4:8 d5:4 b4", "a4:16"],
    },
    { instrument: "upright", gain: 0.7, bars: ["a1:8 d2", "e2:8 e2", "a1:16"] },
  ],
};

const short = (bpm: number, gain: number, ...tracks: Track[]): Song => ({
  bpm,
  loop: false,
  gain,
  tracks,
});
export const audio: TableAudio = {
  music: { waiting, main, film, garage, chest, rock, gloop, party, tea, final, bonus, over },
  sounds: {
    // A, C, D and E fit over nearly every chord here.
    shot: short(200, 1.5, { instrument: "bones", bars: ["a4:1 e5 a5:2 -:12"] }),
    combo: short(
      200,
      1.4,
      { instrument: "bones", bars: ["a4:1 c5 e5 a5 c6 e6:2 -:9"] },
      { instrument: "bell", bars: ["-:4 e6:12"], gain: 0.4 },
    ),
    award: short(
      180,
      1.1,
      { instrument: "bones", bars: ["a4:1 c5 e5 a5 c6 e6 a6:10"] },
      { instrument: "organ", bars: ["-:6 a4+c5+e5:8 -:2"] },
    ),
    // A heavy lid, and a creaking hinge.
    lock: short(
      150,
      1.3,
      { instrument: "upright", bars: ["a1:2 a1:14"] },
      { instrument: "fiddle", bars: ["-:3 d#5:1 e5 f5 e5:2 -:8"], gain: 0.5 },
    ),
    jackpot: short(
      180,
      1.7,
      { instrument: "organ", bars: ["a4+c5+e5:1 -:1 a4+c5+e5:1 -:1 c5+e5+a5:6 -:6"], gain: 1.3 },
      { instrument: "bones", bars: ["-:4 a5:1 c6 a5 c6 e6:4 -:4"], pan: 0.3 },
    ),
    super: short(
      176,
      1.5,
      { instrument: "brass", bars: ["a3+e4:2 a3+e4:1 a3+e4 c4+e4:2 e4+a4:6 -:4"], gain: 1 },
      { instrument: "organ", bars: ["-:6 a4+c5+e5+a5:8 -:2"], gain: 1.2 },
      { instrument: "bones", bars: ["-:6 a5:1 e5 a5 c6 e6 -:5"], pan: 0.3 },
    ),
    multiball: short(
      180,
      1.2,
      { instrument: "bones", bars: ["a3:1 c4 e4 a4 c4 e4 a4 c5 e4 a4 c5 e5 a5:4"] },
      { instrument: "organ", bars: ["-:12 a4+c5+e5+a5:4"], gain: 1.3 },
    ),
    // Two chords from the old organ: do not go in there.
    alarm: short(
      120,
      1.2,
      { instrument: "organ", bars: ["g#3+b3+d4+f4:3 -:1 g#3+b3+d4+f4:12"], gain: 1.5 },
      { instrument: "upright", bars: ["g#1:4 g#1:12"], gain: 0.9 },
    ),
    start: short(
      150,
      1.6,
      { instrument: "organ", bars: ["e5:1 d5 e5:4 -:2 d5:1 c5 b4 a4 g#4:2 a4"], gain: 1.5 },
      { instrument: "upright", bars: ["-:14 a1:2"] },
    ),
    save: short(170, 1.5, { instrument: "bones", bars: ["e6:1 c6 a5 c6 e6:12"] }),
    // It slides all the way down.
    drain: short(
      110,
      1.4,
      { instrument: "theremin", bars: ["e5:2 d#5 d5 c#5 c5:1 b4 a#4 a4 g#4:4"], gain: 1.2 },
      { instrument: "bones", bars: ["-:8 e4:1 d4 c4 b3 a3:4"], gain: 0.8 },
    ),
  },
};
