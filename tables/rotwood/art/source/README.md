# How the artwork is made

Everything is made by code. The game only uses the finished `.webp` files in the folder above.

1. `cast.py` sculpts and paints the figures. Each `.c` file is one figure, described with distance functions; `tools/paint/core.h` turns it into light and shade, and `tools/paint/paint.py` turns that into ink and airbrush.
2. `backdrops.py` paints floor boards, woods, moon, smoke and blood, and places the figures.
3. `make-art.py` adds lettering, lamp rings and frames as SVG.
4. `render-art.mjs` turns the SVG files into WebP.

You need Python 3 with numpy, opencv-python and cairocffi, a C compiler (gcc), Node.js and Chrome. Work in an empty folder outside the project:

```
npm init -y
npm install playwright-core @fontsource/nosifer @fontsource/special-elite
python <project>/tables/rotwood/art/source/cast.py cast
python <project>/tables/rotwood/art/source/backdrops.py cast backdrops
python <project>/tables/rotwood/art/source/make-art.py backdrops svg
copy <project>/tables/rotwood/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/rotwood/art
```

`PLATES` in `make-art.py` must match `plates` in `looks.ts`.
