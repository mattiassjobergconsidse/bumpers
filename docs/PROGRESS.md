# Progress log

Append-only. Newest entry last. Each entry: date, phase, what was done, deviations from the plan, known issues, tips for the next agent.

---

## 2026-12-25 — Phase 0 (started)

- **Done:** `PLAN.md` revision 1, folder structure, repo base files, first `AGENTS.md`.
- **Not done:** no packages, dependencies or code. No git repo yet.
- **Next:** the rest of Phase 0. Adapt the tooling configs from `C:\wamp64\www\brew`.
- **Open:** the owner's list of real machines (D-2) is missing. It isn't needed until Phase 9.

---

## 2026-12-25 — Plan revision 2

- **Owner decisions:** the game is private and runs locally (D-3); ten reference machines chosen (D-2).
- **Plan changes:** GitHub Pages and deploy removed. Advanced components moved from Phase 11 to Phase 9, because every chosen machine needs them. The first real table is now Phases 10–11 and the rest are in the new Phase 16. The idea of starting with an electromechanical table is dropped.
- **Proposed, not confirmed:** the order of the first two tables.
- **Open:** reference material for the first table (D-4). `.npmrc` is now in place.

---

## 2026-12-26 — Prototype (parts of Phases 0–11)

- **Owner:** chose the first reference machine; asked for an engine prototype that is easy to extend with tables; 15 reference photos in `docs/images/`.
- **Done:** the engine packages, web app, test bench, a table template, the first full table (now Saucer Siege) with most rules, tuning panel, tests, `pnpm sim` and `pnpm shots`.
- **Deviations:** our own physics solver instead of Rapier (ADR 0001). Plain TypeScript instead of React for the menus. Tables are plain folders, not packages.
- **Checked:** 39 tests; 100 simulated games per table with no lost ball; desktop and an emulated phone in Chrome. **Not checked:** feel, sound by ear, real phones, frame rate on real graphics hardware, Firefox and Safari.
- **Known issues:** a ball can end up behind the raised shield (about once in ten games); ball search frees it after 12–15 s. The layout is estimated from a photo at an angle.
- **Next:** the owner runs `docs/testing/FEEL_TEST.md`. Then correct the layout, add the missing rules, and only then art.
- **Tips:** the simulated player is weak, so low hit counts on ramps are normal. Trust `pnpm shots` for whether a shot can be made.

---

## 2026-12-26 — Fix: flipper stuck in the up position

- **Cause:** Windows reports only one release when both Shift keys were down, so the game thought the other one was still held.
- **Fix:** `apps/web/src/heldKeys.ts` tracks each key and finger, and lets both Shift keys go as soon as the browser says that none is down. Tests in `tests/heldKeys.test.ts`.
- **New keys:** A and L also work the flippers. **Limit:** with both Shift keys down, letting go of just one can't be noticed until the other is let go. No web page can see it. Prefer A/L or the arrows.

---

## 2026-12-26 — First full table: layout measured from an overhead picture

- **Owner:** confirmed that Shift caused the stuck flipper; added 8 pictures, one from straight above.
- **Done:** the whole layout redone from measurements (`docs/tables/saucer-siege.md`). Biggest moves: lower left targets about 70 mm up, ramp entrances 80 mm up, centre targets 60 mm up, top lanes and jets to the right, squarer top corners. Lamps are where the picture has them.
- **Checked:** every main shot can be made; 200 simulated games, no lost ball, 5 ball searches.
- **Tips:** rail ends must come down close to the playfield, or the ball flies over the slingshot. Close every gap behind targets; balls find them.
- **Next:** the owner's feel test is still the gate before art.

---

## 2026-12-26 — Going public

- **Owner decisions:** the feel is "pretty good" (D-5); the game goes on GitHub Pages, so it is public (D-3).
- **Done:** the first table is now **Saucer Siege**, with our own mode names, letters and colours. Everything that names a real machine moved to `docs/private/` (not in Git). `check:repo` looks for banned names. Added `ci.yml`, `deploy.yml` and `README.md`.
- **Next:** first push by the owner, then the look of Saucer Siege (Phase 6 style board).

