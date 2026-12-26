import { expect, it } from "vitest";
import { cos, Rng, sin } from "./simMath";

it("matches the built-in sine and cosine closely", () => {
  for (let a = -10; a < 10; a += 0.013) {
    expect(Math.abs(sin(a) - Math.sin(a))).toBeLessThan(1e-9);
    expect(Math.abs(cos(a) - Math.cos(a))).toBeLessThan(1e-9);
  }
});
it("gives the same random numbers for the same seed", () => {
  const a = new Rng(7);
  const b = new Rng(7);
  for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
});
