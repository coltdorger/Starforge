# 02. Forces

The player never buys a single tank. The player decides what a division is made of, how
many divisions to raise, and which army they join. Industry and the staff do the rest.

## 1. From equipment to army group

```
Equipment  ->  Battalion  ->  Template  ->  Division  ->  Army  ->  Army group  ->  Theater
(produced)     (men + gear)   (a design)    (on the map)  (takes orders)
```

## 2. Equipment

Equipment is what factories make. Each type has a production cost, a resource need, and
generations unlocked by research. Newer generations replace older ones in the field
automatically.

| Family | Examples at start | Later generations |
|---|---|---|
| Small arms | Rifles and squad weapons | Improved, then salvage-derived |
| Support weapons | Mortars, machine guns, anti-tank missiles | |
| Trucks | Logistics and motorized lift | |
| Armored carriers | Wheeled and tracked | |
| Tanks | Main battle tank | Heavy, then salvage-armored |
| Artillery | Towed guns | Self-propelled, rocket, precision |
| Air defense | Guns, short-range missiles | Theater defense |
| Helicopters | Attack and lift | |
| Aircraft | Fighter, strike, bomber, transport, AWACS | Stealth |
| Missiles | Cruise, nuclear | |
| Ships | Destroyer, cruiser, carrier, submarine, transport | |
| Engineering stores | Bridging, fieldworks | |

The current 35 unit definitions map onto battalions and equipment. Their models and
portraits are reused in panels and at close zoom.

## 3. Battalions and support companies

A battalion is a building block. Each has a unit type, a manpower need, an equipment need
and a stat line.

Line battalions (take frontage):

| Battalion | Frontage | Strong at | Weak at |
|---|---|---|---|
| Infantry | 2 | Defense, rough terrain, cities | Open ground against armor |
| Mountain infantry | 2 | Mountains, hills | Open ground |
| Marines | 2 | Landings, river crossings | Sustained combat |
| Airborne | 2 | Air landing, seizing objectives | No heavy weapons |
| Special forces | 1 | Raids, reconnaissance | Holding ground |
| Motorized infantry | 2 | Speed | Fuel use |
| Mechanized infantry | 2 | Keeping up with tanks, protection | Cost |
| Tank | 2 | Breakthrough on open ground | Cities, forest, mountains, rivers |
| Artillery | 3 | Firepower against soft targets | Speed, protection |
| Rocket artillery | 3 | Burst firepower | Supply use |
| Anti-tank | 1 | Stopping armor | Little else |
| Air defense | 1 | Protecting against air attack | Little else |
| Attack helicopter | 1 | Fast firepower | Enemy air defense, weather |
| Home guard | 2 | Cheap, entrenched defense at home | Attack; leaving its home state |

Support companies (no frontage, one of each per division, up to five):

| Company | Effect |
|---|---|
| Engineers | Faster fieldworks, halves river penalties, blows and rebuilds bridges |
| Reconnaissance | Better odds estimates, speed in rough terrain |
| Signals | Reserves join battles sooner; staff orders arrive faster |
| Field hospital | Fewer permanent losses, keeps experience |
| Logistics | Lower supply use |
| Maintenance | Less equipment lost to wear; captures some enemy gear |
| Field artillery | Firepower without frontage |
| Air defense | Protection without frontage |
| Anti-tank | Piercing without frontage |
| Military police | Suppression for occupation duty |

## 4. Division stats

Computed from the template. These are the Starforge terms.

| Stat | Meaning |
|---|---|
| Strength | Men and equipment present, as a percentage of the template |
| Cohesion | Staying power. Battles drain it; rest restores it. At zero the division must retreat |
| Soft attack | Damage against unarmored targets |
| Hard attack | Damage against armored targets |
| Air attack | Damage against aircraft supporting a battle |
| Defense | Incoming attacks it can blunt when defending |
| Breakthrough | Incoming attacks it can blunt when attacking |
| Hardness | Share of the division that is armored, 0 to 100% |
| Armor and piercing | A division whose armor beats the enemy's piercing takes less and unsettles more |
| Frontage | Sum of its battalions' frontage |
| Speed | Its slowest battalion |
| Supply use | Per day |
| Fuel use | Per day when moving or fighting |
| Recovery | Cohesion regained per hour at rest |
| Entrenchment rate and cap | How fast and how far it digs in |
| Suppression | For holding down occupied land |
| Experience | Green, Trained, Seasoned, Veteran, Elite |

## 5. Templates

A template is a design. Changing a template changes every division built from it, which
then draw the new equipment over time.

- **Grid**: up to 5 columns of up to 5 line battalions, and 5 support slots.
- **Live stat sheet**: every stat in section 4, with green or red change markers against the
  saved version, plus manpower, equipment list, production cost and training time.