---

## 2026-12-26 — Three looks for Saucer Siege

- **Owner:** all three proposals should be selectable, with A as default, and polished in detail.
- **Done:** looks in the engine (`TableLook`), picker in the pause menu, art for playfield, plastics, ramps, bumper caps, instruction cards, inner walls and the picture behind the table. New saucers, creatures, target rings, screws and bulbs. Lamp colours per look.
- **Speed:** still parts are merged: from about 1,300 to 330 draw calls. Each look downloads 1.0–1.7 MB.
- **Checked:** switching in the middle of a game keeps score and ball; the choice is remembered; desktop and emulated phone. **Not checked:** speed on a real phone.
- **Next:** the owner tries it on a phone, then the missing rules.

---

## 2026-12-26 — The missing rules of Saucer Siege

- **Done:** super skill shot, Blackout, Rooftop Gunner, Stowaway, ice cream bombs, last chance for the super jackpot, big jackpot in Full Assault, the full lucky find list and all ways to an extra ball. The *Shoot again* lamp works.
- **Engine:** pictures on the display, dimmed light, held buttons, launch button during play.
- **Fixed:** two balls could collide on a wire rail so that one flew out of the table. Every table now has cabinet sides and glass.
- **Fixed:** three places where a ball could stay stuck for ever: the flat part of the lock ramp's wire rail, inside the right slingshot and behind the left targets. A ball that several pushes cannot free is now launched again, on every table. The search only pushes the ball that is stuck.
- **Our own choices:** odds of the lucky finds, difficulty and points of Rooftop Gunner.
- **Plan:** the owner asked for better sound effects and music: Phase 17.
- **Next:** the owner plays the new rules; then Phase 17.

---

## 2026-12-26 — Sound effects and music (Phase 17)

- **Owner:** wanted better effects and music, and chose surf rock with a theremin.
- **Done:** ten tunes in up to three layers, chosen by the rules. Machine noises in several variants, placed left to right. A rolling ball that sounds different on the playfield, on plastic and on wire. Separate volumes, mute (M), silence when paused.
- **Size:** 12 kB of code to download, about 60 MB of memory while a table is open. All sounds are ready about 10 s after the table opens on the test computer; the first tunes come first.
- **Found by measuring:** the high guitar notes were 42 cents out of tune. A test now checks the tuning.
- **Not checked:** nobody has listened to it in a real game yet, and not on a phone.
- **Next:** the owner listens and says what is too loud, too much or annoying. Then the second table (Phase 12).

---

## 2026-12-27 — Quieter music, separate switches

- **Owner:** music should be faint in the background, and music and effects should turn on and off separately.
- **Done:** music lowered by about 10 dB at every slider position. A switch each for effects and music in the pause menu; M still mutes everything.
- **Owner:** accepted the effects and the tunes as they are.
- **Not checked:** sound on a real phone.
- **Next:** the second table (Phase 12).

---

## 2026-12-27 — Second table: Harbour Havoc (working title)

- **Owner:** chose the machine and supplied photos.
- **Done:** layout measured from the photos, nine shots, third flipper, main rules with two multiballs, four rivals and a final. Own name and theme.
- **Engine:** captive ball, magnet, building with sinking floors, crab figure. A kicker holds one ball at a time.
- **Checked:** every shot can be made; 400 simulated games without a lost ball; 106 tests. **Not checked:** nobody has played it by hand.
- **Left out for now:** smaller modes, artwork, music.
- **Next:** the owner plays it and settles the name and the theme. Then art and music.

---

## 2026-12-27 — Artwork and music for Harbour Havoc

- **Owner:** approved the name and the crab theme, and said that it plays well.
- **Done:** three looks (*Stormvarning* is the default), eight own characters and figures, a suspension bridge on the ramp, a lighthouse, a boat, a dressed tower. Nine tunes in up to three layers, and its own jackpot, foghorn and ship's bell.
- **Speed:** about 320 draw calls with shadows, the same as Saucer Siege. Each look downloads 1.1–1.5 MB.
- **Not checked:** speed and sound on a real phone; difficulty.
- **Next:** the owner looks at the three looks and listens. Then balancing.

