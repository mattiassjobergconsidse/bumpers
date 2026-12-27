# How the artwork is made

Everything is drawn by code, so a change is a change in `make-art.py`. The game only uses the finished `.webp` files in the folder above.

Work in an empty folder outside the project. You need Python 3, Node.js and Chrome.

```
npm init -y
npm install playwright-core @fontsource/bangers @fontsource/lilita-one @fontsource/rye @fontsource/monoton @fontsource/bungee
python <project>/tables/harbour-havoc/art/source/make-art.py svg
copy <project>/tables/harbour-havoc/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/harbour-havoc/art
```

- `LOOK` holds the colours and lettering of each look: a = storm warning, b = midnight harbour, c = sea chart.
- The characters are functions: `crab` (also the iron one), `eel`, `mole`, `squid`, `walrus`.
- Lamp rings follow the lamps in `table.json` by themselves. After moving a shot, check `TRACKS`. `PLATES` must match `plates` in `looks.ts`.
