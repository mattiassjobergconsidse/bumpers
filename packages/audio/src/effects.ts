import { noise } from "./synth";

/**
 * The noises of the machine itself. Each one is built like the real thing: something heavy that
 * thumps, small stiff parts that ring for a moment, and a scrape of noise.
 */
const TAU = Math.PI * 2;

/** Frequency in Hz, strength, and time to fade in ms. */
type Ring = readonly [number, number, number];
interface Noise {
  seconds: number;
  /** Heavy thump: start and end frequency, strength, fade in ms. */
  thump?: readonly [number, number, number, number];
  rings?: readonly Ring[];
  /** Hiss: centre frequency, strength, fade in ms. */
  hiss?: readonly [number, number, number];
  /** The same noise again after so many ms, weaker each time. */
  rattle?: readonly number[];
  variants?: number;
  gain?: number;
}

const MACHINE: Record<string, Noise> = {
  // A strong magnet pulls an iron rod until it hits the stop.
  flipper: {
    seconds: 0.16,
    thump: [165, 62, 0.95, 26],
    rings: [
      [820, 0.28, 9],
      [1730, 0.22, 7],
      [2910, 0.15, 5],
      [4350, 0.07, 3],
    ],
    hiss: [1500, 0.5, 7],
    rattle: [11],
    variants: 4,
  },
  flipperDown: {
    seconds: 0.12,
    thump: [130, 80, 0.32, 16],
    rings: [
      [640, 0.16, 8],
      [1390, 0.12, 6],
      [2480, 0.06, 4],
    ],
    hiss: [900, 0.25, 7],
    variants: 4,
    gain: 0.7,
  },
  bumper: {
    seconds: 0.26,
    thump: [210, 70, 1, 38],
    rings: [
      [540, 0.3, 22],
      [1180, 0.3, 14],
      [2350, 0.24, 9],
      [3890, 0.12, 6],
    ],
    hiss: [2100, 0.7, 11],
    rattle: [17, 31],
    variants: 5,
  },
  sling: {
    seconds: 0.18,
    thump: [240, 95, 0.8, 22],
    rings: [
      [960, 0.3, 10],
      [2130, 0.28, 7],
      [3620, 0.16, 5],
    ],
    hiss: [2600, 0.7, 8],
    rattle: [13],
    variants: 4,
  },
  kicker: {
    seconds: 0.35,
    thump: [150, 45, 1.1, 60],
    rings: [
      [310, 0.3, 30],
      [890, 0.24, 14],
      [1950, 0.16, 9],
    ],
    hiss: [1100, 0.6, 18],
    rattle: [24, 52],
    variants: 3,
  },
  plunger: {
    seconds: 0.5,
    thump: [140, 48, 1, 55],
    rings: [
      [420, 0.2, 60],
      [633, 0.16, 80],
      [947, 0.12, 70],
      [1510, 0.08, 50],
    ],
    hiss: [800, 0.5, 40],
    rattle: [38, 80, 126],
    variants: 3,
  },
  wood: {
    seconds: 0.12,
    thump: [260, 170, 0.6, 16],
    rings: [
      [520, 0.3, 14],
      [1130, 0.16, 8],
    ],
    hiss: [900, 0.3, 6],
    variants: 4,
  },
  metal: {
    seconds: 0.3,
    rings: [
      [1870, 0.3, 42],
      [3120, 0.26, 60],
      [4710, 0.2, 38],
      [6900, 0.12, 22],
    ],
    hiss: [4200, 0.4, 5],
    variants: 4,
    gain: 0.8,
  },
  rubber: {
    seconds: 0.12,
    thump: [190, 120, 0.8, 20],
    rings: [[410, 0.18, 14]],
    hiss: [500, 0.35, 9],
    variants: 4,
  },
  plastic: {
    seconds: 0.1,
    thump: [420, 300, 0.25, 9],
    rings: [
      [1290, 0.34, 9],
      [2570, 0.26, 7],
      [3980, 0.12, 4],
    ],
    hiss: [2200, 0.4, 5],
    variants: 4,
  },
  ball: {
    seconds: 0.09,
    rings: [
      [3310, 0.4, 13],
      [5870, 0.3, 9],
      [8230, 0.18, 6],
    ],
    hiss: [5000, 0.3, 2],
    variants: 4,
  },
  floor: {
    seconds: 0.2,
    thump: [150, 85, 1, 34],
    rings: [
      [290, 0.3, 24],
      [610, 0.14, 13],
    ],
    hiss: [420, 0.4, 14],
    variants: 4,
  },
  switch: {
    seconds: 0.04,
    rings: [
      [2650, 0.2, 3],
      [4480, 0.16, 2],
    ],
    hiss: [3600, 0.3, 2],
    rattle: [6],
    variants: 3,
    gain: 0.5,
  },
  // The ball rolls into the trough and knocks against the others.
  drain: {
    seconds: 0.7,
    thump: [170, 90, 0.7, 30],
    rings: [
      [480, 0.22, 24],
      [3310, 0.1, 9],
      [5870, 0.08, 6],
    ],
    hiss: [600, 0.4, 24],
    rattle: [120, 210, 275, 320],
    variants: 2,
  },
  // Real machines knock on the cabinet when you win a ball.
  knocker: {
    seconds: 0.4,
    thump: [230, 85, 1.3, 40],
    rings: [
      [395, 0.5, 45],
      [850, 0.4, 22],
      [1720, 0.3, 12],
    ],
    hiss: [1700, 0.8, 9],
    variants: 2,
    gain: 1.2,
  },
};

