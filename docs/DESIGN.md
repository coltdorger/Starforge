> **Version note** · This document predates the province campaign. See the [specification register and migration review](redesign/08_DELIVERY_ROADMAP.md) for active requirements and [Progress](redesign/PROGRESS.md) for implemented features.

# Starforge design: Chapter 1 slice

This is the approved design outline for the first playable build, updated with what was built.
Exact numbers live in the data files under `src/data/` and can be tuned there.

## Setting

The galaxy is not yet named (placeholder: GALAXY_NAME). The player starts on modern-era Earth.
The first enemy is the Elven.

### The Elven

The Elven are ahead of Earth technologically: unit for unit they win, and Earth forces need
about 2 to 1 or 3 to 1 on open ground depending on unit class. But they have never fought a
modern combined army. They arrive with only infantry and vehicles and no doctrine for artillery,
air power, or naval fire. The longer the war lasts, the more they learn:

| Stage | Days since landing | What changes |
|---|---|---|
| 0 Unprepared | 0 to 9 | Warriors, Skimmers and Walkers only. They cannot hit aircraft at all |
| 1 Learning | 10 to 24 | Siege Casters (artillery) appear |
| 2 Adapting | 25 to 44 | Wyverns (aircraft) appear, and ground units gain anti-air fire |
| 3 Adapted | 45 and later | Larger landings and +15% damage |

Destroying Spires cuts off their local reinforcements and cancels weekly drops
outside the 72-hour commitment window. The three fleets in orbit can still
navigate independently.

## Flow and time

- Real time with pause and 1x, 2x, 5x, 10x. At 1x, one in-game hour passes per second.
- Preparation: 120 in-game days before the first landings.
- First contact brings four landings in Unified Earth or twelve in US President.
- Major assaults follow every 21 days on three fronts. The fifth and tenth bring
  larger forces. The tenth attacks five fronts after 210 days of war. Talks can
  delay the schedule. Between assaults, surviving Spires guide smaller weekly drops.
- Reclaim every territory, eliminate all Elven forces and Spires, and resolve
  pending landings and asteroids. Victory comes when Earth shoots down the last fleet.
- Lose: all six mega cities are Elven-held, or morale falls to zero and the governments
  capitulate. Never Surrender changes both defeat rules as described below.

### Orbital defense and recovery

Earth charges its network by one point each day of the invasion. Orbital Tracking,
Salvage Analysis and Orbital Defense each add one point per day. The first two
operational orbital batteries add one apiece. Every shot costs 210 points.
Firing is automatic once the fleet is exposed. Salvage crews recover technology
from a distinct friendly region selected for controlled reentry away from cities.

| Fleet | Earliest shot | Recovery |
|---|---|---|
| Vanguard | Assault 3 | Guidance arrays add 15 percentage points to landing defense |
| Siege fleet | Assault 7 | Shield emitters add 10 more points, still capped at 75% |
| Command fleet | Assault 10 and Earth secured | Interstellar drive saved for the space program |

With baseline charging, three shots take 630 days. If the network is still
charging after assault ten, the command fleet sends reserves every 21 days.
There is no arbitrary defeat at two years. Ground resistance can extend the war.

### Estimated human deaths

The running estimate includes all human factions. A destroyed formation counts
once, based on its personnel in `src/game/casualties.ts`. For example, infantry
represent 1,000 people, tanks 180 and a fighter squadron 12. Expended missiles,
repairable damage and cancelled contracts contribute zero. Losses remain separate
from recruitment costs and the existing morale rules.

| Civilian event | Region | City | Mega city |
|---|---:|---:|---:|
| Hour of combat dealing damage | 2 | 25 | 100 |
| Elven capture | 200 | 5,000 | 25,000 |
| Nuclear detonation | 10,000 | 500,000 | 2,500,000 |
| Asteroid | 5,000 | 250,000 | 1,250,000 |
| Intercepted asteroid fragments | 500 | 25,000 | 125,000 |

These are fictional tuning values. Sea zones and evacuated wreck sites add zero.
Older campaigns start the counter at migration because earlier deaths cannot be reconstructed.

