import type { Song, TableAudio, Track } from "@bumpers/format";

/**
 * The hotel's dance band: clarinet, piano, double bass, brushes and a few horns.
 * All tunes are written for this table. Layer 0 always plays; layers 1 and 2 join when the game
 * gets more intense.
 */
type Chord = "F6" | "D7" | "Gm" | "C7" | "Bb" | "Bbm" | "Dm" | "A7" | "Am" | "E7" | "G7";
/** A bar of walking bass, and the chord for the left hand and for the horns. */
const CHORDS: Record<Chord, { walk: string; low: string; root: string; fifth: string }> = {
  F6: { walk: "f2:4 a2 c3 d3", low: "a3+d4+f4", root: "f2", fifth: "c3" },
  D7: { walk: "d2:4 f#2 a2 c3", low: "f#3+a3+c4", root: "d2", fifth: "a2" },
  Gm: { walk: "g2:4 a#2 d3 a#2", low: "a#3+d4+g4", root: "g2", fifth: "d3" },
  C7: { walk: "c3:4 a#2 g2 e2", low: "a#3+c4+e4", root: "c2", fifth: "g2" },
  Bb: { walk: "a#1:4 d2 f2 g2", low: "a#3+d4+f4", root: "a#1", fifth: "f2" },
  Bbm: { walk: "a#1:4 c#2 f2 g2", low: "a#3+c#4+f4", root: "a#1", fifth: "f2" },
  Dm: { walk: "d2:4 f2 a2 f2", low: "a3+d4+f4", root: "d2", fifth: "a2" },
  A7: { walk: "a1:4 c#2 e2 g2", low: "g3+c#4+e4", root: "a1", fifth: "e2" },
  Am: { walk: "a1:4 c2 e2 g2", low: "a3+c4+e4", root: "a1", fifth: "e2" },
  E7: { walk: "e2:4 g#2 b2 d3", low: "g#3+d4+e4", root: "e2", fifth: "b2" },
  G7: { walk: "g1:4 b1 d2 f2", low: "b3+d4+f4", root: "g1", fifth: "d2" },
};
const walk = (chords: readonly Chord[], gain = 0.9): Track => ({
  instrument: "upright",
  gain,
  bars: chords.map((c) => CHORDS[c].walk),
});
/** Writes the same figure for every chord: X chord, 1 root, 5 fifth. */
const figure = (chords: readonly Chord[], pattern: string): string[] =>
  chords.map((c) =>
    pattern.replace(/(?<=^| )[X15](?=[: ]|$)/g, (k) =>
      k === "X" ? CHORDS[c].low : k === "1" ? CHORDS[c].root : CHORDS[c].fifth,
    ),
  );
const repeat = (n: number, ...bars: string[]): string[] =>
  Array.from({ length: n }, (_, i) => bars[i % bars.length] as string);

const SWING = 0.64;
const patterns: Song["patterns"] = {
  brushes: { brush: "x...x.o.x...x.o.", hat: "....o.......o..." },
  brushTurn: { brush: "x...x.o.x.o.x.x.", hat: "....o.......o...", tom: "............o.o." },
  ride: { ride: "x...x.o.x...x.o.", hat: "....x.......x...", kick: "o.......o......." },
  rideCrash: { crash: "o...............", ride: "....x.o.x...x.o.", kick: "x.......o......." },
  rideFill: { ride: "x...x...........", snare: "........x.o.x.x.", kick: "o.......o......." },
  jump: { ride: "x...x.o.x...x.o.", snare: "....x.......x...", kick: "x...o...x...o..." },
  jumpFill: { ride: "x...x...........", snare: "....x...x.x.x.x.", kick: "x...o...x...o..." },
  toms: { tom: "x...x...x...x...", low: "..o...o...o...o.", kick: "x.......x......." },
  tomsFill: { tom: "x...x...x.x.x.x.", low: "..o...o...x...x.", kick: "x.......x......." },
  tango: { snare: "............o.o.", low: "x...x...x...x..." },
  lift: { clave: "o.....o.....o...", brush: "x.o.x.o.x.o.x.o." },
};

