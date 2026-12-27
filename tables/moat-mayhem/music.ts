import type { Song, TableAudio, Track } from "@bumpers/format";

/**
 * A village band with lute, flute, hurdy-gurdy and drum, and a quiet rock band behind it.
 * The tunes keep to old church scales on D. All of them are written for this table.
 * Layer 0 always plays; layers 1 and 2 join when the game gets more intense.
 */
type Chord = "Dm" | "D" | "C" | "F" | "G" | "Am" | "A" | "Bb" | "Em";
/** Root, fifth and octave for the bass. Then the open fifth and the full chord. */
const CHORDS: Record<Chord, readonly [string, string, string, string, string]> = {
  Dm: ["d2", "a2", "d3", "d3+a3", "d4+f4+a4"],
  D: ["d2", "a2", "d3", "d3+a3", "d4+f#4+a4"],
  C: ["c2", "g2", "c3", "c3+g3", "c4+e4+g4"],
  F: ["f2", "c3", "f3", "f3+c4", "c4+f4+a4"],
  G: ["g1", "d2", "g2", "g3+d4", "d4+g4+b4"],
  Am: ["a1", "e2", "a2", "a3+e4", "c4+e4+a4"],
  A: ["a1", "e2", "a2", "a3+e4", "c#4+e4+a4"],
  Bb: ["a#1", "f2", "a#2", "a#3+f4", "d4+f4+a#4"],
  Em: ["e2", "b2", "e3", "e3+b3", "e4+g4+b4"],
};
/** Writes the same figure for every chord: 1 root, 5 fifth, 8 octave, L open fifth, H chord. */
const figure = (chords: readonly Chord[], pattern: string): string[] =>
  chords.map((c) => {
    const [root, fifth, octave, low, high] = CHORDS[c];
    return pattern.replace(/(?<=^| )[158LH](?=[: ]|$)/g, (k) =>
      k === "1" ? root : k === "5" ? fifth : k === "8" ? octave : k === "L" ? low : high,
    );
  });
const bass = (chords: readonly Chord[], pattern: string, gain = 0.9): Track => ({
  instrument: "bass",
  gain,
  bars: figure(chords, pattern),
});
const repeat = (n: number, ...bars: string[]): string[] =>
  Array.from({ length: n }, (_, i) => bars[i % bars.length] as string);

const patterns: Song["patterns"] = {
  // Three, three, two: a round dance.
  dance: { tabor: "x..x..x.o..x..x.", jingle: "..o...o...o...o." },
  danceTurn: { tabor: "x..x..x.x.xxx.xx", jingle: "..o...o...o.x.x." },
  rock: { kick: "x.......x.......", snare: "....o.......o...", hat: "o.o.o.o.o.o.o.o." },
  rockTurn: { kick: "x.......x..x....", snare: "....o.......o.oo", hat: "o.o.o.o.o.o....." },
  march: { tabor: "x...x.xxx...x...", kick: "x.......x......." },
  marchTurn: { tabor: "x...x.xxx.xxxxxx", kick: "x.......x...x..." },
  creep: { tabor: "x.........o.....", clave: "......o.......o." },
  reel: { tabor: "x.xxx.xxx.xxx.xx", kick: "x.......x.......", jingle: "....x.......x..." },
  reelTurn: { tabor: "x.xxx.xxxxxxxxxx", kick: "x.......x.......", jingle: "....x.......xxxx" },
  drive: { kick: "x...x...x...x...", snare: "..o...o...o...o.", hat: "o.o.o.o.o.o.o.o." },
  driveCrash: { crash: "o...............", kick: "x...x...x...x...", snare: "..o...o...o...o." },
  soft: { tabor: "x.......o..o...." },
};

