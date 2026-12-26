# 0001 — Our own physics solver instead of Rapier

**Date:** 2026-12-26 · **Status:** accepted for the prototype; the owner's feel test decides

## Context

The plan was Rapier plus our own flipper model, with our own solver as the fallback.

## Decision

Build the solver ourselves (`packages/sim/src/world.ts`). Rapier was not tried first.

## Why

- The only free bodies are balls. Everything else is fixed or moves on rails (flippers, target banks). That needs no general engine.
- Bounce that depends on speed, and a flipper that gives way when hit, are the core of the feel. Here they are a few lines with a slider each.
- No WebAssembly, no loading step, and the same results in every browser.
- Ramps are followed along their centre line, so a ball can't fall through or catch on a seam.

## Cost and limits

- We own the bugs.
- A ball on a ramp can't jump off it. It only leaves at the ends or through a diverter.
- Balls in the air don't hit the underside of ramps.
- New moving parts (spinning discs, swinging toys) need new code.

## Evidence

3,000 shots at 9 m/s without a ball leaving the table; 100 simulated games per table without a lost ball; about 6 µs per 1 ms step on the build machine.

## Switching back

`World` is only used by `packages/game` through `advance`, `apply`, `snapshot` and a few read-only properties. A Rapier version needs the same ones.
