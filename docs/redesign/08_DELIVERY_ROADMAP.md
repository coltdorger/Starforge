# Theater Command delivery roadmap

**Current milestone · Phases 6–9 and occupied Earth built, space chapter designed.** The phase sections below are the original plan. [Progress](PROGRESS.md) records what was delivered, what was simplified and what is still open.
Use [Progress](PROGRESS.md) for the build record and [Build plan](07_BUILD_PLAN.md) for the original acceptance criteria. This document links the specifications, records deviations, and orders the next work. Future items below are commitments to test or design, not claims about shipped features.

## Specification register

| Source | Decisions to preserve | Next review |
| --- | --- | --- |
| [Overview](00_OVERVIEW.md) and [Astra review](ASTRA_REVIEW.md) | Earth and President modes, armies as the normal control level, manual intervention and pins, readable map at 1366 × 768 | Run a first campaign without individual orders |
| [Map](01_MAP.md) and [world generator](../../design/maps/world/build.py) | 2,400 land and 350 sea provinces, named river borders, cities, straits, terrain, ports, ID picking and seam wrapping | Revalidate after every map change including mesh-to-border IDs |
| [Forces](02_FORCES.md) and [formation data](../../src/data/ops/formations.ts) | 25 line slots, five supports, equipment generations, role and service priority, training, experience, standing orders, 24 divisions per commander before penalties | Verify every redesign against a fielded version and a queued version |
| [Fronts](03_FRONTS_AND_PLANS.md) and [Atlantic](../../src/data/ops/atlantic.ts) | Front, defense, fallback, posture paint, main effort, regroup, reserve, garrison, manual priority and staff explanations | Re-run the Loire withdrawal and the Tours encirclement separately |
| [Combat and supply](04_COMBAT_AND_SUPPLY.md) | Width, reserves, cohesion, piercing, rivers, attrition, isolation, terrain, forecast, depots, fuel | Replay across midnight with deliveries and replacements |
| [Strategy](05_STRATEGY.md) | Government, economic choices, three long-term trees, laws, coalition, regional air and sea, Elven learning, victory | Phases 6–8 |
| [Interface](06_UI_SPEC.md) and [visual direction](../../design/ui/redesign/) | Counter shapes, order vocabulary, palette, keyboard access, screen and mockup inventory | Recheck both small and large layouts at each release |
| [Build plan](07_BUILD_PLAN.md) | Pure seeded simulation, versioned JSON, phase gates, budgets and balance targets | Publish reproducible results by seed and mode |
| [Original design](../DESIGN.md), [interface](../UI_SPEC.md), [art and animation](../ASSET_SPEC.md) | Prior game behavior, terminology, models and recognizable Starforge visual language | Port the useful behavior to province rules. Retire old instructions in Phase 9 |
| [Balance](../BALANCE.md), [command tuning](../COMMAND_BALANCE.md), [campaign QA](../CHAPTER_ONE_QA.md), [recorded campaigns](../chapter-one-campaigns.csv) | Historical comparisons and earlier failure modes | Keep these numbers separate from province simulations |
| [After Earth](../AFTER_EARTH.md) | Reconstruction, the transmission, coalition outcomes, second Earth, exploration | Define a versioned end-of-war handoff before Chapter 2 |

## Review of delivered phases

| Phase | Evidence and concern | Improvement and acceptance check |
| --- | --- | --- |
| 0 · Direction | Counters and order sheets established a restrained palette. Static mockups cannot demonstrate dense overlap. | Capture every major screen at 1366 × 768 and 2560 × 1440. Check long names, keyboard focus, monochrome faction silhouettes and selected-order visibility. |
| 1 · Map | Regional proof has more detail than the world atlas. Phase 4 needed an extra segment index to place ink correctly. | Add a generator check for every segment ID and raster pick. Benchmark seams, coasts and polar regions at all three zoom levels. Keep arrow-key pan, wheel zoom and jump search. |
| 2 · Command | Individual counters swamped France during rehearsal. Grouping at theater zoom restores order visibility. | Keep commander portraits legible, crop consistently and replace visibly weak portraits. Add a selected-army coverage preview. Show command overload before committing recruits. Keep drag and right-click as direct overrides. |
| 3 · Combat | The Somme and Passaic replays cover short engagements. Production can now change longer battles. | Compare 72-hour forecasts with actual ticks across a supply and reinforcement day. Attribute damage, retreat and surrender by side. Add a visible depot route trace. |
| 4 · Planning | Nantes was liberated after the retreat. Forward defense and passive withdrawal left the Spire intact. Casualties were higher in the successful operation. A later global run stranded an army on another continent. | Preserve the route warning, landmass filter and local recruitment. Improve connected river snapping, defensive frontage, gap rotation, flank guards, first-week forecasts and pocket labels. Compare territory, time and casualties together. |
| 5 · Economy | Factory queues, refits, logistics and a full campaign now share one state. A standing order and pre-trained reserves enabled a repeatable win. | Complete the follow-up list below before expanding the AI. One winning seed gives no win-rate estimate. |

