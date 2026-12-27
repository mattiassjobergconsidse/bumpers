import type { Song, TableAudio } from "@bumpers/format";

/**
 * Surf rock with a theremin, like a 1950s space film. All tunes are written for this table.
 * Layer 0 always plays; layers 1 and 2 join when the rules say the game gets more intense.
 */

const patterns: Song["patterns"] = {
  surf: {
    kick: "x.......x.x.....",
    snare: "....x.x.....x...",
    hat: "x.o.x.o.x.o.x.o.",
  },
  surfOpen: {
    kick: "x.......x.x.....",
    snare: "....x.x.....x...",
    hat: "x.o.x.o.x.o.x...",
    open: "..............x.",
  },
  fill: {
    kick: "x.......x.......",
    snare: "x.xxx.xx........",
    tom: "........xxx.....",
    low: "...........xxxx.",
  },
  crash: {
    crash: "x...............",
    kick: "x.......x.x.....",
    snare: "....x.x.....x...",
    hat: "..o.x.o.x.o.x.o.",
  },
  drive: {
    kick: "x...x...x...x...",
    snare: "..x...x...x...x.",
    hat: "xoxoxoxoxoxoxoxo",
  },
  driveCrash: {
    crash: "x...............",
    kick: "x...x...x...x...",
    snare: "..x...x...x...x.",
    hat: "..xoxoxoxoxoxoxo",
  },
  driveFill: {
    kick: "x...x...x...x...",
    snare: "xxx.xxx.xxxxxxxx",
    low: "............x.x.",
  },
  toms: {
    kick: "x.......x.......",
    tom: "..x..x....x..x..",
    low: "x..x..x.x..x..x.",
  },
  tick: { clave: "x...x...x...x...", hat: "o.o.o.o.o.o.o.o." },
  heart: { kick: "x..o............", hat: "............o..." },
  heartToms: { kick: "x..o............", low: "........x..x....", tom: "............x..." },
  shake: { hat: "o.x.o.x.o.x.o.x." },
};

/** Two bars of bass per chord are built from the root, its fifth and its octave. */
const waiting: Song = {
  bpm: 152,
  loop: true,
  patterns,
  tracks: [
    {
      instrument: "bass",
      bars: [
        "e2:2 e2 b2 e2 d3 b2 a2 g2",
        "e2:2 e2 b2 e2 d3 b2 a2 b2",
        "a2:2 a2 e3 a2 g3 e3 d3 c3",
        "b2:2 b2 f#3 b2 a2 f#2 d#2 b1",
      ],
    },
    {
      instrument: "muted",
      pan: -0.35,
      bars: [
        "-:4 e3+b3:2 e3+b3 -:4 e3+b3:4",
        "-:4 e3+b3:2 e3+b3 -:4 d3+a3:4",
        "-:4 a3+e4:2 a3+e4 -:4 a3+e4:4",
        "-:4 b3+f#4:2 b3+f#4 -:2 b3+f#4 b3+f#4:4",
      ],
    },
    {
      instrument: "twang",
      pan: 0.3,
      gain: 0.8,
      bars: ["e4:12 g4:2 f#4:2", "e4:16", "-:4 c5:4 b4:4 a4:4", "b4:8 -:8"],
    },
  ],
  drums: [{ bars: ["shake", "shake", "shake", "toms"], gain: 0.8 }],
};

