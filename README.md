# Europe, 1900

A map of Europe, North Africa and the near East in 1900: 27 nations and 133 provinces, each
province with a capital and two smaller cities. There is no game on it yet.

**See it:** https://therrant11.github.io/phalanx/ (a desktop browser is needed)

Drag to move, scroll to zoom, or use the arrow keys, + and −. Plain HTML, CSS and JavaScript:
open `index.html` in a browser. There is nothing to install or build.

| File | What it holds |
| --- | --- |
| `data/nations.js` | Nations and their colours, provinces, cities, and the names of seas and rivers |
| `data/shapes.js`, `data/coastlines.js` | Borders and coasts. Generated, so do not edit them by hand |
| `data/mountains.js` | Mountain ridges |
| `map/` | The camera, drawing the map, and moving around it |
| `checks/run.js` | Opens the map in a real browser and tries it: `node checks/run.js` (needs Playwright) |

Files are plain scripts, loaded in the order listed at the bottom of `index.html`. Map data is from
Natural Earth (public domain).