/** Lift music. Of course. */
const WAIT: Chord[] = ["F6", "Gm", "C7", "F6"];
const waiting: Song = {
  bpm: 116,
  loop: true,
  patterns,
  reverb: 0.5,
  gain: 1.3,
  tracks: [
    { instrument: "upright", gain: 0.75, bars: figure(WAIT, "1:6 5:2 5:4 1:4") },
    { instrument: "piano", gain: 0.6, pan: -0.25, bars: figure(WAIT, "-:4 X:2 -:4 X:2 -:4") },
    {
      instrument: "bell",
      gain: 0.8,
      pan: 0.25,
      bars: ["a4:4 c5 f5:6 d5:2", "d5:4 a#4 g4:8", "e5:4 g5 a#4:6 c5:2", "a4:12 -:4"],
    },
  ],
  drums: [{ bars: repeat(4, "lift"), gain: 0.7 }],
};

const MAIN: Chord[] = [
  ...(["F6", "D7", "Gm", "C7", "F6", "D7", "Gm", "C7"] as const),
  ...(["Bb", "Bbm", "F6", "D7", "Gm", "C7", "F6", "C7"] as const),
];
const main: Song = {
  bpm: 148,
  loop: true,
  swing: SWING,
  gain: 1.15,
  patterns,
  tracks: [
    walk(MAIN),
    { instrument: "piano", gain: 0.75, pan: -0.3, bars: figure(MAIN, "X:5 -:1 X:2 -:8") },
    {
      instrument: "clarinet",
      pan: 0.15,
      bars: [
        "-:2 c5 a4 c5 d5:4 c5",
        "a4:2 f#4 a4 c5 a4:8",
        "-:2 a#4 g4 a#4 d5:4 a#4",
        "g4:2 e4 g4 a#4 g4:8",
        "-:2 c5 a4 c5 f5:4 d5",
        "c5:2 a4 f#4 a4 d5:8",
        "d5:2 c5 a#4 g4 a#4:4 d5",
        "c5:6 a#4:2 g4:4 e4",
        "-:2 d5 f5 d5 g5:4 f5",
        "-:2 c#5 f5 c#5 g5:4 f5",
        "a5:4 f5:2 d5 c5:8",
        "-:4 a4:2 c5 f#5:4 d5",
        "d5:2 a#4 g4 a#4 f5:4 d5",
        "e5:2 c5 a#4 g4 e5:4 c5",
        "a4:2 c5 d5 f5 a5:4 f5",
        "c5:4 a#4 g4:2 e4 c4:4",
      ],
    },
    // The right hand of the piano answers in the gaps.
    {
      instrument: "piano",
      layer: 1,
      gain: 1.2,
      pan: -0.1,
      bars: repeat(
        16,
        "-:16",
        "-:8 f#5:2 a5 c6:4",
        "-:16",
        "-:8 e5:2 g5 a#5:4",
        "-:16",
        "-:8 a5:2 f#5 d5:4",
        "-:16",
        "-:16",
        "d4+f4+a#4:4 -:12",
        "c#4+f4+a#4:4 -:12",
        "-:8 c6:2 a5 f5:4",
        "-:16",
        "-:16",
        "-:16",
        "-:16",
        "-:8 -:4 c6:4",
      ),
    },
    {
      instrument: "brass",
      layer: 2,
      gain: 1.1,
      pan: 0.35,
      bars: figure(MAIN, "-:4 X:2 -:4 X:4 -:2"),
    },
  ],
  drums: [
    { bars: repeat(16, "brushes", "brushes", "brushes", "brushTurn"), gain: 0.9 },
    { layer: 1, bars: repeat(16, "ride"), gain: 1.1 },
  ],
};