const main: Song = {
  bpm: 152,
  loop: true,
  patterns,
  tracks: [
    {
      instrument: "bass",
      bars: [
        "e2:2 e2 b2 e2 e3 d3 b2 g2",
        "e2:2 e2 b2 e2 e3 d3 b2 g2",
        "a2:2 a2 e3 a2 a3 g3 e3 c3",
        "e2:2 e2 b2 e2 e3 d3 b2 g2",
        "a2:2 a2 e3 a2 a3 g3 e3 c3",
        "e2:2 e2 b2 e2 e3 d3 b2 a2",
        "b1:2 b1 f#2 b1 b2 a2 f#2 d#2",
        "b1:2 b1 f#2 b1 b2 a2 f#2 d#2",
        "c2:2 c2 g2 c2 c3 b2 g2 e2",
        "g2:2 g2 d3 g2 g3 f#3 d3 b2",
        "a2:2 a2 e3 a2 a3 g3 e3 c3",
        "e2:2 e2 b2 e2 e3 d3 b2 g2",
        "c2:2 c2 g2 c2 c3 b2 g2 e2",
        "g2:2 g2 d3 g2 g3 f#3 d3 b2",
        "b1:2 b1 f#2 b1 b2 a2 f#2 d#2",
        "b1:4 -:12",
      ],
    },
    {
      instrument: "twang",
      pan: 0.15,
      bars: [
        "e4:3 g4 b4:4 a4:2 g4 f#4",
        "g4:3 e4 b3:10",
        "c5:3 b4 a4:4 e4:2 a4 c5",
        "b4:12 a#4:2 a4",
        "c5:3 b4 a4:4 g4:2 a4 c5",
        "b4:3 g4 e4:6 f#4:2 g4",
        "a4:2 g4 f#4 d#4 f#4 a4 b4 d#5",
        "b4:1 b4 b4 b4 b4 b4 b4 b4 b3:2 d#4 f#4 a4",
        "e5:6 d5:2 c5 g4:6",
        "d5:6 c5:2 b4 g4:6",
        "c5:3 d5 c5:2 b4 a4 e4:4",
        "g4:3 a4 g4:2 e4:8",
        "e5:4 g5 f#5:2 e5 d5 c5",
        "d5:3 b4 g4:2 b4:4 d5",
        "d#5:3 f#5 a5:2 f#5 d#5 b4:4",
        "b5:1 a5 g5 f#5 d#5 b4 a4 g4 f#4 d#4 b3:6",
      ],
    },
    {
      instrument: "muted",
      pan: -0.5,
      gain: 0.8,
      bars: [
        "-:4 e3+g3+b3 -:2 e3+g3+b3 e3+g3+b3:4",
        "-:4 e3+g3+b3 -:2 e3+g3+b3 e3+g3+b3:4",
        "-:4 a3+c4+e4 -:2 a3+c4+e4 a3+c4+e4:4",
        "-:4 e3+g3+b3 -:2 e3+g3+b3 e3+g3+b3:4",
        "-:4 a3+c4+e4 -:2 a3+c4+e4 a3+c4+e4:4",
        "-:4 e3+g3+b3 -:2 e3+g3+b3 e3+g3+b3:4",
        "-:4 b3+d#4+f#4 -:2 b3+d#4+f#4 b3+d#4+f#4:4",
        "-:4 b3+d#4+f#4 -:2 b3+d#4+f#4 b3+d#4+f#4:4",
        "-:4 c4+e4+g4 -:2 c4+e4+g4 c4+e4+g4:4",
        "-:4 g3+b3+d4 -:2 g3+b3+d4 g3+b3+d4:4",
        "-:4 a3+c4+e4 -:2 a3+c4+e4 a3+c4+e4:4",
        "-:4 e3+g3+b3 -:2 e3+g3+b3 e3+g3+b3:4",
        "-:4 c4+e4+g4 -:2 c4+e4+g4 c4+e4+g4:4",
        "-:4 g3+b3+d4 -:2 g3+b3+d4 g3+b3+d4:4",
        "-:4 b3+d#4+f#4 -:2 b3+d#4+f#4 b3+d#4+f#4:4",
        "b3+d#4+f#4:2 -:14",
      ],
    },
    {
      instrument: "organ",
      layer: 1,
      pan: -0.2,
      bars: [
        "e4+g4+b4:16",
        "e4+g4+b4:12 d4+g4+b4:4",
        "e4+a4+c5:16",
        "e4+g4+b4:16",
        "e4+a4+c5:16",
        "e4+g4+b4:16",
        "d#4+f#4+b4:16",
        "d#4+a4+b4:16",
        "e4+g4+c5:16",
        "d4+g4+b4:16",
        "e4+a4+c5:16",
        "e4+g4+b4:16",
        "e4+g4+c5:16",
        "d4+g4+b4:16",
        "d#4+f#4+b4:16",
        "d#4+a4+b4:4 -:12",
      ],
    },
    {
      instrument: "theremin",
      layer: 2,
      pan: -0.1,
      bars: [
        "b4:16",
        "b4:8 e5",
        "e5:12 d5:4",
        "b4:16",
        "e5:12 f#5:4",
        "g5:8 e5",
        "d#5:16",
        "d#5:8 f#5",
        "g5:12 e5:4",
        "d5:12 b4:4",
        "e5:16",
        "b4:8 e5",
        "g5:8 a5",
        "b5:12 g5:4",
        "f#5:8 d#5",
        "b5:10 -:6",
      ],
    },
  ],
  drums: [
    {
      bars: [
        "crash",
        "surf",
        "surf",
        "surfOpen",
        "surf",
        "surf",
        "surf",
        "fill",
        "crash",
        "surf",
        "surf",
        "surfOpen",
        "surf",
        "surf",
        "surf",
        "fill",
      ],
    },
  ],
};

