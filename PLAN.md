# PLAN.md — Browser 3D pinball with add-on tables

> **Codename:** `bumpers`. This is a placeholder; the owner picks the final name (§11).
> **Audience:** autonomous coding agents, each running one session at a time, plus the human owner.
> **Rule for agents:** read the **Agent session protocol** (§9) before doing anything.
> **Project root:** `C:\wamp64\www\bumpers` (Windows dev machine). All paths below are relative to it.
> **Revision 4 (2026-12-26):** the game is **public** on GitHub Pages. Every table gets our own name, theme, art and sounds; reference machines are only named in `docs/private/`, which is not in Git. Modelled on the plan in the brew project. **Revision 3 (2026-12-26):** a playable prototype exists: engine, test bench and a first full table. The physics is our own solver instead of Rapier (§2.1, ADR 0001). Items marked *(assumed)* were carried over from brew or chosen as defaults, and the owner can change them in §11.

---

## Table of contents

1. Executive summary
2. Architecture decisions (and why)
3. Tech stack
4. Repository layout
5. Engine design (the core of the modular table support)
6. Table format
7. UX and visual direction
8. IP / legal guardrails
9. Agent session protocol
10. Phases (the work list)
11. Human-input checklist
12. Plan change requests (agents append here)

---

## 1. Executive summary

- **One static web app** on **GitHub Pages**. It has no backend and no accounts. High scores and settings stay on the device.
- **3D graphics, played from the player's position**, on desktop (keyboard) and phone (touch).
- **The engine knows nothing about any specific table.** A table is a folder with layout data, a rules script, a 3D model and sounds. Adding a table means adding a folder.
- **Tables are our own, modelled on real machines:** similar shot layout and rule structure, with our own name, theme, art and sounds. Original machine ROMs are not run (§2.3).
- **The simulation is deterministic.** A table, a seed and a log of timed button presses always replay the same game. This makes physics testable without a screen.
- **Feel comes first.** Nothing gets art until the grey-box version is fun to play. Phase 2 ends with an owner sign-off on the flippers.

---

## 2. Architecture decisions

### 2.1 Physics

| | A. General 3D engine with default settings | B. Rapier + our own flipper model | **C. Our own pinball solver (chosen)** | D. Reuse Visual Pinball's physics (VPX-JS) |
|---|---|---|---|---|
| Flipper feel | Usually poor: no real control of aim or catches | Good if tuned | Every contact is ours to tune | Proven |
| Ramps, several balls | Yes | Yes | Built | Yes |
| Extra download | Large | WebAssembly file | None | Large |
| Licence | Permissive | Permissive | Ours | **GPL-2.0**: a distributed game reusing it generally has to be GPL too |

**Decision (2026-12-26): C.** Revision 2 said B with C as the fallback. While building the prototype we went straight to C, because everything that moves freely is a ball: that needs a few hundred lines, and gives speed-dependent bounce and flipper contact without working around a general engine. Rapier was **not** tried, so this is a judgement, not a measured comparison. The reasons and how to switch back are in `docs/adr/0001-own-physics-solver.md`. The owner's feel test in Phase 2 still decides.

### 2.2 Rendering

**Three.js, used directly.** React draws menus and overlays only; it never runs inside the game loop. Babylon.js would also work, but it brings its own scene, physics and GUI systems that this design doesn't need.

### 2.3 How closely to emulate real machines

| Level | Meaning | Decision |
|---|---|---|
| **Modelled on** | Similar layout and rules, our own name, theme and art | **Target** |
| Recreation | A copy with the real name and look | Out of scope for a public game |
| ROM emulation | Runs the machine's original software | **Out of scope.** Needs copyrighted ROMs and a CPU/board emulator |

### 2.4 Known risks, and mitigations

1. **Flippers feel wrong.** Custom flipper model, live tuning panel, measurable shot tests, and an owner gate in Phase 2.
2. **Ball passes through things.** At 1000 steps/s a ball moving at 8 m/s travels 8 mm per step, less than its 13.5 mm radius. Continuous collision detection covers the rest.
3. **Phones too slow for 1000 steps/s.** Budget in §5.6. The rate is one constant; 500 is the fallback. Never vary it at runtime, because the feel would change with it.
4. **Input delay.** Inputs are timestamped and applied at the next step, never queued for a render frame. Measure it in Phase 8.
5. **Replays drift between browsers.** `Math.sin`, `Math.cos`, `Math.pow` and similar may differ between browsers. Simulation code uses our own `simMath` helpers instead.
6. **Modelling takes longer than coding.** Each table ships first as grey-box, then with art. The game must be fully playable without its `model.glb`.
7. **Rights to real tables.** No real names, art or sounds in the repo or the game. See §8.
8. **The chosen machines are big.** Their rules have many layers. Build each in playable steps: layout, basic scoring, modes, final mode.
9. **Little reference material.** A good layout needs a picture from straight above.

