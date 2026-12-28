# @bumpers/audio

Plays the machine's noises, the game's sounds and the music. Everything is worked out in code, so there are no sound files and nothing to license.

- `synth.ts`: instruments (rock band, theremin, lute, flute, hurdy-gurdy, clarinet, piano, double bass, banjo, fiddle, music box, toy piano, tin trumpet, harpsichord, bones, marimba, accordion, drums) and spring reverb. A song can swing (`swing: 0.64`). Turns a `Song` (notes as text) into samples.
- `effects.ts`: flippers, bumpers, hits, rolling balls, explosions.
- `standard.ts`: small tunes for the usual game sounds.
- `worker.ts`: does the work in the background.
- `index.ts`: plays it all, with stereo position, volumes and music that changes on the beat.