## Map

The atlas has 199 land territories and 71 sea zones. See [command rules and measured changes](COMMAND_BALANCE.md) and [controls](UI_SPEC.md).

Stacks share a position and compatible orders. Direct selection replaces the split dialog.
Players can lock detachments, queue stops, coordinate arrivals and set a tactical stance.
Surface orders keep accumulated progress through the active link. Fleets use ocean links
between zones and actual water coordinates within them. Coastal support, local engagement,
escort and submarine contact depend on distance. Land offsets never affect combat.

Battle forecasts simulate the engagement in isolation. The live panel reports actual damage,
inbound forces, defense components and fallback orders. Digging rewards remaining stationary.
The map stores two rings of approaches to each objective. Regional output shares the original
world budget to keep opening recruitment and fortification affordable.

- Mega cities (main capture points): New York, São Paulo, London, Lagos, Delhi, Tokyo.
- Smaller cities produce resources and can build units. Regions produce raw resources only.
- A territory changes hands after an invader holds it unopposed for 6 hours.

### Terrain

| Terrain | Defense | Favors | Notes |
|---|---|---|---|
| Plains | none | Armor | Fast movement |
| Forest | +15% | Infantry | Armor and aircraft weaker |
| Mountains | +30% | Infantry | Slowest to enter. Fortify to level 4, higher than anywhere else |
| Desert | none | Armor, aircraft | Infantry weaker |
| Urban | +25% | Infantry | Armor weaker. Fortify to level 3 |
| Ocean | none | Ships | Strategic Sealift automatically embarks troops |

Each fortification level adds 10% defense. Mega cities add another 10%. The cap is 70%.

### Air operations

Save version 12 requires the expanded map and includes air orders, fuel, fallout, automatic defenses, retaliation,
battle history, Ministry decisions, meter changes, capstone costs and exile.
Versions 10 and 11 migrate on load. Legacy service-specific policies become Balanced. Earlier atlases cannot be resumed. The engine advances in hourly
ticks. A direct flight takes great-circle kilometers divided by the unit's own
speed, arriving on the first tick at or after that time. Longitudes wrap over
the Pacific. Flying over a territory never triggers combat there.

| Aircraft | Fuel and rebase range (km) | Combat radius (km) | Strikes per load |
|---|---:|---:|---:|
| Attack Helicopter | 3,800 | 1,800 | 3 |
| Fighter Jet | 10,200 | 5,000 | 2 |
| Stealth Fighter | 12,200 | 6,000 | 2 |
| Heavy Bomber | 16,200 | 8,000 | 1 |
| AWACS | 11,200 | 5,500 | 0 |
| Wyvern | 7,400 | 3,600 | 2 |
| Sun Weaver | 5,000 | 2,400 | 2 |

Each kilometer flown costs one kilometer of fuel. Combat radius is half the
remaining range after reserving 200 km, floored at zero. A selection uses its
shortest reach. Fuel is separate from Energy. Parked aircraft replenish one
sixth of capacity and ordnance per hour. A general strike or empty energy
reserve halves service speed. An aircraft may leave early with enough fuel
and, for a strike, at least one complete charge.

- A move to a friendly city, mega city or sea zone with a stationary friendly
  carrier rebases the aircraft. Home changes on arrival.
- Strategic Airlift follows Air Wings. It automatically carries ground-only orders
  directly between friendly cities within 13,200 km at 210 km/h. In transit,
  the troops cannot capture or fight. Once airborne, wait for landing to retask.
- Other moves patrol. Aircraft fight on station and spend 100 km per hour
  until the return distance plus reserve remains. Recall starts the return
  early. Losing a base destroys parked aircraft and diverts airborne aircraft
  to the nearest reachable base. Without a reachable base the flight is lost.
  Earth losses appear in the log and the Dispatch.
- Elven aircraft also use Spires and their occupied desert and coastal Sun
  Weaver production sites. They prioritize reachable human mega cities and
  use the same fuel, service and patrol rules. They never launch nuclear strikes.

### Targeted strikes

