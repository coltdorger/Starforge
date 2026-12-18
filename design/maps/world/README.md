# Earth · Phase 1

Run `npm run dev` from the repository root. Choose **Province Map** from the title screen or open [the preview](http://localhost:5173/?map=provinces). The game continues to use its original state map and save format.

## Rebuild and verify

Use Python 3.13, Shapely 2.1.2 with GEOS 3.13.1, NumPy, SciPy, pyproj and Pillow. Run these commands from the root. The check rebuilds the three artifacts in memory and compares bytes. For a deliberate update, omit `--check`. A numeric first argument replaces the land count and overwrites the three artifacts unless followed by `--check`.

```powershell
python -B design/maps/world/build.py --check
npm test -- tests/provinces.test.ts
node design/maps/world/bench.mjs
```

The browser check needs Chrome and Vite on 5173. Chrome exercises the title button, short pans at three levels, sustained close pan, zoom, hover, pinning, arrow control, mode switching and a return to Unified Earth. The measurements use 180 animation intervals after 12 warm-up frames at 1366 × 768 and DPR 1. They measure scheduled browser frames with a cached map. Zoom temporarily scales the previous texture until the camera settles. No division or combat workload runs.

## Pipeline

- `build.py` reads the existing map and atlas IDs. It moves city anchors to settlements, applies `overrides.json`, reserves 24 cells at each megacity and distributes remaining seeds by distance on a sphere. State partitions grow from their anchors over the graph. Some island holdings are discontinuous. This updates the province atlas only.
- The dual of a spherical Delaunay triangulation gives the initial cell edges. Split at the date line, node generalized river courses and coastlines, polygonize, then assign split faces by least-cost growth favoring dry joins. Whole unseeded islands attach to a nearby cell. Reconcile coasts at 0.00001 degrees. Keep shared river segments, including named tributaries. One traversable border per pair uses the strongest river present. Validate coverage, geometry, center containment and both banks of every exported segment. Isolated short branches may disappear during merging.
- Map relief uses the existing [Earth artwork and attribution](../earth/README.md). Height variation, categorical cover and landforms inform terrain. Ports, roads, rail, airfields and depots are gameplay estimates. The coastline is simplified, especially in archipelagos. The playable latitude band is 60° S to 85° N. Antarctica and inland lakes are background. The real place names assigned to remote cells can be many kilometres outside the boundary.
- The version 1 tuple schema is in [the pure loader](../../../src/ops/map.ts). Province indices are shared between rules, borders, drawing and picking. Indices are deterministic for this snapshot. Freeze the seed registry or provide an explicit migration before saving orders across map edits. An immutable river crossing may be overridden by the caller. Canal and strait permissions are opt-in. Weather, supply, player control and fieldworks belong to later phases.
- [Artist GeoJSON](../earth/provinces.geojson) contains polygons followed by river features. [Rules](../../../src/data/ops/provinces.json) contain no polygon coordinates. [Mesh](../../../public/map/provinces.bin) starts with SF01 and three little-endian uint32 counts for vertices, indices and segments. Vertices are float32 longitude, latitude and province index. Triangle indices are uint32. Segments are float32 endpoint pairs and style (0 province, 1 minor river, 2 major, 3 state). The renderer rasterizes indexed triangles into an offscreen map and a uint16 ID texture. Zero denotes background. Detailed views use local buckets and overscan.

## Source refresh

Ordinary generation is offline. To replace pinned inputs, install pyshp 2.3.1 and run `extract.py` and `cover.py` in this directory. Downloads are cached under the system temporary folder in `sf-geo`. The full elevation source is about 466 MB. Check all generated changes before committing.

- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 1:10m land, lakes, rivers and lake centerlines, physical regions, populated places, railroads and roads. Hand generalized corrections are in the overrides.
- [NOAA ETOPO 2022](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ngdc.mgg.dem%3Aetopo_2022) 60 arc-second surface elevation, aggregated into six arc-minute height cells.
- [NASA EOSDIS GIBS](https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/1.0.0/WMTSCapabilities.xml) MODIS Combined annual IGBP land cover, 2024, EPSG 4326 level 3. The [classification key](https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_IGBP_Land_Cover_Type.xml) converts tile colors into categorical codes. This replaces the proposed GLCC grid.
