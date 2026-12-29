# How the artwork is made

Everything is drawn by code, so a change is a change in `make-art.py`. The game only uses the finished `.webp` files in the folder above.

Work in an empty folder outside the project. You need Python 3, Node.js and Chrome.

```
npm init -y
npm install playwright-core @fontsource/chango @fontsource/chewy @fontsource/sniglet @fontsource/chicle
python <project>/tables/turnip-trouble/art/source/make-art.py svg
copy <project>/tables/turnip-trouble/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/turnip-trouble/art
```

- `LOOK` holds the colours and lettering of each look: a = seed packet, b = patchwork quilt, c = moonlit garden.
- `turnip`, `molebody`, `snail`, `rabbit`, `magpie`, `goat` and `gnome` are functions with place and size, so every figure looks the same everywhere.
- Lamp frames follow the lamps in `table.json` by themselves. `PLATES` must match `plates` in `looks.ts`.