const WAIT: Chord[] = ["Dm", "C", "Dm", "Am"];
const waiting: Song = {
  bpm: 104,
  gain: 1.6,
  loop: true,
  patterns,
  reverb: 0.5,
  tracks: [
    {
      instrument: "lute",
      bars: [
        "d3:2 a3 d4 f4 e4 d4 a3 f3",
        "c3:2 g3 c4 e4 d4 c4 g3 e3",
        "d3:2 a3 d4 f4 g4 f4 d4 a3",
        "a2:2 e3 a3 c4 e4 c4 a3 e3",
      ],
    },
    { instrument: "hurdy", gain: 0.45, pan: -0.3, bars: repeat(4, "d3+a3:16") },
    {
      instrument: "flute",
      gain: 0.7,
      pan: 0.3,
      bars: ["-:16", "-:8 g4:4 e4", "f4:12 e4:4", "-:16"],
    },
  ],
  drums: [{ bars: repeat(4, "soft"), gain: 0.7 }],
};

const MAIN: Chord[] = [
  ...(["Dm", "C", "Dm", "Am", "Dm", "C", "Am", "Dm"] as const),
  ...(["F", "C", "G", "Dm", "F", "C", "Am", "Dm"] as const),
];
const main: Song = {
  bpm: 132,
  loop: true,
  patterns,
  tracks: [
    {
      instrument: "lute",
      pan: 0.12,
      bars: [
        "d4:3 e4 f4:2 a4:3 g4 f4:2",
        "e4:3 f4 g4:2 e4:3 d4 c4:2",
        "d4:3 e4 f4:2 a4:3 b4 a4:2",
        "c5:3 b4 a4:2 e4:8",
        "d4:3 e4 f4:2 a4:3 g4 f4:2",
        "e4:3 g4 c5:2 a4:3 g4 e4:2",
        "a4:3 g4 e4:2 c4:3 d4 e4:2",
        "d4:6 a3:2 d4:8",
        "a4:3 c5 f5:2 g5:3 f5 c5:2",
        "g4:3 c5 e5:2 d5:3 c5 g4:2",
        "b4:3 d5 g5:2 f5:3 d5 b4:2",
        "a4:3 b4 a4:2 f4:8",
        "a4:3 c5 f5:2 g5:3 f5 c5:2",
        "g4:3 c5 e5:2 g5:3 e5 c5:2",
        "a4:3 c5 b4:2 a4:3 g4 e4:2",
        "f4:3 e4 d4:10",
      ],
    },
    bass(MAIN, "1:6 5:2 8:3 5 1:2", 0.8),
    // The flute answers above.
    {
      instrument: "flute",
      layer: 1,
      pan: -0.35,
      bars: [
        "a5:8 f5",
        "g5:12 e5:4",
        "a5:8 f5",
        "e5:6 g5:2 a5:8",
        "d5:8 f5",
        "g5:8 e5",
        "c5:8 e5",
        "d5:16",
        "c6:8 a5",
        "g5:12 e5:4",
        "d5:8 g5",
        "f5:6 e5:2 d5:8",
        "a5:8 c6",
        "g5:8 c6",
        "a5:8 e5",
        "f5:4 e5 d5:8",
      ],
    },
    {
      instrument: "hurdy",
      layer: 1,
      gain: 0.5,
      pan: 0.4,
      bars: figure(MAIN, "L:16"),
    },
    {
      instrument: "muted",
      layer: 2,
      gain: 0.7,
      pan: -0.5,
      bars: figure(MAIN, "L:2 L L L L L L L"),
    },
  ],
  drums: [
    { bars: repeat(16, "dance", "dance", "dance", "danceTurn"), gain: 0.8 },
    { layer: 2, bars: repeat(16, "rock", "rock", "rock", "rockTurn"), gain: 0.75 },
  ],
};