---

## 2026-12-27 — Harbour Havoc polished

- **Owner:** *Stormvarning* stays the default look. Polish this table, then start the third.
- **Rules:** beaten-up rivals become allies, called with the launch button. A smuggler run where the lit shot moves. Battles, the iron gate and the skill shot are easier to reach; the ball save is 15 s.
- **Display:** faces of the four rivals, a falling tower, a wave and a snapping crab.
- **Fixed:** words on small lamps no longer spill over the edge. The bridge ramp is 6 mm wider.
- **Measured:** `pnpm balance` is a computer player that aims. The ordinary player chooses a rival in about half of its games, the good one in 83 %.
- **Not checked:** difficulty for real people; phones.
- **Next:** the owner's comments, then the third table.

---

## 2026-12-27 — Third table: Moat Mayhem (working title)

- **Owner:** chose the machine and supplied photos.
- **Done:** layout measured from the photos, eight shots, two crocodiles, rules with three multiballs and a final, moving pictures on the display. Own name and theme.
- **Engine:** a target bank can look and move like a drawbridge, a portcullis or a pop-up crocodile; figures for castle, catapult and dragon. A flying ball can no longer land inside a slingshot (all tables).
- **Checked:** every shot can be made from the flippers. **Not checked:** nobody has played it by hand.
- **Left out for now:** artwork, music.
- **Next:** the owner plays it and settles the name and the theme. Then art and music.

---

## 2026-12-27 — Harbour Havoc gets its own art direction

- **Owner:** tables should follow their machines, but colours and decoration must be unique. Harbour Havoc looked too much like Saucer Siege.
- **Done:** all three looks redrawn. *Stormvarning* is now a woodblock print in indigo, paper and red. *Midnattshamn* is sea green and amber, *Sjökort* a pale chart. New lettering, metal, rubber and lamp colours.
- **Rule added:** PLAN §2.5 lists one art direction per table.

---

## 2026-12-27 — Moat Mayhem: knights, calmer bumpers, artwork

- **Owner:** knights instead of barons; the ball stayed among the bumpers too long and scored too much; approved the manuscript idea.
- **Bumpers:** a visit went from 6.0 s and 15 hits (at worst 31 s and 119 hits) to 2.0 s and 4 hits (at worst 7.6 s and 21 hits), measured over 24 games. Each hit is worth half as much, and the value has a ceiling. The dragon is smaller and sits lower, so the bumpers are easier to see.
- **Artwork:** three looks of its own: illuminated manuscript (default), stained glass, tapestry.
- **Next:** music for this table.

---

## 2026-12-27 — Menus (Phase 18)

- **Owner:** wanted nicer menus with a pinball feeling, and a way out of a table from the pause menu.
- **Done:** start menu with the machines, pause menu with lamps, printed cards, "Leave the table" and "Start over". Table descriptions in Swedish.
- **Checked:** all of it with the keyboard; pictures at desktop, wide, phone upright and phone lying down.
- **Not checked:** a real phone; the menu sounds by ear.

---

## 2026-12-27 — Music for Moat Mayhem

- **Owner:** approved lute, flute and drum with a bit of rock, faint in the background.
- **Done:** ten tunes in up to three layers, and own sounds for shots, jackpots, locks and saves. Three new instruments (lute, flute, hurdy-gurdy) and two drums that any table can use.
- **Checked:** tuning of the new instruments, loudness next to the other tables, and clashing notes on the beat. **Not checked:** nobody has listened yet.
- **Also:** `check-repo.mjs` ignores short names that turn up by chance in the data of a picture.
- **Next:** the owner listens.

---

## 2026-12-27 — Fourth table: Hotel Hullabaloo (working title)

