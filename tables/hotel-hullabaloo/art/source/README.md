# How the artwork is made

Everything is drawn by code, so a change is a change in `make-art.py`. The game only uses the finished `.webp` files in the folder above.

Work in an empty folder outside the project. You need Python 3, Node.js and Chrome.

```
npm init -y
npm install playwright-core @fontsource/limelight @fontsource/federo @fontsource/chonburi @fontsource/griffy
python <project>/tables/hotel-hullabaloo/art/source/make-art.py svg
copy <project>/tables/hotel-hullabaloo/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/hotel-hullabaloo/art
```

- `LOOK` holds the colours and lettering of each look: a = art deco, b = pastel paper, c = pen and ink.
- `fans`, `stripes`, `damask` and `floor` make the wallpapers and the lobby floor.
- The guests and the staff are functions: `ghost` (bell, lady, gent, sleep), `count`, `chef`, `mummy`, `bat`.
- Lamp frames follow the lamps in `table.json` by themselves. After moving a shot, check `TRACKS`. `PLATES` must match `plates` in `looks.ts`, and `DECK` must match the roof in `table.json`.
