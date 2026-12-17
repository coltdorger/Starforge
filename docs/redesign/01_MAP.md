# 01. The map

## 1. Layers

| Layer | Count on Earth | Holds | Used for |
|---|---|---|---|
| Province (land) | about 2,400 | Terrain, controller, fieldworks, depot, port, airfield, objective value, divisions present | Movement, battles, control, supply |
| Province (sea) | about 350 | Depth class, controller of the surface | Naval movement, landings, shore fire |
| State | 199 (the current land territories) | Owner, population, industry, infrastructure, resources, city | Production, manpower, morale, occupation |
| Sea region | 71 (the current sea zones) | Its sea provinces | Naval missions, supremacy |
| Air region | about 40 | A group of neighboring states and sea regions | Air missions, air superiority, weather |
| Theater | player-defined | A set of states | Organizing armies and alerts |

The province count is a generator setting. 2,400 is the launch target: about 12 provinces per
state on average, and about twelve times today's land map. It must be possible to raise it
to 5,000 later without changing code.

Every current territory id survives as a state id, with its name, kind (mega city, city,
region), terrain tendency and yield. The six mega cities are states whose city province is
a major objective.

## 2. Provinces

### Size and density

Provinces are not uniform. Density follows where the war is fought.

| Density tier | Typical width | Where |
|---|---|---|
| Fine | 40 to 70 km | Within two states of a mega city, straits, isthmuses, mountain passes, river lines |
| Normal | 80 to 150 km | Settled land |
| Coarse | 200 to 400 km | Desert interiors, tundra, rainforest, ice |

A mega city state has 18 to 30 provinces: the city core, an inner ring and an outer ring of
approaches. A remote region may have 3 to 6.

### Province data

| Field | Values |
|---|---|
| `id` | Stable string, state id plus index, for example `eu_lon_07` |
| `state` | Parent state id |
| `terrain` | plains, hills, forest, jungle, marsh, mountains, desert, urban, tundra |
| `center` | Longitude and latitude |
| `polygon` | Outline for drawing and picking |
| `neighbors` | List of borders (section 3) |
| `coastal` | Borders at least one sea province |
| `objective` | 0 to 50. Value for victory, morale and Elven targeting. A mega city core is 50, a city 10 to 20, a town 1 to 5 |
| `name` | Real place name. Every province with an objective, port, airfield or depot must be named; others take the nearest real locality |
| Built features | Fieldworks 0 to 5, depot level 0 to 3, port level 0 to 5, airfield level 0 to 5, rail level 0 to 3 on each border, anti-air 0 to 3 |

Mutable per-game state: controller (Earth, Elven, or a coalition member), fieldworks,
damage to built features, fallout, crater, capture progress, supply value.

### Terrain

Proposed starting values. All are data in `src/data/terrain.ts`.

| Terrain | Move cost | Attacker penalty | Base frontage | Notes |
|---|---|---|---|---|
| Plains | 1.0 | 0% | 80 | Armor at full effect |
| Desert | 1.1 | 0% | 80 | Higher supply use; infantry cohesion recovers slower |
| Hills | 1.4 | -20% | 70 | |
| Forest | 1.5 | -15% | 60 | Armor -20%; air support -30% |
| Jungle | 1.8 | -25% | 50 | Armor -40%; air support -50%; attrition |
| Marsh | 2.0 | -35% | 50 | Armor -50% |
| Mountains | 2.2 | -45% | 40 | Armor -60%; fieldworks cap 5 |
| Urban | 1.2 | -30% | 60 | Armor -40%; fieldworks cap 5; heavy civilian losses |
| Tundra | 1.6 | -10% | 70 | Winter attrition |

Frontage is the room a battle has (see `04`). Each extra border the attacker comes through
adds half the base value.

## 3. Borders and rivers

Each pair of neighboring provinces shares a border record.

| Field | Values |
|---|---|
| `a`, `b` | The two province ids |
| `type` | land, river_minor, river_major, strait, coast (land to sea), sea |
| `width_km` | Length of the shared edge; scales frontage for small borders |
| `rail` | 0 to 3 |
| `road` | 0 to 2 |
| `crossing` | For rivers: none, bridge, or destroyed bridge |

### Rivers

Rivers run along borders, never through the middle of a province. The generator snaps
province edges to the river's course.

| Crossing | Attack penalty | Movement | Notes |
|---|---|---|---|
| Minor river | -25% | +6 hours | Engineers halve both |
| Major river | -50% | +18 hours | Engineers halve both. Armor cannot attack across without a bridge or engineers |
| Bridge intact | half the above | half the above | A bridge can be blown by the defender when withdrawing and rebuilt by engineers |
| Strait | -60% | +24 hours | Needs naval control of the adjoining sea province or a bridge |

Defending behind a river also raises the defender's cohesion damage dealt by 10%. Rivers
are the natural places for defensive lines, and the line tool snaps to them (`03`).

Major rivers at launch, at least: Mississippi, Missouri, Ohio, St Lawrence, Columbia, Rio
Grande, Amazon, Paraná, Orinoco, Thames, Seine, Loire, Rhine, Elbe, Oder, Vistula, Danube,
Po, Dnieper, Don, Volga, Niger, Congo, Nile, Zambezi, Tigris, Euphrates, Indus, Ganges,
Brahmaputra, Irrawaddy, Mekong, Yangtze, Yellow River, Amur, Murray. Minor rivers fill in
around every mega city so each has at least two river lines on its approaches.

### Other line features