/** Something walks about in the corridors. */
const NIGHT: Chord[] = ["Dm", "Dm", "Gm", "A7", "Dm", "Bb", "E7", "A7"];
const night: Song = {
  bpm: 138,
  loop: true,
  swing: SWING,
  patterns,
  reverb: 0.55,
  tracks: [
    walk(NIGHT, 1),
    {
      instrument: "clarinet",
      pan: 0.2,
      bars: [
        "d4:2 -:2 f4 d4 a4:4 f4",
        "d4:2 -:2 f4 a4 d5:8",
        "a#4:2 -:2 d5 a#4 g4:4 d4",
        "c#4:2 e4 g4 a4 c#5:8",
        "d5:2 -:2 a4 f4 d4:4 a4",
        "a#4:2 -:2 f4 d4 a#4:8",
        "b4:2 -:2 g#4 e4 d4:4 e4",
        "a4:2 g4 e4 c#4 a3:8",
      ],
    },
    { instrument: "piano", gain: 0.7, pan: -0.35, bars: figure(NIGHT, "-:4 X:2 -:6 X:2 -:2") },
    {
      instrument: "theremin",
      layer: 1,
      gain: 0.8,
      bars: ["a5:16", "f5:8 d5", "g5:16", "e5:8 a5", "a5:8 f5", "d5:16", "e5:8 g#5", "a5:16"],
    },
  ],
  drums: [
    { bars: repeat(8, "brushes", "brushes", "brushes", "brushTurn") },
    { layer: 1, bars: repeat(8, "toms", "toms", "toms", "tomsFill"), gain: 0.7 },
  ],
};

/** The count dances a tango. */
const DUEL: Chord[] = ["Dm", "Dm", "A7", "Dm", "Gm", "Dm", "E7", "A7"];
const duel: Song = {
  bpm: 126,
  loop: true,
  patterns,
  tracks: [
    { instrument: "upright", bars: figure(DUEL, "1:4 5 1 5") },
    { instrument: "piano", pan: -0.3, gain: 0.85, bars: figure(DUEL, "X:3 X:1 X:4 X:4 X:2 X") },
    {
      instrument: "clarinet",
      gain: 1.1,
      pan: 0.2,
      bars: [
        "a4:6 g#4:1 a4 d5:4 a4",
        "f5:6 e5:1 f5 d5:8",
        "e5:6 d5:1 e5 c#5:4 a4",
        "d5:2 e5 f5 e5 d5:8",
        "a#4:6 a4:1 a#4 d5:4 g5",
        "f5:6 e5:2 d5:8",
        "e5:2 d5 b4 g#4 e4:8",
        "a4:2 c#5 e5 g5 e5:4 c#5",
      ],
    },
    { instrument: "brass", layer: 1, gain: 0.7, bars: figure(DUEL, "X:2 -:10 X:2 X:2") },
  ],
  drums: [
    { bars: repeat(8, "tango") },
    { layer: 1, bars: repeat(8, "toms", "toms", "toms", "tomsFill"), gain: 0.7 },
  ],
};

