# How the artwork is made

Everything is drawn by code, so a change is a change in `make-art.py`. The game only uses the finished `.webp` files in the folder above.

Work in an empty folder outside the project. You need Python 3, Node.js and Chrome.

```
npm init -y
npm install playwright-core @fontsource/gochi-hand @fontsource/dynapuff @fontsource/caesar-dressing
python <project>/tables/dino-daycare/art/source/make-art.py svg
copy <project>/tables/dino-daycare/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/dino-daycare/art
```

- `LOOK` holds the colours and lettering of each look: a = crayons, b = modelling clay, c = cave painting.
- `dino` draws all eight babies, `mother` draws Mama Rex. The filter `art` makes the crayon, clay or pigment; everything drawn inside `g` gets it.
- Lamp frames follow the lamps in `table.json` by themselves. After moving a shot, check `ROADS`. `PLATES` must match `plates` in `looks.ts`.
