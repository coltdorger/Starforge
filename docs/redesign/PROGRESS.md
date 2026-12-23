# Occupied Earth

Lose the war and choose **Continue under occupation** on the Campaign screen. It works in both modes and uses the same save slot. Export first to keep the finished war.

- **Three openings.** Morale collapse, six lost cities or no field army each change who leads, trust, supplies and the first networks.
- **Quiet war.** Nine hidden orders from the **Resistance** screen or from a pinned province. Networks draw attention, attention draws sweeps, and going to ground blunts them. Press C for the cells map.
- **The Anchor.** A visible clock. Raids and fallen Spires set it back. Hiding forever loses to it.
- **The rising.** Choose bordering states and a day comes when hidden divisions take the field. All war screens return. More fronts can open later. A crushed rising goes back underground.
- **Endings.** Liberation, Escape or Silence. Every ending in both campaigns writes an outcome record for the space chapter.

Rules are in `src/ops/occupation.ts`, tuning in `src/data/ops/occupation.ts`, screens in `src/ui/resistance.ts`.

| Simulated, final tuning | Result |
| --- | --- |
| Only hiding, only raiding | Both lose |
| Staff-run, Standard, 5 campaigns | Five liberations, days 550 to 806 of the occupation |
| Staff-run, Severe, 2 campaigns | One liberation on day 635, one still fighting on day 565 when the run stopped |

**Limits.** The staff policy never lost a finished run, so it may be too easy once the rising starts. Nobody has played it by hand from start to finish. The Escape ending is covered by a rules test, not a played campaign. Smuggling between states and choosing which displaced city to help are not built.

# Phases 6–10 · The full Earth war