/** Up and down the stairs. */
const FLOORS: Chord[] = ["F6", "F6", "Bb", "F6", "G7", "C7", "F6", "C7"];
const floors: Song = {
  bpm: 184,
  gain: 0.9,
  loop: true,
  swing: 0.62,
  patterns,
  tracks: [
    walk(FLOORS),
    { instrument: "piano", pan: -0.35, bars: figure(FLOORS, "-:4 X:4 -:4 X:4") },
    {
      instrument: "clarinet",
      gain: 1.1,
      pan: 0.15,
      bars: [
        "f4:2 a4 c5 d5 f5 d5 c5 a4",
        "f5:4 c5:2 a4 f4:8",
        "a#4:2 d5 f5 g5 a#5 g5 f5 d5",
        "c5:4 a4:2 c5 f5:8",
        "g4:2 b4 d5 f5 g5 f5 d5 b4",
        "a#4:2 c5 e5 g5 a#5:8",
        "a5:2 f5 d5 c5 a4 c5 f5:4",
        "g5:4 e5 c5:8",
      ],
    },
    {
      instrument: "brass",
      layer: 1,
      gain: 0.65,
      pan: 0.4,
      bars: figure(FLOORS, "X:2 -:4 X:2 -:8"),
    },
    {
      instrument: "bell",
      layer: 2,
      gain: 0.9,
      bars: repeat(
        8,
        "f5:4 a5 c6 a5",
        "f5:16",
        "d5:4 f5 a#5 f5",
        "a5:16",
        "b5:4 g5 d5 g5",
        "e5:16",
        "c6:4 a5 f5 a5",
        "g5:16",
      ),
    },
  ],
  drums: [
    { bars: repeat(8, "rideCrash", "ride", "ride", "rideFill"), gain: 0.9 },
    { layer: 1, bars: repeat(8, "jump", "jump", "jump", "jumpFill"), gain: 0.8 },
  ],
};

/** Boogie in the kitchen. */
const SOUP: Chord[] = ["F6", "F6", "Bb", "F6", "C7", "Bb", "F6", "C7"];
const BOOGIE: Partial<Record<Chord, string>> = {
  F6: "f2:2 a2 c3 d3 d#3 d3 c3 a2",
  Bb: "a#1:2 d2 f2 g2 g#2 g2 f2 d2",
  C7: "c2:2 e2 g2 a2 a#2 a2 g2 e2",
};
const soup: Song = {
  bpm: 164,
  loop: true,
  swing: SWING,
  patterns,
  tracks: [
    { instrument: "upright", gain: 0.95, bars: SOUP.map((c) => BOOGIE[c] ?? "") },
    {
      instrument: "piano",
      gain: 1.1,
      pan: -0.1,
      bars: [
        "a4+c5:2 a4+c5 -:2 a4+c5 f4+a4:4 c5",
        "a4+c5:2 a4+c5 -:2 d5 c5 a4 f4:4",
        "a#4+d5:2 a#4+d5 -:2 a#4+d5 f4+a#4:4 d5",
        "a4+c5:2 -:2 f5 d5 c5:8",
        "g4+a#4:2 g4+a#4 -:2 c5 e5 c5 a#4:4",
        "f4+a#4:2 f4+a#4 -:2 d5 f5 d5 a#4:4",
        "a4:2 c5 d5 f5 a5 f5 d5 c5",
        "a#4:2 g4 e4 g4 c5:8",
      ],
    },
    {
      instrument: "clarinet",
      layer: 1,
      pan: 0.35,
      bars: ["f5:8 a5", "c5:16", "d5:8 f5", "c5:16", "e5:8 g5", "f5:8 d5", "a5:8 f5", "e5:16"],
    },
    { instrument: "brass", layer: 2, gain: 0.65, pan: 0.2, bars: figure(SOUP, "-:4 X:4 -:4 X:4") },
  ],
  drums: [
    { bars: repeat(8, "ride", "ride", "ride", "rideFill"), gain: 0.85 },
    { layer: 1, bars: repeat(8, "jump", "jump", "jump", "jumpFill"), gain: 0.8 },
  ],
};