const raid: Song = {
  bpm: 160,
  loop: true,
  patterns,
  tracks: [
    {
      instrument: "bass",
      bars: [
        "e2:2 e2 e2 e2 g2 e2 a#2 a2",
        "e2:2 e2 e2 e2 g2 e2 d3 b2",
        "f2:2 f2 f2 f2 a2 f2 c3 a2",
        "f2:2 f2 f2 f2 a2 f2 g2 f2",
        "e2:2 e2 e2 e2 g2 e2 a#2 a2",
        "c2:2 c2 c2 c2 e2 c2 g2 e2",
        "f2:2 f2 f2 f2 a2 f2 c3 a2",
        "b1:2 b1 d#2 f#2 a2 f#2 d#2 b1",
      ],
    },
    {
      instrument: "twang",
      pan: 0.35,
      gain: 0.85,
      bars: [
        "e3:2 e3 g3 e3 a#3 a3 g3:4",
        "e3:2 e3 g3 e3 d4 b3 g3:4",
        "f3:2 f3 a3 f3 c4 b3 a3:4",
        "f3:2 f3 a3 f3 b3 a3 g3:4",
        "e3:2 e3 g3 e3 a#3 a3 g3:4",
        "c3:2 e3 g3 c4 b3 g3 e3:4",
        "f3:2 a3 c4 f4 e4 c4 a3:4",
        "b3:2 d#4 f#4 a4 b4 a4 f#4 d#4",
      ],
    },
    {
      instrument: "theremin",
      gain: 0.9,
      pan: -0.15,
      bars: [
        "b4:12 a#4:4",
        "b4:16",
        "c5:12 b4:4",
        "a4:16",
        "e5:12 d#5:4",
        "e5:8 g5",
        "f5:8 c5",
        "d#5:8 b4",
      ],
    },
    {
      instrument: "brass",
      layer: 1,
      pan: -0.4,
      bars: [
        "e3+b3+e4:3 -:3 e3+b3+e4:2 -:8",
        "-:8 e3+b3+d4:2 -:2 e3+b3+e4:4",
        "f3+c4+f4:3 -:3 f3+c4+f4:2 -:8",
        "-:8 f3+c4+e4:2 -:2 f3+c4+f4:4",
        "e3+b3+e4:3 -:3 e3+b3+e4:2 -:8",
        "c3+g3+e4:3 -:3 c3+g3+e4:2 -:8",
        "f3+c4+f4:3 -:3 f3+c4+f4:2 -:8",
        "b3+d#4+f#4:3 -:1 b3+d#4+a4:3 -:1 b3+f#4+b4:8",
      ],
    },
    {
      instrument: "organ",
      layer: 2,
      pan: 0.2,
      bars: [
        "e5:1 b4 e5 b4 e5 b4 e5 b4 e5 b4 e5 b4 e5 b4 e5 b4",
        "e5:1 b4 e5 b4 e5 b4 e5 b4 g5 d5 g5 d5 g5 d5 g5 d5",
        "f5:1 c5 f5 c5 f5 c5 f5 c5 f5 c5 f5 c5 f5 c5 f5 c5",
        "f5:1 c5 f5 c5 f5 c5 f5 c5 a5 e5 a5 e5 a5 e5 a5 e5",
        "e5:1 b4 e5 b4 e5 b4 e5 b4 e5 b4 e5 b4 e5 b4 e5 b4",
        "e5:1 c5 e5 c5 e5 c5 e5 c5 g5 e5 g5 e5 g5 e5 g5 e5",
        "f5:1 c5 f5 c5 f5 c5 f5 c5 a5 f5 a5 f5 a5 f5 a5 f5",
        "f#5:1 d#5 f#5 d#5 f#5 d#5 f#5 d#5 a5 f#5 a5 f#5 b5 f#5 b5 f#5",
      ],
    },
  ],
  drums: [
    {
      bars: ["driveCrash", "drive", "drive", "drive", "driveCrash", "drive", "drive", "driveFill"],
      gain: 0.9,
    },
  ],
};