## Phase 5 follow-up backlog

1. **Accounting.** Separate personnel, equipment by generation and serviceable vehicles per division. The current simulation uses strength and a modernization share. Track damaged and captured gear, hospital returns, training cancellations, conversion refunds and workshop waste. Verify conservation in a 200-day replay with edits, casualties and reloads.
2. **Local logistics.** Show which depot a recruit will use. Keep strategic reserve assignments available in batches. Limit hub throughput, require a legal reinforcement corridor, and compare local recruitment with transport of existing units. Split the 50–74% supply band into personnel-only deliveries and resume equipment above 75%. Test bombardment, loss and recapture of factories, rail damage, repair and overflow.
3. **Industry.** Replace initial state weights with population, factory and resource tables. Occupation currently removes output. Add partial damage, evacuation and repair. Make the bottleneck action inspect the entire capital-to-front path. Charge imports against partner and route capacity. Reserve civil work for automatic fieldworks and apply engineer contributions alongside construction.
4. **Readability.** Add a shortage drill-down by template, compare dates for delivery with and without a line switch, preview a new template against current equipment and estimate how many days the conversion takes. Distinguish projected production from yesterday's actual issues. Test a long queue and wrapped names at compact size.
5. **Migration.** The earlier state-map code lives under [tests/reference](../../tests/reference/) for comparisons only. Port each accepted behavior into independent operations tests before retiring its fixture. Old saves remain untouched. Provide export and a clear incompatibility notice. Never drop a province save silently during a schema change.

## Phase 6 · National strategy and recovery

Work in this order against [05 $$1–6, 11–13](05_STRATEGY.md) and [06 $$3–4, 10–12](06_UI_SPEC.md).

1. Establish one daily ledger. Restore dollars, treasury income, printing, inflation, upkeep, mandate, unity, command points, advisers and coalition transfers. Show the purchasing-power cost before printing. Test a cash shortage alongside surplus materials. Retain inflation and debt for reconstruction.
2. Implement Government and Decisions. Add conscription, economy and service laws with explicit eligibility, prices and cooldowns. Link population to manpower, economy law to consumer demand and emergency choices to evacuation, casualties and morale. Restore Presidency, coalition permissions, Ministry actions, resistance and Never Surrender requirements, variants, costs and exile succession.
3. Build a validated agenda graph per mode. Target about 80 nodes across Command, Industry, Society, Science, Intelligence and Strategy. One active agenda, 35/70/105 days, all/any dependencies, irreversible exclusions and event reveals. Make Hold Everything, Fortress Lines and Deep Battle alter actual orders and outcomes. Validate cycles, unreachable nodes and mutually exclusive prerequisites.
4. Implement three starting research slots growing to six, year penalties, campuses and salvage prerequisites. Gate improved and recovered generations. Build separate land, air and naval doctrine mastery tracks. Spend relevant experience on doctrine or templates and explain the trade.
5. Restore automatic publication in the Earth Dispatch. Group routine events without interrupting the clock. Reserve modal decisions for consequential choices. Show military personnel lost, confirmed deaths, civilians killed, wounded, prisoners and evacuated people separately. Verify forecasts never increment real counters.

**Exit.** Run paired campaigns on identical seeds differing only in Strategy path, publish manpower, output, preparedness and results, and demonstrate that legal alternative strategies differ. Test both national permissions and human-readable locked-node reasons.

## Phase 7 · Regional air, naval operations and strategic weapons

