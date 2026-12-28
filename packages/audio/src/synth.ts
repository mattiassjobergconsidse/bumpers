import type { DrumVoice, Instrument, Song } from "@bumpers/format";

/** Pure sound making: numbers in, samples out. Runs in a worker, and in Node for tests. */

const TAU = Math.PI * 2;

/** Repeatable noise, so a tune always sounds the same. */
export function noise(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s | 0) / 2147483648;
  };
}

const NAMES: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export function frequency(note: string): number {
  const m = /^([a-g])(#?)(\d)$/.exec(note);
  if (!m) throw new Error(`"${note}" is not a note`);
  const n = (NAMES[m[1] as string] as number) + (m[2] ? 1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * 2 ** ((n - 69) / 12);
}

export interface Note {
  /** Sixteenths from the start of the tune. */
  at: number;
  length: number;
  pitches: number[];
}
export function parseBars(bars: readonly string[]): Note[] {
  const notes: Note[] = [];
  bars.forEach((bar, i) => {
    let at = 0;
    let length = 4;
    for (const token of bar.trim().split(/\s+/)) {
      const [what = "", n] = token.split(":");
      if (n) length = Number(n);
      if (what !== "-")
        notes.push({ at: i * 16 + at, length, pitches: what.split("+").map(frequency) });
      at += length;
    }
    if (at !== 16) throw new Error(`Bar ${i + 1} "${bar}" has ${at} sixteenths instead of 16`);
  });
  return notes;
}

/** Adds into `out` from sample `at`; wraps round when the tune loops, so tails are never cut. */
type Out = (at: number, value: number) => void;

// ------------------------------------------------------------------ instruments

/** A plucked string: a burst of noise going round in a loop that slowly loses its treble. */
function pluck(
  out: Out,
  at: number,
  f: number,
  seconds: number,
  sr: number,
  random: () => number,
  o: {
    sustain: number;
    bright: number;
    pick: number;
    drive: number;
    gain: number;
    release: number;
  },
): void {
  const period = sr / f - 0.5;
  const size = Math.max(2, Math.floor(period));
  const frac = period - size;
  const line = new Float32Array(size + 1);
  let low = 0;
  for (let i = 0; i < line.length; i++) {
    low += (random() - low) * o.bright;
    line[i] = low;
  }
  // Where the pick hits the string decides which overtones are missing.
  const pick = Math.max(1, Math.round(size * o.pick));
  const start = line.slice();
  let peak = 0.01;
  for (let i = 0; i < line.length; i++) {
    const v =
      (start[i] as number) - 0.9 * (start[(i + line.length - pick) % line.length] as number);
    line[i] = v;
    peak = Math.max(peak, Math.abs(v));
  }
  for (let i = 0; i < line.length; i++) line[i] = (line[i] as number) / peak;
  const hold = Math.round(seconds * sr);
  const n = hold + Math.round(o.release * sr);
  const loss = 0.001 ** (1 / (f * o.sustain));
  let p = 0;
  let last = 0;
  let dc = 0;
  for (let i = 0; i < n; i++) {
    const a = line[p] as number;
    const b = line[(p + 1) % line.length] as number;
    // The oldest sample is a whole step too old; go part of the way back from it.
    const v = b + (a - b) * frac;
    const next = 0.5 * (v + last) * loss;
    last = v;
    line[p] = next;
    p = (p + 1) % line.length;
    dc += (v - dc) * 0.002;
    const end = i > hold ? 1 - (i - hold) / (n - hold) : 1;
    out(at + i, Math.tanh((v - dc) * o.drive) * o.gain * end * end);
  }
}

function theremin(out: Out, notes: readonly Note[], step: number, sr: number, gain: number): void {
  let phase = 0;
  let f = notes[0]?.pitches[0] ?? 440;
  notes.forEach((note, i) => {
    const goal = note.pitches[0] as number;
    const from = Math.round(note.at * step);
    const n = Math.round(note.length * step);
    const before = notes[i - 1];
    const after = notes[i + 1];
    const tied = before !== undefined && before.at + before.length === note.at;
    const goesOn = after !== undefined && after.at === note.at + note.length;
    if (!tied) f = goal * 0.94;
    const glide = 1 - Math.exp(-1 / (sr * 0.035));
    const tail = goesOn ? 0 : Math.round(sr * 0.12);
    for (let k = 0; k < n + tail; k++) {
      f += (goal - f) * glide;
      const t = k / sr;
      const deep = Math.min(1, t / 0.35) * 0.011;
      phase += (f * (1 + Math.sin(TAU * 5.6 * (from / sr + t)) * deep)) / sr;
      phase -= Math.floor(phase);
      const attack = tied ? 1 : Math.min(1, t / 0.06);
      const end = k > n ? 1 - (k - n) / tail : 1;
      const w = TAU * phase;
      const v = Math.sin(w) + 0.28 * Math.sin(2 * w + 0.4) + 0.12 * Math.sin(3 * w);
      out(from + k, v * gain * attack * end * (0.9 + 0.1 * Math.sin(TAU * 5.6 * t)));
    }
  });
}

function organ(out: Out, at: number, f: number, seconds: number, sr: number, gain: number): void {
  const n = Math.round((seconds + 0.05) * sr);
  const bars = [
    [0.5, 0.6],
    [1, 1],
    [1.5, 0.35],
    [2, 0.5],
    [3, 0.25],
    [4, 0.2],
  ] as const;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const spin = Math.sin(TAU * 6.4 * ((at + i) / sr));
    let v = 0;
    for (const [m, g] of bars) v += g * Math.sin(TAU * f * m * t + spin * 0.12 * m);
    const env = Math.min(1, t / 0.008) * Math.min(1, (n - i) / (0.045 * sr));
    out(at + i, v * gain * env * (0.85 + 0.15 * spin));
  }
}

function brass(out: Out, at: number, f: number, seconds: number, sr: number, gain: number): void {
  const n = Math.round((seconds + 0.09) * sr);
  const phases = [0, 0.33, 0.7];
  const detune = [1, 1.0045, 0.9955];
  let a = 0;
  let b = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const scoop = 1 - 0.03 * Math.exp(-t / 0.025);
    let v = 0;
    for (let k = 0; k < 3; k++) {
      phases[k] = ((phases[k] as number) + (f * scoop * (detune[k] as number)) / sr) % 1;
      v += (phases[k] as number) * 2 - 1;
    }
    const open = Math.min(1, t / 0.03) * (0.45 + 0.55 * Math.exp(-t / 0.18));
    const cut = 1 - Math.exp((-TAU * (300 + 3800 * open)) / sr);
    a += (v / 3 - a) * cut;
    b += (a - b) * cut;
    const env = Math.min(1, t / 0.012) * Math.min(1, (n - i) / (0.08 * sr));
    out(at + i, Math.tanh(b * 1.8) * gain * env);
  }
}