const hurry: Song = {
  bpm: 176,
  loop: true,
  patterns,
  tracks: [
    {
      instrument: "bass",
      bars: [
        "e2:2 e2 e2 e2 e2 e2 e2 e2",
        "f2:2 f2 f2 f2 f2 f2 f2 f2",
        "f#2:2 f#2 f#2 f#2 f#2 f#2 f#2 f#2",
        "g2:2 g2 g2 g2 a2 a2 b2 d#3",
      ],
    },
    {
      instrument: "muted",
      pan: 0.3,
      bars: [
        "e4:1 b3 e4 b3 g4 b3 e4 b3 a4 b3 g4 b3 e4 b3 g4 b3",
        "f4:1 c4 f4 c4 g#4 c4 f4 c4 a#4 c4 g#4 c4 f4 c4 g#4 c4",
        "f#4:1 c#4 f#4 c#4 a4 c#4 f#4 c#4 b4 c#4 a4 c#4 f#4 c#4 a4 c#4",
        "g4:1 d4 g4 d4 b4 d4 g4 d4 a4 e4 a4 e4 b4 f#4 d#5 f#4",
      ],
    },
    {
      instrument: "brass",
      pan: -0.3,
      bars: [
        "e3+g3+b3:2 -:14",
        "f3+g#3+c4:2 -:14",
        "f#3+a3+c#4:2 -:14",
        "g3+b3+d4:2 -:6 a3+c4+e4:2 -:2 b3+d#4+f#4:4",
      ],
    },
    { instrument: "theremin", layer: 1, bars: ["b4:16", "c5:16", "c#5:16", "d5:8 e5:4 f#5"] },
  ],
  drums: [
    { bars: ["tick", "tick", "tick", "tick"] },
    { bars: ["drive", "drive", "drive", "driveFill"], gain: 0.8 },
  ],
};

const multiball: Song = {
  bpm: 176,
  loop: true,
  patterns,
  tracks: [
    {
      instrument: "bass",
      bars: [
        "e2:2 e2 e3 e2 b2 e2 e3 b2",
        "d2:2 d2 d3 d2 a2 d2 d3 a2",
        "c2:2 c2 c3 c2 g2 c2 c3 g2",
        "b1:2 b1 b2 b1 f#2 b1 b2 a2",
        "e2:2 e2 e3 e2 b2 e2 e3 b2",
        "d2:2 d2 d3 d2 a2 d2 d3 a2",
        "c2:2 c2 c3 c2 g2 c2 c3 g2",
        "b1:2 b1 d#2 d#2 f#2 f#2 a2 b2",
      ],
    },
    {
      instrument: "twang",
      pan: 0.2,
      bars: [
        "e5:2 e5 d5 e5:4 g5:2 e5:4",
        "d5:2 d5 c5 d5:4 f#5:2 d5:4",
        "c5:2 c5 b4 c5:4 e5:2 g5:4",
        "f#5:3 d#5 b4:2 a4 b4 d#5:4",
        "b5:4 a5:2 g5 e5:4 g5",
        "a5:4 g5:2 f#5 d5:4 f#5",
        "g5:4 f#5:2 e5 c5:4 e5",
        "d#5:2 f#5 a5 b5 a5:4 b5",
      ],
    },
    {
      instrument: "brass",
      pan: -0.35,
      bars: [
        "e3+g3+b3:2 -:4 e3+g3+b3:2 -:2 e3+g3+b3:2 -:4",
        "d3+f#3+a3:2 -:4 d3+f#3+a3:2 -:2 d3+f#3+a3:2 -:4",
        "c3+e3+g3:2 -:4 c3+e3+g3:2 -:2 c3+e3+g3:2 -:4",
        "b3+d#4+f#4:2 -:4 b3+d#4+f#4:2 -:2 b3+d#4+f#4:2 -:4",
        "e3+g3+b3:2 -:4 e3+g3+b3:2 -:2 e3+g3+b3:2 -:4",
        "d3+f#3+a3:2 -:4 d3+f#3+a3:2 -:2 d3+f#3+a3:2 -:4",
        "c3+e3+g3:2 -:4 c3+e3+g3:2 -:2 c3+e3+g3:2 -:4",
        "b3+d#4+f#4:4 -:4 b3+d#4+a4:4 b3+f#4+b4:4",
      ],
    },
    {
      instrument: "organ",
      layer: 1,
      bars: [
        "e4+g4+b4:16",
        "d4+f#4+a4:16",
        "e4+g4+c5:16",
        "d#4+f#4+b4:16",
        "e4+g4+b4:16",
        "d4+f#4+a4:16",
        "e4+g4+c5:16",
        "d#4+a4+b4:16",
      ],
    },
    {
      instrument: "theremin",
      layer: 2,
      gain: 1.1,
      bars: ["b5:16", "a5:16", "g5:12 e5:4", "f#5:16", "e5:8 b5", "a5:8 f#5", "g5:8 c6", "b5:16"],
    },
  ],
  drums: [
    {
      bars: ["driveCrash", "drive", "drive", "drive", "driveCrash", "drive", "drive", "driveFill"],
    },
  ],
};

