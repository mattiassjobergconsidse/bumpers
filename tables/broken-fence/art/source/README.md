# How the artwork is made

Everything is made by code. The game only uses the finished `.webp` files in the folder above.

1. `cast.py` sculpts and paints the figures. Each `.c` file is one figure, described with distance functions; `tools/paint/core.h` turns it into light and shade, and `tools/paint/paint.py` turns that into ink and airbrush.
2. `backdrops.py` paints the backgrounds and places the figures.
3. `make-art.py` adds lettering, lamp rings and frames as SVG.
4. `render-art.mjs` turns the SVG files into WebP.

You need Python 3 with numpy, opencv-python and cairocffi, a C compiler (gcc), Node.js and Chrome. Work in an empty folder outside the project:

```
npm init -y
npm install playwright-core @fontsource/black-ops-one @fontsource/oswald
python <project>/tables/broken-fence/art/source/cast.py cast
python <project>/tables/broken-fence/art/source/backdrops.py cast backdrops
python <project>/tables/broken-fence/art/source/make-art.py backdrops svg
copy <project>/tables/broken-fence/art/source/render-art.mjs .
node render-art.mjs svg <project>/tables/broken-fence/art
```

`PLATES` in `make-art.py` must match `plates` in `looks.ts`.

The 3D figures in `art/models` come from the same `.c` files: `python tools/paint/mesh.py <figure.c> <out.mesh> x0 y0 z0 x1 y1 z1 [triangles] [grid] [-D…]`, where the six numbers are the box round the figure.