/** A wooden flute: nearly a pure tone, a little breath, and a chirp when the note is tongued. */
function flute(
  out: Out,
  at: number,
  f: number,
  seconds: number,
  sr: number,
  gain: number,
  random: () => number,
): void {
  const n = Math.round((seconds * 0.94 + 0.04) * sr);
  let phase = 0;
  let air = 0;
  let slow = 0;
  const wind = 1 - Math.exp((-TAU * Math.min(6000, f * 3)) / sr);
  const under = 1 - Math.exp((-TAU * f) / sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const deep = Math.max(0, Math.min(1, (t - 0.22) / 0.3));
    const shake = Math.sin(TAU * 5.1 * t) * deep;
    phase = (phase + (f * (1 + 0.004 * shake - 0.02 * Math.exp(-t / 0.012))) / sr) % 1;
    const w = TAU * phase;
    air += (random() - air) * wind;
    slow += (air - slow) * under;
    const chirp = Math.exp(-t / 0.018);
    const tone = Math.sin(w) + 0.16 * Math.sin(2 * w) + (0.1 + 0.3 * chirp) * Math.sin(3 * w);
    const env = Math.min(1, t / 0.022) * Math.min(1, (n - i) / (0.045 * sr));
    out(at + i, (tone * (1 + 0.07 * shake) + (air - slow) * (0.16 + 0.7 * chirp)) * gain * env);
  }
}

/** A hurdy-gurdy: strings rubbed by a turning wheel, through a small wooden box. */
function hurdy(out: Out, at: number, f: number, seconds: number, sr: number, gain: number): void {
  const n = Math.round((seconds + 0.06) * sr);
  let a = 0;
  let b = 0;
  let low = 0;
  let band = 0;
  let dc = 0;
  const nose = 2 * Math.sin((Math.PI * Math.min(1150, sr * 0.15)) / sr);
  const cut = 1 - Math.exp((-TAU * 3400) / sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    a = (a + (f * 1.0015) / sr) % 1;
    b = (b + (f * 0.9985) / sr) % 1;
    const raw = a + b - 1;
    // The wheel is never quite round.
    const wheel = 0.86 + 0.14 * Math.sin(TAU * 2.9 * ((at + i) / sr));
    low += nose * band;
    band += nose * (raw - low - 0.55 * band);
    dc += (raw * 0.5 + band * 0.8 - dc) * cut;
    const env = Math.min(1, t / 0.03) * Math.min(1, (n - i) / (0.05 * sr));
    out(at + i, Math.tanh(dc * 1.2) * gain * env * wheel);
  }
}

