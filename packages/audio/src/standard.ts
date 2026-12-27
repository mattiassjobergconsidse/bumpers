import type { Song, Track } from "@bumpers/format";

const tune = (bpm: number, ...tracks: Track[]): Song => ({ bpm, loop: false, tracks });

/** Small tunes for the usual game sounds. A table may replace any of them. */
export const STANDARD: Record<string, Song> = {
  target: tune(200, { instrument: "bell", bars: ["e6:1 b6:15"], gain: 0.8 }),
  lane: tune(200, { instrument: "bell", bars: ["b5:16"], gain: 0.8 }),
  spinner: tune(200, { instrument: "chip", bars: ["b5:1 -:15"], gain: 0.6 }),
  shot: tune(190, { instrument: "twang", bars: ["e4:1 b4 e5:3 -:11"], gain: 1.2 }),
  combo: tune(
    190,
    { instrument: "twang", bars: ["b4:1 e5 f#5 b5:3 -:10"], gain: 1.1 },
    { instrument: "bell", bars: ["-:3 b6:13"], gain: 0.7 },
  ),
  award: tune(
    180,
    { instrument: "bell", bars: ["e5:1 b5 e6 f#6 b6:12"] },
    { instrument: "brass", bars: ["-:4 e4+b4:3 -:9"], gain: 0.9 },
  ),
  lock: tune(
    170,
    { instrument: "brass", bars: ["e3+b3:2 b3+f#4 e4+b4:4 -:8"], gain: 1.2 },
    { instrument: "twang", bars: ["e2:16"], gain: 0.8 },
  ),
  jackpot: tune(176, {
    instrument: "brass",
    bars: ["e4+b4:1 -:1 e4+b4:1 -:1 e4+b4+e5:4 -:8"],
    gain: 1.3,
  }),
  super: tune(
    176,
    { instrument: "brass", bars: ["e4+b4:2 e4+b4 f#4+b4 b4+e5:6 -:4"], gain: 1.5 },
    { instrument: "bell", bars: ["-:6 e6:1 b6 e6 b6 e6 b6 -:4"] },
  ),
  multiball: tune(
    176,
    { instrument: "twang", bars: ["e3:1 e3 e3 e3 b3 b3 b3 b3 e4 e4 e4 e4 b4:4"], gain: 1.3 },
    { instrument: "brass", bars: ["-:12 e4+b4+e5:4"], gain: 1.4 },
  ),
  alarm: tune(200, { instrument: "brass", bars: ["e4:2 a#4 e4 a#4 e4 a#4 -:4"], gain: 1.2 }),
  start: tune(
    176,
    { instrument: "twang", bars: ["e3:2 b3 e4 g4 b4:8"], gain: 1.2 },
    { instrument: "bell", bars: ["-:8 e6:8"] },
  ),
  save: tune(190, { instrument: "bell", bars: ["b5:1 e6 b6 e6 b6:12"] }),
  drain: tune(
    140,
    { instrument: "twang", bars: ["b4:2 a#4 a4 g4 e4:8"], gain: 1.1 },
    { instrument: "bass", bars: ["e2:2 d#2 d2 c#2 c2:8"], gain: 0.8 },
  ),
};
