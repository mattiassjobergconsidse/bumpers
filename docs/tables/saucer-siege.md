# Saucer Siege — spec

Our own table: own name, theme, art and sounds. The shot layout and rule structure are modelled on a real 1990s machine that the owner chose as reference. The reference notes are kept outside Git, in `docs/private/`.

## Layout

Positions were measured from a picture. Playfield 514 × 1168 mm. The way the wire rails cross at the back is simplified.

Shots, from left to right:

| Shot | Feeds |
|---|---|
| Left loop | Top lanes and jets; all the way round when completed |
| Left ramp | Wire rail to the left flipper |
| Lock ramp | Wire rail to the right flipper. When lock is lit, a diverter drops the ball in the lock hole, which pops it onto the left rail |
| A target | Left of the saucer |
| Saucer | Motorised row of three targets; behind it a drop target in front of a hole, and a target on each side |
| D target | Right of the saucer |
| Scoop | Kicks out towards the flippers. Balls from the jets can also fall in from behind |
| Right ramp | Wire rail to the right flipper |
| Right loop | As the left loop. The launched ball enters here at the top |

Also: targets I-N-V lower left, A and D beside the saucer, E-R lower right, two top lanes over three jets, four bottom lanes, launch button (no manual plunger).

## Rules

| ID | Rule | In the game |
|---|---|---|
| R-SKILL | Lit top lane: 10M, then 10M more each time, +5 bonus X | ✅ |
| R-SKILL-2 | Holding the left flipper at launch: a harder skill shot | ⬜ |
| R-SHOT | Each ramp and loop: 20M, 25M, 30M, then done | ✅ |
| R-HURRY | A finished shot starts a hurry-up at the saucer: 100M, 300M or 500M falling to 25M | ✅ 20 s, our guess |
| R-ASSAULT | All four finished: Full Assault, four balls, jackpots from 50M | ✅ |
| R-COMBO | Ramps and loops in a row within a few seconds: 10M × length | ✅ 5 s, our guess |
| R-LOCK | A lock-ramp shot lights all three locks (first time), later one at a time. Third lock: three-ball multiball | ✅ |
| R-JACKPOT | Five jackpots from 60M, +10M each; then a super jackpot that moves every 5 s: 250M, +250M each, at most 1B | ✅ no "last chance" time |
| R-WAVE | Three shield hits lower the shield. Hits to open saucer 1–5: 3, 6, 9, 12, 15 at 50M–90M; the hole then gives 200M–600M | ✅ |
| R-MOTHERSHIP | After five saucers: the hole ten times, 100M each, 2.5B for the last | ✅ |
| R-INVADERS | All seven letters light the scoop: hit four invaders in 30 s for a multiball | ✅ no bombs |
| R-JETS | 100 jet hits: Jet Frenzy, 3M per hit for the rest of the ball; 25 more needed each time | ✅ |
| R-LUCK | Four bottom lanes light a mystery award | ✅ five of the awards |
| R-EXTRA | Second saucer lights an extra ball | ✅ the other ways ⬜ |
| R-FINAL | Last Stand: six goals, then the scoop: four balls, reach 5B for 5B more | ✅ |
| R-BONUS | 5M + 250K per invader + shots, times bonus X (at most 250) | ✅ 100K per shot is our guess |
| More modes | Not designed yet | ⬜ |
