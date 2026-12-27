# How the artwork is made

Everything is drawn by code, so a change is a change in `make-art.py`. The game only uses the finished `.webp` files in the folder above.

Work in an empty folder outside the project. You need Python 3, Node.js and Chrome.

```
npm init -y
npm install playwright-core @fontsource/creepster @fontsource/luckiest-guy @fontsource/mystery-quest @fontsource/special-elite @fontsource/londrina-solid
python <project>/tables/ghoul-house/art/source/make-art.py svg
copy <project>/tables/ghoul-house/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/ghoul-house/art
```

- `LOOK` holds the colours and lettering of each look: a = midnight cartoon, b = black and white film, c = paper cut-outs.
- Every figure is a function (`granny`, `ghoul`, `gloop` and so on). The filter `art` makes the ink, the soft lens or the paper shadow; everything drawn inside `g` gets it.
- Film strips, lamp frames, tags and the mixer follow the lamps in `table.json` by themselves. `PLATES` must match `plates` in `looks.ts`.