### 2.5 Table roadmap

| Order | Table | Status |
|---|---|---|
| 1 | **Saucer Siege** | Playable, no final art |
| 2 | Black Tide | Complete, owner is playing it (Phase 12) |
| 3 | Moat Mayhem | Complete with art and music, owner is playing it (Phase 12) |
| 4 | Ravenmoor (working title) | Complete with art and music (Phase 12) |
| 5 | Red Water (working title) | Complete with art and music (Phase 12) |
| 6 | Broken Fence (working title) | Complete with art and music (Phase 12) |
| 7 | Ghoul House (working title) | Complete with art and music (Phase 12) |
| 8 | Ash County (working title) | Complete with art and music (Phase 12) |
| 9 | The Last Titan (working title) | Complete with art and music (Phase 12) |
| 10 | Rotwood | Complete with art and music (Phase 12) |
| 11 | **Midvinter** | Our own table, about Sweden. Complete with art and music (Phase 12) |
| Later | More reference machines | The owner picks |

**Tables for kids** (owner, 2026-12-29): the six first versions with friendly art are kept and have their own heading, "For kids", in the menu: Turnip Trouble (Red Water), Harbour Havoc (Black Tide), Hotel Hullabaloo (Ravenmoor), Dino Daycare (Broken Fence), Bunker Bunnies (Ash County), Skyscraper Sloth (The Last Titan). The table in brackets is the grown-up sister with the same layout and rules. A table lands there with `"kids": true` in its `table.json`.

**The mood of a table follows its reference machine** (owner, 2026-12-28): a grim machine gives a grim table, a tense one a tense table, and a funny one may be funny. Only names, characters and artwork are our own. Tables 1–9 are being revised with this in mind. Grown-up does not mean alike: each table takes its drawing style, colours, detail and light from its own reference machine, not from the other tables.

**Every table has its own art direction** (owner, 2026-12-27). Layout and rules follow the reference machine, but no two tables share drawing style, main colours, lettering or materials:

| Table | Drawing style | Main colours of the default look | Lettering |
|---|---|---|---|
| Saucer Siege | Paperback cover of the fifties: riveted chrome, rays, a city from straight above, invaders in space suits | Grey chrome, black space, enamel red and yellow, ray green | Drive-in letters, tall at the ends, with a deep side |
| Black Tide | Cover of a monster comic: black ink, flat strong colours, every corner filled; burning city, jets, tanks | Fire red and orange against cobalt blue, sea green, yellow | Hand-cut poster letters with a colour fade, comic capitals |
| Ravenmoor | Film poster: soft light and fog, no outlines, thin gold ornaments, a lit school across a lake | Deep teal against ember orange, old gold | Thin Roman capitals in gold |
| Red Water | Film poster of the seventies: sculpted figures with ink and airbrush, deep water, blood in the sea | Sea green, sunset orange, blood red | Tall, tight poster capitals |
| Broken Fence | Field-guide plates: lifelike animals in natural light with fine brown lines, big leaves, an island map | Leaf green, turquoise, orange earth, warning yellow, red cabinet | Stencil letters on warning signs |
| Ghoul House | B-film poster: black-and-white monsters printed in one ink on film strips, ink figures with one turquoise and one pink lamp, whirls and webs | Purple, turquoise, magenta, acid green, red cabinet | Torn letters with a deep side, thin crooked capitals |
| Ash County | Advert printing of the fifties: two flat tones and one thick brushed line, on tin signs with rust, scratches and rain | Yellow, navy, cream and brick red; one look on a green screen | Road-sign capitals and shop-window script |
| The Last Titan | Cinema poster of 1931 under black light: engraved lines over violet, pink and orange, stepped towers, meander borders, big leaves | Violet, magenta, orange, gold, sea green | Tall cinema letters with a colour fade |
| Rotwood | Painted horror poster: sculpted figures with ink and airbrush, old floor boards, black woods | Rust, dark teal, blood red | Dripping block letters |
| Moat Mayhem | Airbrushed fantasy painting of the nineties: no outlines, chrome armour, fire against moonlight | Molten orange and blue-violet stone, red, gold | Blackletter in red and blue with a gold edge |
| Midvinter | Old book of fairy tales for grown-ups: washes of watercolour under a brown pen line, a wheel of the year, ribbons with rune-like marks | Snow blue, lantern gold, barn red | Uncial letters in gold |

The list of reference machines is in `docs/private/ROADMAP.md` on the owner's computer only.

---

## 3. Tech stack

Same tooling as brew where it fits, so the two projects are maintained alike. Pin exact versions at bootstrap and record them in `docs/ARCHITECTURE.md`.