/** A clarinet: a closed pipe, so mostly odd overtones, with a soft start and a slow shake. */
function clarinet(
  out: Out,
  at: number,
  f: number,
  seconds: number,
  sr: number,
  gain: number,
  random: () => number,
): void {
  const n = Math.round((seconds * 0.96 + 0.03) * sr);
  let phase = 0;
  let air = 0;
  // High notes are purer than low ones.
  const dark = Math.min(1, 320 / f);
  const tones = [
    [1, 1],
    [2, 0.05],
    [3, 0.52 * dark],
    [4, 0.05 * dark],
    [5, 0.3 * dark],
    [7, 0.16 * dark],
    [9, 0.08 * dark],
  ] as const;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const deep = Math.max(0, Math.min(1, (t - 0.18) / 0.35));
    const shake = Math.sin(TAU * 5.3 * t) * deep;
    // Slides up into the note, as in a dance band.
    phase = (phase + (f * (1 + 0.005 * shake - 0.024 * Math.exp(-t / 0.022))) / sr) % 1;
    const w = TAU * phase;
    let v = 0;
    const open = 0.55 + 0.45 * Math.min(1, t / 0.09);
    for (const [m, g] of tones)
      if (f * m < sr * 0.45) v += g * (m > 1 ? open : 1) * Math.sin(w * m);
    air += (random() - air) * 0.4;
    const env = Math.min(1, t / 0.028) * Math.min(1, (n - i) / (0.04 * sr));
    out(at + i, (v * (1 + 0.06 * shake) + air * 0.03) * gain * env);
  }
}

/** A piano: hammered strings, each overtone a little sharp and dying at its own pace. */
function piano(
  out: Out,
  at: number,
  f: number,
  seconds: number,
  sr: number,
  gain: number,
  random: () => number,
): void {
  const release = 0.12;
  const n = Math.round((seconds + release) * sr);
  const life = 2.4 * Math.min(1.6, (220 / f) ** 0.55);
  const stiff = 0.00022;
  for (let k = 1; k <= 9; k++) {
    const fk = f * k * Math.sqrt(1 + stiff * k * k);
    if (fk > sr * 0.44) break;
    // The hammer hits at an eighth of the string.
    const g = (Math.abs(Math.sin((Math.PI * k) / 8)) + 0.08) / k ** 1.15;
    const d = life / (0.6 + 0.4 * k);
    const start = random() * 0.4;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const fade = t > seconds ? Math.max(0, 1 - (t - seconds) / release) ** 2 : 1;
      const v = Math.sin(TAU * fk * t + start) + 0.5 * Math.sin(TAU * fk * 1.0007 * t);
      out(at + i, v * g * gain * Math.exp(-t / d) * Math.min(1, t / 0.0025) * fade);
    }
  }
  let low = 0;
  const knock = Math.round(0.02 * sr);
  for (let i = 0; i < knock; i++) {
    low += (random() - low) * 0.25;
    out(at + i, low * gain * 0.5 * (1 - i / knock));
  }
}

function chip(
  out: Out,
  at: number,
  f: number,
  seconds: number,
  sr: number,
  gain: number,
  width: number,
): void {
  const n = Math.round(seconds * 0.88 * sr);
  let phase = 0;
  let low = 0;
  for (let i = 0; i < n; i++) {
    phase = (phase + f / sr) % 1;
    low += ((phase < width ? 1 : -1) - (2 * width - 1) - low) * 0.6;
    const env = Math.min(1, i / (0.003 * sr), (n - i) / (0.01 * sr));
    out(at + i, low * gain * env * (0.55 + 0.45 * Math.exp((-i / sr) * 7)));
  }
}

/** A fiddle: a bowed string, with the body's own two hums and a shake on long notes. */
function fiddle(
  out: Out,
  at: number,
  f: number,
  seconds: number,
  sr: number,
  gain: number,
  random: () => number,
): void {
  const n = Math.round((seconds * 0.95 + 0.04) * sr);
  let phase = 0;
  let low = 0;
  let b1 = 0;
  let l1 = 0;
  let b2 = 0;
  let l2 = 0;
  const cut = 1 - Math.exp((-TAU * Math.min(4600, sr * 0.3)) / sr);
  const q1 = 2 * Math.sin((Math.PI * 480) / sr);
  const q2 = 2 * Math.sin((Math.PI * Math.min(2300, sr * 0.15)) / sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const deep = Math.max(0, Math.min(1, (t - 0.14) / 0.25));
    const shake = 1 + 0.0055 * Math.sin(TAU * 5.8 * t) * deep - 0.012 * Math.exp(-t / 0.02);
    const step = (f * shake) / sr;
    phase = (phase + step) % 1;
    // A saw with its corner rounded off, so that high notes do not fizz.
    let saw = 2 * phase - 1;
    if (phase < step) saw -= 2 * (phase / step) - (phase / step) ** 2 - 1;
    else if (phase > 1 - step) saw -= ((phase - 1) / step) ** 2 + (2 * (phase - 1)) / step + 1;
    const raw = saw + random() * 0.05 * Math.exp(-t / 0.05);
    low += (raw - low) * cut;
    l1 += q1 * b1;
    b1 += q1 * (low - l1 - 0.7 * b1);
    l2 += q2 * b2;
    b2 += q2 * (low - l2 - 0.8 * b2);
    const env = Math.min(1, t / 0.022) * Math.min(1, (n - i) / (0.045 * sr));
    out(at + i, (low * 0.45 + b1 * 0.35 + b2 * 0.45) * gain * env);
  }
}

