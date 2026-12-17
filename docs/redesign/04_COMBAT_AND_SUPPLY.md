# 04. Combat and supply

All numbers here are starting proposals and live in data files. They must be tuned by
simulation against the balance targets in `07_BUILD_PLAN.md`.

## 1. When a battle happens

- A battle is fought **for one province**. It begins when divisions move into a province
  held by enemy divisions. Attackers may come from several neighboring provinces at once.
- Divisions already in a province that an enemy enters are the defenders.
- An empty enemy province is taken by walking in; control changes after a short capture
  time (proposed 2 hours for a province with no objective, up to 12 for a city core).
- One division may be in only one battle at a time. A division attacked while attacking
  elsewhere fights the defense at a penalty.

## 2. Frontage

A battle has limited room.

- Room = the province's base frontage (by terrain, `01`) + half that again for each extra
  border the attack comes through.
- Each side fills the room with divisions until the next would not fit. A side may exceed
  the room by up to 20%, with a penalty to all its divisions equal to twice the excess.
- Divisions that do not fit wait in **reserve** and enter when a place opens. Signals
  companies raise the hourly chance to enter.
- Consequence: numbers alone cannot force a narrow mountain pass or a river crossing.
  Attacking from more directions brings more force to bear, which is why encirclement and
  salients matter.

## 3. Hourly resolution

Each hour, for each division in the line:

1. **Attacks**: it makes attacks equal to its soft attack and hard attack, split by the
   target's hardness, spread across the enemy divisions in the line (weighted toward the
   ones it is best against, as today).
2. **Blunting**: the target blunts attacks up to its Defense (if defending) or Breakthrough
   (if attacking). Blunted attacks hit 10% of the time; the rest hit 40%.
3. **Damage**: each hit removes cohesion and a little strength. If the target's armor
   exceeds the attacker's piercing, hits do half strength damage, and the armored side does
   extra cohesion damage.
4. **Modifiers** apply to attack, defense or breakthrough (section 4).

A division leaves the battle when its cohesion reaches zero (it retreats, section 6) or its
strength reaches zero (it is destroyed). The battle ends when one side has no divisions in
it or the attacker calls it off.

The existing forecast code is replaced by one that replays these rules on the same forces.
Forecasts drive the staff, the battle panel and plan readiness.

## 4. Modifiers

| Source | Effect |
|---|---|
| Terrain | Attacker penalty by terrain; armor and air penalties (`01`) |
| River | Attacker penalty by river type; halved by engineers or an intact bridge |
| Entrenchment | Defender +2% per level, up to the division's cap (base 10, more with engineers, fieldworks and doctrine) |
| Fieldworks | Attacker -8% per level; obstacle belts cut attacker breakthrough for the first 72 hours |
| Preparation | Attacker bonus from the plan, up to its cap |
| Shock | Elven hosts +25% attack and breakthrough for 10 days after landing, fading to zero by day 20 |
| Flanking | Attacker +10% per extra direction beyond the first |
| Commander | Skill and traits |
| Experience | -25% to +50% |
| Supply | Section 8 |
| Air | Superiority and ground support (`05`) |
| Shore fire | Ships in the adjoining sea province add attacks |
| Weather and night | Rain, mud, snow and darkness by air region |
| Morale and unity | The existing national combat modifiers, unchanged |
| Doctrine and agendas | As granted |
| Posture | Hold: +10% defense, no retreat. Delay: -30% damage taken and dealt, withdraws at 50% cohesion. Probe: breaks off at 70% cohesion |
| Overcrowding | Section 2 |
| Elven adaptation | The existing escalation stages, applied to host stats |

The battle panel lists every modifier in effect with its source, for both sides.

## 5. Tactics

Every 12 hours each side's commander draws a tactic by weight from skill, reconnaissance,
doctrine, terrain and the situation. A tactic shifts the fight for those hours.

| Examples | Effect |
|---|---|
| Probing attack, Prepared assault, Shock assault | Trade cohesion for damage in different ratios |
| Elastic defense, Ambush, Counterattack | Defender options; some require a doctrine |
| Breakthrough | Attacker gains room and speed; needs armor and a won exchange |
| Fighting withdrawal | Defender takes less and yields the province sooner; favored on Delay |
| River assault | Engineers and marines only: removes part of the river penalty |

Tactics are named in the battle panel. Doctrine trees unlock and weight them, which is one
way doctrine changes how a campaign feels.

## 6. Retreat, rout and destruction

- **Retreat**: a division at zero cohesion leaves toward the best friendly province:
  along its withdrawal plan if it has one, otherwise away from the enemy toward supply.
  While retreating it cannot fight and recovers no cohesion.
- **Orderly withdrawal**: a division pulled out by plan or posture before it breaks keeps
  its remaining cohesion and can fight on arrival.
- **Pursuit**: if enemy divisions enter the province before a retreating division has left
  it, the division is overrun: it loses a large share of strength and equipment, and is
  destroyed if it was already below 30% strength.
- **No way out**: a division that must retreat and has no friendly province to go to
  surrenders and is destroyed. Its equipment is partly captured.
- **Recovery**: cohesion returns at the division's recovery rate when out of battle, faster
  in supply, at rest, in a city, or in reserve.
- **Rebuilding**: a destroyed division's template slot can be refilled from the Recruit
  screen at full training time; standing orders do this automatically.