| Concern | Choice | Notes |
|---|---|---|
| Language | **TypeScript**, same strict flags as brew | Everywhere |
| Monorepo | **pnpm workspaces** | Package boundaries keep layers apart |
| Build / dev server | **Vite** | Relative paths, so it works under `/bumpers/` |
| 3D | **Three.js** | WebGL 2 is the baseline; WebGPU is optional later |
| Physics | **Our own solver** (`packages/sim`) | ADR 0001 |
| Menus and overlays | Plain TypeScript + CSS for the prototype | React + Tailwind + Zustand if Phase 13 needs them |
| Table file validation | **Zod** | Clear errors for table authors |
| 3D models | **Blender → glTF (`.glb`)** | Meshopt geometry, KTX2 textures |
| Sound | **Web Audio** (own thin wrapper) | Low latency, volume from impact speed |
| Storage | `idb-keyval` (IndexedDB) | High scores, settings, replays |
| Lint + format | **Biome** | Plus purity and boundary scripts, as in brew |
| Tests | **Vitest**, **fast-check**, **Playwright** | Physics and rules run headless in Node |
| CI/CD | **GitHub Actions** → GitHub Pages | Every push to `main` |
| Routing | Hash-based (`#/table/<id>`) | Works from any static file server |

---

## 4. Repository layout

```
/
├─ PLAN.md                  ← this file (agents tick boxes here)
├─ AGENTS.md                ← conventions, commands, hard rules
├─ docs/
│  ├─ ARCHITECTURE.md       ← living description of the system
│  ├─ PROGRESS.md           ← append-only session log
│  ├─ adr/                  ← architecture decision records
│  ├─ design/               ← style guide and credits
│  ├─ images/               ← owner's photos and manuals — GITIGNORED
│  ├─ tables/               ← one <table-id>.md spec per table, in our own words
│  └─ testing/              ← manual feel and device test scripts
├─ packages/
│  ├─ format/    ← table file schema + shared event/command types
│  ├─ sim/       ← physics world, flippers, all mechanical components. NO DOM
│  ├─ rules/     ← scoring, players, balls, lamps, timers, modes. NO DOM, NO physics
│  ├─ game/      ← joins sim + rules; fixed-step loop, seed, replay. NO DOM
│  ├─ render/    ← Three.js scene, camera, lights, debug view
│  └─ audio/     ← Web Audio playback driven by events
├─ tables/
│  ├─ _template/ ← smallest playable table; copy it
│  └─ testbench/ ← our own grey-box table for tuning and tests
├─ apps/
│  └─ web/       ← React app: menus, input, overlays, table picker
└─ scripts/      ← repo checks and table tools
```

**Dependency rule** (enforced by `check:boundaries`):

| Package | May import |
|---|---|
| `format` | nothing internal |
| `sim` | format |
| `rules` | format |
| `game` | format, sim, rules |
| `render`, `audio` | format |
| `tables/*` | format, rules |
| `apps/web` | everything |

`sim` and `rules` never import each other, and **no package imports a table**. Only `apps/web` and tests load tables.

---

## 5. Engine design

### 5.1 Principles

1. **Fixed time step.** The simulation runs at 1000 steps/s. Rendering runs at the display's rate and interpolates between the last two steps.
2. **Deterministic.** No clocks, no `Math.random`. Seeded RNG lives in state. All durations are counted in steps.
3. **Physics reports, rules decide.** Physics emits events. Rules answer with commands. Neither calls the other.
4. **Fast reactions stay in the simulation.** Flippers, bumpers and slingshots fire within the step, as their switches do on a real machine. Rules only enable or disable them and do the scoring.
5. **Rules state is plain JSON.** It can be saved, compared and replayed.
6. **Collision shapes are not the visual model.** Tables define simple collision geometry in data. The `.glb` is decoration.
7. **Real units.** Table files use millimetres; the simulation uses SI units.

### 5.2 The loop

```
input (timestamped) ─► game.step()
                         ├─ sim.step()      → events:   switch.closed, ball.hit, ball.drained …
                         ├─ rules.handle()  → commands: addScore, lamp, kick, dropReset, playSound …
                         └─ sim.apply()       (takes effect on the next step)
render(alpha) ◄── read-only snapshot        audio ◄── events + commands
```

If the tab stalls, the game **pauses**. It never runs a long burst of catch-up steps.

### 5.3 Core API sketch (final shapes decided in Phase 1)

```ts
export type SimEvent =
  | { t: "switch"; id: SwitchId; closed: boolean; ball?: BallId }
  | { t: "hit"; part: PartId; ball: BallId; speed: number }   // sound volume, effects
  | { t: "drain"; ball: BallId }
  | { t: "tilt" };

export type Command =
  | { t: "score"; points: number }
  | { t: "lamp"; id: LampId; mode: "off" | "on" | "blink"; periodSteps?: number }
  | { t: "coil"; id: CoilId; action: "fire" | "enable" | "disable" } // kickers, drop resets, flipper power
  | { t: "serveBall" }
  | { t: "sound"; id: SoundId }
  | { t: "display"; id: DisplayId; value: string };

export function createGame(table: LoadedTable, setup: GameSetup, seed: string): Game;
export interface Game {
  step(inputs: readonly InputEdge[]): StepResult;  // exactly one fixed step
  snapshot(): GameSnapshot;                        // for rendering
}
export function replay(table: LoadedTable, log: ReplayLog): GameResult;
```