/** A music box: thin steel teeth that ring purely, each with a tiny click. */
function musicBox(
  out: Out,
  at: number,
  f: number,
  sr: number,
  gain: number,
  random: () => number,
): void {
  const n = Math.round(1.7 * sr);
  for (const [m, g, d] of [
    [1, 1, 0.62],
    [2.01, 0.16, 0.4],
    [6.27, 0.22, 0.09],
    [17.5, 0.05, 0.03],
  ] as const) {
    if (f * m > sr * 0.45) continue;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const v = Math.sin(TAU * f * m * t) * Math.exp(-t / d) * Math.min(1, t / 0.0008);
      out(at + i, v * g * gain);
    }
  }
  for (let i = 0; i < 0.004 * sr; i++) out(at + i, random() * gain * 0.12);
}

/** A toy piano: small hammers on metal rods. Short, bright and a bit wooden. */
function toyPiano(
  out: Out,
  at: number,
  f: number,
  sr: number,
  gain: number,
  random: () => number,
): void {
  const n = Math.round(0.8 * sr);
  for (const [m, g, d] of [
    [1, 0.9, 0.26],
    [2.0, 0.42, 0.2],
    [3.01, 0.3, 0.12],
    [5.43, 0.3, 0.06],
    [8.9, 0.14, 0.03],
  ] as const) {
    if (f * m > sr * 0.45) continue;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const v = Math.sin(TAU * f * m * t) * Math.exp(-t / d) * Math.min(1, t / 0.001);
      out(at + i, v * g * gain);
    }
  }
  let low = 0;
  const knock = Math.round(0.014 * sr);
  for (let i = 0; i < knock; i++) {
    low += (random() - low) * 0.35;
    out(at + i, low * gain * 0.7 * (1 - i / knock));
  }
}

/** A xylophone made of bones: dry, hollow and gone at once. */
function bones(
  out: Out,
  at: number,
  f: number,
  sr: number,
  gain: number,
  random: () => number,
): void {
  const n = Math.round(0.45 * sr);
  for (const [m, g, d] of [
    [1, 1, 0.13],
    [3.0, 0.42, 0.05],
    [6.1, 0.2, 0.022],
    [0.5, 0.25, 0.07],
  ] as const) {
    if (f * m > sr * 0.45) continue;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const v = Math.sin(TAU * f * m * t) * Math.exp(-t / d) * Math.min(1, t / 0.0006);
      out(at + i, v * g * gain);
    }
  }
  const knock = Math.round(0.006 * sr);
  for (let i = 0; i < knock; i++) out(at + i, random() * gain * 0.5 * (1 - i / knock));
}

/** Wooden bars over long pipes: soft, round, and warm at the bottom. */
function marimba(
  out: Out,
  at: number,
  f: number,
  sr: number,
  gain: number,
  random: () => number,
): void {
  const n = Math.round(1.1 * sr);
  // Low bars ring longer than high ones.
  const ring = 0.34 * Math.sqrt(262 / Math.max(110, f));
  for (const [m, g, d] of [
    [1, 1, 1],
    [3.93, 0.3, 0.22],
    [9.5, 0.09, 0.08],
  ] as const) {
    if (f * m > sr * 0.45) continue;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const v = Math.sin(TAU * f * m * t) * Math.exp(-t / (ring * d)) * Math.min(1, t / 0.002);
      out(at + i, v * g * gain);
    }
  }
  let soft = 0;
  const mallet = Math.round(0.014 * sr);
  for (let i = 0; i < mallet; i++) {
    soft += (random() - soft) * 0.25;
    out(at + i, soft * gain * 0.5 * (1 - i / mallet));
  }
}

/** An accordion: two reeds that are not quite the same, and a hand that squeezes. */
function accordion(
  out: Out,
  at: number,
  f: number,
  seconds: number,
  sr: number,
  gain: number,
): void {
  const n = Math.round((seconds * 0.93 + 0.05) * sr);
  let a = 0;
  let b = 0;
  let low = 0;
  const cut = 1 - Math.exp((-TAU * Math.min(sr * 0.4, 900 + f * 3.2)) / sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    a = (a + f / sr) % 1;
    b = (b + (f * 1.0045) / sr) % 1;
    // A narrow pulse with rounded corners, for each reed.
    const reed = (p: number) => Math.tanh(3 * (Math.sin(TAU * p) + 0.45 * Math.sin(2 * TAU * p)));
    low += (reed(a) + 0.8 * reed(b) - low) * cut;
    const squeeze = 0.86 + 0.14 * Math.sin(Math.min(1, t / Math.max(0.1, seconds)) * Math.PI);
    const env = Math.min(1, t / 0.028) * Math.min(1, (n - i) / (0.05 * sr));
    out(at + i, low * squeeze * env * gain);
  }
}

