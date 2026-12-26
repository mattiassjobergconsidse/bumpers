import type { PartOf } from "@bumpers/format";

export interface RampSample {
  x: number;
  y: number;
  z: number;
  /** Direction of travel. */
  tx: number;
  ty: number;
  tz: number;
  /** Sideways (left of travel), horizontal. */
  lx: number;
  ly: number;
  /** Signed horizontal curvature, 1/m; positive = turning left. */
  bend: number;
}

const STEP = 0.004;

/** A ramp's centre line, resampled at even distances. Metres. */
export class RampPath {
  readonly length: number;
  readonly halfWidth: number;
  private readonly samples: RampSample[] = [];

  constructor(part: PartOf<"ramp">) {
    this.halfWidth = part.width / 2000;
    const pts = part.path.map(([x, y, z]) => [x / 1000, y / 1000, z / 1000] as const);
    const at = (i: number) =>
      pts[Math.max(0, Math.min(pts.length - 1, i))] as readonly [number, number, number];
    const fine: [number, number, number][] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      for (let k = 0; k < 40; k++)
        fine.push(spline(at(i - 1), at(i), at(i + 1), at(i + 2), k / 40));
    }
    fine.push([...at(pts.length - 1)]);
    const even: [number, number, number][] = [fine[0] as [number, number, number]];
    let left = STEP;
    for (let i = 1; i < fine.length; i++) {
      let a = fine[i - 1] as [number, number, number];
      const b = fine[i] as [number, number, number];
      let d = dist(a, b);
      while (d >= left) {
        const f = left / d;
        a = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
        even.push(a);
        d -= left;
        left = STEP;
      }
      left -= d;
    }
    this.length = (even.length - 1) * STEP;
    for (let i = 0; i < even.length; i++) {
      const p = even[i] as [number, number, number];
      const a = even[Math.max(0, i - 1)] as [number, number, number];
      const b = even[Math.min(even.length - 1, i + 1)] as [number, number, number];
      const n = dist(a, b) || 1;
      const tx = (b[0] - a[0]) / n;
      const ty = (b[1] - a[1]) / n;
      const h = Math.sqrt(tx * tx + ty * ty) || 1;
      this.samples.push({
        x: p[0],
        y: p[1],
        z: p[2],
        tx,
        ty,
        tz: (b[2] - a[2]) / n,
        lx: -ty / h,
        ly: tx / h,
        bend: 0,
      });
    }
    for (let i = 1; i < this.samples.length - 1; i++) {
      const a = this.samples[i - 1] as RampSample;
      const b = this.samples[i + 1] as RampSample;
      (this.samples[i] as RampSample).bend = (a.tx * b.ty - a.ty * b.tx) / (2 * STEP);
    }
  }

  at(s: number): RampSample {
    const f = Math.max(0, Math.min(this.samples.length - 1.000001, s / STEP));
    const i = Math.floor(f);
    const k = f - i;
    const a = this.samples[i] as RampSample;
    const b = this.samples[Math.min(i + 1, this.samples.length - 1)] as RampSample;
    const m = (p: number, q: number) => p + (q - p) * k;
    return {
      x: m(a.x, b.x),
      y: m(a.y, b.y),
      z: m(a.z, b.z),
      tx: m(a.tx, b.tx),
      ty: m(a.ty, b.ty),
      tz: m(a.tz, b.tz),
      lx: m(a.lx, b.lx),
      ly: m(a.ly, b.ly),
      bend: m(a.bend, b.bend),
    };
  }

  /** Distance along the ramp where its surface first rises above `height`. */
  whereAbove(height: number): number {
    const i = this.samples.findIndex((p) => p.z > height);
    return i < 0 ? this.length : i * STEP;
  }
}

const dist = (a: readonly number[], b: readonly number[]) => {
  const x = (b[0] ?? 0) - (a[0] ?? 0);
  const y = (b[1] ?? 0) - (a[1] ?? 0);
  const z = (b[2] ?? 0) - (a[2] ?? 0);
  return Math.sqrt(x * x + y * y + z * z);
};

type P3 = readonly [number, number, number];
function spline(p0: P3, p1: P3, p2: P3, p3: P3, t: number): [number, number, number] {
  const f = (i: 0 | 1 | 2) =>
    0.5 *
    (2 * p1[i] +
      (p2[i] - p0[i]) * t +
      (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t * t +
      (3 * p1[i] - p0[i] - 3 * p2[i] + p3[i]) * t * t * t);
  return [f(0), f(1), Math.max(0, f(2))];
}