/** The gate is next. Marching feet and a horn from the walls. */
const SIEGE: Chord[] = ["Dm", "Dm", "C", "Dm", "F", "C", "Bb", "A"];
const siege: Song = {
  bpm: 126,
  loop: true,
  patterns,
  tracks: [
    bass(SIEGE, "1:4 1 1:2 5 1:4"),
    {
      instrument: "brass",
      gain: 0.75,
      pan: -0.2,
      bars: [
        "d4:6 d4:2 a4:8",
        "f4:6 d4:2 a3:8",
        "e4:6 e4:2 g4:8",
        "f4:6 e4:2 d4:8",
        "a4:6 a4:2 c5:8",
        "g4:4 e4:2 d4 c4:8",
        "d4:6 f4:2 a#4:8",
        "a4:4 g4:2 f4 e4:8",
      ],
    },
    {
      instrument: "lute",
      pan: 0.35,
      gain: 0.7,
      bars: figure(SIEGE, "-:2 H -:2 H -:2 H -:2 H"),
    },
    {
      instrument: "flute",
      layer: 1,
      bars: [
        "d5:2 e5 f5 a5 d6:4 a5",
        "f5:2 a5 f5 e5 d5:8",
        "e5:2 g5 c6 g5 e5:4 g5",
        "a5:2 g5 f5 e5 d5:8",
        "f5:2 a5 c6 a5 f5:4 c6",
        "e5:2 g5 e5 d5 c5:8",
        "d5:2 f5 a#5 f5 d5:4 f5",
        "e5:2 g5 a5 g5 e5:4 c#5",
      ],
    },
  ],
  drums: [
    { bars: repeat(8, "march", "march", "march", "marchTurn"), gain: 0.9 },
    { layer: 1, bars: repeat(8, "rock"), gain: 0.7 },
  ],
};

/** On tiptoe past the crocodiles. */
const crocs: Song = {
  bpm: 118,
  gain: 1.25,
  loop: true,
  patterns,
  reverb: 0.5,
  tracks: [
    {
      instrument: "bass",
      bars: [
        "d2:2 -:2 a2 -:2 g#2 a2 -:4",
        "d2:2 -:2 f2 -:2 e2 d#2 -:4",
        "d2:2 -:2 a2 -:2 g#2 a2 c3 a2",
        "a#2:2 a2 g2 f2 e2 -:2 a1 -:2",
      ],
    },
    {
      instrument: "lute",
      pan: 0.3,
      bars: [
        "-:4 f4:1 e4 d4:2 -:4 d4:2 -:2",
        "-:4 a4:1 g#4 a4:2 -:4 f4:2 -:2",
        "-:4 f4:1 e4 d4:2 -:4 a4:2 -:2",
        "d5:2 c5 a#4 a4 g4:4 e4",
      ],
    },
    {
      instrument: "hurdy",
      layer: 1,
      gain: 0.7,
      pan: -0.35,
      bars: [
        "d4:2 d4 f4 d4 g#4 a4 d4 d4",
        "d4:2 d4 f4 d4 e4 d#4 d4 d4",
        "d4:2 d4 f4 d4 g#4 a4 c5 a4",
        "a#4:2 a4 g4 f4 e4:4 c#4",
      ],
    },
    {
      instrument: "flute",
      layer: 1,
      gain: 0.8,
      bars: ["a5:8 g#5", "a5:16", "d6:8 c6", "a#5:8 a5"],
    },
  ],
  drums: [{ bars: repeat(4, "creep") }, { layer: 1, bars: repeat(4, "dance"), gain: 0.7 }],
};

/** A drinking song that gets louder for each round. */
const CELLAR: Chord[] = ["D", "D", "G", "A", "D", "G", "A", "D"];
const cellar: Song = {
  bpm: 152,
  loop: true,
  patterns,
  tracks: [
    bass(CELLAR, "1:4 5 8 5"),
    {
      instrument: "lute",
      pan: 0.2,
      bars: [
        "d5:2 a4 f#4 a4 d5:4 e5",
        "f#5:2 e5 d5 a4 f#4:4 a4",
        "b4:2 d5 g5 d5 b4:4 d5",
        "c#5:2 e5 a5 e5 c#5:4 a4",
        "d5:2 a4 f#4 a4 d5:4 f#5",
        "g5:2 f#5 g5 d5 b4:4 g4",
        "a4:2 c#5 e5 g5 e5:4 c#5",
        "d5:4 f#5:2 e5 d5:8",
      ],
    },
    {
      instrument: "hurdy",
      gain: 0.7,
      pan: -0.35,
      bars: figure(CELLAR, "-:4 H:2 -:2 -:4 H:2 -:2"),
    },
    {
      instrument: "flute",
      layer: 1,
      bars: [
        "f#5:4 a5 d6 a5",
        "f#5:8 d5",
        "g5:4 b5 d6 b5",
        "a5:8 e5",
        "f#5:4 a5 d6 a5",
        "b5:8 g5",
        "e5:4 a5 c#6 e6",
        "d6:16",
      ],
    },
    {
      instrument: "muted",
      layer: 2,
      gain: 0.75,
      pan: 0.5,
      bars: figure(CELLAR, "L:2 L L L L L L L"),
    },
    {
      instrument: "brass",
      layer: 2,
      gain: 0.7,
      pan: -0.1,
      bars: figure(CELLAR, "H:4 -:4 H:2 H -:4"),
    },
  ],
  drums: [
    { bars: repeat(8, "reel", "reel", "reel", "reelTurn"), gain: 0.75 },
    { layer: 2, bars: repeat(8, "driveCrash", "drive", "drive", "drive"), gain: 0.75 },
  ],
};