### 5.4 Flipper model

A flipper is **one rotating part that we simulate ourselves** (angle and angular speed), driven by coil torque, a weaker hold torque at end of stroke, and a return spring. Ball contact uses its own bounce curve (less bouncy at high impact speed) and friction. Every value is table data, because machines differ.

### 5.5 Component library

| Group | Components | Phase |
|---|---|---|
| Core | ball, wall, post, rubber, flipper, drain, plunger, tilt/nudge | 2 |
| Standard | pop bumper, slingshot, rollover, standing target, drop-target bank, spinner, one-way gate, saucer/kick-out hole, lamp | 3 |
| Advanced | ramp, wire ramp, ball lock, diverter, captive ball, motorised target bank, moving toy | 9 |
| Castle | pop-up target, drawbridge and gate, catapult | 12 |
| Newer machines | extra flippers, upper playfield, magnet | 16 |

Each component is one module: **schema + physics behaviour + default grey-box visual + tests**. A table that needs something new gets a new reusable component, not a special case in the engine.

### 5.6 Performance budget (mid-range Android phone)

- Simulation: ≤ 4 ms per rendered frame at 60 fps, with 3 balls.
- 60 fps while playing; quality drops automatically (shadows, reflections, resolution) before the frame rate does.
- A table is playable within 5 s on a phone with a normal connection. Each table loads only when picked.

### 5.7 Invariants (property-tested)

- Every ball is always in exactly one place: trough, plunger lane, playfield, held by a component, or drained.
- No ball leaves the table's bounds or has a non-finite position.
- A resting ball never stays stuck: ball search frees it within 15 s of game time.
- `replay(log)` gives the same final state as the live game.
- Rules state survives a JSON round trip.
- Scores never go down unless a table rule says so.

---

## 6. Table format

```
tables/<table-id>/
├─ table.json    ← info, dimensions, physics values, parts, switches, lamps
├─ rules.ts      ← pure rules script
├─ model.glb     ← optional art; the grey-box view is used without it
├─ sounds/       ← optional; default sounds are used without it
├─ rules.test.ts
└─ CREDITS.md    ← source and licence of every asset
```

**Coordinates:** origin at the playfield's lower-left corner seen from the player; **x** right, **y** towards the backbox, **z** up from the playfield surface; millimetres and degrees.

```jsonc
{
  "formatVersion": 1,
  "id": "testbench",
  "title": "Test Bench",
  "era": "dmd",
  "playfield": { "width": 514, "length": 1067, "slopeDeg": 6.5 },
  "ball": { "diameter": 27, "massG": 80 },
  "balls": 3,
  "parts": [
    { "id": "flipperL", "type": "flipper", "pos": [170, 150], "length": 76, "restDeg": -30, "strokeDeg": 50 },
    { "id": "bumper1", "type": "popBumper", "pos": [257, 760], "switch": "sBumper1", "strength": 1.0 }
  ]
}
```

These numbers are **starting values for the test bench**. A real table's values come from its spec in `docs/tables/`.

```ts
export default defineRules<State>({
  initial: () => ({ bonus: 0 }),
  on: {
    "switch:sBumper1": (ctx) => ctx.score(100),
    "ball:drained": (ctx) => ctx.endBall({ bonus: ctx.state.bonus * 1000 }),
  },
});
```

The rules package supplies what most machines share: 1–4 players, ball count, bonus count-down, extra ball, replay scores, match, tilt and game over. A table only writes what is special to it.

Table rules are **trusted code in this repo**. Loading tables from strangers is out of scope.

---

## 7. UX and visual direction

- **View:** behind and above the flippers, whole table visible. Portrait on phones. Optional follow camera and top-down view.
- **Controls, desktop:** left/right Shift or arrow keys = flippers, hold Space = plunger, Z / X / Up = nudge. Remappable.
- **Controls, touch:** left/right half of the screen = flippers (multi-touch), pull down on the plunger, swipe to nudge.
- **Look:** realistic materials under glass, warm lamp glow, dark room. Detailed style guide in Phase 6.
- **Score display matches the machine's era:** dot matrix for the 1990s tables, a video screen for the newer ones.
- **Language:** Swedish (default) and English, as in brew *(assumed)*. Text printed on a table is not translated.
- **Accessibility:** reduced motion turns off camera shake; flashing lights can be reduced; no information by colour alone.

---

## 8. IP / legal guardrails (read before Phases 6, 10, 11, 12 and 16)

> Not legal advice. Summary of the working assumptions this plan uses.