- **Owner:** chose the machine and supplied photos.
- **Done:** layout measured from a nearly perspective-free picture, eleven shots, four flippers, rules with four multiballs and a final, moving pictures on the display. Own name and theme.
- **Engine:** raised decks that hold any part, and ramps whose end can be turned to other ramps or a kicker. Figures for staircase, kettle and head waiter.
- **Found while testing:** the bumper under the clock lane could keep a ball going for ever; it was moved and made weaker.
- **Checked:** every shot can be made, on the roof too. **Not checked:** nobody has played it by hand.
- **Left out for now:** artwork, music.
- **Next:** the owner plays it and settles the name and the theme. Then art and music.

---

## 2026-12-27 — Art and music for Hotel Hullabaloo

- **Owner:** approved the name, art deco and a small swing band.
- **Done:** three looks (art deco, pastel paper, pen and ink), eleven tunes in up to three layers, and own sounds.
- **Engine:** clarinet, piano, double bass, ride cymbal and brushes, and songs that swing. Any table can use them.
- **Checked:** tuning, loudness next to Moat Mayhem, clashing notes on the beat, and which tunes 60 simulated games reach. The simulated player rarely starts a multiball, so those tunes are covered by a test instead.
- **Not checked:** nobody has listened or played it by hand; no real phone.
- **Next:** the owner plays and listens.

---

## 2026-12-27 — Hotel Hullabaloo: deeper rules

- **Owner:** asked whether the table was polished and followed its reference; approved a list of seven improvements.
- **Done:** six nights with a task each, two more ways for the stairs and surprises on them, a match against the ghosts on the roof, a small final (room 13) with its own tune, and new pictures on the display.
- **Engine:** balls can be locked in a hole for real and let out again (`lockBall`, `releaseBalls`), and a shield can lift a ball out of a side lane. Any table can use both.
- **Checked:** every new rule has a test; balance measured with players who aim. **Not checked:** played by hand.
- **Next:** the owner plays it.

---

## 2026-12-27 — Two new tables: Turnip Trouble and Toybox Turmoil

- **Owner:** asked for two more tables from new reference photos.
- **Done:** both playable with layout, main rules, display pictures, tests and docs. Names and themes are proposals. No art or music yet; figures are plain blocks.
- **Engine:** a target that travels along a groove and ducks (`roamer`), a disc that spins when hit (`reel`), figures that turn by command, and hidden tunnels that bring back balls that fall behind something (`look: "tunnel"`).
- **Fixed:** the name check no longer finds short names inside longer words.
- **Checked:** every shot can be made from the flippers; whole simulated games; balance with players who aim. **Not checked:** played by hand.
- **Next:** the owner tries both and says yes or no to the themes. Then art and music.

---

## 2026-12-27 — Table six becomes Dino Daycare

- **Owner:** prefers dinosaurs to toys for table six.
- **Done:** Toybox Turmoil is now Dino Daycare (`tables/dino-daycare`): same layout and rules, new names, eight baby dinosaurs and new display pictures. The theme keeps clear of any film: no park, island, fences with power, or known characters.
- **Next:** approval of the art and music for both new tables.

---

## 2026-12-27 — Turnip Trouble and Dino Daycare: art and music

- **Owner:** has played both tables, says they work well, and approved the art directions.
- **Done:** three looks for each (seed packet, patchwork quilt, moonlit garden; crayon drawing, modelling clay, cave painting), own figures in 3D, eleven tunes each and own sounds. Loudness is measured against the older tables.
- **Engine:** seven new figures any table can use (shed, scarecrow, bucket, rex, pedal car, building blocks, babies), five new instruments (banjo, fiddle, music box, toy piano, trumpet) and two new drum voices (washboard, spoons).
- **Checked:** every look seen in the game; repo rules, tests and simulated games. **Not checked:** listened to, or tried on a phone.
- **Next:** the owner plays both and says what to change.

---

## 2026-12-27 — All six tables checked against full rulesheets