/** Everybody at once. */
const MAYHEM: Chord[] = ["Dm", "C", "Dm", "Am", "F", "C", "G", "A"];
const mayhem: Song = {
  bpm: 168,
  loop: true,
  patterns,
  tracks: [
    bass(MAYHEM, "1:2 1 8 1 5 1 8 5"),
    {
      instrument: "flute",
      gain: 1.05,
      pan: 0.15,
      bars: [
        "d5:2 f5:1 e5 d5:2 a4 d5 f5 a5:4",
        "g5:2 e5:1 d5 c5:2 e5 g5 e5 c5:4",
        "d5:2 f5:1 e5 d5:2 f5 a5 d6 a5:4",
        "c6:2 b5:1 a5 e5:2 a5 c6 a5 e5:4",
        "f5:2 a5:1 g5 f5:2 a5 c6 a5 f5:4",
        "e5:2 g5:1 f5 e5:2 g5 c6 g5 e5:4",
        "d5:2 g5:1 a5 b5:2 g5 d6 b5 g5:4",
        "e5:2 a5:1 b5 c#6:2 a5 e6 c#6 a5:4",
      ],
    },
    { instrument: "lute", pan: -0.35, gain: 0.8, bars: figure(MAYHEM, "H:2 H:1 H H:2 H H H H H") },
    {
      instrument: "hurdy",
      layer: 1,
      pan: 0.4,
      bars: [
        "d4:8 a4",
        "g4:8 e4",
        "f4:8 d4",
        "e4:8 c4",
        "a4:8 c5",
        "g4:8 e4",
        "b4:8 g4",
        "a4:8 e4",
      ],
    },
    {
      instrument: "muted",
      layer: 2,
      gain: 0.8,
      pan: -0.55,
      bars: figure(MAYHEM, "L:2 L:1 L L:2 L L L L L"),
    },
  ],
  drums: [
    { bars: repeat(8, "reel", "reel", "reel", "reelTurn"), gain: 0.8 },
    { layer: 1, bars: repeat(8, "driveCrash", "drive", "drive", "drive"), gain: 0.75 },
  ],
};