- Build wing and task-force templates, regional missions, basing, repair, fuel, sortie cycles, superiority and interdiction. Make transport capability a researched automatic transition with finite capacity. Test blocked embarkation, port loss, convoy protection, airfield damage, supremacy and airborne drops. Include supply overlays and landing planning tools.
- Keep the earlier aviation work as visual and interaction requirements. Draw kilometer-based great-circle coverage, use the shortest selected range, sample the true boundary at poles and seams, and show distance and limit on refusal. Preserve visual interpolation, climb, bank, descent, shadows, fighter exhaust, helicopter rotor speed and nose pitch, and wyvern wingbeats. Use idle, move, attack and destroyed clips. Regional missions replace per-plane micromanagement.
- Keep missiles outside the aircraft category. Replenish cruise batteries, enforce destroyer launch cooldowns, and expend nuclear stores permanently. Preview target, interception, fallout, civilian exposure, morale and escalation. Resolve Elven retaliation with the same province and reporting rules. Keep authorization explicit and separate from economy automation.
- Connect airfield, radar, anti-air and shipyard investments to missions. Give both sides the same reach rules. Test reloading during flight, range across the Pacific and the loss of a return base.

**Exit.** Demonstrate different ground outcomes under air superiority and interdiction, naval denial of a landing, and a legal resupply route. Verify all weapons, fallout and strike permissions in both modes.

## Phase 8 · Campaign and command autonomy

1. Give the Elven and allied staffs objectives, front ownership, operational personalities, supply limits, Spire priorities, escalation stages and learning. Hide unseen strength behind timestamped estimates. Ensure AI and player forecasts use the same intelligence.
2. Make automatic command optional. Advisory proposes plans, Standard executes assigned plans, Full fills gaps and manages reserves. Keep pin, veto, retreat and stop controls. Ask the player about major doctrine, city evacuation, economic and escalation choices. Expose explanations and permission boundaries.
3. Test Balanced, Quantity and Quality production independently of command autonomy. Reserve a forgiving assisted setting for the earlier goal of roughly nine wins in ten. Use standard difficulty for the build-plan targets. A forgiving mode must still respect supply and authorization.
4. Run at least 30 seeds per script and mode. Hold-forward wins under 20%, prepared withdrawal and counterattack 50–70%, each matched Strategy at least 40% and mismatched under 30%. Aim for 300–700 campaign days, 15–35% land lost at the low point, three states of retreat and recovery and advances two to five provinces beyond supply. Record casualties, mega cities, assault size, peak simultaneous battles, player orders and staff shuffling.

**Exit.** Publish seeds, scripts, histograms and outliers. Complete a human campaign. Test a major battle without manual division orders. Show three fleet crashes, persistent wreck sites and salvage before enabling the next chapter.

## Phase 9 · Finish and acceptance

- Walk a new player through drawing a front, fortifying a fallback, raising ten divisions, fixing one shortage and executing a prepared attack. Follow the mockup list in [06 $14](06_UI_SPEC.md). Include accessibility settings, readable fonts, reduced motion, configurable pauses, alerts, hotkeys, sound hooks, full Dispatch, and missing-image fallbacks.
- Measure 1,000 divisions. Budget under 4 ms average and 12 ms worst per hourly tick, 20 ms per supply update, 3 ms per army plan, 60 fps at world zoom, under 1.5 MB per save and four seconds to load. Check rules data under 2 MB and polygon data under 8 MB. Move simulation to a worker if sustained high speed blocks input.
- Rewrite the top-level design, UI, asset, testing and roadmap documents from the tested game. Replace historical browser scripts and archive obsolete references. Verify clean checkout, seeded replay, save export, upgrade and recovery.

## Phase 10 · Design only

Define the Chapter 1 outcome record before implementing another map. Carry through survivors, civilian deaths, displaced populations, inflation, debt, coalition unity, promises, industry damage, contaminated land, salvage and fleet wreck coordinates. Specify water and housing recovery, heavy-lift allocation and orbital charter decisions. Prototype the solar map contract on paper using orbital provinces, fleet templates and planetary landings. Keep the transmission and custody consequences in [After Earth](../AFTER_EARTH.md) consistent across outcomes.

## Release practice

For each change record the source section, player-visible behavior, deterministic test, browser path, save impact, performance delta and unresolved risks in [Progress](PROGRESS.md). Run `npm test`, `npm run typecheck`, `npm run build` and the browser checks. Keep map data outside the simulation, inject the map, and serialize only plain campaign state. Avoid changing earlier acceptance thresholds to hide a failed check.