/** An old analogue synthesizer: two saws, and a filter that shuts after every note. */
function synth(out: Out, at: number, f: number, seconds: number, sr: number, gain: number): void {
  const n = Math.round((seconds * 0.8 + 0.09) * sr);
  let a = 0;
  let b = 0.4;
  let one = 0;
  let two = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    a = (a + f / sr) % 1;
    b = (b + (f * 1.007) / sr) % 1;
    const saw = 2 * a - 1 + 0.8 * (2 * b - 1);
    const cut = Math.min(sr * 0.2, 180 + f * (1.1 + 7 * Math.exp(-t / 0.11)));
    const k = 1 - Math.exp((-TAU * cut) / sr);
    // The filter whistles a little at its edge.
    one += (saw - 0.55 * (two - one) - one) * k;
    two += (one - two) * k;
    const env = Math.min(1, t / 0.004) * Math.min(1, (n - i) / (0.06 * sr));
    out(at + i, Math.tanh(two * 1.3) * (0.62 + 0.38 * Math.exp(-t / 0.2)) * env * gain);
  }
}
/** A small group of strings that never quite agree, and swell slowly. */
function strings(out: Out, at: number, f: number, seconds: number, sr: number, gain: number): void {
  const n = Math.round((seconds * 0.98 + 0.12) * sr);
  const players = [0.9965, 0.9992, 1.0012, 1.0035];
  const phase = [0.1, 0.35, 0.62, 0.87];
  let low = 0;
  const cut = 1 - Math.exp((-TAU * Math.min(sr * 0.35, 1100 + f * 1.8)) / sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let v = 0;
    for (let k = 0; k < 4; k++) {
      const shake = 1 + 0.004 * Math.sin(TAU * (4.7 + k * 0.6) * t + k);
      phase[k] = ((phase[k] as number) + (f * (players[k] as number) * shake) / sr) % 1;
      v += 2 * (phase[k] as number) - 1;
    }
    low += (v * 0.25 - low) * cut;
    const env = Math.min(1, t / 0.09) * Math.min(1, (n - i) / (0.11 * sr));
    out(at + i, low * env * gain);
  }
}

/** A child's tin trumpet: nasal, and it slides up to the note. */
function trumpet(out: Out, at: number, f: number, seconds: number, sr: number, gain: number): void {
  const n = Math.round((seconds * 0.92 + 0.03) * sr);
  let phase = 0;
  const most = Math.min(14, Math.floor((sr * 0.42) / f));
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const slide = 1 - 0.05 * Math.exp(-t / 0.018);
    const deep = Math.max(0, Math.min(1, (t - 0.2) / 0.3));
    phase = (phase + (f * slide * (1 + 0.006 * Math.sin(TAU * 6.4 * t) * deep)) / sr) % 1;
    const w = TAU * phase;
    const open = Math.min(1, 0.35 + t / 0.05);
    let v = 0;
    for (let k = 1; k <= most; k++) {
      // Loudest where a small tin horn hums, near 1100 Hz.
      const h = f * k;
      const nose = 1 / (1 + ((h - 1100) / 700) ** 2);
      v += ((0.35 + 1.5 * nose) / k ** 0.8) * (k > 2 ? open : 1) * Math.sin(w * k);
    }
    const env = Math.min(1, t / 0.014) * Math.min(1, (n - i) / (0.03 * sr));
    out(at + i, v * 0.4 * gain * env);
  }
}

function bell(out: Out, at: number, f: number, sr: number, gain: number): void {
  const n = Math.round(1.4 * sr);
  for (const [m, g, d] of [
    [1, 1, 0.5],
    [2.76, 0.5, 0.22],
    [5.4, 0.28, 0.1],
    [8.9, 0.14, 0.05],
  ] as const) {
    if (f * m > sr * 0.45) continue;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const v = Math.sin(TAU * f * m * t) * Math.exp(-t / d);
      out(at + i, v * g * gain * Math.min(1, t / 0.001));
    }
  }
}

