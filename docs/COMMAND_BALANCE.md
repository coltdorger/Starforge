# Command and atlas tuning

## Map and campaign

Save 6 held air operations. Versions 7, 8 and 9 added maneuver, battle and fleet data respectively. Version 10 requires the new atlas and rejects incomplete maps. A warning precedes replacement. Starting a campaign with an incompatible save asks for confirmation. Interface preferences survive.

The 120 locations (107 land and 13 sea) expand to 270 (199 land and 71 sea). All original IDs, names, six objectives and 49 city sites remain. The 92 new regions and 58 waters have explicit anchors and links in src/data/atlas.ts. Five anchors moved onto the coast mask. Panama is at −82.53, 9.45, Istanbul at 28.91, 41.08, Karachi at 65.95, 25.50, Mumbai at 73.09, 18.02 and Manila at 121.96, 13.94. Longitude comes first. The Channel Tunnel connects Kent and Calais. The Panama and Suez passages remain sea edges.

Run python design/atlas.py from the repository with Shapely 2.1 and GEOS 3.12 or later. It recovers the pre-expansion coast mask from d9bacec, clips wrapped Voronoi districts at 0.00001 degree precision and writes both the display atlas and engine water polygons. Outlines are strategic approximations. The graph encodes corridors and ports, so touching polygons need not have a crossing.

| Measure | Before | After |
|---|---|---|
| Berlin to Rome, tank | 37 h | 37 h |
| Chicago to New York, tank | 19 h | 24 h |
| Mumbai to Delhi, tank | 19 h | 25 h |
| New York to London, destroyer | 140 h | 153 h |
| Tokyo to Singapore, destroyer | 166 h | 191 h |
| Unified standing units | 137 | 137, same sites |
| Presidential standing units | 300 including 76 US | Same totals and city rotation, 11 ships begin at new coastal regions |
| Unified first landing sites | 4, weakest adjacent | 4, alternate inner and outer approaches |
| Presidential first landing sites | 12 from 101 non-megas | 12 from 171 non-megas with ground paths to an objective |
| Presidential opening strength | 150–200 | 150–200 |
| Standard force per site by stage | 6 / 8 / 11 / 15 | Unchanged |
| Concurrent automatic forts | 2 | 2 |
| Visibility | No fog | No fog |
| Ground AI | Replan every 6 h, minimum 3 mobile units | Same cadence and threshold, shortest paths through the expanded graph |

The new presidential starting ports are New England, New Jersey, Chesapeake Bay, Central Valley, Mississippi Delta, Florida Panhandle, Taiwan and Pearl River Delta. Blocs inherit each new district from its administrative parent. Aircraft keep fuel-based routing. Ground AI seeks a reachable human mega city, then any human territory. The 1.8× friendly-road modifier and all base speeds remain unchanged. The table uses unopposed opening orders in unified mode. Fleet transit uses sea links with ports as endpoints. Position replaces the first leg's origin for pathfinding.

Resource order is credits, manpower, materials, energy and research. Global gross stays 673 / 259 / 424 / 168 / 158. Unified net stays 223.85 / 259 / 407.04 / 78.95 / 151.68. Presidential net changes from 112.28 / 46.25 / 145.20 / 50.104 / 124.80 to 112.28 / 46.20 / 140.938 / 46.904 / 124.80 because starting authority covers a different regional mix. Regional manpower changes from 1 to 58/150. Plains, forest and mountain materials change from 4, 6 and 8 to those amounts times 272/758. Desert energy falls from 8 to 4.8. City yields and costs stay fixed.

## Orders and combat

- The existing soft limits are 10 land, 5 air and 5 sea. The largest excess costs 1.2 percentage points per extra unit down to 80%. A lock separates otherwise matching orders. Halt and redirection preserve the active surface leg when progress is positive. A new command can change the route beyond that leg. Aircraft need separate sorties.
- Standard and Defend have baseline modifiers. Assault adds 10% to damage dealt and received. Probe reduces both by 10% and withdraws at 15% lost. Delay reduces outgoing damage by 6% and incoming by 8%, withdrawing at 30%. Hold prevents retreat. Ambush adds 15% to the opening defensive volley in forest, mountains or urban terrain. Bombard directs ranged support from an adjacent position.
- Dig in adds 3 percentage points every 6 stationary hours, up to 3 levels at 18 hours. The defense cap remains 70%. Movement clears digging. Overrides are never, outnumbered or 15, 30, 50 or 75% HP loss. A specified fallback must be adjacent and safe. Priority applies among eligible targets. Coordinated marches wait the difference from the longest ETA.
- Forecasts replay combat on a private copy of the current seed and the forces present at contact. They freeze external events and future arrivals. They stop at elimination, no HP change or 72 rounds. Compare remaining HP fractions. Margins above 65 or 15 percentage points are Decisive or Favorable. Below −65 or −15 they are Hopeless or Unfavorable. Other outcomes are Even. A live battle can diverge as other events consume random draws or change the forces.

## Water

- Contact is 420 km. Submarine contact is 60% of that (252 km). The existing half damage against submarines scales down a further 0–40% with separation. Shore support reaches adjacent land centers within 550 km. A blockade suspends local occupation production in reach. Transports spend movement time to the destination from their actual point. Co-located capacity is checked to four decimal places.
- Patrol cycles through four cardinal offsets of 2 degrees. Guard and Blockade approach a coast. Escort follows a friendly vessel. Screen seeks the midpoint between it and the nearest enemy. Close approaches an enemy, Shadow holds 110% of contact range and Avoid backs off inside 140%, aiming for 150%. Moving stations reassess every 6 hours. Targets use 20 samples along a line and a 1 km minimum movement. These are local stations within one zone. Water endpoints are checked against the polygons. Direct segments do not navigate around individual islands.
- Aircraft patrols can orbit the chosen point. Land positions remain purely visual. Display offsets blend over the first and final fifth of a surface leg. No renderer clock is used for orders.

## Verification

Run npm test, npm run typecheck and npm run build. With Vite on port 5173, npm run browser runs the isolated Chrome scenario and refreshes the after captures. The baseline used 8413def. At 1366 × 768 and 2560 × 1440 the three opaque panels measured 15.22 to 1 primary text contrast with zero horizontal overflow at default scale. The frame sample pans for 5 seconds with 360 units at 1366 × 768 on this Intel Graphics host. The before run measured 60.06 animation callbacks per second. The expanded map measured 60.01 callbacks and 59.81 renderer frames per second. Only the after run counted renderer frames independently. This is a local synthetic load test. A complete late campaign on a separate mid-range laptop remains unverified.

## Orbital campaign benchmark

Run `node tests/commander.mjs 1 10 president offense quality` from the project
root. Change the mode, commander and production arguments to reproduce each row.
The runner uses seeds 1–10, advances hourly without player input and stops at
850 campaign days. War days exclude preparation. Military deaths are estimated
means rounded down. Repeated seeds across strategies are paired comparisons.

| Campaign | Commander | Production | Wins | War days (rounded) | Military deaths |
|---|---|---|---:|---:|---:|
| president | offense | quantity | 10/10 | 211–220 | 307,032 |
| president | offense | balanced | 10/10 | 214–233 | 160,040 |
| president | offense | quality | 10/10 | 211–224 | 93,404 |
| president | defense | balanced | 10/10 | 212–227 | 153,973 |
| unified | offense | balanced | 10/10 | 227–239 | 217,702 |

These samples cover specific openings. They do not establish a guaranteed win rate.