/** Long tables, candles and dancing. */
const FEAST: Chord[] = ["D", "C", "G", "D", "D", "C", "G", "A"];
const feast: Song = {
  bpm: 144,
  loop: true,
  patterns,
  reverb: 0.45,
  tracks: [
    bass(FEAST, "1:6 5:2 8:4 5"),
    {
      instrument: "brass",
      gain: 0.75,
      pan: -0.15,
      bars: [
        "d4:3 e4 f#4:2 a4:8",
        "g4:3 e4 c4:2 e4:8",
        "d4:3 g4 b4:2 d5:8",
        "a4:6 f#4:2 d4:8",
        "f#4:3 a4 d5:2 a4:8",
        "g4:3 c5 e5:2 c5:8",
        "b4:3 d5 b4:2 g4:8",
        "a4:4 c#5 e5:8",
      ],
    },
    {
      instrument: "lute",
      pan: 0.3,
      bars: figure(FEAST, "1:2 5 H 5 8 5 H 5"),
    },
    {
      instrument: "flute",
      layer: 1,
      bars: [
        "a5:2 f#5 d5 f#5 a5 d6 a5:4",
        "g5:2 e5 c5 e5 g5 c6 g5:4",
        "b5:2 g5 d5 g5 b5 d6 b5:4",
        "a5:2 b5 a5 f#5 d5:8",
        "d6:2 a5 f#5 a5 d6 e6 f#6:4",
        "e6:2 c6 g5 c6 e6 c6 g5:4",
        "d6:2 b5 g5 b5 d6 b5 g5:4",
        "c#6:2 a5 e5 a5 c#6 e6 a5:4",
      ],
    },
  ],
  drums: [
    { bars: repeat(8, "dance", "dance", "dance", "danceTurn"), gain: 0.9 },
    { layer: 1, bars: repeat(8, "driveCrash", "drive", "drive", "drive"), gain: 0.7 },
  ],
};

/** The last castle: the main tune in long notes over a galloping band. */
const CROWN: Chord[] = ["Dm", "Bb", "F", "C", "Dm", "Bb", "G", "A"];
const crown: Song = {
  bpm: 160,
  loop: true,
  patterns,
  tracks: [
    bass(CROWN, "1:2 1:1 1 1:2 1:1 1 1:2 1:1 1 5:2 8"),
    {
      instrument: "brass",
      gain: 0.95,
      bars: [
        "d4:6 e4:2 f4:4 a4",
        "d5:8 a#4:4 f4",
        "c5:6 a4:2 f4:4 a4",
        "g4:8 e4:4 c4",
        "d4:6 e4:2 f4:4 a4",
        "d5:8 f5:4 d5",
        "b4:6 d5:2 g4:4 b4",
        "c#5:8 e5",
      ],
    },
    {
      instrument: "lute",
      pan: 0.4,
      gain: 0.8,
      bars: figure(CROWN, "H:2 H:1 H H:2 H:1 H H:2 H:1 H H:2 H"),
    },
    {
      instrument: "hurdy",
      pan: -0.4,
      gain: 0.8,
      bars: figure(CROWN, "L:16"),
    },
    {
      instrument: "flute",
      layer: 1,
      bars: [
        "a5:2 f5 d5 f5 a5 f5 d5 f5",
        "a#5:2 f5 d5 f5 a#5 f5 d5 f5",
        "a5:2 f5 c5 f5 a5 f5 c5 f5",
        "g5:2 e5 c5 e5 g5 e5 c5 e5",
        "a5:2 f5 d5 f5 d6 a5 f5 a5",
        "a#5:2 f5 d5 f5 d6 a#5 f5 a#5",
        "b5:2 g5 d5 g5 d6 b5 g5 b5",
        "c#6:2 a5 e5 a5 e6 c#6 a5 c#6",
      ],
    },
  ],
  drums: [
    { bars: repeat(8, "driveCrash", "drive", "drive", "drive"), gain: 0.8 },
    { layer: 1, bars: repeat(8, "reel", "reel", "reel", "reelTurn"), gain: 0.7 },
  ],
};

const bonus: Song = {
  bpm: 150,
  loop: false,
  patterns: { end: { tabor: "x.x.x.x.x...x...", jingle: "............x..." } },
  tracks: [
    { instrument: "flute", bars: ["d5:2 f5 a5 g5 f5 e5 d5:4"] },
    { instrument: "lute", bars: ["d3:4 a3 c4 d3+a3+d4"], pan: 0.2 },
    { instrument: "bass", bars: ["d2:4 a2 c3 d2"], gain: 0.8 },
  ],
  drums: [{ bars: ["end"] }],
};
const over: Song = {
  bpm: 96,
  loop: false,
  reverb: 0.6,
  patterns: { slow: { tabor: "x.......o..o...." }, end: { tabor: "x..............." } },
  tracks: [
    { instrument: "flute", bars: ["a5:4 g5:2 f5 e5:4 d5", "f5:3 e5:1 d5:4 c#5:8", "d5:16"] },
    {
      instrument: "lute",
      pan: 0.2,
      bars: ["d3:2 a3 d4 a3 c3 g3 a2 e3", "a#2:2 f3 a#3 f3 a2 e3 c#4 e4", "d3+a3+d4:16"],
    },
    {
      instrument: "hurdy",
      gain: 0.45,
      pan: -0.3,
      bars: ["d3+a3:8 a2+e3", "a#2+f3:8 a2+e3", "d3+a3:16"],
    },
  ],
  drums: [{ bars: ["slow", "slow", "end"] }],
};