Ridges, escarpments and urban edges are not border types. They arise from terrain: a chain
of mountain or hill provinces is a natural line, and the line tool also snaps to terrain
boundaries.

## 4. States

| Field | Meaning |
|---|---|
| Population | Drives manpower and civilian casualties |
| Infrastructure 0 to 5 | Supply throughput, build speed, movement speed inside the state |
| Building slots | How many factories and facilities the state can hold |
| Civil industry, arsenals, shipyards | See `05_STRATEGY.md` |
| Resources | Materials, fuel, rare materials per day |
| Facilities | The existing city facilities: research campus, field hospital, broadcast station, and so on |
| Owner and controller | Owner is who it belongs to; controller follows the provinces. A state is occupied when the enemy controls more than half of its objective value |
| Compliance and resistance | From the existing occupation and resistance rules, now per state |

Output of a partly occupied state scales with the share of its provinces the owner controls,
weighted by objective value.

## 5. Sea and air

- **Sea provinces** subdivide sea regions for ship movement, landings and shore fire.
  Fleets are assigned to missions over whole sea regions (`05`); they are drawn at a
  position for display.
- **Air regions** group states. Air wings fly missions over an air region from an airfield
  within range. Airfield province and level decide which regions a wing can reach and how
  many aircraft it can base.
- **Straits and canals** (Gibraltar, Bosphorus, Suez, Panama, Malacca, Hormuz, the Channel,
  Bering) are flagged. Whoever controls the land on both sides controls passage.

## 6. Supply network on the map

Detailed rules are in `04_COMBAT_AND_SUPPLY.md`. The map supplies the geometry:

- **Capital depot**: Washington D.C. in US President mode; the seat of the Council in
  Unified Earth mode (propose Geneva). A coalition member's capital feeds its own forces.
- **Depots**: placed in cities and rail junctions, about one per two states at start, more
  buildable.
- **Rail**: a level on each border. The starting network follows real main lines.
- **Ports**: connect depots across sea regions by convoy.
- **Elven sources**: Spires, and landing grounds for a limited time after a landing.

## 7. Objectives and victory

- Each province has an objective value. A state's total is the sum.
- Mega city rules stay: holding them drives morale, and losing all six is the defeat
  condition (softened by Never Surrender). A mega city counts as lost when the Elven control
  its core province and more than half the objective value of its state.
- The Elven target by objective value, by Earth's industry, and by supply needs.

## 8. How the map is produced

This is a data pipeline, run offline, with its output committed.

1. **Inputs** (all public domain): Natural Earth coastlines, lakes, rivers, populated places
   and railways at 1:10m; a coarse elevation and land-cover grid for terrain; the current
   `atlas.ts` state list and polygons.
2. **Seed points**: scatter province centers inside each state polygon with density from
   the tier rules in section 2. Force a seed on every city, port, airfield, rail junction
   and pass. Seeds are deterministic from a fixed random seed.
3. **Cells**: build a spherical Voronoi diagram of the seeds, clip to state polygons and
   coastlines.
4. **Rivers**: for each listed river, move the nearest cell edges onto the river polyline
   and mark those borders. Reject any province a river still cuts through, and re-seed.
5. **Terrain**: majority land-cover and slope inside each cell.
6. **Names**: nearest populated place; de-duplicate within a state.
7. **Sea**: subdivide each sea region into cells of 300 to 800 km, finer in straits and
   along contested coasts.
8. **Borders**: compute shared edge lengths; mark coast, strait and river types; lay rail
   and road levels from the railways dataset.
9. **Validation** (must pass in tests): every province belongs to one state; every border
   is mutual; no province is unreachable; no river passes through a province interior; each
   mega city has at least 18 provinces and two river or ridge lines within its outer ring;
   every id is unique and stable between runs.
10. **Outputs**: `src/data/provinces.json` (rules data, compact), `public/map/provinces.bin`
    (polygons for the renderer), `design/maps/earth/provinces.geojson` (for artists).

Hand corrections live in a small overrides file applied after generation, so the map can be
regenerated without losing them.

## 9. Drawing the map

- **Base**: the existing relief map.
- **Borders**: province borders are faint and appear only when zoomed in; state borders are
  always visible; national and coalition borders are bold.
- **Rivers**: drawn as rivers, not as border lines. Minor and major rivers differ in width.
- **Control**: a tint by controller, with a soft hatched band on the enemy side of every
  front.
- **Features**: icons for depot, port, airfield, fieldworks level, bridge state, objective.
- **Labels**: states at world zoom; cities and objectives at theater zoom; provinces at
  close zoom only.
- **Level of detail**: at world zoom only states, fronts and army-group counters draw.
  Province polygons are batched into a single mesh and picked by an id texture, not by
  per-province objects.

## 10. Map modes

One key each. The current mode is always shown.

| Mode | Shows |
|---|---|
| Operations (default) | Control, fronts, plans, counters, battles |
| Terrain | Terrain types, rivers, passes, frontage on hover |
| Supply | Supply value per province from full to none; depots, rail levels, flow and bottlenecks |
| Infrastructure | State infrastructure, building slots, industry |
| Air | Air regions, superiority, wings and missions, airfield ranges |
| Naval | Sea regions, supremacy, task forces, convoy routes |
| Fortification | Fieldworks levels and prepared lines |
| Home front | State morale contribution, strikes, compliance, resistance |
| Intel | What is known and how recently; Elven supply reach; predicted landings |
| Diplomacy | Coalition members, support, who commands what (US President mode) |