- **Owner:** asked for a double check that no rule of the original tables is missing.
- **Found:** Saucer Siege was complete. The other five lacked whole features; the notes they were built from were too short.
- **Done:** 8 new rules in Harbour Havoc, 5 in Moat Mayhem, 7 in Hotel Hullabaloo, 6 in Turnip Trouble and 6 in Dino Daycare, all in the docs of each table. Two small games on the display (geese, mole). What is left out on purpose is listed in the private notes.
- **Fixed:** a closed pocket behind the right-hand targets of Saucer Siege and Moat Mayhem held a ball for good. A hidden tunnel brings it back. On every table, a ball that keeps falling back into the same place is now launched again after a few tries.
- **Tests:** each new rule; and a test that plays every table at random and looks for text outside the display (it found two).
- **Checked:** simulated games on all six tables, no problems. **Not checked:** played by hand; balance for good players is measured with a computer player only.
- **Next:** the owner plays, and says which new rules feel right.

---

## 2026-12-27 — Table seven: Ghoul House

- **Owner:** wants it as true to the reference machine as possible; only the artwork and the main character may differ.
- **Done:** every shot, target and lamp measured from a photo that was straightened by calculation, and the full rules with the original's numbers: ten films, five multiballs, crypt, gargoyles, palm wheel, mixer and the big finals. Hostess Granny Gloom, own display pictures.
- **Engine:** four new figures any table can use: an old house, a crypt, a chest whose lid follows a lamp, and a gargoyle.
- **Found by the tests:** a film that ended at the house also collected Caravan Chaos at once, and the consolation after a lost Gloop never started. Both fixed.
- **Estimated:** everything behind the house, which no photo shows.
- **Checked:** 27 tests for the rules and shots, 400 simulated games without problems. **Not checked:** played by hand.
- **Next:** the owner plays it; then art in three looks and music.

---

## 2026-12-27 — Ghoul House: art, music and a second check of the rules

- **Owner:** approved the table, and asked for art, music, polish and a double check against the original.
- **Art and music:** three looks (midnight cartoon, silver screen, shadow theatre) and twelve tunes for a haunted cinema band. Two new instruments any table can use: harpsichord and bones.
- **Rules:** compared point by point with the full rulesheet and the list of code changes. About twenty differences corrected: scenes of eight films, films during multiball, the fixed steps of Gloop and its five parties, three palm wheels, seven tasks for the sale, an aimed head shot, and the turn inside the house. What is left is listed in the docs of the table.
- **Checked:** 40 tests for this table, 300 simulated games without a stuck ball, every look seen in the game. **Not checked:** played by hand, listened to, or tried on a phone.
- **Next:** the owner plays it.

---

## 2026-12-28 — Two new tables, and a gentler Ghoul House

- **Owner:** wants two more tables, as close to their reference machines as possible, and Ghoul House a little less hard without losing a rule.
- **Done:** Bunker Bunnies (table 8) and Skyscraper Sloth (table 9): every shot, target and lamp measured from straightened photos, all rules, display pictures and 3D toys. Plain colours, no art or music yet.
- **Engine:** new parts any table can use: a flipper on the other button and one that hangs upside down, a spinner that comes down, targets that throw the ball back or let it through from behind, a cannon and a turning magnet, a playfield below a window, a gong and a log bridge. Eight new figures.
- **Ghoul House:** longer flippers, narrower outlanes, longer first ball save. The computer player keeps a ball about a quarter longer. A corner beside the chest that could hold a ball now has a tunnel.
- **Checked:** 66 new tests for the two tables, 5 for the new parts, 380 simulated games on the three tables without a problem. The computer player could leave a button pressed for ever; fixed. **Not checked:** played by hand; how the new flippers and the cannon feel.
- **Estimated:** what the photos do not show, listed in the docs of each table.
- **Next:** the owner plays all three. Then art in three looks and music for tables 8 and 9.

---

## 2026-12-28 — Bunker Bunnies and Skyscraper Sloth: art, music and a second check of the rules