Start Vite with `npm run dev`, open [Starforge](http://localhost:5173/) and choose Unified Earth or US President. Saves use `starforge.ops.6.<mode>`. A save from the previous build is brought forward on first load and the old copy stays where it was.

## What is new

- **Government.** About 80 agendas per mode in six branches, with rivals that close each other, plus laws, cabinet and chiefs, and a morale ledger. Click a locked agenda to plan the whole path to it.
- **Research and doctrine.** 120 projects in ten fields and three to six slots. Working ahead of a tier's date costs extra time. Land, air and sea doctrine each need experience and mastery earned by fighting that way.
- **Decisions.** Mandate and dollars pay for public addresses, mobilization, coalition and military measures. Crises arrive with a deadline.
- **Air and sea.** Wings fly missions over 40 air regions. Fleets contest 71 sea regions. Divisions ship between continents, land on hostile coasts and drop from the air. Cruise and nuclear strikes are ordered from a pinned province. A nuclear strike never costs support, but the fleet may answer with an asteroid.
- **The Elven.** Twelve commanders with three styles lead separate warbands. They mass on a main effort, raise Spires and learn through five stages. Fog of war hides hosts that nobody can see.
- **Allies.** Allied armies hold their own fronts, counterattack, cross seas and replace losses.
- **Staff.** Standard autonomy carries out drawn plans. Full autonomy also runs idle armies. The national assistant fills empty agendas, research, industry and recruitment. Both are under Settings.
- **Finish.** The Earth Dispatch, alerts, an opening guide, three difficulty levels, configurable pauses, larger text, reduced motion, sound cues, save export and import, and number keys for screens.
- **Next chapters.** [Fleet, solar map and occupied Earth design](09_FLEET_DESIGN.md). Occupied Earth is built. The space chapters are design only.

## Faults found in the Phase 5 build and fixed

| Fault | Result |
| --- | --- |
| Allied divisions never moved in President mode | Allied armies now fight |
| The enemy never adapted, and picked targets one host at a time | Warbands with plans and learning stages |
| US industry counted seven states | 23 states |
| Each battle forecast replayed the exact future | Odds are sampled with dice the real battle will not use |
| Every campaign used the same random seed | New seed per campaign, shown in Settings |
| Occupied ground with no enemy left stayed occupied for good | It rejoins Earth ring by ring once no host or Spire is within 700 km |
| A new save format silently ignored old saves | Old saves are upgraded |

## Balance

Simulated with the staff and assistant running everything. Few seeds, so treat these as a direction, not a win rate.

| Campaign | Seeds | Result |
| --- | --- | --- |
| Nobody gives orders | 11, 12 in each mode | Four defeats, days 292 to 630 |
| Unified Earth, staff-run | 11, 12 | Victory on day 521, one war unresolved at day 700. A near-final build won seeds 11, 12 and 13 on days 470 to 513 |
| US President, staff-run | 11, 12, 13, 14 | Victories on days 571 and 507, defeat on day 474, unresolved at day 700 with 77 hosts left |

A typical staff-run war loses 7 to 15% of the land by about day 330, then recovers it.

## Limits

- **Speed.** Hourly ticks average 3 to 10 ms in long wars against a budget of 4, with 95% under 9 to 45 ms. The worst single ticks took 110 to 290 ms against a budget of 12. At top speed this can show as a short stutter. Moving the simulation to a worker is the next step.
- 1,000 divisions, the late game on slow hardware, and a full war played by hand have not been tested.
- Never Surrender allows one exile. Coalition members do not leave or negotiate individually.
- Sounds are synthesized placeholders. There is no new art for lords, advisers or fleets.
- Displaced people and debt are not tracked. The fleet chapter needs both.
- The Atlantic rehearsal still has its province ids written into `src/ops/war.ts`.

## Checks

All 211 tests in 23 files pass. 72 of them cover this game. The rest protect the retired engine. Type checking and the production build pass. With Vite on port 5173, these run in Chrome: `npm run browser`, and `command.mjs`, `combat.mjs`, `plans.mjs`, `strategic.mjs` and `occupied.mjs` under `design/maps/world`. The new rules tests are in `tests/nation.test.ts` and `tests/occupation.test.ts`.

# Phase 5 · Industry, recruitment and logistics

Start Vite with `npm run dev` and open [Starforge](http://localhost:5173/). Unified Earth and US President now run the province campaign. Atlantic remains a standalone rehearsal. Saves use `starforge.ops.5.<mode>` with a separate Atlantic suffix. Old browser slots are untouched and incompatible. The previous stack engine and flight regression helper are test fixtures under `tests/reference`. The built game has no stack command path. The [delivery roadmap](08_DELIVERY_ROADMAP.md) contains the complete specification register, review of prior phases and the backlog through Chapter 2 design.

## How to play

- **Campaign** shows morale, casualties, the latest reports, Spires and recovered technology. Prepare for 120 days or choose early First contact. The fourth speed runs 168 hours per second and skips routine battle pauses. Landings and fleet events pause the clock.
- **Industry** queues state factories and province projects. Select a province and choose Build here. Trade civil capacity for materials and rare inputs. Try two Facilities to accelerate orbital defense. A state with a majority of objective points occupied stops contributing. States without objectives use the majority of provinces.
- **Production** manages standard and improved equipment. Use Balanced, Quantity, Quality or Off. Fixed lines get factories before automated allocation. Drag lines to prioritize materials. Efficiency starts at 20%, grows by up to two points a day and retains 75% on a generation switch or 25% across families, with a 20% floor.
- **Recruit** raises divisions, sets standing counts per template and army, or trains a strategic reserve. Full personnel and at least half of every required family begin training. Infantry takes 60 days and armor 120. Early deployment starts Green. A reserve can be assigned to an attacking army for local muster at an eligible friendly port or depot. Existing field divisions cannot cross an ocean this way.
- **Edit** opens the template grid, XP cost, equipment permissions, live deltas, terrain and combat trials. Trials run the battle resolver for up to 72 hours. Supplied field formations retain their previous version while awaiting a refit. Refits draw the difference from stock, one eligible division per design per day.
- **Logistics** compares daily production, field and training requirements, issues, losses and stock. Set national replacement, upgrade and garrison rates or jump to a shortage. Use the supply overlay after contact.
- After contact, ten major assaults arrive at 21-day intervals. Charge 210 points to shoot down each fleet after waves 3, 7 and 10. Clear surviving hosts and Spires before the final shot. The game records crash locations and salvage. Loss of command, morale or all six mega cities can end the war. The provisional Never Surrender option permits exile while field forces remain.

## Verification and open work

- 178 tests in 21 files passed, including seven new industry and campaign tests. This total includes regression tests for the retired game. Type checking and production build passed. With Vite running, `npm run browser` passed at 1366 × 768 (Unified) and 2560 × 1440 (President). The command, combat and plans scripts below passed again. An earlier browser pass found a missing zoom element and an unavailable US capital construction site. Both were corrected. An Atlantic run timed out during editing and passed on a clean rerun.
- Run `node design/maps/world/campaign.mjs --idle` for the unattended baseline and `node design/maps/world/campaign.mjs --mobilize` for a seeded army-order simulation. Unified Earth seed 75319 lost on day 289 unattended. Mobilizing, pre-training reserves and issuing 18 army offensives won on day 414 with no surviving hosts, all three wrecks and 2,162,744 Earth personnel losses. These are personnel losses including surrender, not a confirmed fatality count. Repeated wins produced identical 489,751-byte states with SHA-256 `2bf51440699ef3192915f843c75f8788aa8828691408d242be4521a2ae2bff99`. This is a scripted rules test, not evidence of a general win rate or a human playthrough.
- An earlier strategy exhausted 730 days with one Spire. Changing armies by distance alone also stranded troops across water. A landmass check now avoids repeated impossible searches. Supply, reserve placement and a reachable local hub still matter. Heavy late-game simulations need a performance pass.
- State allocations, manpower, refits and modernization are approximate. Construction supports loss of state output but lacks partial damage and repair. Some projects are investments for later mission systems. Air, naval, missile and nuclear operations, the previous full treasury, coalition, resistance, Ministry and newspaper mechanics are absent from the live campaign pending their province implementations. The new progress screen uses simplified automatic reports, morale and exile. Consult [Phase 5 follow-up](08_DELIVERY_ROADMAP.md#phase-5-follow-up-backlog) before expanding these systems.

# Phase 4 · Fronts and plans

On **theater-command**, open [Atlantic · Plans](http://localhost:5173/?map=provinces&command=unified&scenario=atlantic). This rehearsal has its own autosave in `starforge.ops.3.unified.atlantic`. The regular Unified Earth and US President previews also have the orders toolbar. The campaign remains separate.

1. Army 1 starts on Delay from Brest to Bordeaux. **Orders** shows its withdrawal chain and the Loire and Seine construction priorities. The landing pauses the clock on day 11. The initial plan allows six hours after landing before falling back, or earlier if two sectors fall or cohesion drops below 40%. A quarter of the army covers the withdrawal for 12 hours. Bridges are checked for friendly traffic before demolition.
2. Select Army 2, press **O** and click occupied Nantes. Press **M** and drag from Tours to Nantes for a main effort. Use a subset of divisions to pick the spearhead yourself. Otherwise staff selects Assault and Mobile. Leave the army on Hold back while it prepares. Use **Orders** to see stocks, cohesion, preparation, tempo and the staff log.
3. Run at 24× to about day 26, then press **Enter** to execute. The staff handles staging, attack and consolidation. In the tested run Nantes fell back into Earth hands by hour 740. Holding forward and withdrawing without a counterattack both left the Spire intact at the same hour. The successful operation cost more Earth personnel.

## Drawing orders

Select an army tile. Shift adds armies for joint sectors. **F** takes a coast or enemy contact, **L** draws a defensive line and Alt bypasses snapping. **E** edits the selected line. **P** paints a posture. **W** lets you pick lines in order, then choose **Link**. Configure triggers separately on each line. **I** adds an intermediate objective. **G** assigns states and **R** marks a rally point. Escape or right-click cancels drawing. Undo is available for the latest paused edit. Manual movement and pins take priority. With lines present, counters group by province until 26× zoom.

## Checks and limits

The 171 tests across 20 files include nine planning tests in `tests/plans.test.ts`. Run the Chrome checks with Vite on port 5173 using `node design/maps/world/command.mjs`, `node design/maps/world/combat.mjs` and `node design/maps/world/plans.mjs`. Type checking and the production build passed with the existing large campaign chunk warning.

The Atlantic rehearsal presets the initial dispositions. The test for two axes cutting supply at Tours is a separate engagement. Readiness uses a local 72-hour exchange forecast, not a campaign-wide first-week projection. Snapping ranks borders per province. Staff supply limits and rotations are heuristics. Air support, amphibious orders, resistance, civilian and industry evacuation, economy integration and the full Elven campaign staff remain for subsequent work. Full-scale performance and campaign balance have not been certified.

# Phase 3 · Combat and supply

On `theater-command`, open [Unified Earth](http://localhost:5173/?map=provinces&command=unified) or [US President](http://localhost:5173/?map=provinces&command=president). Choose **First contact** to start the scenario while paused. The default garrisons face an attack across the Somme at Reims or the Passaic at New York. A redeployment can change the opening crossing. Each mode autosaves in `starforge.ops.3.<mode>`. Phase 2 and original campaign saves remain separate.

- Select a battle marker or **Battles** to review commanders, strength, cohesion, frontage, reserves, tactics, modifiers and the hourly log. Choose a posture, commit reserves, or call off an Earth attack. **Replay forecast** simulates a copy for up to 72 hours, including the other battles. The loss estimate covers Earth worldwide. New orders can change the result. Space runs the clock and battle conclusions pause it.
- Use **Supply** or S after contact. Close the battle panel to inspect a province's supply, demand, stock and connection. Supply updates every six hours. The network uses friendly rail bottlenecks, ports, terrain, roads, river crossings, Spires and fading landing sites. The scenario assumes friendly sea access at unblocked Earth ports. Opening garrisons avoid islands without a connected supply source.
- `src/ops/war.ts` advances both deployment and combat via `warHour`. `src/ops/battle.ts` handles contact, simultaneous fire, reserves, rout and overrun. `src/ops/supply.ts` tracks shortages, supply, fuel consumption and personnel losses. Tuning is provisional. Strength lost counts as personnel losses, including surrenders, not confirmed deaths.
- This is a local six-host encounter with objective-seeking AI. Contact is manual. Full campaign waves, automated fronts, logistics construction, fuel production, air and naval support, weather, doctrine, and the campaign morale and newspaper integration are outside this preview. Fuel is a finite scenario reserve. The forecast uses current visible scenario data with no intelligence layer yet.

## Verification

All 162 tests in 19 files passed. Type checking and production build passed with the existing Vite warning for the campaign bundle over 500 kB. The 13 combat scenarios include a player-ordered river crossing, reserve replacement and cancellation, armor, interruption, retreat, overrun, supply bands, encirclement, capture and replay. Run `node design/maps/world/combat.mjs` and `node design/maps/world/command.mjs` with Chrome and Vite on port 5173. Both passed at 1366 × 768. The combat check selects Hold, advances an hour, inspects supply, reloads, forecasts and plays through resolution. The Somme defense held at hour 16 and the Passaic attackers won at hour 17. Both matched the replay including subsequent personnel losses. The original campaign remains on its state map.

## Phase 2 · Divisions and command

On `theater-command`, start Vite and choose **Theater Command** on the title screen. [Unified Earth](http://localhost:5173/?map=provinces&command=unified) controls 264 divisions in 12 armies. [US President](http://localhost:5173/?map=provinces&command=president) controls 76 of 300 in 16 armies worldwide. The original campaign and standalone province map remain available. Each preview has a separate local autosave and opens paused. **New game** resets only the current preview after confirmation.

## Try it

1. In Unified Earth choose West, then Army 1. Select division 9 from the roster and press Locate. Shift adds to a selection. Double-click a counter or roster entry to center on it.
2. Right-click Dijon or drag the Paris counter there. Choose Tactical or Rail before ordering. The order banner gives the latest arrival. A solid arrow shows a march and a dashed arrow shows rail. Space starts or pauses time. Step one hour or choose 1×, 6× or 24×.
3. Hold cancels movement and pins at the current province. Stop / release returns to idle. Select divisions and use Assign or + Army (N). Drag army tiles between group tabs or onto other tiles to reorder.
4. The world view groups by army. Theater zoom groups by province and close zoom fans out individual divisions. Leader lines point back to the province center. The green bar is cohesion and the gold bar is strength.

## Data and handoff

- `design/maps/world/roster.mjs` snapshots land formations from both legacy openings. Run with Node from the root to refresh `src/data/ops/opening.json`. The Earth adapter expands the 99 and 167 legacy land seeds by sector to meet the new scale. Vehicle formations use mechanized templates, special forces use airborne, and supply or local defense formations use home guard. Air and naval forces are outside the roster.
- `src/data/ops/formations.ts` defines 12 equipment families, 14 battalions, ten companies, seven starting templates and 18 officers. The new costs, stats and skills are provisional tuning. `src/ops/divisions.ts` computes stat sheets and owns the serializable force state. Army membership uses division IDs and group membership uses army IDs. The graph is passed in separately.
- `order` validates a whole selection before replacing orders. `advance` resolves one hour. Each move stores remaining province IDs, absolute arrival hours and the start of the current leg. Reordering starts at the last reached province. Rail uses connected friendly track at 36, 48 or 60 km/h by level, with 25 cohesion lost on arrival. No naval supremacy is assumed. The preview starts with all land friendly.
- Phase 3 still needs actual combat, ownership changes, supply and casualties. Strength and supply begin full. Commanders have ratings and traits but combat bonuses, abilities, promotions and autonomous staff are pending. Template editing, recruitment, replacements and strategic transport pools remain later work. No old campaign save conversion.

## Checks

149 tests passed across 18 files. Type check and production build passed with Vite's existing campaign chunk warning. With Vite on 5173, `node design/maps/world/command.mjs` passed both launches, right-click movement across reload, rail drag, arrival cohesion, hold, release, creating an army, reassignment and allied restrictions. Paris to Dijon took 41 tactical hours or six rail hours. `bench.mjs` also passed the standalone atlas checks and return to the legacy campaign. A separate Chrome 159 keyboard pan in Unified Earth at 1366 × 768 measured 60.0 fps at world zoom and 58.5 fps close with Army 1 selected. No late-war performance claim.

## Phase 1 · Province map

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
