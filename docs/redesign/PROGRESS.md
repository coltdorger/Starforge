# Phase 0 · Theater Command

Ready for direction review on `theater-command`. [Astra review and open decisions](ASTRA_REVIEW.md). No Phase 1 work or merge.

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
