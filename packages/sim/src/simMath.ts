/**
 * Sine and cosine from + − × ÷ only. Browsers may round Math.sin differently, which would make
 * replays drift apart; these give the same bits everywhere.
 */
const TAU = 6.283185307179586;
const PI = 3.141592653589793;

export function sin(angle: number): number {
  let x = angle - TAU * Math.round(angle / TAU);
  if (x > PI / 2) x = PI - x;
  else if (x < -PI / 2) x = -PI - x;
  const q = x * x;
  // Taylor series, innermost term first.
  let sum = 1;
  for (const k of [210, 156, 110, 72, 42, 20, 6]) sum = 1 - (q / k) * sum;
  return x * sum;
}
export const cos = (angle: number): number => sin(angle + PI / 2);
export const rad = (degrees: number): number => (degrees * PI) / 180;

/** Small seeded generator (mulberry32). */
export class Rng {
  state: number;
  constructor(seed: number) {
    this.state = seed >>> 0;
  }
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Between −1 and 1. */
  spread(): number {
    return this.next() * 2 - 1;
  }
}
export function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