Choose a hostile type to lock onto its weakest visible member, or choose the
enemy fortification. There is no fog of war in this chapter. Each aircraft
makes one pass per order and returns immediately. Recall before the pass
preserves ordnance. Damage uses class attack and target armor, including the
usual Spire resistance to aircraft other than heavy bombers. A fort level has
100 HP. Excess damage or damage against a departed target is lost. Local
defenders with air attack fire during the pass using normal combat rules.

Missiles have their own domain, counters, production tab and totals. Their combat
target class remains air to preserve existing defenses. A conventional battery stays
at its launch site and replenishes one round after 24 hours. Stationary destroyers
have a 36-hour cooldown. Their launch point is their actual position. Both launch
one independent 4,000 km cruise missile for 180 HP against one target. A round
remains in flight even if the launcher is lost. Nuclear missiles reach 12,000 km
and are consumed without replenishment. Each incoming missile gets a seeded
interception roll at arrival. Add local enemy landing defense fractions or,
where absent, one percentage point per effective air attack point, capped at
75%. Interception consumes the missile without an impact.

### Nuclear consequences

Orbital Defense also unlocks one nuclear payload per heavy bomber sortie.
There is no morale requirement. The confirmation projects the current occupants
and politics. The actual result uses conditions when the strike arrives.
On detonation every unit present on either
side takes 350 damage, or 1,000 for structures including Spires. Fortifications,
queues, projects and facilities are destroyed. Fallout lasts 72 hours. Output
and construction stop, and units present lose 2 HP hourly. Each detonation
advances Elven adaptation by ten days and prints a special Dispatch edition.

| Territory at impact | Morale loss | Unity loss | Loss for partners with a city here or adjacent |
|---|---:|---:|---:|
| Region or sea | 0 | 0 | 10 |
| Occupied city | 24 | 16 | 15 |
| Earth-held city | 32 | 24 | 20 |
| Any mega city | 40 | 30 | 25 |

The first strike that destroys enemies earns 6 morale, subsequent successes 2.
Normal loss and Spire effects apply. The enemy casualty award uses battle
scoring and its daily limit. Existing battles settle this award only once.
Distant partners gain 3 support for successful open strikes.

### Retaliation

Only a detonation rolls for an asteroid. Repeated use, escalation and destruction
of a Spire increase the chance. The weighted draw considers uncontested Earth
cities, favoring the launch base, mega cities and industry. Detection uses the
global landing warning, including research and Intelligence. Once detected,
the trajectory stays fixed. Stationary orbital batteries and theater defense
in or adjacent to the target can break the asteroid into fragments.

A full impact destroys forts, queues and facilities, damages both sides and
halves yield and production for ten days. Fragments leave buildings intact
and cut output for four days. Neither changes ownership or adds radiation.
Each detection, interception and impact makes the Dispatch. A Council debate
can follow. The two responses change public opinion without binding future orders.

### Automatic fortification

Enabled by default in both modes. Each day automatic production spends first
on up to six Quantity, four Balanced or two Quality orders. Quantity adds 40
slots and rotates infantry, tanks and fighters. Quality waits for advanced
research and includes elite troops, artillery, stealth aircraft and strategic
weapons. Its limits include completed and queued orders for four carriers and
three nuclear missiles. Launch authorization stays with the player. At most two automatic fort projects run concurrently,
one level at a time, preserving 320 dollars and 120 materials. Manual projects
take precedence and can take over paid work without a second charge.

Rank revealed landings first, then contested or enemy-adjacent territory,
mega cities, cities with facilities or orders, and remaining land. Prefer
lower fort levels within a tier and higher combined daily yield to break ties.
Respect terrain and research caps and the player's command authority. Capture,
fallout, asteroid recovery, strikes, exclusion and switching off pause automatic work. The log
summarizes starts once per day.

### Navy

- Ships are built in coastal cities and move through sea zones and coastal ports.
- Strategic Sealift follows Naval Yards. Ground orders automatically embark at a connected port, move at 35 km/h across sea links and resume normal speed inland. Each lift project costs 1,500 research. Neither needs a separate formation.
- Cruisers bombard adjacent coastal territories from the sea.
- Destroyers protect fleets from aircraft.
- The Elven have no navy. Their Wyverns and Siege Casters can attack ships once they appear.