function build(n: Noise, sr: number, seed: number): Float32Array {
  const random = noise(seed * 6007 + 31);
  const out = new Float32Array(Math.round((n.seconds + 0.12) * sr));
  const vary = (amount: number) => 1 + random() * amount;
  const hits = [0, ...(n.rattle ?? [])];
  hits.forEach((ms, k) => {
    const from = Math.round(((ms * vary(k ? 0.18 : 0)) / 1000) * sr);
    const strength = k === 0 ? 1 : 0.42 / k ** 0.6;
    if (n.thump && k < 2) {
      const [a, b, g, fade] = n.thump;
      let w = 0;
      const tune = vary(0.06);
      for (let i = 0; from + i < out.length; i++) {
        const t = i / sr;
        const env = Math.exp((-t * 1000) / fade);
        if (env < 0.0005) break;
        w += ((b + (a - b) * env) * tune) / sr;
        out[from + i] = (out[from + i] as number) + Math.sin(TAU * w) * g * env * strength;
      }
    }
    for (const [f, g, fade] of n.rings ?? []) {
      const tune = f * vary(0.035);
      const loud = g * vary(0.3) * strength;
      const phase = random() * Math.PI;
      for (let i = 0; from + i < out.length; i++) {
        const t = i / sr;
        const env = Math.exp((-t * 1000) / fade);
        if (env < 0.0005) break;
        out[from + i] = (out[from + i] as number) + Math.sin(TAU * tune * t + phase) * loud * env;
      }
    }
    if (n.hiss) {
      const [f, g, fade] = n.hiss;
      const cut = 2 * Math.sin(Math.min(1.2, (Math.PI * f) / sr));
      let low = 0;
      let band = 0;
      for (let i = 0; from + i < out.length; i++) {
        const env = Math.exp((-(i / sr) * 1000) / fade);
        if (env < 0.0005) break;
        low += cut * band;
        band += cut * (random() - low - 0.9 * band);
        out[from + i] = (out[from + i] as number) + band * g * env * strength;
      }
    }
  });
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const scale = (0.8 * (n.gain ?? 1)) / Math.max(0.01, peak);
  for (let i = 0; i < out.length; i++) {
    const edge = Math.min(1, i / 12, (out.length - i) / 200);
    out[i] = Math.tanh((out[i] as number) * scale * 1.15) * edge;
  }
  return out;
}

