# How the artwork is made

Everything is drawn by code, so a change is a change in `make-art.py`. The game only uses the finished `.webp` files in the folder above.

Work in an empty folder outside the project. You need Python 3, Node.js and Chrome.

```
npm init -y
npm install playwright-core @fontsource/bowlby-one @fontsource/staatliches @fontsource/architects-daughter @fontsource/monoton @fontsource/bungee
python <project>/tables/skyscraper-sloth/art/source/make-art.py svg
copy <project>/tables/skyscraper-sloth/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/skyscraper-sloth/art
```

- `LOOK` holds the colours and lettering of each look: a = travel poster, b = blueprint, c = neon town.
- `mode` decides what a colour becomes: ink, lines, thread or light. The same drawing serves all three looks.
- Every character is a function (`sloth`, `goose`, `lady` and so on). The floors of the tower and the disc behind each letter follow the lamps in `table.json`. `PLATES` must match `plates` in `looks.ts`.
