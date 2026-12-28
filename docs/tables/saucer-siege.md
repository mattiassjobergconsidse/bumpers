# Saucer Siege — spec

Our own table: own name, theme, art and sounds. The shot layout and rule structure are modelled on a real 1990s machine that the owner chose as reference. The reference notes are kept outside Git, in `docs/private/`.

**Looks:** paperback (default), night raid, doomsday.

**Mood:** the cover of a cheap paperback from 1956. The invaders are nasty, and the jokes are dry. The first version was a cute comic; it was repainted on 2026-12-28. Layout and rules are the same.

**Music:** surf rock with a theremin.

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
| R-SKILL-2 | Super skill shot: hold the left flipper at launch and the ball runs all the way round. Then five seconds to hit a ramp, a loop (50M, and the shot is finished) or the shield (50M, and it comes down) | ✅ |
| R-SHOT | Each ramp and loop: 20M, 25M, 30M, then done | ✅ |
| R-HURRY | A finished shot starts a hurry-up at the saucer: 100M, 300M or 500M falling to 25M | ✅ 20 s, our guess |
| R-ASSAULT | All four finished: Full Assault, four balls, jackpots from 50M. The lock ramp gives a big jackpot: 100M + 15M for each jackpot since the last one | ✅ |
| R-COMBO | Ramps and loops in a row within a few seconds: 10M × length | ✅ 5 s, our guess |
| R-LOCK | A lock-ramp shot lights all three locks (first time), later one at a time. Third lock: three-ball multiball | ✅ |
| R-JACKPOT | Five jackpots from 60M, +10M each; then a super jackpot that moves every 5 s: 250M, +250M each, at most 1B. If it is lit when multiball ends, it stays for 10 s | ✅ |
| R-WAVE | Three shield hits lower the shield. Hits to open saucer 1–5: 3, 6, 9, 12, 15 at 50M–90M; the hole then gives 200M–600M | ✅ |
| R-MOTHERSHIP | After five saucers: the hole ten times, 100M each, 2.5B for the last | ✅ |
| R-INVADERS | All seven letters light the scoop: hit four invaders in 30 s for a multiball | ✅ |
| R-BOMB | H-bombs: during an Invader Alert the launch button removes one invader per bomb. From a caught impostor (2), a secret file, or seven letters while an alert waits | ✅ at most 9 |
| R-JETS | 100 jet hits: Jet Frenzy, 3M per hit for the rest of the ball; 25 more needed each time | ✅ |
| R-LUCK | Four bottom lanes light a secret file at the scoop; not during multiball. Points, bonus X, keep bonus X, lock, multiball, saucer raid, alert, bomb, extra ball, and the three modes below | ✅ the odds are ours |
| R-BLACKOUT | The power goes out: three balls, only the shield counts, 50M per hit. Hit 10 lights an extra ball; hits 20, 30, … give 250M. Once per game | ✅ |
| R-GUNNER | Rooftop Gunner: a game on the display. Flippers move the gun, launch drops the only bomb. 5M per saucer, the newsreel plane after 30 gives an extra ball, the mothership after 50 gives 500M. One landed saucer ends it. Once per game | ✅ |
| R-IMPOSTOR | One invader hides: 150M falling to 25M in 15 s, two bombs, and the alert is lit | ✅ |
| R-EXTRA | Extra ball lit by: second saucer, ten sets of bottom lanes, ten hits in Blackout, the plane in Rooftop Gunner, a secret file | ✅ |
| R-FINAL | Last Stand: six goals, then the scoop: four balls, reach 5B for 5B more | ✅ |
| R-BONUS | 5M + 250K per invader + shots, times bonus X (at most 250) | ✅ 100K per shot is our guess |

## Blackout and flashing light

The table goes dark instead of flashing. A shield hit lights it up for a moment, at most about once a second, and not at all with *Mindre rörelse och blink* switched on. Rapid flashes can cause seizures, so keep it that way.
