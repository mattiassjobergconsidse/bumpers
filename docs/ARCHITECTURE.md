# Architecture

What is built. The reasons are in `PLAN.md`.

```
keys / touch ─► apps/web ─► Game.step()   once per millisecond
                              ├─ World.advance()        physics → events
                              ├─ RulesRuntime.handle()  events  → commands
                              └─ World.apply()          commands → coils, balls
Game.snapshot() ─► TableView (Three.js)     Game.view() ─► dot-matrix display
events + commands ─► Sound, lamps
```

| Package | Main contents |
|---|---|
| `format` | `schema.ts` every part type and physics value; `validate.ts` readable errors; `contracts.ts` events, commands, snapshots |
| `sim` | `world.ts` balls, walls, flippers, parts; `rampPath.ts`; `simMath.ts` sine, cosine, random numbers |
| `rules` | `defineRules`, `RulesRuntime`: players, balls, ball save, bonus, tilt, timers, lamps |
| `game` | `Game`, `defineTable`, `replay`, `AutoPlayer` |
| `render` | `view.ts` builds any table from its data and a look; `merge.ts` joins what never moves; `art.ts` draws a plain playfield for tables without a look |
| `audio` | Generated sounds |
| `apps/web` | Menu, input, display, tuning panel. Finds tables by itself (`tables.ts`) |

## Good to know

- **Units:** table files in mm and degrees; `World` in metres; snapshots in mm.
- **Walls** have a height. A ball above it passes over. Default 38 mm, so ramps must be above about 40 mm where balls pass below.
- **Ramps:** a ball that rolls into the entrance follows the centre line (`onRamp`) until it leaves at an end. The low part acts as a wall for other balls.
- **Kickers** hold balls until the rules fire them. Always start a timer in the switch handler, or the ball stays there.
- **Gates** let balls through one way. The coil `enable` opens them both ways.
- **Stuck balls:** no switch for 12 s, or a ball within 6 cm of one spot for 15 s, starts a ball search. It fires all kickers, drops the banks for a moment and nudges the balls.
- **Lamps** are never switched directly. `lamps()` works out all lit lamps from the state; the runtime sends the changes.
- **Rules state** is plain JSON, one per player.
- **After a stall** the game loses time instead of catching up.
- **Pictures on the display:** a table's rules can return `picture()`, a list of small drawings. Rooftop Gunner in `saucer-siege/gunner.ts` is the example. Return true from `holding()` while a ball waits in a hole, or the ball search will kick it out.
- **Light:** `lights()` dims the whole table, 0–1. Lit lamps keep shining.
- **Launch button:** `launchLabel()` shows it during play with that name.
- **Cabinet and glass:** the physics keeps every ball inside the table and below 13 cm, also in the air.
- **Sound:** `packages/audio` makes every sound from numbers in a background worker when the table opens; there are no sound files. `synth.ts` has the instruments, `effects.ts` the noises of the machine, `standard.ts` the usual small tunes. A table adds `music.ts` with its own tunes as notes.
- **Music:** `music()` in the rules says which tune fits and how intense it is (0–2). The change comes on the next beat. Tunes named `bonus` and `over` are played by the engine.
- **Looks:** a table can have several (`looks.ts`): pictures, colours, light and extra plastics. The first is the default. Changing look rebuilds only the view; the game goes on.
- **Drawing cost:** mark everything that moves or changes colour with `moving()`. The rest is merged. Saucer Siege: about 330 draw calls with shadows.
- **Colours and scores** of a table: its `theme` and `decals`; high scores and tuning live in the browser's local storage. `scores.ts` in the app reads and ranks the lists; `initials.ts` is the letter picker on the dot display.

## Tool versions

TypeScript 7.1.2 · Vite 8.4.6 · Vitest 5.1.2 · Biome 2.6.11 · Three.js 0.188.0 · Zod 4.6.7 · tsx 4.23.16 · pnpm 10.28.0 · Node ≥ 22