/** Twelve strokes, and then everybody runs. */
const MIDNIGHT: Chord[] = ["Dm", "Gm", "A7", "Dm", "Bb", "Gm", "E7", "A7"];
const midnight: Song = {
  bpm: 196,
  gain: 0.82,
  loop: true,
  swing: 0.6,
  patterns,
  tracks: [
    walk(MIDNIGHT, 1),
    { instrument: "piano", pan: -0.35, gain: 0.95, bars: figure(MIDNIGHT, "-:4 X:4 -:4 X:4") },
    {
      instrument: "clarinet",
      gain: 1.15,
      pan: 0.1,
      bars: [
        "d5:2 e5 f5 e5 d5 a4 f4 a4",
        "a#4:2 d5 g5 f5 d5 a#4 g4 d5",
        "c#5:2 e5 g5 e5 c#5 a4 g4 e4",
        "f4:2 a4 d5 a4 f5:8",
        "f5:2 d5 a#4 d5 f5 a#5 f5 d5",
        "g5:2 d5 a#4 d5 g5:8",
        "g#5:2 e5 d5 b4 g#4 b4 d5 e5",
        "a5:4 g5:2 e5 c#5:8",
      ],
    },
    { instrument: "bell", gain: 0.9, pan: 0.4, bars: repeat(8, "d5:16", "-:16", "-:16", "-:16") },
    { instrument: "brass", layer: 1, gain: 0.75, bars: figure(MIDNIGHT, "X:6 X:2 -:8") },
    {
      instrument: "theremin",
      layer: 2,
      bars: ["a5:16", "g5:16", "e5:8 a5", "f5:16", "d5:16", "g5:8 d5", "e5:16", "a5:16"],
    },
  ],
  drums: [
    { bars: repeat(8, "rideCrash", "ride", "ride", "rideFill"), gain: 0.95 },
    { layer: 1, bars: repeat(8, "toms", "toms", "toms", "tomsFill"), gain: 0.75 },
  ],
};

/** Game, set and match on the roof. */
const CUP: Chord[] = ["F6", "D7", "G7", "C7", "F6", "D7", "G7", "C7"];
const cup: Song = {
  bpm: 200,
  loop: true,
  swing: 0.58,
  patterns,
  tracks: [
    { instrument: "upright", bars: figure(CUP, "1:4 5 1 5") },
    { instrument: "piano", pan: -0.3, bars: figure(CUP, "X:6 X:2 -:4 X:4") },
    {
      instrument: "brass",
      gain: 0.8,
      pan: -0.05,
      bars: [
        "a4:6 c5:2 -:4 a4",
        "f#4:6 a4:2 c5:8",
        "b4:6 d5:2 -:4 b4",
        "g4:6 a#4:2 c5:8",
        "c5:6 f5:2 -:4 c5",
        "a4:6 d5:2 f#5:8",
        "f5:2 d5 b4 d5 g5:4 f5",
        "e5:4 c5 a#4 g4",
      ],
    },
    {
      instrument: "clarinet",
      layer: 1,
      pan: 0.35,
      bars: [
        "c6:2 a5 f5 a5 c6:8",
        "c6:2 a5 f#5 a5 d6:8",
        "b5:2 g5 d5 g5 b5:8",
        "g5:2 e5 c5 e5 a#5:8",
        "a5:2 c6 a5 f5 a5:8",
        "f#5:2 a5 c6 a5 f#5:8",
        "g5:4 b5 d6 b5",
        "c6:16",
      ],
    },
  ],
  drums: [
    { bars: repeat(8, "rideCrash", "jump", "jump", "jumpFill"), gain: 0.85 },
    { layer: 1, bars: repeat(8, "ride"), gain: 0.6 },
  ],
};