- **Owner:** tried both tables and said go.
- **Art:** three looks each. Bunker Bunnies: garden leaflet, green screen, felt patches. Skyscraper Sloth: travel poster, blueprint, neon town.
- **Music:** 13 tunes each. Two new instruments any table can use: marimba and accordion.
- **Rules, Bunker Bunnies:** about 15 differences from the reference corrected: what each perk does, the double jackpot in the shelter, supers and extra balls in Burrow Four, the value of the cannon's super, shorter time to run from the shop, things at the places, the clover, eleven treasures.
- **Rules, Skyscraper Sloth:** about 20 corrected: the logs scene, all four laundry creatures, what the letters give, combos and the red target, a harder and a stronger way to the final, the order of the lamps at the gate.
- **Second check:** the lists of code changes up to December 2026 as well. Side jobs rebuilt with their real parts, Burrow Four, two balls in the *next* scene after the hidden hole, longer final, both geese count at the gate, pantry multiball grows with the plates.
- **Fixed:** with one perk the ball save started again for every saved ball, so a game could go on for ever.
- **Checked:** 77 tests for the two tables, simulated games, every look seen in the game. **Not checked:** listened to, or tried on a phone. New rules are not played by hand.
- **Next:** the owner plays.

---

## 2026-12-28 — Table ten: Rotwood, and a new rule for the mood of every table

- **Owner:** asked why every table looks so cute and childish. Each table should follow the look and feel of its own reference machine; that does not mean horror everywhere.
- **Decided:** from now on the mood follows the reference machine. Written down in PLAN.md. Tables 1–9 will be compared with theirs and revised.
- **Done:** table ten with layout, rules, three looks and ten tunes. It began as a cabin full of angry wool and is now a horror table for grown-ups.
- **Tools:** `tools/paint` sculpts figures in C and paints them with ink and airbrush. Any table can use it.
- **Engine:** wider tables with two shooter lanes, a moving target that can stand still or be a hand, heads that come up through the floor, a ramp plate that lifts, a cabin, a shotgun, trees, an old car and a book. Two new instruments: synthesizer and strings.
- **Found by the tests:** the first plate of the right ramp did not lift when a hymn was lit. Found by simulation: an endless safe loop through the cellar.
- **Checked:** 23 tests for the table, simulated games without a stuck ball, every look seen in the game. **Not checked:** played by hand, listened to, or tried on a phone.
- **Estimated:** see the end of `docs/tables/rotwood.md`.
- **Next:** the owner plays it; then tables 1–9, then the Sweden table.

---

## 2026-12-28 — Red Water replaces Turnip Trouble (mood revision, table five)

- **Owner:** approved the new directions and names for tables 1–9. The shark table came first.
- **Done:** new names, display texts and pictures, a sea thriller instead of a garden show, three looks (film poster, sea chart, night dive) and new music. Layout and rules are the same.
- **Engine:** sculpted 3D figures. `tools/paint/mesh.py` makes a `.mesh` file from a sculpture; a look says in `models` where it stands and what colours it has.
- **Renamed tables:** `RENAMED` in `apps/web/src/tables.ts` hides the old folder and moves the high scores to the new name.
- **The old folder** `tables/turnip-trouble` and `docs/tables/turnip-trouble.md` can be deleted.
- **Not checked:** played by hand, listened to, or tried on a phone.
- **Next:** the giant monster table, then the others one at a time.

---

## 2026-12-28 — Black Tide replaces Harbour Havoc (mood revision, table two)

- **Owner:** Red Water has the right grown-up level, but the other tables must not look like it. Each one follows the look and feel of its own reference machine. Added to PLAN.md.
- **Done:** new names, display texts and pictures; a titan, its steel copy and four rivals; three looks (comic cover, night raid, film reel); new music. Layout and rules are the same.
- **Tools:** `tools/paint/comic.py`, a second way to paint sculptures: flat bands of colour, brushed edges, black shadows and hard coloured rims.
- **The old folder** `tables/harbour-havoc` and `docs/tables/harbour-havoc.md` can be deleted.
- **Not checked:** played by hand, listened to, or tried on a phone.
- **Next:** the siege table, then the school of magic.

---

## 2026-12-28 — Moat Mayhem: new mood (table three)

