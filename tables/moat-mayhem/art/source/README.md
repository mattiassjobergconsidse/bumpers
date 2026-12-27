# How the artwork is made

Everything is drawn by code, so a change is a change in `make-art.py`. The game only uses the finished `.webp` files in the folder above.

Work in an empty folder outside the project. You need Python 3, Node.js and Chrome.

```
npm init -y
npm install playwright-core @fontsource/pirata-one @fontsource/new-rocker @fontsource/uncial-antiqua @fontsource/almendra-sc
python <project>/tables/moat-mayhem/art/source/make-art.py svg
copy <project>/tables/moat-mayhem/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/moat-mayhem/art
```

- `LOOK` holds the colours and lettering of each look: a = illuminated manuscript, b = stained glass, c = tapestry.
- `ground`, `diaper` and `vine` make the backgrounds and borders.
- The characters are functions: `knight` (six kinds of animal), `snail`, `rabbit`, `croc`, `owl`, `dragon`.
- Lamp frames follow the lamps in `table.json` by themselves. After moving a shot, check `TRACKS`. `PLATES` must match `plates` in `looks.ts`.