## Delegated command

Intel offers Off, Guard cities and Counterattack. The commander starts a paused
clock at 10×. Once per day it fills empty research and doctrine slots and negotiates
coalition membership. Routine event decisions use the first affordable option,
then the second or the event fallback. Manual selections of doctrine and research
already underway take precedence. Locked formations and movement holds stay out
of the reserve pool. Orders already issued finish after switching off.

Every six hours the commander checks visible landing warnings and threats, dispatches
nearby troops, digs in, patrols and fires conventional missiles. It leaves nuclear
authorization and dollar printing to the player. Guard cities keeps four ground
units per objective when available. Counterattack retains one and concentrates
the rest at the front. An optional priority city requests eight defenders, up to
fourteen under attack. Balanced automation emphasizes cruise batteries and ground
units with command active and raises the normal force target by 60. The daily
production planner skips unaffordable choices while protecting the existing reserves.

## Resources

Dollars, manpower, materials, energy, and research. Mega cities produce all five. Unit upkeep is
paid in dollars and energy, and running out of either makes units fight at 75%.

Opening cash rises from $800 to $1,500. Gross daily dollar revenue is multiplied
by 1.45 before upkeep. Printing $1,000 adds four percentage points of inflation.
Real revenue is divided by 1 + inflation / 100. Nominal prices remain stable in
the interface. Printed dollars, current inflation and peak inflation persist in the
save for future reconstruction. The internal resource key remains credits for
compatibility. Version 10 lift formations are retired and grant their capability.
Unfinished lift contracts are refunded. New starts replace those slots with
fighters and marines, keeping initial headcounts constant.

## Units

See `src/data/units.ts` for the full stat block of every unit: health, armor, attack against
each class (infantry, armor, air, ship, structure), range, speed, cost, build time, upkeep, and
cargo.

Earth: Infantry, Special Forces, Armored Vehicle, Main Battle Tank, Artillery, Rocket Artillery,
Anti-Air Battery, Orbital Missile Battery, Fighter Jet, Attack Helicopter, Transport Ship,
Destroyer, Cruiser.

Elven: Warriors, Skimmer, Walker, Siege Caster, Wyvern, Spire.

## Tech trees

Two trees research at the same time, one project each. Every tier 2 item needs a tier 1 parent.
See `src/data/tech.ts`.

- Technology: Civil Mobilization, Industrial Surge, Fortifications I, Early Warning Radar,
  Research Network, then Fortifications II, Grid Hardening, Orbital Tracking, Salvage Analysis,
  Heavy Lift Rocketry.
- Military: Infantry and Mechanized Doctrine (known at the start), Field Artillery, Air Defense,
  Air Wings, Naval Yards, then Special Operations, Heavy Armor, Rocket Artillery, Orbital
  Defense, Rotary Wings, Capital Ships.

## Combat

- Units in the same territory as an enemy fight automatically, once per hour.
- Each unit picks a target it can hurt, weighted toward what it is best against, and deals its
  attack value for that class, scaled by its own remaining health and the terrain.
- Damage is reduced by the target's armor and, for the territory owner's ground units, by the
  defense bonus.
- Artillery and cruisers fire into an adjacent territory and take nothing back. Caught in close
  combat they fight at half strength.
- Aircraft can only be hurt by units with an attack against air.
- Batteries shoot down part of any landing force before it reaches the ground.

## The home front

The war is also fought at home. Rules are in `src/game/society.ts`; content is data in
`src/data/doctrines.ts` and `src/data/events.ts`.

### Morale and Alliance Unity

Two meters from 0 to 100, both neutral at 60.

| | Morale | Alliance Unity |
|---|---|---|
| Means | The public's will to keep fighting | How well Earth's nations work together |
| Income | Dollars and manpower, from -24% to +16% | Materials and research, from -24% to +16% |
| Combat | -18% to +12% damage | -12% to +8% damage |
| Settles toward | A level set by mega cities held and territory occupied | 55, shifted by command doctrines |