- **Owner:** keep it mature and follow the original tables.
- **Done:** the animals and picture-book style are gone. A king in armour, a dragon, a witch, soldiers, crocodiles and a burning castle; new texts with dark humour; three looks (the siege, winter war, blood moon); new war music; sculpted 3D figures. Name, layout and rules are the same.
- **Tools:** `tools/paint/oil.py`, a third way to paint sculptures: airbrush without outlines, coloured lights and metal that mirrors sky and fire.
- **Engine:** the castle has walls of stone and darker roofs.
- **The old file** `tables/moat-mayhem/geese.ts` is now `rats.ts` and can be deleted.
- **Not checked:** played by hand, listened to, or tried on a phone.
- **Next:** the school of magic.

---

## 2026-12-28 — Ravenmoor replaces Hotel Hullabaloo (table four)

- **Owner:** go on with this and the remaining five tables without stopping between them.
- **Done:** new names, texts and pictures; a warden, a raven, scholars, a wraith, a cauldron and the school; three looks (the mist, embers, midwinter); new film music; sculpted 3D figures. Layout and rules are the same.
- **Tools:** `tools/paint/world.py`: skies, fog, fire, stone, water, crowds and threads of light, shared by the tables.
- **Found by a test:** a rename had also changed the height that the side-lane ward lifts the ball.
- **The old folder** `tables/hotel-hullabaloo` and `docs/tables/hotel-hullabaloo.md` can be deleted.
- **Not checked:** played by hand, listened to, or tried on a phone.

---

## 2026-12-28 — Broken Fence replaces Dino Daycare (table six)

- **Done:** new names, texts and pictures; lifelike dinosaurs, a jeep, a watchtower, an island map; three looks (field guide, storm night, fire dusk); new adventure music; sculpted 3D figures. Layout and rules are the same.
- **Tools:** `oil.py` can add a fine drawn line, as in a field guide.
- **The old folder** `tables/dino-daycare` and `docs/tables/dino-daycare.md` can be deleted.
- **Not checked:** played by hand, listened to, or tried on a phone.

---

## 2026-12-28 — Saucer Siege repainted (table one)

- **Done:** new pictures in three looks (paperback, night raid, doomsday), sculpted invaders and saucers in 3D, new texts (H-bomb, top secret, impostor, newsreel plane). Layout, rules and music are the same.
- **Not checked:** played by hand or tried on a phone.

---

## 2026-12-29 — Ghoul House repainted (table seven)

- **Done:** new pictures in three looks (midnight feature, silver screen, drive-in), a new hostess (Madame Morgue), sculpted house and gargoyles in 3D, new texts and film titles. Layout, rules and music are the same.
- **Tools:** `film.py` prints figures as old film pictures, or in ink with two coloured lamps.
- **Not checked:** played by hand or tried on a phone.

---

## 2026-12-29 — Ash County replaces Bunker Bunnies (table eight)

- **Done:** new names, texts and pictures; three looks (billboard, green screen, aftermath); new dance-band music; Bertha, a sculpted sow, in 3D. Layout and rules are the same.
- **Tools:** `advert.py` prints figures as adverts of the fifties, or draws them on a green screen.
- **The old folder** `tables/bunker-bunnies` and `docs/tables/bunker-bunnies.md` can be deleted.
- **Not checked:** played by hand, listened to, or tried on a phone.

---

## 2026-12-29 — The Last Titan replaces Skyscraper Sloth (table nine)

- **Done:** new names, texts and pictures; three looks (premiere, midnight, inferno); new film music; the titan, a spider and two biplanes sculpted in 3D. Layout and rules are the same.
- **Tools:** `psych.py` prints figures with engraved lines over a ramp of colours.
- **The old folder** `tables/skyscraper-sloth` and `docs/tables/skyscraper-sloth.md` can be deleted.
- **All nine older tables now have the look and mood of their originals.** Next: our own table about Sweden.
- **Not checked:** played by hand, listened to, or tried on a phone.

---

## 2026-12-29 — Midvinter (table eleven)