function drum(out: Out, voice: DrumVoice, at: number, sr: number, hit: number, r: () => number) {
  const put = (seconds: number, f: (t: number, i: number) => number) => {
    const n = Math.round(seconds * sr);
    for (let i = 0; i < n; i++) out(at + i, f(i / sr, i) * hit * Math.min(1, (n - i) / 60));
  };
  let last = 0;
  const high = () => {
    const x = r();
    const y = x - last;
    last = x;
    return y;
  };
  if (voice === "kick") {
    let w = 0;
    put(0.32, (t) => {
      w += (48 + 130 * Math.exp(-t / 0.022)) / sr;
      return (Math.sin(TAU * w) * Math.exp(-t / 0.095) + r() * 0.25 * Math.exp(-t / 0.004)) * 0.95;
    });
  } else if (voice === "snare") {
    put(0.3, (t) => {
      const skin = Math.sin(TAU * 192 * t) + 0.7 * Math.sin(TAU * 331 * t);
      return skin * 0.3 * Math.exp(-t / 0.05) + high() * 0.42 * Math.exp(-t / 0.085);
    });
  } else if (voice === "hat" || voice === "open") {
    const d = voice === "hat" ? 0.022 : 0.16;
    put(d * 5, (t) => high() * 0.26 * Math.exp(-t / d));
  } else if (voice === "crash") {
    put(1.8, (t) => {
      const ring = Math.sin(TAU * 3170 * t) * Math.sin(TAU * 4630 * t);
      return (high() * 0.32 + ring * 0.08) * Math.exp(-t / 0.5) * Math.min(1, t / 0.002);
    });
  } else if (voice === "tabor") {
    // A small drum with a gut snare, played with one stick.
    let w = 0;
    put(0.34, (t) => {
      w += (128 * (1 + 0.35 * Math.exp(-t / 0.02))) / sr;
      const skin = Math.sin(TAU * w) + 0.35 * Math.sin(TAU * w * 1.59);
      return skin * 0.55 * Math.exp(-t / 0.085) + high() * 0.1 * Math.exp(-t / 0.05);
    });
  } else if (voice === "ride") {
    put(0.7, (t) => {
      const ring = Math.sin(TAU * 3890 * t) * Math.sin(TAU * 5270 * t) + Math.sin(TAU * 6130 * t);
      return (ring * 0.035 + high() * 0.07) * (Math.exp(-t / 0.16) + 0.8 * Math.exp(-t / 0.012));
    });
  } else if (voice === "brush") {
    // A soft sweep across the skin.
    put(0.24, (t) => high() * 0.2 * Math.min(1, t / 0.025) * Math.exp(-t / 0.075));
  } else if (voice === "wash") {
    // A thimble drawn over a washboard: a quick row of small scrapes.
    put(0.09, (t) => {
      const ridge = (t * 170) % 1;
      return high() * 0.42 * Math.exp(-ridge * 5) * Math.min(1, t / 0.006) * Math.exp(-t / 0.05);
    });
  } else if (voice === "spoons") {
    put(0.11, (t) => {
      const click = (from: number) =>
        t < from
          ? 0
          : (Math.sin(TAU * 1830 * t) + 0.6 * Math.sin(TAU * 3170 * t)) *
            Math.exp((from - t) / 0.008);
      return (click(0) + 0.6 * click(0.028)) * 0.26;
    });
  } else if (voice === "jingle") {
    put(0.26, (t) => {
      const ring = Math.sin(TAU * 5210 * t) + Math.sin(TAU * 6870 * t) + Math.sin(TAU * 8130 * t);
      return (ring * 0.05 + high() * 0.12) * Math.exp(-t / 0.045);
    });
  } else if (voice === "clave") {
    put(0.09, (t) => Math.sin(TAU * 2350 * t) * 0.3 * Math.exp(-t / 0.018));
  } else {
    const f = voice === "tom" ? 150 : 92;
    let w = 0;
    put(0.4, (t) => {
      w += (f * (1 + 0.6 * Math.exp(-t / 0.03))) / sr;
      return (Math.sin(TAU * w) * 0.8 + r() * 0.12 * Math.exp(-t / 0.01)) * Math.exp(-t / 0.13);
    });
  }
}

/** Two short, uneven echoes smeared by all-pass filters: the drip of a spring tank. */
export function spring(input: Float32Array, sr: number, seed: number, wrap: boolean): Float32Array {
  const out = new Float32Array(input.length);
  const tanks = [0.0371, 0.0453].map((d) => ({
    line: new Float32Array(Math.round(d * sr * (1 + seed * 0.03))),
    p: 0,
    stages: new Float32Array(24),
    low: 0,
  }));
  // Going round twice fills a loop with its own tail.
  for (let round = wrap ? 0 : 1; round < 2; round++) {
    for (let i = 0; i < input.length; i++) {
      let sum = 0;
      for (const k of tanks) {
        let v = (input[i] as number) + (k.line[k.p] as number) * 0.72;
        for (let s = 0; s < k.stages.length; s++) {
          const y = (k.stages[s] as number) - 0.58 * v;
          k.stages[s] = v + 0.58 * y;
          v = y;
        }
        k.low += (v - k.low) * 0.55;
        k.line[k.p] = k.low;
        k.p = (k.p + 1) % k.line.length;
        sum += k.low;
      }
      if (round === 1) out[i] = sum * 0.5;
    }
  }
  return out;
}

// ------------------------------------------------------------------ a whole tune

export interface Rendered {
  sampleRate: number;
  loop: boolean;
  /** Seconds per beat. */
  beat: number;
  /** Left and right for each layer. */
  layers: [Float32Array, Float32Array][];
}

