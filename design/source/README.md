# Rebuilding the Chapter 1 models and direction samples

The generators in this directory are editable art sources. The game never imports them. They use Three.js for mesh construction and proof lighting, CPU atlas baking for surface finish, and Canvas for the drawn geography and UI plates. The London header uses the original generated illustration in `london-dawn.png`.

## Local build

Tested on Windows with Node 24, PowerShell 7 and Chrome. Start the game from the repository root using `npm ci` and `npm run dev -- --port 5173 --strictPort`. Leave that server running. In a second PowerShell session from the repository root run the following.

```powershell
Set-Location design/source
npm ci
./terrain.ps1
npm run bake
npm run roster
npm run proofs
npm run plates
npm run verify
```

The terrain step fetches elevation data from Mapzen on AWS and physical vectors from Natural Earth. See [map credits](../maps/earth/README.md). Inputs and intermediate proofs are cached under the ignored local node_modules directory. Re-run the terrain and proof steps after a clean install. Model edits do not need new terrain. Proof lighting is browser-rendered and small pixel differences may occur across drivers.

| Source | Role |
|---|---|
| models.mjs | Approved tank and Walker masters, pose, centering, validation and GLB export |
| catalog.mjs, forms.mjs and palette.mjs | Shared miniature geometry, materials and new unit registry |
| squads.mjs, vehicles.mjs, aircraft.mjs, fleet.mjs and elven.mjs | Editable masters for the other 17 units |
| roster.mjs | Both views of all 34 models rendered through the game loader |
| finish.mjs | UV packing, visibility bake, surface pigments and texture embedding |
| proof.mjs and studio.mjs | Load the real game models in an isolated Chrome session and render study views |
| atlas.mjs and symbols.mjs | Reproject heights, shade terrain, draw boundaries, cities and routes |
| ink.mjs and header.mjs | Typography, marks, controls and shared top bar |
| command.mjs | London screenshot compositions at two sizes |
| doctrine.mjs and insignia.mjs | Layout from doctrine data and custom insignia paths |
| guide.mjs | One-page guide and multi-angle model sheets |
| reinforcements.mjs | 15 additional Earth models |
| game-smoke.mjs | Isolated London production and single-use order checks against the running Vite server |
| verify.mjs | GLB, atlas, contrast, doctrine coverage, game loader, gallery and image-size checks |

To regenerate just one file, use `node models.mjs fighter` with the desired unit ID. Rebuild the roster after changing a model. Model-only work does not require the cartography downloads.

To recheck committed outputs only, install this directory's dependencies, run the root development server and use `npm run verify`. The check does not require the terrain downloads. The review gallery itself runs with just the root project dependencies.

## Playable map and portraits

Use PowerShell 7 in this directory with the dependencies above installed. The first two commands download elevation and water data to the local cache. Run the roster task before generating the unit portraits so its rendered views are available.

```powershell
./terrain.ps1
./globe.ps1
node world.mjs
node districts.mjs
npm run roster
node badges.mjs
```

These files ship in `public/earth` and `public/units`. The 3D districts use the same city profiles and landmark geometry as the panoramas. See the [QA report](../../docs/CHAPTER_ONE_QA.md) for browser tests.
