# Chapter 2 · Fleets and the solar map

**Status: occupied Earth (section 9) and the outcome record (section 2) are built. Everything in space is design only.** It follows [the direction in the overview](00_OVERVIEW.md) (section 6) and the story in [After Earth](../AFTER_EARTH.md). The aim is one command style from the first trench to the last fleet action: draw a line, build templates, prepare, commit.

## 1. What the player does

1. Rebuild Earth from the state the war left it in, using the drive recovered from the Command fleet.
2. Launch squadrons, claim orbital zones and supply them.
3. Hold picket lines across the lanes, give ground when they break, regroup at a shipyard and counterattack.
4. Take a planet by winning its orbit, suppressing its defenses and landing the same divisions that defended Earth.

A new player should be able to win the first system with default squadron templates and three orders: picket, reserve, offensive.

## 2. Outcome record

Written once when Chapter 1 ends and never edited afterwards. Chapter 2 reads this record, not the war save, so the first chapter can keep changing.

| Field | Source today | Use |
| --- | --- | --- |
| `result`, `day`, `mode`, `seed`, `difficulty` | campaign, nation | Opening authority and briefing |
| `morale`, `unity`, `inflation`, `dollars`, `exile` | campaign, nation | Government stability and first budget |
| `agendas`, `research`, `doctrine`, `laws` | nation | Starting technology. Land doctrine carries to landings |
| `losses`, `civilians` | war, nation | Population, manpower, memorial events |
| `cities` held or lost, `contaminated` provinces | hostile list, air and sea state | Rebuilding cost and displaced people |
| `sites` per state | industry | Shipyard and heavy-lift capacity |
| `wrecks` with provinces | campaign | Salvage sites. Losing one closes a hull family until recovered |
| `veterans` | divisions with the most experience | Named landing brigades |

Not tracked in Chapter 1 yet and needed first: displaced people, debt, coalition promises and which nation holds each wreck.

## 3. The map

The rules engine already treats Earth as a graph passed in from outside. The solar map is a second graph with the same shape.

| Engine term | Solar map |
| --- | --- |
| Province | Orbital zone, lane segment, belt sector, or a surface province on a small body |
| State | Planet, moon or station cluster |
| Region | Inner system, belt, each giant's moons |
| Border type | Open, gravity well, debris, jump point |
| Terrain | Open space, debris, radiation belt, ring, atmosphere edge |
| Objective value | Shipyards, fuel, population, observatories |

**Orbits move.** Zones around one body never change neighbors. Lanes between bodies open and close on a published calendar, so travel time is known months ahead and a siege has a deadline. This is the one rule Earth does not have, and it needs its own prototype.

First map: about 220 zones. Earth and Moon 40, Mars and its moons 30, belt 60, Jupiter's moons 50, transit lanes 40.

## 4. Squadrons, fleets and admirals

| Land | Space |
| --- | --- |
| Battalion | Hull |
| Division template, 25 line slots | Squadron template, 12 hull slots in screen, line and core columns |
| Support company | Module: sensors, repair, electronic warfare, magazine, marine bay |
| Army of 24 under a general | Fleet of 12 under an admiral |
| Cohesion | Formation |
| Strength | Hull integrity |
| Entrenchment | Posted time on a picket |
| Supply | Fuel and munitions |

Hull families: picket, frigate, destroyer, cruiser, battleship, carrier, transport, tender. Each has a clear job.

- Screens stop missiles and strike craft. Without them, the line takes the full weight.
- The line trades fire. Heavy hulls hit harder and leave gravity wells slowly.
- The core launches strike craft, carries troops and repairs. It is lost fast once exposed.

Starting templates: Patrol, Strike, Battle line, Carrier group, Landing group. Production, training, standing orders, refits and equipment generations work exactly as on Earth.

## 5. Battle

A battle belongs to a zone and runs hourly on the existing rules for width, reserves, tactics and withdrawal, with three phases.

1. **Contact.** Sensors decide who shoots first and who may decline.
2. **Exchange.** Width comes from the zone. Open space 100, debris 50, inside a well 70. Reserves join as squadrons break formation.
3. **Pursuit.** A withdrawing fleet leaves by a friendly border or is overrun. Fast screens can cover it, as rear guards do on land.

Ships are shown in the 3D view when the player opens the battle. The view reports what the rules decided. It never decides anything.

## 6. Lines, fallbacks and supply

- **Picket line.** Drawn across lane borders. Snaps to gravity wells the way land lines snap to rivers.
- **Fallback chain, delay, reserve, main effort, tempo.** Same tools, keys and triggers as [Fronts and plans](03_FRONTS_AND_PLANS.md).
- **Supply.** Shipyard to depot to fleet along controlled lanes. Tenders extend reach by one zone. A fleet cut off keeps fighting on its magazines, then loses formation.
- **Elven anchorage.** The Spire of space. It supplies, repairs and raises fleets until taken or destroyed.

## 7. Planetary assault

1. Win the orbit: control every zone touching the target.
2. Suppress: choose defenses, supply or cities. Hitting cities is fast and costs unity at home and trust with neutrals.
3. Land: transports carry the player's divisions onto surface provinces. From here it is the ground game, on a map of 20 to 60 provinces per world.
4. Hold: orbital control works like air superiority. Losing the orbit cuts the landing force's supply.

## 8. Enemies

