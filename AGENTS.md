# AGENTS.md — how to work in this repo

Read this before changing anything. Then follow the **Agent session protocol** in `PLAN.md` §9.

## 1. Read first (every session)

1. `PLAN.md`: the phase list. Do the lowest-numbered phase that is not done and whose dependencies are done.
2. `docs/ARCHITECTURE.md`: how the system fits together (keep it current).
3. The last ~5 entries of `docs/PROGRESS.md`.
4. `docs/tables/<table-id>.md` before working on a table.

## 2. Commands

| Command | What it does |
|---|---|
| `pnpm install` | First time, and after pulling |
| `pnpm dev` | Starts the game at http://localhost:5173 and opens it |
| `pnpm dev:lan` | Same, also reachable from a phone on the same Wi-Fi (the address is printed) |
| `pnpm check` | **Must pass before you finish:** lint, types, repo rules, tests |
| `pnpm test` / `pnpm format` / `pnpm build` | One part at a time |
| `pnpm sim <table> <games>` | Plays whole games without graphics: scores, hits per switch, stuck balls. `--said` lists the messages |
| `pnpm human <table>` | Plays like an average person: ball times, unfair feeds, shots that are too hard |
| `pnpm shots <table>` | Shot map: what each flipper can hit, by timing |

After any change to a table's layout or to physics defaults, run `pnpm sim` and `pnpm shots` for **every** table. A part that is never hit, or a spot listed under "stuck at", is a layout fault. A ball is 27 mm wide: gaps between 20 and 30 mm trap balls.

## 3. Windows dev setup (owner's machine)

- Same setup as `C:\wamp64\www\brew`: Node.js ≥ 22, pnpm, PortableGit in `C:\PortableGit\bin`. See section 3 of brew's `AGENTS.md`.
- WAMP is **not** needed; Vite serves the app.
- Line endings are LF everywhere.

## 4. Dependency rule

| Package | May import |
|---|---|
| `@bumpers/format` | nothing internal |
| `@bumpers/sim` | format |
| `@bumpers/rules` | format |
| `@bumpers/game` | format, sim, rules |
| `@bumpers/render`, `@bumpers/audio` | format |
| `tables/*` | format, rules, and `defineTable` from game |
| `@bumpers/web` | everything |

No package imports a table. If the engine needs to know which table is running, the design is wrong: add a reusable component or a table setting instead.

## 5. Purity rules (`format`, `sim`, `rules`, `game`, `tables`)

- No `Math.random`, `Date.now`, `new Date`, `performance.now`: use the seeded RNG and count steps.
- No `window`, `document`, storage or `fetch`.
- In code that affects the simulation, use `simMath` instead of `Math.sin`, `cos`, `tan`, `atan2`, `pow`, `exp` or `log`, whose results may differ between browsers. `Math.sqrt`, `abs`, `min`, `max` and `floor` are fine.
- Rules state is plain JSON.

## 6. Conventions

- TypeScript strict, no `any`. Biome formatting: 2 spaces, LF, 100 columns, double quotes.
- Tests live next to the code as `*.test.ts`.
- Units: millimetres and degrees in table files, SI units and radians in the simulation. Convert only when loading a table.
- Physics numbers are table data or named defaults, never bare numbers in code.
- Commits: small, conventional (`feat(sim): …`, `fix(render): …`, `docs: …`).

## 7. Hard rules

- **Never commit reference photos, manuals, ROMs or other simulators' table files.**
- Never copy code from Visual Pinball, VPX-JS or PinMAME.
- **The repo and the game are public.** Every push to `main` publishes the game.
- Never use a real machine's name, mode names, characters, logo, art, film clips, music or sounds, not even in file names or commit messages (`PLAN.md` §8). Notes that need a real name go in `docs/private/`, which is not in Git.
- Every asset has its source and licence in the table's `CREDITS.md`.
- Never commit secrets.