const LEVEL: Record<Instrument, number> = {
  twang: 0.4,
  muted: 0.34,
  bass: 0.5,
  theremin: 0.17,
  organ: 0.055,
  brass: 0.24,
  chip: 0.13,
  chipBass: 0.17,
  bell: 0.16,
  lute: 0.4,
  flute: 0.13,
  hurdy: 0.15,
  clarinet: 0.14,
  piano: 0.2,
  upright: 0.62,
  banjo: 0.3,
  fiddle: 0.17,
  musicBox: 0.16,
  toyPiano: 0.17,
  harpsichord: 0.24,
  bones: 0.26,
  marimba: 0.2,
  accordion: 0.085,
  synth: 0.12,
  strings: 0.13,
  trumpet: 0.1,
};
/** How much of each instrument goes into the springs. */
const WET: Partial<Record<Instrument, number>> = {
  twang: 0.8,
  muted: 0.45,
  theremin: 0.9,
  brass: 0.35,
  organ: 0.4,
  bell: 0.5,
  lute: 0.4,
  flute: 0.6,
  hurdy: 0.3,
  clarinet: 0.5,
  piano: 0.3,
  banjo: 0.25,
  fiddle: 0.45,
  musicBox: 0.6,
  toyPiano: 0.35,
  harpsichord: 0.45,
  bones: 0.4,
  marimba: 0.45,
  accordion: 0.35,
  synth: 0.3,
  strings: 0.6,
  trumpet: 0.35,
};

export function songBars(song: Song): number {
  return Math.max(
    ...song.tracks.map((t) => t.bars.length),
    ...(song.drums ?? []).map((d) => d.bars.length),
  );
}