The Elven bring what they learned on Earth. The final learning stage and most used style from the outcome record decide the first admirals. After a loss on Earth they garrison, and the [occupied Earth campaign](#9-occupied-earth) comes first. After a victory they are divided, and one house will negotiate. A second power appears at the first jump point. It is unnamed here because the story has not settled it.

## 9. Occupied Earth

**Decided by Colt on 2026-12-22: losing Chapter 1 opens this campaign.** It is a resistance war on the same Earth map, with the same divisions, fronts and staff. **Built on 2026-12-22.** Current numbers live in `src/data/ops/occupation.ts`, and [Progress](PROGRESS.md) lists what differs from this plan.

### How it opens

The defeat screen offers **Continue under occupation** beside starting again. The way the war was lost sets the opening.

| Chapter 1 ending | Who leads | Opening position |
| --- | --- | --- |
| Morale collapsed | A civilian administration under Elven supervision | Most people and industry survive. Trust is low and every action is watched |
| All mega cities lost | A convoy of coastal governments | A few free ports and ships. Displaced people need homes |
| No field army left | Local cells with no shared command | Hidden equipment and veterans, scattered. Contact between regions must be rebuilt |

Time moves forward 90 days. The Elven take the rest of Earth, except a few free ports when the cities fell. They garrison mega cities, ports and Spires, and leave thin patrols elsewhere. Surviving divisions become cadres that keep their names and experience.

### What the player manages

| Measure | Rises with | Falls with | Effect |
| --- | --- | --- | --- |
| **Network**, per state | Cells, radio, successful raids | Sweeps, arrests | Sight, recruits and hidden production |
| **Attention**, per state | Raids, large gatherings, captured cells | Time, quiet work, decoys | Brings garrisons, then sweeps |
| **Anchor**, whole Earth | Time | Raids, fallen Spires | The war is lost when it closes |
| **Trust**, whole Earth | Keeping people fed, honest news, rescues | Reprisals after raids, broken promises | Replaces morale. Caps recruitment |

The central choice is when to stay quiet and when to strike. Fighting everywhere early draws sweeps that destroy the network.

### Three stages

1. **Survive.** Build networks in three states, hide industry and keep people fed. Orders are cells, smuggling and decoys.
2. **Organize.** Raids take depots and break supply to Spires. Cadres refill into light divisions using existing templates. Linked states can prepare a rising together.
3. **Rise.** Choose a day and the states that rise. Hidden divisions take the field, fronts return and the war is fought with every Chapter 1 tool until the drive is recovered.

### Endings

- **Liberation.** Free three mega cities, destroy every Spire and take the drive. Chapter 2 opens with an armed, poor and united Earth.
- **Escape.** Take one launch site and the drive while Earth stays occupied. Chapter 2 opens from the Moon with few ships, and freeing Earth becomes its first campaign.
- **Silence.** Trust reaches zero or every network is lost. The campaign ends here.

A strong player should finish in three to five hours.

### Rules that changed

- **Risings.** Today, abandoned ground rejoins Earth on its own every three days. Under occupation this must depend on the player's network, or Earth frees itself.
- **Defeat.** Today it ends the clock and saves only a general message. The cause must be recorded, along with surviving divisions.
- **The drive.** Today it comes only from shooting down the Command fleet. Here it sits at a guarded site found through intelligence.
- **Enemy behavior.** The Elven attack to gain ground. Garrison, patrol and sweep orders are new.

### Keeping the cost down

Reuse the map, combat, supply, fog, research, government screens and Dispatch. New work is the three measures, cell orders, garrison behavior, one screen and the opening. Stage 3 adds almost no new rules.

## 10. Build order and exit checks

| Step | Proves | Exit check |
| --- | --- | --- |
| A · Outcome record | Chapters connect | Every ending on ten seeds writes a valid record |
| B · Paper map | The calendar is fun, not a chore | A printed inner system played by hand for twenty turns |
| O1 · Losing hands over | Defeat is a beginning | All three endings open a valid occupied Earth, and survive a reload |
| O2 · Quiet war | Waiting and striking are both real choices | Always hiding and always raiding each lose. A mixed plan reaches stage 3 on most of ten seeds |
| O3 · The rising | The old tools carry the finish | One campaign played from defeat to liberation, and one to escape |
| C · Engine on a second graph | Earth is not baked in | Existing land tests pass on a 30-zone test map |
| D · One battle | Squadrons feel different from divisions | Five templates, no template wins more than 65% across fair matchups |
| E · Earth and Moon | The loop holds | A player loses the Moon, regroups and retakes it |
| F · Landing on Mars | Space joins ground | One campaign from launch to surface victory |

O1 to O3 need only step A and the Earth map, so they can be built and played before any space work. **Recommended order: A, O1, O2, O3, then B to F.**

**Known obstacle for step C.** Supply, sea travel and air regions still assume ports, rail and Earth's sea regions. Atlantic scenario ids are also written into `src/ops/war.ts`. Both must move into scenario data first.

## 11. Decisions for Colt

**Decided**

- Losing Chapter 1 leads to an occupied Earth campaign (2026-12-22). See section 9.

**Open**

1. Do lanes open and close on a calendar, or stay fixed? The calendar is recommended.
2. Are ships lost for good, or can wrecks be salvaged by whoever holds the zone? Salvage is recommended, because it rewards holding ground.