const short = (bpm: number, ...tracks: Track[]): Song => ({ bpm, loop: false, tracks });
export const audio: TableAudio = {
  music: { waiting, main, siege, crocs, cellar, mayhem, feast, crown, bonus, over },
  sounds: {
    // Open fifths on D and A, so they fit over every tune here.
    shot: short(190, { instrument: "lute", bars: ["d4:1 a4 d5:3 -:11"], gain: 1.3 }),
    combo: short(
      190,
      { instrument: "lute", bars: ["a4:1 d5 e5 a5:3 -:10"], gain: 1.2 },
      { instrument: "bell", bars: ["-:3 a6:13"], gain: 0.7 },
    ),
    award: short(
      180,
      { instrument: "flute", bars: ["d5:1 e5 a5 d6:5 -:8"], gain: 1.4 },
      { instrument: "bell", bars: ["-:3 d6:1 a6:12"], gain: 0.8 },
    ),
    // A heavy cellar door.
    lock: short(
      160,
      { instrument: "bass", bars: ["d2:1 d2 -:2 a1:12"], gain: 1.4 },
      { instrument: "lute", bars: ["-:4 d3+a3+d4:12"], gain: 1.2 },
    ),
    jackpot: short(
      172,
      { instrument: "brass", bars: ["d4+a4:1 -:1 d4+a4:1 -:1 a4+d5:4 -:8"], gain: 1.2 },
      { instrument: "bell", bars: ["-:4 d6:1 a6 d6 a6 -:8"], pan: 0.3 },
    ),
    // A fanfare from the walls.
    super: short(
      172,
      { instrument: "brass", bars: ["d4:1 d4 d4:2 a4 d4+a4:2 a4+d5:6 -:2"], gain: 1.5 },
      { instrument: "flute", bars: ["-:8 d6:1 e6 d6 e6 d6:2 -:2"], gain: 1.2 },
      { instrument: "bell", bars: ["-:8 d6:1 a6 d6 a6 -:4"], pan: 0.3 },
    ),
    multiball: short(
      172,
      { instrument: "hurdy", bars: ["d3+a3:8 d3+a3+d4:8"], gain: 1.6 },
      { instrument: "lute", bars: ["d4:1 e4 a4 d5 e5 a5 d5 e5 a5:4 -:4"], gain: 1.3 },
      { instrument: "brass", bars: ["-:12 d4+a4+d5:4"], gain: 1.3 },
    ),
    // The watchman's horn.
    alarm: short(
      150,
      { instrument: "brass", bars: ["d3+a3:4 -:1 d3+a3:2 a3+e4:6 -:3"], gain: 1.7 },
      { instrument: "bass", bars: ["d2:4 -:1 d2:2 a1:6 -:3"], gain: 0.8 },
    ),
    start: short(
      160,
      { instrument: "lute", bars: ["d3:1 a3 d4 e4 a4:2 d5:2 a4+d5:8"], gain: 1.3 },
      { instrument: "flute", bars: ["-:6 a5:2 d6:8"] },
    ),
    // The chapel bell.
    save: short(150, { instrument: "bell", bars: ["d5:4 a5 d5:8"], gain: 1.5 }),
    drain: short(
      130,
      { instrument: "flute", bars: ["a5:2 g5 f5 e5 d5:4 a4"], gain: 1.1 },
      { instrument: "bass", bars: ["d2:2 c2 a#1 a1 d2:8"], gain: 0.8 },
    ),
  },
};
