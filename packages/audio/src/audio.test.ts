import type { Instrument } from "@bumpers/format";
import { expect, it } from "vitest";
import { effectIds, ROLLS, renderEffect } from "./effects";
import { STANDARD } from "./standard";
import { frequency, parseBars, render } from "./synth";
import { work } from "./worker";

const SR = 24000;
const peak = (a: Float32Array) => a.reduce((n, v) => Math.max(n, Math.abs(v)), 0);

it("reads notes, chords, rests and repeated lengths", () => {
  expect(frequency("a4")).toBeCloseTo(440);
  const notes = parseBars(["e4:2 g4 -:4 e3+b3:8"]);
  expect(notes.map((n) => [n.at, n.length, n.pitches.length])).toEqual([
    [0, 2, 1],
    [2, 2, 1],
    [8, 8, 2],
  ]);
  expect(() => parseBars(["e4:3"])).toThrow(/16/);
});

it.each([
  "twang",
  "bass",
  "brass",
  "theremin",
  "organ",
  "chip",
  "lute",
  "flute",
  "hurdy",
  "clarinet",
  "piano",
  "banjo",
  "fiddle",
  "musicBox",
  "toyPiano",
  "harpsichord",
  "bones",
  "marimba",
  "accordion",
  "synth",
  "strings",
  "trumpet",
] as Instrument[])("%s is in tune", (instrument) => {
  for (const note of ["e2", "b3", "a4", "b5"]) {
    const f = frequency(note);
    const song = {
      bpm: 120,
      loop: false,
      reverb: 0,
      tracks: [{ instrument, bars: [`${note}:16`] }],
    };
    const samples = render(song, SR).layers[0]?.[0] as Float32Array;
    let best = 0;
    let cents = 0;
    for (let c = -60; c <= 60; c += 4) {
      const w = (2 * Math.PI * f * 2 ** (c / 1200)) / SR;
      let a = 0;
      let b = 0;
      for (let i = 0; i < 12000; i++) {
        const v = (samples[i + 6000] as number) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 12000));
        a += v * Math.sin(w * i);
        b += v * Math.cos(w * i);
      }
      if (a * a + b * b > best) {
        best = a * a + b * b;
        cents = c;
      }
    }
    expect(Math.abs(cents), `${instrument} ${note}`).toBeLessThanOrEqual(12);
  }
});

it("makes every noise and standard tune without silence, clipping or broken numbers", () => {
  for (const id of effectIds()) {
    for (const v of renderEffect(id, 44100)) {
      expect(v.every(Number.isFinite), id).toBe(true);
      expect(peak(v), id).toBeGreaterThan(0.05);
      expect(peak(v), id).toBeLessThanOrEqual(1);
      if (!(ROLLS as readonly string[]).includes(id))
        expect(Math.abs(v.at(-1) ?? 1), id).toBeLessThan(0.02);
    }
  }
  for (const [id, song] of Object.entries(STANDARD)) {
    const samples = render(song, SR).layers[0]?.[0] as Float32Array;
    expect(samples.every(Number.isFinite), id).toBe(true);
    expect(peak(samples), id).toBeGreaterThan(0.05);
  }
});
it("a rolling loop has no click where it starts over", () => {
  for (const id of ROLLS) {
    const [v] = renderEffect(id, 44100);
    if (!v) throw new Error(id);
    let step = 0;
    for (let i = 1; i < v.length; i++)
      step = Math.max(step, Math.abs((v[i] as number) - (v[i - 1] as number)));
    expect(Math.abs((v[0] as number) - (v.at(-1) as number))).toBeLessThanOrEqual(step);
  }
});
it("the worker reports a mistake in a tune instead of stopping", () => {
  const song = {
    bpm: 120,
    loop: false,
    tracks: [{ instrument: "bass" as const, bars: ["h9:16"] }],
  };
  expect(work({ kind: "song", key: "x", song, sampleRate: SR }).kind).toBe("error");
});

it("swing moves the second eighth, not the beat", () => {
  const start = (swing: number, bar: string) => {
    const song = {
      bpm: 120,
      loop: false,
      reverb: 0,
      swing,
      tracks: [{ instrument: "bell" as const, bars: [bar] }],
    };
    const samples = render(song, 24000).layers[0]?.[0] as Float32Array;
    return samples.findIndex((v) => Math.abs(v) > 0.01) / 24000;
  };
  expect(start(0.64, "-:4 a5:12")).toBeCloseTo(0.5, 1);
  expect(start(0.5, "-:2 a5:14")).toBeCloseTo(0.25, 1);
  expect(start(0.64, "-:2 a5:14") - start(0.5, "-:2 a5:14")).toBeCloseTo(0.07, 2);
});