- **Owner:** make an original table out of everything we have learned about good tables. The theme is Sweden.
- **Done:** own layout, 21 rules with tests, three looks (Lussi Night, Northern Lights, The Sun Returns), 14 pieces of music, and a troll, church, wolf, rider, fiddler, bonfire and rune stone in 3D. See `docs/tables/midvinter.md`.
- **Tools:** `saga.py` paints figures as watercolour under a brown pen line. `pnpm balance midvinter` measures its shots.
- **Not checked:** played by hand, listened to, or tried on a phone.
- **Next:** the owner plays it. Then balance after his notes.

---

## 2026-12-29 — For kids in the menu

- **Owner:** keep the friendly first versions, under their own heading "For kids".
- **Done:** Turnip Trouble, Harbour Havoc, Hotel Hullabaloo, Dino Daycare, Bunker Bunnies and Skyscraper Sloth are back in `tables/`. `"kids": true` in `table.json` puts a table under the heading. The start menu has two signs, and remembers the last machine in each row.
- **Changed:** `RENAMED` and the moving of high scores are gone, because the old tables exist again. Scores that already moved stay with the new table.
- **This replaces** the earlier notes that the old folders can be deleted.
- **Tip:** a fix to layout or rules in one sister table is probably needed in the other one too.

---

## 2026-12-29 — Fairer tables, checked with a simulated person

- **Owner:** one last polish round and check of the rules for all tables. Simulate a normal person, and make small tweaks where a table is too hard or a target cannot be hit. Challenging, but fun. Layout and rules of the originals stay.
- **New tool:** `pnpm human`. It plays with human timing and shows where balls are lost.
- **What it found, and the tweaks:**
  - Several holes threw the ball straight between the flippers (Black Tide's tower, Saucer Siege's saucer, Ash County's depot, Moat Mayhem's castle, Midvinter's cave, and more). They now aim at a flipper. A few loops ended the same way; one corner of a wall moved a few millimetres.
  - The save after the launch lasts its whole time, also after one ball has come back. Saucer Siege has 15 s instead of 10.
  - Flippers are 2 mm longer, except on Rotwood.
  - Seven ramps have a mouth that is 1–12 mm wider (Midvinter, Saucer Siege, Moat Mayhem, Ravenmoor, Ash County, Broken Fence, Ghoul House), and Black Tide's bridge has more room beside it.
  - **Rotwood's cellar could not be played:** the ball never came near its flipper. It now comes down the stairs onto the flipper, and every target there can be hit.
  - Saucer Siege: the shield could close in front of a ball that was leaving the saucer. It waits now.
  - Stray balls come back above the left flipper. Moat Mayhem has two more hidden tunnels under its ramps.
- **Result for an average person:** balls shorter than 15 s went from 8–59 % to 0–6 %, and the median ball from 12–24 s to 22–30 s.
- **Friendly sister tables** have the same changes, and were then checked on their own with an average person and a beginner:
  - The save after the launch lasts 25 s, because children play like beginners. No ball was shorter than 15 s.
  - Dino Daycare's block tower has a wider mouth.
  - Turnip Trouble's nest is easier to hit (and the same hole in Red Water).
  - A ball could rest behind Dino Daycare's and Broken Fence's train loop until the ball search freed it. It rolls off now.
- **Rules:** every rule in the specs of the grown-up tables is tested, or its test has the friendly sister's rule name (Red Water).
- **Not checked:** played by hand after the changes.

---

## 2026-12-30 — Initials in the high score list

- **Owner:** three characters for everybody who reaches the top ten, shown in the list and with the best score in the menu. Made-up scores below 1,000,000 on the tables for kids, none on the others.
- **Done:** after the game the dot display says the place and asks for three letters. Flippers turn, launch or start takes; the keyboard can also write. Up to four players take turns. The score is saved before anybody writes.
- **Shown:** in the list (newest one marked), under the name of the table in the menu, and in turn with "press Enter" on the display before a game.
- **Old lists** of plain numbers are read as they are; those scores show `---`.
- **Made-up scores** are `startScores` in `table.json`. They are never saved, only mixed in when the list is shown.
- **Tip:** A and L are flippers for somebody who plays with them, until another letter has been written. For everybody else they are letters.
- **Not checked:** the sounds by ear, or on a real phone.