/** Somebody knocks on the door of room 13. */
const ROOM: Chord[] = ["Dm", "A7", "Dm", "Gm", "E7", "A7", "Dm", "A7"];
const room13: Song = {
  bpm: 176,
  gain: 0.85,
  loop: true,
  swing: 0.62,
  patterns: {
    ...patterns,
    knock: { clave: "x.x...x.........", ride: "x...x.o.x...x.o.", kick: "x.......x......." },
  },
  tracks: [
    walk(ROOM, 1),
    { instrument: "piano", pan: -0.3, gain: 0.95, bars: figure(ROOM, "X:2 X:4 -:10") },
    {
      instrument: "clarinet",
      gain: 1.1,
      pan: 0.15,
      bars: [
        "-:8 d5:2 a4 f4 a4",
        "-:8 e5:2 c#5 a4 g4",
        "-:8 f5:2 d5 a4 f4",
        "d5:4 a#4 g4:8",
        "-:8 g#4:2 b4 d5 e5",
        "-:8 g5:2 e5 c#5 a4",
        "f5:2 e5 d5 a4 f5:4 d5",
        "e5:4 c#5 a4:8",
      ],
    },
    {
      instrument: "brass",
      layer: 1,
      gain: 0.75,
      pan: 0.35,
      bars: figure(ROOM, "-:8 X:2 -:2 X:4"),
    },
  ],
  drums: [
    { bars: repeat(8, "knock") },
    { layer: 1, bars: repeat(8, "toms", "toms", "toms", "tomsFill"), gain: 0.75 },
  ],
};

/** The whole band, and the doors wide open. */
const OUT: Chord[] = ["F6", "Bb", "F6", "D7", "Gm", "Bbm", "G7", "C7"];
const checkout: Song = {
  bpm: 208,
  gain: 0.82,
  loop: true,
  swing: 0.6,
  patterns,
  tracks: [
    walk(OUT, 1),
    { instrument: "piano", pan: -0.4, bars: figure(OUT, "-:4 X:4 -:4 X:4") },
    {
      instrument: "brass",
      gain: 1,
      bars: [
        "f4:4 a4 c5:6 d5:2",
        "a#4:4 d5 f5:8",
        "c5:4 a4 f4:6 a4:2",
        "a4:4 c5 f#5:8",
        "d5:4 a#4 g4:6 a#4:2",
        "c#5:4 f5 a#5:8",
        "g5:4 f5 d5 b4",
        "c5:4 e5 g5:8",
      ],
    },
    {
      instrument: "clarinet",
      gain: 1.1,
      pan: 0.35,
      bars: [
        "f5:2 a5 c6 a5 f5 a5 c6 a5",
        "f5:2 a#5 d6 a#5 f5 a#5 d6 a#5",
        "a5:2 c6 f6 c6 a5 c6 f6 c6",
        "a5:2 c6 d6 c6 a5 c6 d6 c6",
        "g5:2 a#5 d6 a#5 g5 a#5 d6 a#5",
        "f5:2 a#5 c#6 a#5 f5 a#5 c#6 a#5",
        "g5:2 b5 d6 b5 f5 b5 d6 b5",
        "e5:2 g5 c6 g5 e6:8",
      ],
    },
    {
      instrument: "bell",
      layer: 1,
      bars: ["f5:8 c6", "d6:16", "a5:8 f5", "d6:16", "g5:8 d6", "f5:16", "d6:8 b5", "c6:16"],
    },
  ],
  drums: [
    { bars: repeat(8, "rideCrash", "jump", "rideCrash", "jumpFill") },
    { layer: 1, bars: repeat(8, "toms", "toms", "toms", "tomsFill"), gain: 0.7 },
  ],
};

const bonus: Song = {
  bpm: 176,
  gain: 1.05,
  loop: false,
  swing: SWING,
  patterns: {
    end: { ride: "x...x.o.x.......", snare: "........x.x.....", crash: "............x..." },
  },
  tracks: [
    { instrument: "clarinet", bars: ["c5:2 d5 f5 a5 g5 e5 f5:4"] },
    { instrument: "piano", pan: -0.2, bars: ["a3+d4+f4:4 -:4 a#3+c4+e4:4 a3+c4+f4"] },
    { instrument: "upright", bars: ["f2:4 a2 c3 f2"] },
  ],
  drums: [{ bars: ["end"] }],
};
/** The last guest goes up to bed. */
const over: Song = {
  bpm: 92,
  gain: 1.05,
  loop: false,
  swing: SWING,
  reverb: 0.6,
  patterns: { slow: { brush: "x...x.o.x...x.o." }, end: { crash: "o..............." } },
  tracks: [
    { instrument: "clarinet", bars: ["a5:4 f5:2 d5 c5:8", "a#4:2 d5 f5 d5 c#5:4 g4", "a4:16"] },
    {
      instrument: "piano",
      pan: -0.2,
      bars: ["a3+c4+f4:8 f#3+c4+d4", "a#3+d4+f4:8 a#3+c#4+f4", "a3+c4+f4:16"],
    },
    { instrument: "upright", bars: ["f2:8 d2", "a#1:8 a#1", "f1:16"] },
  ],
  drums: [{ bars: ["slow", "slow", "end"], gain: 0.8 }],
};