const blackout: Song = {
  bpm: 112,
  loop: true,
  reverb: 0.8,
  patterns,
  tracks: [
    {
      instrument: "bass",
      gain: 0.9,
      bars: [
        "e2:6 e2:2 -:8",
        "e2:6 g2:2 f#2:8",
        "e2:6 e2:2 -:8",
        "e2:6 d2:2 c#2:8",
        "c2:6 c2:2 -:8",
        "a1:6 b1:2 c2:8",
        "b1:6 b1:2 -:8",
        "b1:4 d#2 f#2 a2",
      ],
    },
    {
      instrument: "theremin",
      bars: [
        "e4:8 g4",
        "f#4:16",
        "e4:8 b4",
        "a#4:16",
        "c5:8 b4:4 a4",
        "g4:8 e4",
        "f#4:8 d#4",
        "f#4:16",
      ],
    },
    {
      instrument: "twang",
      layer: 1,
      pan: 0.4,
      gain: 0.7,
      bars: [
        "e3:2 b3 e4 b3 g4 b3 e4 b3",
        "e3:2 b3 e4 b3 f#4 b3 e4 b3",
        "e3:2 b3 e4 b3 g4 b3 e4 b3",
        "e3:2 a#3 e4 a#3 g4 a#3 e4 a#3",
        "c3:2 g3 e4 g3 g4 g3 e4 g3",
        "a3:2 c4 e4 c4 a4 c4 e4 c4",
        "b3:2 d#4 f#4 d#4 a4 d#4 f#4 d#4",
        "b3:2 d#4 f#4 a4 b4 a4 f#4 d#4",
      ],
    },
    {
      instrument: "brass",
      layer: 2,
      pan: -0.3,
      bars: [
        "e3+b3+e4:4 -:12",
        "-:16",
        "e3+b3+e4:4 -:12",
        "e3+a#3+e4:4 -:12",
        "c3+g3+e4:4 -:12",
        "a3+c4+e4:4 -:12",
        "b3+d#4+f#4:4 -:12",
        "b3+d#4+a4:8 b3+f#4+b4:8",
      ],
    },
  ],
  drums: [
    { bars: ["heart", "heart", "heart", "heartToms", "heart", "heart", "heart", "heartToms"] },
    {
      layer: 2,
      bars: ["drive", "drive", "drive", "drive", "drive", "drive", "drive", "driveFill"],
      gain: 0.7,
    },
  ],
};

