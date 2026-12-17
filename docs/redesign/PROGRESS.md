# Phase 0 checkpoint · Theater Command

Paused at the user's request. Work stays on `theater-command`. No Phase 1 work or merge.

## Completed

- Read 00–07 in order at main c7312be. Ran the current Unified Earth opening in Chrome at 1366 × 768.
- Regional generator, source snapshot, terrain shading and GeoJSON in `design/maps/channel/`. Natural Earth 1:10m physical and cultural vectors plus NOAA ETOPO 2022 surface heights. The snapshot is enough for offline generation.
- 216 land cells, 13 sea cells, 599 mutual border records, 4 major and 16 minor rivers. London has 27 cells with the Thames, Lea and Wey within two graph steps of the core. All exported river paths lie on shared edges. Input line coverage within three metres after generalization ranges from 99.75% to 100%. Validation passed, including two identical rebuilds (1.24 and 0.89 seconds after module initialization).

## Reproduce from repository root

Python 3.13 with Shapely 2.1.2, pyshp 2.3.1, pyproj, numpy, scipy and Pillow. On this workstation the extra dependencies are in the temporary folder below. On a clean machine install those packages in a virtual environment instead.

```powershell
$env:PYTHONPATH="$env:TEMP/sf-geo"
$env:PYTHONUTF8=1
python -B design/maps/channel/build.py
python -B design/maps/channel/validate.py
python -B design/maps/channel/relief.py
```

Only run extract.py to refresh source.json and elevation.png from the network. It caches downloads under the temporary dependency directory.

## Resume here

1. Finish cartographic review. This is a regional planar proof using curated settlement seeds and noded river constraints. Micro-segments at joins are generalized. Terrain uses elevation and curated forest, marsh and urban overrides pending global land cover. Review small islands, state edges, bridges and place assignments visually. Existing eu_lon is centered at -2,54 and its current polygon misses the real city. Keep the ID and document why the proof corrects it. Borders include road placeholders and indicative railway crossings.
2. Build the standalone viewer under design/maps with zoom, hover, state and province labels, terrain and rivers. Measure frame rate and estimate global performance and regeneration time. No global benchmark yet.
3. Make the original counter and order sheets and mockups 1, 2, 3 and 9 under design/ui/redesign. Use 1920 × 1080 and a second theater frame at 1366 × 768. The current side panels leave about 716 pixels for the map at minimum width.
4. Write ASTRA_REVIEW.md with findings by section, recommendations for all nine decisions, dataset links, and accurate feasibility limits. Run remaining checks, push and request direction approval. The game suite, typecheck and build have not been rerun for this checkpoint.

