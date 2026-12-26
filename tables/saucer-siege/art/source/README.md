# How the artwork is made

Everything is drawn by code, so a change is a change in `make-art.py`. The game only uses the finished `.webp` files in the folder above.

Work in an empty folder outside the project. You need Python 3, Node.js and Chrome.

```
npm init -y
npm install playwright-core @fontsource/bangers @fontsource/righteous @fontsource/monoton @fontsource/bungee
python <project>/tables/saucer-siege/art/source/make-art.py svg
copy <project>/tables/saucer-siege/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/saucer-siege/art
```

- `LOOK` holds the colours and lettering of each look: a = poster, b = night, c = atomic.
- Positions are the same millimetres as in `table.json`. Lamp rings follow the lamps by themselves.
- After moving a ramp, lane or target, check `TRACKS`, `plastics()` and the plates in `looks.ts`.