export function render(song: Song, sr: number): Rendered {
  const step = (60 / song.bpm / 4) * sr;
  const body = Math.round(songBars(song) * 16 * step);
  const size = song.loop ? body : body + Math.round(1.6 * sr);
  const count =
    1 +
    Math.max(
      0,
      ...song.tracks.map((t) => t.layer ?? 0),
      ...(song.drums ?? []).map((d) => d.layer ?? 0),
    );
  const layers: Rendered["layers"] = [];
  /** Sample at which a sixteenth begins. Swing moves what lies between the beats. */
  const when = (sixteenth: number): number => {
    const beat = Math.floor(sixteenth / 4);
    const f = sixteenth / 4 - beat;
    const s = song.swing ?? 0.5;
    return (beat + (f < 0.5 ? f * 2 * s : s + (f - 0.5) * 2 * (1 - s))) * 4 * step;
  };
  for (let layer = 0; layer < count; layer++) {
    const left = new Float32Array(size);
    const right = new Float32Array(size);
    const send = new Float32Array(size);
    const into = (pan: number, wet: number): Out => {
      const l = Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
      const r = Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
      return (at, v) => {
        let i = at;
        if (i >= size) {
          if (!song.loop) return;
          i %= size;
        }
        left[i] = (left[i] as number) + v * l;
        right[i] = (right[i] as number) + v * r;
        send[i] = (send[i] as number) + v * wet;
      };
    };
    song.tracks.forEach((track, index) => {
      if ((track.layer ?? 0) !== layer) return;
      const random = noise(index * 7919 + 17);
      const { instrument } = track;
      const gain = LEVEL[instrument] * (track.gain ?? 1);
      const out = into(track.pan ?? 0, (WET[instrument] ?? 0) * (song.reverb ?? 0.35));
      const notes = parseBars(track.bars);
      if (instrument === "theremin") {
        theremin(out, notes, step, sr, gain);
        return;
      }
      for (const note of notes) {
        const seconds = (when(note.at + note.length) - when(note.at)) / sr;
        for (const [string, f] of note.pitches.entries()) {
          // A strummed chord is not quite together, and nobody plays exactly on time.
          const human = Math.abs(random()) * 0.004;
          const at = Math.round(when(note.at) + (string * 0.009 + human) * sr);
          const g = gain * (0.92 + 0.08 * random()) * (note.pitches.length > 1 ? 0.62 : 1);
          if (instrument === "twang") {
            pluck(out, at, f, seconds, sr, random, {
              sustain: 2.6,
              bright: 0.8,
              pick: 0.13,
              drive: 1.7,
              gain: g,
              release: 0.07,
            });
          } else if (instrument === "muted") {
            pluck(out, at, f, Math.min(seconds, 0.12), sr, random, {
              sustain: 0.5,
              bright: 0.6,
              pick: 0.2,
              drive: 1.8,
              gain: g,
              release: 0.05,
            });
          } else if (instrument === "bass") {
            pluck(out, at, f, seconds * 0.92, sr, random, {
              sustain: 2.2,
              bright: 0.3,
              pick: 0.22,
              drive: 1.5,
              gain: g,
              release: 0.04,
            });
          } else if (instrument === "lute") {
            // Every course has two gut strings, never perfectly alike.
            for (const [apart, late] of [
              [0.9988, 0],
              [1.0012, 0.004],
            ] as const) {
              pluck(out, at + Math.round(late * sr), f * apart, seconds + 0.12, sr, random, {
                sustain: 1.5,
                bright: 0.5,
                pick: 0.27,
                drive: 1.1,
                gain: g * 0.62,
                release: 0.12,
              });
            }
          } else if (instrument === "upright") {
            pluck(out, at, f, Math.min(seconds * 0.9, 0.5), sr, random, {
              sustain: 1.1,
              bright: 0.16,
              pick: 0.34,
              drive: 1.2,
              gain: g,
              release: 0.09,
            });
          } else if (instrument === "banjo") {
            // Strings over a drum skin: loud, bright and gone at once.
            pluck(out, at, f, Math.min(seconds, 0.5), sr, random, {
              sustain: 0.55,
              bright: 0.85,
              pick: 0.12,
              drive: 1.5,
              gain: g,
              release: 0.06,
            });
          } else if (instrument === "fiddle") fiddle(out, at, f, seconds, sr, g, random);
          else if (instrument === "musicBox") musicBox(out, at, f, sr, g, random);
          else if (instrument === "toyPiano") toyPiano(out, at, f, sr, g, random);
          else if (instrument === "bones") bones(out, at, f, sr, g, random);
          else if (instrument === "marimba") marimba(out, at, f, sr, g, random);
          else if (instrument === "accordion") accordion(out, at, f, seconds, sr, g);
          else if (instrument === "synth") synth(out, at, f, seconds, sr, g);
          else if (instrument === "strings") strings(out, at, f, seconds, sr, g);
          else if (instrument === "harpsichord") {
            // Two thin strings for each key, plucked hard, the second an octave up.
            for (const [m, v] of [
              [1, 0.7],
              [2, 0.4],
            ] as const) {
              if (f * m > 2400) continue;
              pluck(out, at, f * m, Math.min(seconds, 1.4), sr, random, {
                sustain: 1.1,
                bright: 0.95,
                pick: 0.06,
                drive: 1.2,
                gain: g * v,
                release: 0.05,
              });
            }
          } else if (instrument === "trumpet") trumpet(out, at, f, seconds, sr, g);
          else if (instrument === "clarinet") clarinet(out, at, f, seconds, sr, g, random);
          else if (instrument === "piano") piano(out, at, f, seconds, sr, g, random);
          else if (instrument === "flute") flute(out, at, f, seconds, sr, g, random);
          else if (instrument === "hurdy") hurdy(out, at, f, seconds, sr, g);
          else if (instrument === "organ") organ(out, at, f, seconds, sr, g);
          else if (instrument === "brass") brass(out, at, f, seconds * 0.9, sr, g);
          else if (instrument === "bell") bell(out, at, f, sr, g);
          else chip(out, at, f, seconds, sr, g, instrument === "chip" ? 0.25 : 0.5);
        }
      }
    });
    (song.drums ?? []).forEach((drums, index) => {
      if ((drums.layer ?? 0) !== layer) return;
      const random = noise(index * 104729 + 5);
      const pans: Partial<Record<DrumVoice, number>> = {
        hat: 0.3,
        open: 0.3,
        tom: -0.25,
        jingle: 0.35,
        ride: 0.4,
        brush: -0.3,
        wash: -0.35,
        spoons: 0.35,
        tabor: -0.12,
        low: 0.25,
      };
      drums.bars.forEach((name, bar) => {
        if (name === "-") return;
        const pattern = song.patterns?.[name];
        if (!pattern) throw new Error(`Unknown drum pattern "${name}"`);
        for (const [voice, hits] of Object.entries(pattern) as [DrumVoice, string][]) {
          if (hits.length !== 16) throw new Error(`"${name}" ${voice} must have 16 characters`);
          const out = into(pans[voice] ?? 0, voice === "snare" || voice === "tom" ? 0.12 : 0.02);
          [...hits].forEach((h, i) => {
            if (h === ".") return;
            const at = Math.round(when(bar * 16 + i));
            const hit = (h === "x" ? 0.62 : 0.3) * (0.94 + 0.06 * random()) * (drums.gain ?? 1);
            drum(out, voice, at, sr, hit, random);
          });
        }
      });
    });
    const wetL = spring(send, sr, 0, song.loop);
    const wetR = spring(send, sr, 1, song.loop);
    const g = song.gain ?? 1;
    for (let i = 0; i < size; i++) {
      left[i] = Math.tanh(((left[i] as number) + (wetL[i] as number)) * g);
      right[i] = Math.tanh(((right[i] as number) + (wetR[i] as number)) * g);
    }
    if (!song.loop) {
      for (let i = 0; i < 2000; i++) {
        const at = size - 1 - i;
        left[at] = (left[at] as number) * (i / 2000);
        right[at] = (right[at] as number) * (i / 2000);
      }
    }
    layers.push([left, right]);
  }
  return { sampleRate: sr, loop: song.loop, beat: 60 / song.bpm, layers };
}