const gunner: Song = {
  bpm: 160,
  loop: true,
  reverb: 0.1,
  patterns,
  tracks: [
    {
      instrument: "chip",
      pan: 0.15,
      bars: [
        "e5:2 b4 g4 b4 e5 g5 f#5 e5",
        "c5:2 g4 e4 g4 c5 e5 d5 c5",
        "a4:2 c5 e5 a5:4 g5:2 e5:4",
        "f#5:2 d#5 b4 d#5 f#5 a5 b5:4",
        "g5:4 e5 b4 g4",
        "e5:4 c5 g4 e5",
        "a5:3 g5 e5:2 c5:4 e5",
        "d#5:2 f#5 a5 b5 a5 f#5 d#5:4",
      ],
    },
    {
      instrument: "chipBass",
      bars: [
        "e2:2 e3 e2 e3 e2 e3 e2 e3",
        "c2:2 c3 c2 c3 c2 c3 c2 c3",
        "a2:2 a3 a2 a3 a2 a3 a2 a3",
        "b2:2 b3 b2 b3 b2 b3 b2 b3",
        "e2:2 e3 e2 e3 e2 e3 e2 e3",
        "c2:2 c3 c2 c3 c2 c3 c2 c3",
        "a2:2 a3 a2 a3 a2 a3 a2 a3",
        "b2:2 b3 b2 b3 a2 a3 f#2 d#2",
      ],
    },
    {
      instrument: "chip",
      layer: 1,
      pan: -0.4,
      gain: 0.6,
      bars: [
        "g4:1 b4 e5 b4 g4 b4 e5 b4 g4 b4 e5 b4 g4 b4 e5 b4",
        "g4:1 c5 e5 c5 g4 c5 e5 c5 g4 c5 e5 c5 g4 c5 e5 c5",
        "a4:1 c5 e5 c5 a4 c5 e5 c5 a4 c5 e5 c5 a4 c5 e5 c5",
        "a4:1 b4 d#5 b4 a4 b4 d#5 b4 a4 b4 d#5 b4 a4 b4 d#5 b4",
        "g4:1 b4 e5 b4 g4 b4 e5 b4 g4 b4 e5 b4 g4 b4 e5 b4",
        "g4:1 c5 e5 c5 g4 c5 e5 c5 g4 c5 e5 c5 g4 c5 e5 c5",
        "a4:1 c5 e5 c5 a4 c5 e5 c5 a4 c5 e5 c5 a4 c5 e5 c5",
        "a4:1 b4 d#5 b4 a4 b4 d#5 b4 a4 b4 d#5 b4 a4 b4 d#5 b4",
      ],
    },
  ],
  drums: [
    { bars: ["surf", "surf", "surf", "surf", "surf", "surf", "surf", "driveFill"], gain: 0.55 },
  ],
};

const final: Song = {
  bpm: 184,
  loop: true,
  patterns,
  tracks: [
    {
      instrument: "bass",
      bars: [
        "e2:2 e2 g#2 b2 e3 b2 g#2 e2",
        "a2:2 a2 c#3 e3 a3 e3 c#3 a2",
        "e2:2 e2 g#2 b2 e3 b2 g#2 e2",
        "b1:2 b1 d#2 f#2 b2 f#2 d#2 b1",
        "c#2:2 c#2 e2 g#2 c#3 g#2 e2 c#2",
        "a1:2 a1 c#2 e2 a2 e2 c#2 a1",
        "b1:2 b1 d#2 f#2 b2 f#2 d#2 b1",
        "b1:2 b1 b1 b1 c#2 c#2 d#2 d#2",
      ],
    },
    {
      instrument: "brass",
      gain: 1.15,
      pan: -0.15,
      bars: [
        "e4:3 g#4 b4:2 e5:8",
        "c#5:3 e5 a5:2 g#5:4 e5",
        "b4:3 e5 g#5:2 b5:8",
        "a5:2 g#5 f#5 d#5 f#5:4 b4",
        "g#5:4 e5 c#5 e5",
        "a5:4 e5 c#5 a4",
        "b4:2 d#5 f#5 b5 a5 g#5 f#5 d#5",
        "b5:8 b4:2 c#5 d#5 f#5",
      ],
    },
    {
      instrument: "twang",
      pan: 0.4,
      bars: [
        "e4+g#4+b4:2 e4 e4+g#4+b4 e4 e4+g#4+b4 e4 e4+g#4+b4 e4",
        "a3+c#4+e4:2 a3 a3+c#4+e4 a3 a3+c#4+e4 a3 a3+c#4+e4 a3",
        "e4+g#4+b4:2 e4 e4+g#4+b4 e4 e4+g#4+b4 e4 e4+g#4+b4 e4",
        "b3+d#4+f#4:2 b3 b3+d#4+f#4 b3 b3+d#4+f#4 b3 b3+d#4+f#4 b3",
        "c#4+e4+g#4:2 c#4 c#4+e4+g#4 c#4 c#4+e4+g#4 c#4 c#4+e4+g#4 c#4",
        "a3+c#4+e4:2 a3 a3+c#4+e4 a3 a3+c#4+e4 a3 a3+c#4+e4 a3",
        "b3+d#4+f#4:2 b3 b3+d#4+f#4 b3 b3+d#4+f#4 b3 b3+d#4+f#4 b3",
        "b3+d#4+f#4:2 b3 b3+d#4+f#4 b3 b3+d#4+a4 b3 b3+d#4+a4 b3",
      ],
    },
    {
      instrument: "theremin",
      layer: 1,
      bars: ["b5:16", "a5:8 c#6", "b5:16", "f#5:8 a5", "g#5:16", "e5:8 a5", "b5:8 d#6", "b5:16"],
    },
  ],
  drums: [
    {
      bars: [
        "driveCrash",
        "drive",
        "driveCrash",
        "drive",
        "driveCrash",
        "drive",
        "drive",
        "driveFill",
      ],
    },
  ],
};