- **Terrain preview**: how the design performs in each terrain and across a river.
- **Matchup preview**: against each known Elven host type, using the real combat rules.
- **Cost of change**: editing costs army experience (earned in combat and exercises):
  proposed 5 per added battalion, 20 for a new battalion type, 10 per support company.
  Duplicating and renaming are free.
- **Roles**: each template is tagged Line, Assault, Mobile, Garrison or Special. The staff
  uses the tag to place divisions (`03`).
- **Priority**: Reserve, Normal or Elite. Decides who gets scarce equipment first.
- **Equipment rules**: which generations a template may use, so old gear can be sent to
  garrisons.

### Starting templates

A new player can play the whole game with these.

| Template | Role | Contents | Frontage |
|---|---|---|---|
| Infantry division | Line | 9 infantry, engineers, field artillery | 18 |
| Armored division | Assault | 6 tank, 4 mechanized, maintenance, signals, recon | 20 |
| Mechanized division | Mobile | 8 mechanized, 1 artillery, logistics | 19 |
| Fire support brigade | Line | 4 artillery, 2 rocket artillery, 2 infantry | 22 |
| Home guard brigade | Garrison | 6 home guard | 12 |
| Marine brigade | Special | 6 marines, engineers | 12 |
| Airborne brigade | Special | 6 airborne, signals | 12 |

US President mode starts with historical-feeling formations for each coalition member; the
player can edit only their own.

## 6. Raising divisions

- **Queue**: in the Recruit screen the player picks a template, a number, and a destination
  army. That is the whole order.
- **Training**: a division needs its manpower and at least 50% of its equipment to start
  training. Training time is per template (infantry about 60 days, armor about 120).
  It may deploy early as Green at reduced stats.
- **Deployment**: on completion it travels to its army by itself and the staff places it.
  With no army chosen it waits in the strategic reserve.
- **Standing orders**: "keep this army at 24 divisions of these templates in this ratio"
  re-queues losses automatically. This is how an army "fills up automatically".
- **Manpower**: from state population through the conscription law (`05`).

## 7. Reinforcement and upgrades

- Divisions draw replacement men and equipment from the national stockpile through supply.
- Order of service: template priority, then armies marked as main effort, then divisions on
  a front, then reserves.
- A division out of supply cannot reinforce.
- New equipment generations flow to Elite templates first.
- Losses dilute experience; a field hospital reduces this.
- The player sets one national slider each for reinforcement, upgrades and garrisons, and
  never touches individual divisions.

## 8. Experience

Gained in combat and slowly in exercises (which wear equipment). Five levels from Green
(-25% effectiveness) to Elite (+50%). Shown as chevrons on the counter.

## 9. Command structure

| Level | Size | Led by | Takes orders |
|---|---|---|---|
| Division | One template's worth | Not named | Only when the player steps in |
| Army | Up to 24 divisions | General | Yes. This is the normal unit of command |
| Army group | Up to 5 armies | Marshal | Yes. A plan drawn here is divided among its armies |
| Theater | Any number | None | No. Organization, alerts and filters only |

- Over the cap, a commander's bonuses shrink in proportion.
- Garrison armies have no cap and their commander gives only suppression and defense.
- Creating an army: select divisions and press one key, or let the Recruit screen create it.

### Commanders

- **Skills**, 1 to 10: Attack, Defense, Planning, Logistics.
- **Traits**: earned by what they do (river crossings, urban fighting, armor, retreats in
  good order, winter) and chosen at promotion.
- **Staff quality**: affects how well and how fast the army carries out plans.
- **Pool**: named officers from many nations. In US President mode, a coalition member's
  forces come with their own commanders.
- **Command points**: a national pool that regenerates, spent on abilities: Forced March,
  Stand Fast, Staff Effort (faster preparation), Emergency Resupply.

### The Elven

- The Elven field **hosts** (divisions) in **warbands** (armies) under named lords.
- Host types at arrival: Warrior host, Skimmer host, Walker host. Siege, sky and mixed hosts
  appear as they adapt, reusing the existing escalation stages.
- The player cannot see Elven templates until Intel reveals them; forecasts show ranges.

## 10. Scale targets

| | At first contact | Late war |
|---|---|---|
| Earth divisions | 250 to 350 | up to 700 |
| Player-commanded in US President mode | 60 to 90 | up to 200 |
| Elven hosts on the ground | 80 to 120 | up to 350 |
| Armies the player directs | 6 to 12 | up to 25 |

## 11. What the player sees of a division

- **On the map**: a counter. Never a 3D model at theater or world zoom.
- **Counter contents**: faction frame, role symbol, a count when several share a province,
  a cohesion bar, a strength bar, experience chevrons, and state icons (moving, attacking,
  retreating, digging in, out of supply, under air attack).
- **At close zoom**: the lead battalion's 3D model may stand beside the counter.
- **In panels**: name, template, commander, strength, cohesion, experience, supply, current
  order and the reason the staff gave for it.