const short = (bpm: number, ...tracks: Track[]): Song => ({ bpm, loop: false, tracks });
export const audio: TableAudio = {
  music: { waiting, main, night, duel, floors, soup, midnight, cup, room13, checkout, bonus, over },
  sounds: {
    // F, A, C and D fit over nearly every chord here.
    shot: short(200, { instrument: "piano", bars: ["a4+c5:1 -:1 d5+f5:3 -:11"], gain: 1 }),
    combo: short(
      200,
      { instrument: "piano", bars: ["a4:1 c5 d5 f5:3 -:10"], gain: 0.8 },
      { instrument: "bell", bars: ["-:3 a6:13"], gain: 0.4 },
    ),
    award: short(
      190,
      { instrument: "bell", bars: ["c5:1 f5 a5 c6 f6:12"] },
      { instrument: "clarinet", bars: ["-:2 a5:2 c6:6 -:6"], gain: 1.2 },
    ),
    // Splash.
    lock: short(
      160,
      { instrument: "upright", bars: ["f2:1 c2 f1:14"], gain: 1.3 },
      { instrument: "bell", bars: ["-:2 a5:1 d6 c6 f6 a5 d6:9"], gain: 0.7 },
    ),
    jackpot: short(
      184,
      { instrument: "brass", bars: ["a4+c5:1 -:1 a4+c5:1 -:1 c5+f5:4 -:8"], gain: 2.2 },
      { instrument: "bell", bars: ["-:4 f6:1 a6 f6 a6 -:8"], pan: 0.3 },
    ),
    super: short(
      184,
      { instrument: "brass", bars: ["f4+a4:2 f4+a4:1 f4+a4 a4+c5:2 c5+f5:6 -:4"], gain: 2 },
      { instrument: "clarinet", bars: ["-:6 f5:1 a5 c6 d6 f6:4 -:2"], gain: 1.4 },
      { instrument: "bell", bars: ["-:6 f6:1 c6 f6 a6 -:6"], pan: 0.3 },
    ),
    multiball: short(
      184,
      { instrument: "piano", bars: ["f3:1 a3 c4 d4 f4 a4 c5 d5 f5 a5 c6 d6 f6:4"], gain: 1.1 },
      { instrument: "brass", bars: ["-:12 a4+c5+f5:4"], gain: 1 },
    ),
    // A gong for dinner.
    alarm: short(
      130,
      { instrument: "bell", bars: ["f3:6 f3:10"], gain: 1.8 },
      { instrument: "upright", bars: ["f1:6 f1:10"], gain: 1.1 },
    ),
    start: short(
      170,
      { instrument: "bell", bars: ["f6:1 f6 f6 -:13"], gain: 1.1 },
      { instrument: "piano", bars: ["-:4 f3+c4:2 a3+f4 c4+a4 f4+c5:6"], gain: 1.4 },
    ),
    // The bell at the front desk.
    save: short(160, { instrument: "bell", bars: ["c7:4 c7:12"], gain: 1.5 }),
    drain: short(
      130,
      { instrument: "clarinet", bars: ["f5:2 e5 d#5 d5 c#5:8"], gain: 1.1 },
      { instrument: "upright", bars: ["a2:2 g#2 g2 f#2 f2:8"], gain: 0.8 },
    ),
  },
};