Morale moves when territory changes hands (a mega city is worth 10 points either way), when
Spires fall, with losses on both sides, and during shortages. Below 25, general strikes halt
production in random cities for up to two days. At zero Earth capitulates unless it has adopted Never Surrender. Unity moves with
decisions, doctrines, and the loss or recovery of mega cities.

### Recovery, battles and the Ministry

While a mega city remains free the target cannot drop below 45. Upward drift
is faster than decay. A day without lost territory or a contested mega city
earns a quiet-front bonus below target. Ordinary casualties have a daily limit.
A city finishing a strike gets five days of protection.

Local opposing forces open one battle. Deaths and withdrawals decide the
winner, with a draw if both leave. The record includes elapsed hours, location
and each side's losses. The victory award reflects casualties, mega cities,
landing defense, Spires, initial odds and consecutive wins. Skirmishes below
two casualties only have normal casualty effects. The Dispatch summarizes
notable results and issues major victory extras.

The Ministry can fund the home front and buy two simultaneous campaigns.
Each pays daily in advance and stops when funds run out. Broadcast stations
extend new campaigns and protect their city. Repeating a campaign too soon
reduces its effect. Trust scales benefits. US partners receive a smaller
effect except for Allied outreach. Charter favors honest reporting. Mobilization
lowers costs and leak risk at the expense of the credibility ceiling.

Ordinary losses are reported honestly without a prompt. Morale consequences
remain. Editions go to News. In manual play a mega-city loss or liberation
opens a strategic decision. Other event choices remain available in Intel until
the timeout. In delegated play city changes remain visible without stopping time.

### Doctrines

A branching tree of 20 political and military choices. One is adopted at a time and each takes
3 to 12 days, so a campaign has time for only part of the tree. Three sets of choices are
mutually exclusive, and picking one closes the rival path for the rest of the war:

- Command: United Military Conference (shared command, higher unity, firepower) or Sovereign
  Commands (home defense, fortification, manpower).
- Warfare: Mobile Warfare, Massed Firepower, or Defense in Depth.
- Society: Total Mobilization (more men and output, lower morale) or Free Press Charter
  (higher, more resilient morale and war bonds).

A fourth branch, Intelligence, gives earlier landing warnings and slows Elven adaptation.

### Random events

Every 4 to 9 days an event is drawn from those whose conditions fit the state of the war: a
dispute over supreme command, a munitions strike, refugee columns, an Elven offer of terms.
Each has two or three responses that trade morale, unity, and resources against each other.
None is free. An event left unanswered for 48 hours resolves itself and costs unity. Each
event happens at most once per campaign. There are 17.

### The newspaper

The Earth Dispatch prints a weekly edition and an extra whenever something big happens. Every
story is generated from what actually happened: territory lost and retaken, losses on both
sides, the trend of morale and unity, research and doctrines completed, how the Elven are
adapting, and how each of the player's decisions played out.

## Not in this build

Fog of war, unit repair, the player's own fleets and planetary assault, the solar system and
galaxy layers, and multiplayer. The rules engine is separate from the renderer so these can be
added on top.

### Never Surrender

After the Summit, finish a doctrine in Command, Warfare and Society, including
Home Guard or Combined Arms Academy. Start during invasion with a mega city
held and morale above 25. The 12-day declaration is permanent on completion.
The Charter path becomes We Shall Never Surrender with stronger morale,
credibility and recovery. Mobilization yields Total Resistance with stronger
city fire, partisans and cheaper campaigns.

Both prevent capitulation, soften low morale penalties, strengthen held cities,
slow enemy capture and production, damage garrisons daily, reward liberation
and shorten strikes. Losing every mega city starts ten days of exile. Retake
one before expiry and keep at least one city throughout. Talks are barred.
Escalation and beacon waves increase. Recruitment and upkeep cost more, unity
settles lower and US partners respond according to current support.

See [balance and campaign comparisons](BALANCE.md) for values and tradeoffs.