- **The repo and the game are public** (owner, 2026-12-26).
- Rules and general game mechanics are generally not protected by copyright. A machine's logo, artwork, sounds, music, film clips, manual text and software generally are, and names are often trademarks.
- Therefore:
  - **No real machine, mode or character names** in the game, code, docs, file names, commit messages or issues. Use our own table name everywhere.
  - Notes that need a real name go in `docs/private/`, which is not in Git. `docs/private/banned-words.txt` lists the names; `pnpm check:repo` fails on the owner's computer if one is found.
  - Art, animations, voices, music and sounds are **our own** or licensed for reuse. Nothing is traced, sampled or extracted.
  - Never commit photos, manuals, scans, ROMs or other simulators' table files.
  - Write every table spec **in our own words**.
  - Do not copy code from Visual Pinball, VPX-JS or PinMAME.
- Git keeps its history. If something slips in, stop and tell the owner before pushing.

---

## 9. Agent session protocol

Every agent session MUST follow this:

1. **Read** `PLAN.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, and the last ~5 entries of `docs/PROGRESS.md`.
2. **Pick work:** the lowest-numbered phase that is not ✅ and whose dependencies are all ✅. Do **one phase per session**. If a phase is too large, complete a coherent subset, tick those boxes, and set the status to 🟡 with a handoff note.
3. If a phase needs 🧑 *human input* that is missing, **stop**. Write exactly what is needed in §11 and `PROGRESS.md`, and end the session.
4. Work directly on **`main`** *(assumed, as in brew)*. Every push to `main` publishes the game, if the checks pass. Small conventional commits (`feat(sim): …`).
5. `pnpm check` **must pass** before finishing. For phases that change what the player sees, also run `pnpm build` and `pnpm e2e`.
6. **Tick** completed boxes and update the phase **Status** line.
7. **Append** to `docs/PROGRESS.md`: date, phase, what was done, deviations, known issues, tips for the next agent.
8. Update `docs/ARCHITECTURE.md` if structure or APIs changed. Record non-trivial decisions in `docs/adr/`.
9. **Do not** rewrite acceptance criteria or delete unchecked items. Propose changes in §12.
10. **Never judge feel yourself.** Tests can prove a shot is possible; only the owner can say it feels right.
11. **Changing a shared physics default** requires re-running every table's shot tests and noting it in `PROGRESS.md`.

Status legend: ⬜ Not started · 🟡 In progress · ✅ Done · 🧑 Needs human input · ⛔ Blocked

---

## 10. Phases

### Phase 0 — Bootstrap and tooling
**Status:** 🟡 Works 2026-12-26; git repo and CI remain · **Depends on:** —

- [x] Folder structure per §4, with a README in each package
- [x] `.gitignore`, `.gitattributes`, `.editorconfig`, `.nvmrc`
- [x] `.npmrc` with `save-exact=true` (copied by the owner)
- [x] First versions of `AGENTS.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/PROGRESS.md`
- [ ] 🧑 Public GitHub repo, Pages source set to GitHub Actions, first push (D-1)
- [x] pnpm workspace covering `packages/*`. Tables are plain folders, not packages, so a new table needs no install
- [x] `tsconfig.json`, Biome and Vitest config, adapted from brew
- [x] Scripts: one `check:repo` for purity, package borders (§4) and banned files
- [x] Vite app in `apps/web` with Three.js (no React, see §3)
- [x] Physics runs in the browser **and** in Node tests
- [x] Root scripts: `dev`, `dev:lan` (reachable from a phone on the same Wi-Fi), `build`, `preview`, `test`, `lint`, `typecheck`, `check`
- [ ] `e2e` script (Phase 14)
- [x] `ci.yml` (branches and pull requests) and `deploy.yml` (`main` → GitHub Pages)
- [x] `docs/adr/0001-own-physics-solver.md`; tool versions recorded in ARCHITECTURE.md

**Acceptance:** `pnpm check` and `pnpm build` are green on Windows and in GitHub; the published page works on a PC and a phone.

---

### Phase 1 — Table format and contracts
**Status:** 🟡 Works 2026-12-26; a separate check command remains · **Depends on:** 0

- [x] Zod schema for `table.json` (§6) with `formatVersion`; types inferred from it
- [x] `SimEvent`, `Command`, `InputEdge`, `GameSnapshot`, `ReplayLog` types
- [x] Component registry: a part's `type` picks its schema
- [x] Validation with readable errors: duplicate IDs, broken ramp and kicker links, parts outside the playfield. Unknown switches in the rules are caught by `tests/tables.test.ts`, unknown coils when they are used
- [ ] `pnpm table:check <id>` command
- [x] First `tables/testbench/table.json`: walls, two flippers, plunger lane, drain
- [x] Working `tables/_template/`

**Acceptance:** the test bench validates; each kind of broken table gives an error naming the part and the problem.

---

### Phase 2 — Physics core and flipper feel (the gate)
**Status:** 🟡 Built 2026-12-26; **the owner says the feel is pretty good** · **Depends on:** 1 · **🧑 Needs:** owner sign-off on feel

- [ ] `PhysicsWorld` interface with a Rapier implementation; fixed-step loop; seeded RNG; `simMath`
- [x] Ball, wall, post, rubber, drain, plunger, nudge and tilt
- [x] Flipper model per §5.4
- [ ] Minimal Three.js debug view: collision shapes, ball trail, slow motion, single step
- [x] Live tuning panel for every physics value, with export back to `table.json`
- [x] Keyboard controls: the test bench is playable
- [x] Headless shot tests: a ball rolling down a raised flipper leaves at a steadily changing angle depending on when the flipper fires; a raised flipper holds a ball; a dropped ball can be dead-bounced to the other flipper
- [x] Tunnelling test: 3,000 random shots at top speed, no ball escapes
- [ ] Replay test: same log gives the same result in Node, Chromium, Firefox and WebKit
- [ ] Timing measured on a real phone against §5.6
- [x] `docs/testing/FEEL_TEST.md`: cradle, live catch, drop catch, dead bounce, post pass, backhand, aimed shots
- [x] ADR: keep Rapier, or switch to our own solver

**Acceptance:** all tests are green and the owner has passed the FEEL_TEST script. *The owner asked on 2026-12-26 for a prototype with the first table, so parts of Phases 3–11 were built before the sign-off. Nothing gets art or more detail until the feel is approved.*

---

### Phase 3 — Standard components
**Status:** 🟡 Built 2026-12-26 · **Depends on:** 2

- [x] Pop bumper, slingshot, rollover, standing target, drop-target bank, spinner, one-way gate, saucer, lamp
- [ ] Each has a schema, behaviour, grey-box visual, strength values and tests
- [x] Switch behaviour: one event per hit, no chatter
- [x] Ball search for stuck balls
- [ ] Test bench extended to use every component

**Acceptance:** every component fires correctly in headless tests; 1,000 simulated balls on the test bench without a stuck or lost ball.

---

### Phase 4 — Rules runtime and game flow
**Status:** ✅ Done 2026-12-26 (match and replay scores left out; none of the chosen tables needs them yet) · **Depends on:** 2 (joined with 3 at the end)

- [x] `defineRules` with typed state, event handlers, step-based timers and lamp control
- [ ] Shared game flow: 1–4 players, ball count, bonus, extra ball, ball save, replay score, match, tilt, game over
- [x] `packages/game` joins simulation and rules per §5.2; `createGame`, `step`, `snapshot`, `replay`
- [x] Rules for the test bench
- [x] Rules can be tested without physics by feeding switch events

**Acceptance:** a complete 2-player game on the test bench runs headless and in the browser.

---

### Phase 5 — Simulated players and hardening
**Status:** 🟡 Mostly built 2026-12-26 · **Depends on:** 3, 4

- [x] Simple auto-player: flips when the ball is in reach, with adjustable reaction time and error
- [x] `pnpm sim --table <id> --games 1000`: scores, ball times, switch hit counts, never-hit switches, stuck balls
- [ ] All §5.7 invariants checked during simulation
- [ ] Golden replays for the test bench

**Acceptance:** 1,000 full games without an invariant violation; the report flags parts that can't be reached.

---

### Phase 6 — Rendering and art pipeline
**Status:** 🟡 Three looks for Saucer Siege 2026-12-26; phone speed not measured · **Depends on:** 3 · **🧑 Needs:** style board approval

- [x] `docs/design/STYLE_GUIDE.md` and a style board
- [x] Scene: cabinet, glass, playfield, backbox; ball reflections; shadows
- [x] Shared part models: flipper, bumper, post, targets, lamps
- [ ] `.glb` loading, with moving parts matched to part IDs by node name; missing nodes fall back to grey-box
- [x] Lamps that glow and light the playfield cheaply
- [ ] Blender template and export guide in `docs/design/BLENDER.md`
- [ ] Quality levels with automatic selection
- [ ] `#/gallery` showing every component and lamp state

**Acceptance:** the test bench runs with full visuals inside the §5.6 budget; the owner approves the look.

---

### Phase 7 — Sound and displays
**Status:** 🟡 Generated sounds 2026-12-26; not judged by ear yet · **Depends on:** 4, 6

- [ ] Low-latency playback, stereo position, volume from impact speed, rolling-ball sound *(position and rolling ball: see Phase 17)*
- [ ] Default mechanical sounds, recorded or licensed for reuse, listed in CREDITS
- [ ] Simple score display for the test bench (the dot-matrix display comes in Phase 9)
- [ ] Vibration on phones where supported; mute and volume settings

**Acceptance:** sound follows hits without a noticeable delay on a desktop and on a phone.

---

### Phase 8 — Phone controls, camera and performance
**Status:** 🟡 Touch controls work in an emulated phone 2026-12-26; not tried on a real one · **Depends on:** 6, 7 · **🧑 Needs:** testing on real phones

- [ ] Multi-touch flippers, plunger pull, swipe nudge; no accidental zoom, scroll or text selection
- [ ] Portrait and landscape layouts; safe areas; full screen where allowed
- [ ] Camera views and reduced-motion option
- [ ] Input delay measured and recorded
- [ ] Pause on tab switch, call or lock screen
- [ ] `docs/testing/DEVICE_TEST.md`

**Acceptance:** the budget in §5.6 is met on the owner's phone, and the DEVICE_TEST script passes.

---

### Phase 9 — Advanced components
**Status:** 🟡 The parts Saucer Siege needs are built 2026-12-26 · **Depends on:** 5, 8 · *Every chosen machine needs these, so they come before the first real table.*

- [ ] Ramp, wire ramp, lane diverter, ball lock, captive ball, automatic plunger
- [ ] Motorised target bank that rises and lowers; shaking toy
- [ ] Multiball (up to 4 balls) in simulation, rules, camera and ball search
- [ ] Mode system: timed modes, stacking, priorities, progress towards a final mode
- [x] Dot-matrix display (128 × 32) with our own animations, and a simple video mode
- [ ] A second grey-box test table that uses all of them

**Acceptance:** 1,000 simulated games on the new test table without a stuck or lost ball; the first test bench's golden replays are unchanged.

---

### Phase 10 — First full table (Saucer Siege): spec
**Status:** 🟡 Spec written 2026-12-26 from 15 photos and two player-written rulesheets; the owner checks it · **Depends on:** 2 · **🧑 Needs:** D-2 confirmed, and D-4 (reference material)

- [ ] Reference photos and manual in `docs/images/`
- [x] `docs/tables/saucer-siege.md` in our own words: dimensions, part positions, slope, every switch's score, lamp logic, modes, multiballs, ball and replay rules
- [x] Unknown or conflicting facts listed with a proposed default for the owner. Settled: three pop bumpers
- [ ] List of components the table needs that Phase 9 doesn't cover

**Acceptance:** the owner confirms that the spec matches the machine.

---

### Phase 11 — First full table (Saucer Siege): build
**Status:** 🟡 Layout, art and all planned rules built 2026-12-26; the owner has not played the new rules yet · **Depends on:** 9, 10

- [ ] Grey-box layout, checked by overlaying it on the reference photo locally
- [ ] Physics values tuned to the machine: slope, flipper strength, rubber bounce
- [x] Rules in steps: basic scoring, then modes and multiballs, then the final mode. A test for every rule in the spec
- [ ] Shot tests for both ramps, both orbits and the centre shot
- [ ] Simulation run: every switch is reachable
- [ ] Model, playfield art, backglass, animations and sounds (§8)
- [ ] CREDITS complete

**Acceptance:** the owner plays a full game and signs off on layout, rules and feel. Engine packages contain no code that names the table.

---

### Phase 17 — Sound effects and music
**Status:** 🟡 Built 2026-12-26, all of it made in code; the owner accepted the effects and the music 2026-12-27, with the music faint. Not tried on a real phone · **Depends on:** 7, 11 · **🧑 Needs:** choice of music style (D-9), and listening · *Comes after Phase 11 and before the second table. It has the next free number, so that references to other phases stay right.*

**Sound effects**
- [x] Mechanical sounds that seem real: flippers, bumpers, slingshots, targets, plunger, kickers, drain. Several variants of each, so they never sound like a machine gun
- [x] A rolling ball that follows speed and surface: playfield, plastic ramp, wire rail
- [x] Position: left and right follow the ball; loudness follows the force of the hit
- [x] An own sound for every event in the rules, richer the bigger it is: shot, combo, jackpot, super jackpot
- [x] Balance: important sounds push the others down for a moment

**Music**
- [x] A music player in `packages/audio`, controlled by the rules: `music(id)` chooses the tune, changes come on the beat
- [x] Tunes for Saucer Siege: waiting for launch, main play, saucer raid, hurry-up, multiball, Blackout, Rooftop Gunner, Last Stand, bonus, game over
- [x] The music builds up in layers as the game gets more intense
- [x] Own compositions, or music licensed for reuse and listed in CREDITS. Never the music of a real machine (§8)

**Settings and size**
- [x] Separate on/off switches and volumes for effects and music, and mute. Remembered on the device
- [x] Music stops when the game is paused or the tab is hidden
- [x] At most 2 MB per table, loaded after the table so the start is not delayed
- [ ] Still smooth on a phone (§5.6)

**Acceptance:** the owner plays three full games with sound on, approves the effects and the music, and is not tired of either. No clicks, gaps or delays on a desktop or a phone.

---

### Phase 12 — Second table (proof of modularity)
**Status:** 🟡 Black Tide is complete with art and music 2026-12-27; the owner has not approved the finished table yet · **Depends on:** 11 · **🧑 Needs:** reference material (D-4)

- [x] 🧑 Our own name and theme
- [x] New reusable components for this table: third flipper, captive ball, magnet, building that loses floors, targets that open a lane
- [x] New reusable components: raised deck with its own parts and flipper, ramp with a turning end (built for table 4)
- [x] New reusable components: pop-up target, drawbridge and gate, catapult (built for table 3)
- [ ] Spec, build and sign-off as in Phases 10–11
- [ ] Record every engine change that was needed and why
- [ ] `docs/tables/HOW_TO_ADD_A_TABLE.md`, written from this experience

- [x] Engine changes that were needed: the parts above; a kicker holds one ball at a time and catches a ball that rolls back in
- [x] 🧑 The owner plays it and approves layout and rules
- [x] Artwork and looks
- [x] Music of its own
- [x] Allies, smuggler run, moving pictures on the display, and balance measured with a computer player

**Acceptance:** only new, reusable components were added outside `tables/<id>/`, and the first table's golden replays still pass.

---

### Phase 18 — Menus with a pinball feeling
**Status:** 🟡 Built 2026-12-27; the owner has not tried it yet · **Depends on:** 11 · *Added by the owner. It has the next free number, so that references to other phases stay right.*

- [x] Start menu as a row of machines: backglass and playfield of each table, in the look last used
- [x] Flipper keys or the red buttons choose the table, the lit button starts it
- [x] The dot display is alive in the menus: title, best score, pause
- [x] Pause menu as lamps on the apron: resume, look, controls, settings, start over, **leave the table**
- [x] Leaving or starting over in the middle of a game asks for a second press
- [x] High scores, controls and settings as printed cards
- [x] Keyboard, touch, phone upright and lying down, less motion when asked for
- [ ] Tried on a real phone

---

### Phase 13 — App shell
**Status:** 🟡 Table picker done in Phase 18 · **Depends on:** 11

- [x] Table picker with previews; tables load on demand
- [x] High scores per table and player initials (top ten; made-up scores to beat on the tables for kids)
- [ ] Export and import the high scores as a file
- [ ] Settings: controls, camera, sound, quality, language
- [ ] Rules card per table, in Swedish and English
- [ ] Installable, works offline after a table has been loaded once
- [ ] Watch a saved replay

**Acceptance:** a new visitor can pick a table and start playing in two taps. It also works offline on a second visit.

---

### Phase 14 — End-to-end tests and polish
**Status:** ⬜ · **Depends on:** 13

- [ ] Playwright: load each table, play a scripted game, check the score and saved high score
- [ ] Phone-sized and desktop projects; screenshot tests for each table
- [ ] Accessibility scan of the menus
- [ ] Memory check: switching tables 20 times doesn't leak

**Acceptance:** the suite is green locally in under 10 minutes.

---

### Phase 15 — Optional extras (pick as desired)
**Status:** ⬜ · **Depends on:** 13

- [ ] Visual table editor in the browser, writing `table.json`
- [ ] Gamepad support, including analogue plunger and nudge
- [ ] VR or cabinet mode (separate backglass window)
- [ ] Share a high-score replay as a file
- [ ] Practice mode: place the ball, repeat a shot, rewind

### Phase 16 — More tables (repeat per machine)
**Status:** ⬜ · **Depends on:** 12, 13 · **🧑 Needs:** the owner picks the next reference machine, plus our own name and theme for the table

- [ ] Components for the newer machines, when first needed: extra flippers, upper playfield, magnet, video screen display
- [ ] One spec + build + sign-off round per machine, as in Phases 10–11

**Acceptance (per machine):** as in Phase 11, and all earlier tables' golden replays still pass.

---

## 11. Human-input checklist (owner)

| ID | When | What | Default if unanswered | Status |
|---|---|---|---|---|
| D-1 | Now | Public GitHub repo, Pages source = GitHub Actions, first push | — | ⬜ |
| D-2 | Phase 12 | Own name and theme for the second table | None: Phase 12 stops | ⬜ |
| D-3 | — | Public or private? | — | ✅ public with our own names and art, 2026-12-26 |
| D-4 | Phase 10 | Reference material for the first table | — | ✅ 2026-12-26 |
| D-5 | Phase 2 | Play and judge the feel | — | ✅ "pretty good", 2026-12-26 |
| D-6 | Phase 6 | Approve the look | — | ✅ all three looks, *Bioaffisch* as default, 2026-12-26 |
| D-7 | Phase 8 | Run DEVICE_TEST on real phones | — | ⬜ |
| D-8 | Any time | Final name of the game | `Bumpers` | ⬜ |
| D-9 | Phase 17 | Music style for Saucer Siege | — | ✅ surf rock with a theremin, 2026-12-26 |

*Agents: when blocked, add a dated line here describing exactly what you need.*

---

## 12. Plan change requests

*Agents append proposals here (date, phase, proposal, reason). The owner accepts or rejects them by editing the plan.*
