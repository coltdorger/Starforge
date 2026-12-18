# Phase 1 · Province map

Approved direction on `theater-command`. The title screen opens [Province Map](http://localhost:5173/?map=provinces) alongside the state-based game. [Rebuild, attribution and format notes](../../design/maps/world/README.md). The [portrait sheet](../../design/ui/redesign/generals.png) replaces the placeholder generals in the mockups. Live army command follows in Phase 2.

- 2,400 land and 350 sea cells in 199 states and 71 sea regions, grouped into 40 air regions. 7,892 borders, 84 named rivers including all 36 required majors, nine passes, six straits and two canals. All six megacities have 24 provinces and two or more approach rivers. The separate graph loader and costed routing do not alter campaign movement.
- Final byte check passed in 8.7 seconds. Rules 477,381 bytes and mesh 5,303,184 bytes. An earlier generation at 5,000 land cells fit the mesh budget. The final dataset and browser benchmarks use 2,400.
- 144 tests passed across 17 files. Type checking and build passed with the existing Vite large chunk warning on the campaign bundle. Chrome 159 at 1366 × 768 averaged 60.0 fps in the final five pan and zoom checks with 16.9 ms p95. One earlier sustained pan averaged 59.7 fps. Hover, pinning, arrow pan, Terrain toggle and return to Unified Earth passed.
- Open limits include generalized shorelines and minor tributaries, approximate facilities and remote names, and no guaranteed ID continuity across changed seeds. The preview uses cached textures during camera motion. No late-war simulation or campaign integration has been measured. No merge to main.

## Phase 0 · Direction archive

Approved. [Astra review and recommendations](ASTRA_REVIEW.md).

## Inspect

Run `npm run dev` at the repository root with port 5173 available. Open the [regional viewer](http://localhost:5173/design/maps/channel/) and [direction gallery](http://localhost:5173/design/ui/redesign/). Drag the map, scroll to zoom, hover cells or choose a preset. The gallery is a set of static design studies. World context uses the project's [Earth artwork](../../design/maps/earth/README.md).

- [World](../../design/ui/redesign/01-world.png) · [Theater](../../design/ui/redesign/02-theater.png) · [Compact theater](../../design/ui/redesign/02-compact.png) · [Close](../../design/ui/redesign/03-close.png) · [Agenda](../../design/ui/redesign/09-agenda.png)
- [Counters](../../design/ui/redesign/18-counters.png) · [Supports and states](../../design/ui/redesign/18-support.png) · [Order markings](../../design/ui/redesign/19-lines.png)

## Reproduce

Read 00–07 in order against main c7312be and inspected the current Unified Earth opening in Chrome at 1366 × 768. The offline snapshot under `design/maps/channel/` includes the Natural Earth vector extract and NOAA height grid. Only run extract.py to refresh them from the network.

Use Python 3.13 with Shapely 2.1.2, pyshp 2.3.1, pyproj, numpy, scipy and Pillow. On this workstation the extra dependencies are under the temporary path below. Omit the first line in a configured virtual environment. The last two commands require Vite running, Playwright and Chrome.

```powershell
$env:PYTHONPATH="$env:TEMP/sf-geo"
$env:PYTHONUTF8=1
python -B design/maps/channel/build.py
python -B design/maps/channel/validate.py
python -B design/maps/channel/relief.py
node design/maps/channel/bench.mjs
node design/ui/redesign/export.mjs
```

## Checks

- Regional validation passed for 216 land and 13 sea cells, 599 border records, four major and 16 minor rivers. Two identical regenerations. See the review for coverage, performance, state corrections and global limitations.
- Viewer hover, drag and wheel checks passed. All four cached pan presets averaged 60 fps. Eight gallery images exported without page errors at 1920 × 1080 except compact at 1366 × 768.
- `npm test` passed 139 tests in 16 files. `npm run typecheck` and `npm run build` passed. Vite warned about chunks above 500 kB after minification. These game checks are separate from the design tools.
