# How to add a table

1. Copy `tables/_template` to `tables/<id>` (lower-case letters, digits, hyphens). Use our own name, never a real machine's. Set `id` and `title` in `table.json`. It shows up in the menu at once; with `"kids": true` it stands under "For kids". A table for kids also has `startScores`: ten made-up scores to beat, all below a million. The other tables have none.
2. Write `docs/tables/<id>.md` in our own words: layout, what feeds what, scoring.
3. Build the layout in `table.json`. Millimetres; x to the right, y towards the back, origin at the front left corner.
4. Run `pnpm shots <id>`: can each shot be made from the right flipper?
5. Write `rules.ts`: handlers for `switch:<id>`, `timer:<name>`, `input:left`, `input:right`, `input:launch`.
6. Run `pnpm sim <id> 100`: is every switch hit, and is nothing stuck?
7. Optional: art. Add `looks.ts` and an `art/` folder, as in `saucer-siege`. Without it the table is drawn in plain colours.
8. Optional: music. Add `music.ts` as in `saucer-siege`, and `music()` in the rules. Notes are text: `"e4:3 g4 b4:4"`, with 16 sixteenths in each bar. Own compositions only.
9. Add `rules.test.ts` with a test per rule, and run `pnpm check`.

## Parts

| Type | For |
|---|---|
| `wall`, `arc`, `post` | Guides, rubbers, orbits |
| `flipper`, `plunger`, `drain` | The basics. Exactly one plunger and one drain |
| `popBumper`, `slingshot` | Kick by themselves |
| `target`, `dropTarget`, `targetBank` | Standing, dropping, motorised row. A `target` can throw the ball back (`kick`) and let balls through from behind (`pass`) |
| `rollover`, `spinner`, `gate` | Lanes, spinner (`raised`: comes down when it is needed), one-way gate or a log across a lane |
| `kicker` | Hole or scoop. Throws the ball out with a speed, out of another place (`from`), or onto a ramp. With `aim` it is a cannon or turning magnet that throws where it points |
| `deck` | Small playfield above the big one, or below it (negative `z`) under a window |
| `ramp` | Ramp and wire rail in one, with switches and an optional diverter to a kicker |
| `decor` | Looks only: saucer, box, dome, figure |

All fields and defaults are in `packages/format/src/schema.ts`. If a table needs something that isn't there, add a **general** part to `format`, `sim` and `render`; never a special case for one table.
