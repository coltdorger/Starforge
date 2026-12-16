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

So the faster the player wins, the weaker the enemy they face. New waves only arrive while at
least one Spire stands, so destroying Spires early ends the war early.

## Flow and time

- Real time with pause and 1x, 2x, 5x, 10x. At 1x, one in-game hour passes per second.
- Preparation: 30 in-game days before the first landings.
- Invasion: a first wave of 4 landings, then a wave every 7 days for as long as a Spire stands.
- Win: no Elven units, Spires, or Elven-held territory remain.
- Lose: all six mega cities are Elven-held, or morale falls to zero and the governments
  capitulate.

## Map

57 land territories and 13 sea zones.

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
| Ocean | none | Ships | Land units must be carried by transports |

Each fortification level adds 10% defense. Mega cities add another 10%. The cap is 70%.

### Free flight

Aircraft fly one direct leg to any land or sea center within the selected group's
shortest flight range. Measure center to center with the great-circle distance on
a 6,371 km sphere, including across the Pacific seam. The flight lasts distance
divided by the aircraft's own speed. Arrival resolves on the first hourly tick at
or after that time. Overflown territories never become stops or trigger combat.

| Aircraft | Flight range (km) |
|---|---:|
| Attack Helicopter | 1,800 |
| Fighter Jet | 5,000 |
| Stealth Fighter | 6,000 |
| Heavy Bomber | 8,000 |
| AWACS | 5,500 |
| Airlift | 6,500 |
| Wyvern | 3,600 |
| Sun Weaver | 2,400 |

The Elven AI sends its winged units to an in-range human mega city first,
then considers other human holdings. Cruise and nuclear missiles retain link
movement and local strikes. Flight range is independent of combat reach.

A mixed order must be legal for every unit. Each airlift carries up to three
ordinary land units at airlift speed. Remaining units follow their own links,
including ship capacity checks and the existing airborne infantry exception.
Groups can arrive at different times. The original move record stores the
destination as a one-element path. Existing saves keep orders already in progress.

### Navy

- Ships are built in coastal cities and move through sea zones and coastal ports.
- Transport ships carry 6 land units each. Ordinary land units need transport ships or airlifts to cross water.
- Cruisers bombard adjacent coastal territories from the sea.
- Destroyers protect fleets from aircraft.
- The Elven have no navy. Their Wyverns and Siege Casters can attack ships once they appear.

## Resources

Credits, manpower, materials, energy, and research. Mega cities produce all five. Unit upkeep is
paid in credits and energy, and running out of either makes units fight at 75%.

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
| Income | Credits and manpower, from -24% to +16% | Materials and research, from -24% to +16% |
| Combat | -18% to +12% damage | -12% to +8% damage |
| Settles toward | A level set by mega cities held and territory occupied | 55, shifted by command doctrines |

Morale moves when territory changes hands (a mega city is worth 10 points either way), when
Spires fall, with losses on both sides, and during shortages. Below 25, general strikes halt
production in random cities for two days. At zero the game is lost. Unity moves with
decisions, doctrines, and the loss or recovery of mega cities.

### Doctrines

A branching tree of 19 political and military choices. One is adopted at a time and each takes
3 to 9 days, so a campaign has time for only part of the tree. Three sets of choices are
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