/** Sweeps and explosions: rules ask for these by name. */
function sweep(id: string, sr: number): Float32Array | null {
  const random = noise(id.length * 977 + id.charCodeAt(0));
  const make = (seconds: number, f: (t: number) => number) => {
    const out = new Float32Array(Math.round(seconds * sr));
    for (let i = 0; i < out.length; i++) {
      const edge = Math.min(1, i / 30, (out.length - i) / 600);
      out[i] = Math.tanh(f(i / sr)) * edge;
    }
    return out;
  };
  let w = 0;
  let low = 0;
  let deep = 0;
  const tone = (f: number) => {
    w += f / sr;
    return Math.sin(TAU * w);
  };
  const rumble = (cut: number) => {
    low += (random() - low) * cut;
    deep += (low - deep) * cut;
    return deep;
  };
  switch (id) {
    case "explosion":
      return make(1.7, (t) => {
        const cut = 0.04 + 0.45 * Math.exp(-t / 0.12);
        const boom = tone(34 + 120 * Math.exp(-t / 0.07)) * Math.exp(-t / 0.35);
        return 5 * rumble(cut) * Math.exp(-t / 0.42) + boom * 0.9;
      });
    case "bomb":
      return make(1.3, (t) => {
        if (t < 0.34) return tone(1900 * Math.exp(-t * 3.4)) * 0.35;
        const u = t - 0.34;
        return 4.5 * rumble(0.05 + 0.3 * Math.exp(-u / 0.08)) * Math.exp(-u / 0.26);
      });
    case "saucerHit":
      return make(0.55, (t) => {
        const metal = Math.sin(TAU * 437 * t) + Math.sin(TAU * 691 * t) + Math.sin(TAU * 1163 * t);
        const wobble = tone(760 - 900 * t + 160 * Math.sin(TAU * 17 * t));
        return metal * 0.3 * Math.exp(-t / 0.13) + wobble * 0.35 * Math.exp(-t / 0.2);
      });
    case "wave":
      // A saucer that comes closer: wobble and pitch rise together.
      return make(1.3, (t) => {
        const f = 170 + 420 * (t / 1.3) ** 2;
        const v = tone(f * (1 + 0.16 * Math.sin(TAU * (5 + 9 * t) * t)));
        return v * 0.6 * Math.min(1, t / 0.15) * Math.min(1, (1.3 - t) / 0.3);
      });
    case "blackout":
      return make(1.9, (t) => {
        const clunk = Math.exp(-t / 0.05) * (Math.sin(TAU * 88 * t) + random() * 0.4);
        const f = 118 * Math.exp(-t * 1.25);
        const hum = tone(f) + 0.5 * Math.sin(3 * TAU * w) + 0.3 * Math.sin(5 * TAU * w);
        return clunk + hum * 0.42 * Math.exp(-t / 1.1);
      });
    case "zap":
      return make(0.09, (t) => Math.sign(tone(1700 - 13000 * t)) * 0.2 * Math.exp(-t / 0.03));
    case "pop":
      return make(0.28, (t) => {
        return (
          2.6 * rumble(0.35) * Math.exp(-t / 0.06) +
          tone(620 * Math.exp(-t * 9)) * 0.3 * Math.exp(-t / 0.07)
        );
      });
    case "warning":
      return make(
        0.5,
        (t) => Math.sign(tone(t % 0.25 < 0.13 ? 196 : 1e-6)) * (t % 0.25 < 0.13 ? 0.3 : 0),
      );
    case "tilt":
      return make(1.6, (t) => {
        const f = 210 * Math.exp(-t * 1.5);
        return (tone(f) + Math.sign(Math.sin(TAU * w * 1.01)) * 0.4) * 0.55 * Math.exp(-t / 0.9);
      });
    default:
      return null;
  }
}
const SWEEPS = [
  "explosion",
  "bomb",
  "saucerHit",
  "wave",
  "blackout",
  "zap",
  "pop",
  "warning",
  "tilt",
];

/** Loops for a rolling ball. The player changes speed and loudness while the ball moves. */
function rolling(id: string, sr: number): Float32Array {
  const n = Math.round(1.9 * sr);
  const extra = Math.round(0.25 * sr);
  const random = noise(id.length * 401 + 3);
  const raw = new Float32Array(n + extra);
  const rings: readonly Ring[] =
    id === "rollWire"
      ? [
          [1240, 0.05, 0],
          [2210, 0.045, 0],
          [3560, 0.03, 0],
        ]
      : id === "rollRamp"
        ? [
            [310, 0.12, 0],
            [540, 0.09, 0],
            [980, 0.05, 0],
          ]
        : [
            [95, 0.1, 0],
            [180, 0.07, 0],
            [330, 0.03, 0],
          ];
  // Noise through narrow filters sounds like the thing it rolls on.
  const state = rings.map(() => [0, 0]);
  const width = id === "rollWire" ? 0.025 : 0.35;
  for (let i = 0; i < raw.length; i++) {
    const x = random() * (id === "rollWire" ? (random() > 0.55 ? 1 : 0.15) : 1);
    let v = 0;
    rings.forEach(([f, g], k) => {
      const s = state[k] as number[];
      const cut = 2 * Math.sin((Math.PI * f) / sr);
      s[0] = (s[0] as number) + cut * (s[1] as number);
      s[1] = (s[1] as number) + cut * (x - (s[0] as number) - width * (s[1] as number));
      v += (s[1] as number) * g * 10;
    });
    raw[i] = v;
  }
  // The end fades into the start, so the loop has no seam.
  const out = raw.slice(0, n);
  let sum = 0;
  for (let i = 0; i < extra; i++) {
    const k = i / extra;
    out[i] = (raw[i] as number) * Math.sqrt(k) + (raw[n + i] as number) * Math.sqrt(1 - k);
  }
  for (const v of out) sum += v * v;
  const scale = 0.16 / Math.sqrt(sum / n);
  for (let i = 0; i < n; i++) out[i] = Math.tanh((out[i] as number) * scale);
  return out;
}
export const ROLLS = ["rollFloor", "rollRamp", "rollWire"] as const;

export const effectIds = (): string[] => [...Object.keys(MACHINE), ...SWEEPS, ...ROLLS];
/** All variants of one noise. */
export function renderEffect(id: string, sr: number): Float32Array[] {
  const machine = MACHINE[id];
  if (machine) {
    return Array.from({ length: machine.variants ?? 1 }, (_, i) =>
      build(machine, sr, i + id.length * 13),
    );
  }
  if ((ROLLS as readonly string[]).includes(id)) return [rolling(id, sr)];
  const s = sweep(id, sr);
  if (!s) throw new Error(`Unknown noise "${id}"`);
  return [s];
}