const bonus: Song = {
  bpm: 176,
  loop: false,
  patterns: {
    end: { crash: "............x...", kick: "x...x...x...x...", snare: "..x...x...xx...." },
  },
  tracks: [
    { instrument: "twang", bars: ["e4:2 g4 a4 b4 d5 b4 e5:4"] },
    { instrument: "bass", bars: ["e2:2 g2 a2 b2 d3 b2 e2:4"] },
    { instrument: "brass", pan: -0.3, bars: ["-:12 e3+b3+e4:4"] },
  ],
  drums: [{ bars: ["end"] }],
};
const over: Song = {
  bpm: 126,
  loop: false,
  reverb: 0.7,
  patterns: {
    roll: { low: "x.x.x.x.x.x.x.x.", kick: "x.......x......." },
    end: { crash: "x...............", kick: "x..............." },
  },
  tracks: [
    { instrument: "theremin", bars: ["b5:4 g5 f#5 d#5", "e5:4 c5 b4 a#4", "e4:16"] },
    {
      instrument: "twang",
      pan: 0.3,
      bars: ["e4+g4+b4:8 b3+d#4+a4", "c4+e4+g4:8 b3+d#4+f#4", "e3+b3+e4+g4+d#5:16"],
    },
    { instrument: "bass", bars: ["e2:8 b1", "c2:8 b1", "e2:16"] },
  ],
  drums: [{ bars: ["roll", "roll", "end"] }],
};

const short = (bpm: number, tracks: Song["tracks"], gain = 1): Song => ({
  bpm,
  loop: false,
  tracks,
  gain,
});
export const audio: TableAudio = {
  music: { waiting, main, raid, hurry, multiball, blackout, gunner, final, bonus, over },
  sounds: {
    // Mostly open fifths, so they fit over every tune.
    jackpot: short(176, [
      { instrument: "brass", bars: ["e4+b4:1 -:1 e4+b4:1 -:1 e4+b4+e5:4 -:8"], gain: 1.3 },
      { instrument: "bell", bars: ["-:4 e6:1 b6 e6 b6 -:8"], pan: 0.3 },
    ]),
    super: short(176, [
      { instrument: "brass", bars: ["e4+b4:2 e4+b4 f#4+b4 b4+e5:6 -:4"], gain: 1.5 },
      { instrument: "theremin", bars: ["e5:2 f#5 b5 e6:6 -:4"], gain: 1.6 },
      { instrument: "bell", bars: ["-:6 e6:1 b6 e6 b6 e6 b6 -:4"], pan: 0.3 },
    ]),
    multiball: short(176, [
      { instrument: "twang", bars: ["e3:1 e3 e3 e3 b3 b3 b3 b3 e4 e4 e4 e4 b4:4"], gain: 1.3 },
      { instrument: "brass", bars: ["-:12 e4+b4+e5:4"], gain: 1.4 },
    ]),
    alarm: short(200, [
      { instrument: "theremin", bars: ["e5:2 a#5 e5 a#5 e5 a#5 -:4"], gain: 1.7 },
      { instrument: "brass", bars: ["e3+a#3:2 -:2 e3+a#3 -:2 e3+a#3 -:6"] },
    ]),
  },
};