Casualties feed the existing casualty, morale and newspaper systems. A division's losses
are counted in men from its strength lost, replacing the per-unit headcounts.

## 7. Encirclement

- A group of provinces is a **pocket** when no chain of friendly-controlled provinces
  connects it to a friendly supply source.
- Divisions in a pocket are out of supply from the next supply update (section 8).
- A port in friendly naval control, an airfield with air supply missions, or (for the
  Elven) a Spire inside the pocket counts as a source with limited capacity.
- The map marks pockets for both sides and shows days of supply left.
- Destroying pocketed divisions is how wars are won quickly; the morale and battle-victory
  rules award it heavily.

## 8. Supply

### Sources and flow

```
Capital depot --rail--> Depots --road/terrain--> Provinces --> Divisions
     ^                     ^
 national capacity     ports and convoys across the sea
```

- **National capacity**: from total industry and the logistics settings.
- **Depots** draw from the capital along rail. The lowest rail level on the route caps the
  flow. A depot not connected by rail or sea to the capital supplies only what its state
  produces locally.
- **Reach**: each depot pushes supply outward, losing strength per province by terrain,
  river crossings, infrastructure and weather. Trucks assigned to a depot extend its reach.
- **Local supply**: every state gives a little by itself from population and infrastructure.
- **Province supply value**: the sum of what reaches it. The Supply map mode draws this.
- **Demand**: the supply use of the divisions there.

### Effects of shortage

Supply status = value ÷ demand, capped at 100%.

| Status | Effect |
|---|---|
| 100% | None |
| 75 to 99% | Slower cohesion recovery |
| 50 to 74% | Also: -15% attack, slower movement, no reinforcement of equipment |
| 25 to 49% | Also: -35% attack and defense, no reinforcement at all, attrition of equipment |
| Below 25% | Also: cohesion drains every hour; strength attrition |
| 0% for 5 days | The division surrenders |

Fuel is tracked separately for vehicles: without it, armored and motorized battalions move
at foot speed and fight at half effect.

### Stockpiling

- Depots hold stock. An offensive draws on it faster than it refills.
- The plan readiness gauge (`03`) reads depot stock against expected use.
- Retreating armies empty or destroy depots; captured stock is partly usable.

### The Elven

- **Sources**: Spires (strong, permanent until destroyed) and landing grounds (strong for
  10 days, then fading unless a Spire is raised there, as today).
- **No rail**: Elven supply moves by their own means with a fixed reach in provinces,
  shortened by rivers, mountains and Earth-held depots nearby.
- **Adaptation**: later escalation stages lengthen their reach.
- This makes the Spire the object of every counteroffensive, and makes deep Elven advances
  self-limiting. It is the main brake that turns their shock into a stall.

### Attacking supply

- Air interdiction missions (`05`) cut rail levels and destroy trucks and depot stock.
- Partisans in occupied states (the existing resistance rules) do the same to the Elven.
- Elven raiders and aircraft do it to Earth. Rear-area garrisons and air defense counter it.
- Blown bridges cut rail on that border until rebuilt.

### What the player does about supply

Not daily work. The player:

- Builds depots, rail and ports from the Industry screen, guided by a "fix bottlenecks"
  button that queues the upgrades limiting the selected army.
- Assigns truck levels to depots (none, some, many).
- Reads warnings: the staff refuses to pile more divisions into an area than it can feed,
  and says so.

## 9. Movement

- **Tactical movement**: province to province at the division's speed, scaled by terrain,
  rivers, infrastructure, weather and supply.
- **Strategic movement**: by rail between friendly provinces, fast, limited by rail level.
  Divisions arrive with reduced cohesion and cannot fight during the move.
- **Sea and air lift**: the existing automatic sealift and airlift become transport
  capacity pools that armies draw on for strategic moves.
- **Stacking**: no hard limit; supply and frontage are the limits.
- **Zone of control**: a division cannot move directly from one province adjacent to an
  enemy division to another province adjacent to the same enemy division without slowing
  to half speed. This stops lines being walked through.

## 10. Control and occupation

- A province changes controller when an enemy division is in it unopposed for its capture
  time.
- A state is occupied when the enemy controls more than half its objective value.
- Occupation rules (resistance, compliance, garrisons, the existing Never Surrender
  partisans) run per state and damage enemy supply locally.

## 11. Strategic weapons in the new model

- **Cruise missiles**: target a province. Damage one chosen thing there: a division's
  strength and cohesion, fieldworks, a depot, a bridge, an airfield, a Spire.
- **Nuclear strikes**: target a province. Heavy losses to every division there and lighter
  losses in adjacent provinces, fieldworks and built features destroyed, fallout for the
  existing duration, and all the existing political, casualty and asteroid rules.
- **Asteroids**: target a state's city province, with the existing warning, interception
  and recovery rules.
- **Orbital defense** and fleet shoot-downs: unchanged.

## 12. Landings

- **Elven landings**: a wave is a set of landing grounds, each a cluster of 2 to 5
  adjacent provinces. Hosts arrive with shock and full supply. The existing warning,
  landing-defense and battery rules apply per landing ground.
- **Earth amphibious landings**: a Landing order needs naval control of the sea regions on
  the route, sealift capacity, and preparation time that grows with the number of
  divisions. Marines land without penalty; others at a heavy penalty until a port is taken.
- **Air landings**: airborne divisions, transport aircraft, and air superiority over the
  target region.
