# How the artwork is made

Everything is drawn by code, so a change is a change in `make-art.py`. The game only uses the finished `.webp` files in the folder above.

Work in an empty folder outside the project. You need Python 3, Node.js and Chrome.

```
npm init -y
npm install playwright-core @fontsource/lilita-one @fontsource/vt323 @fontsource/boogaloo
python <project>/tables/bunker-bunnies/art/source/make-art.py svg
copy <project>/tables/bunker-bunnies/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/bunker-bunnies/art
```

- `LOOK` holds the colours and lettering of each look: a = garden leaflet, b = green screen, c = felt patches.
- `mode` decides what a colour becomes: ink, lines, thread or light. The same drawing serves all three looks.
- Every animal is a function (`rabbit`, `badger`, `newt` and so on). Rooms and tunnels follow the lamps by hand, so look at them after moving a lamp. `PLATES` must match `plates` in `looks.ts`.
