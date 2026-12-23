> **Version note** · This document predates the province campaign. See the [specification register and migration review](redesign/08_DELIVERY_ROADMAP.md) for active requirements and [Progress](redesign/PROGRESS.md) for implemented features.

# Starforge asset spec for Astra 6.3

Astra 6.3 designs the visual models. Claude builds the game and ships simple placeholder shapes
so the game is playable before final art arrives. This document lists every model the Chapter 1
slice needs and the rules a model must follow to drop in without code changes.

## How a model gets into the game

1. Export the model as a single binary glTF file: `<unit id>.glb`.
2. Put it in `public/models/final/`.
3. Reload the game. The loader finds the file and uses it instead of the placeholder.

The game scales each model to a standard footprint and sits it on the ground, so absolute size
in the file does not matter, but proportions and orientation do.

## Rules for every model

| Property | Requirement |
|---|---|
| Format | glTF 2.0 binary (`.glb`), one file per unit, textures embedded |
| Up axis | +Y up |
| Facing | Front of the unit points toward +Z |
| Origin | Centered on X and Z, lowest point at Y = 0 (aircraft: model them at flying height above Y = 0) |
| Scale | Any. The game fits the longer of width or length to 1.5 map units |
| Polygon budget | 5,000 triangles for land and air units, 8,000 for ships and structures |
| Textures | PBR metallic-roughness, at most 1024 × 1024 |
| Style | Detailed and semi-realistic. Must read clearly from a top-down camera at small size, so favor a strong silhouette and clear top surfaces |
| Faction color | Earth forces: steel blue and gray. Elven: violet and dark purple with glowing teal accents |

## States and animations

Use the clip names below. The map plays looping `idle` and `move` clips when
available. A model without a clip keeps its authored pose. Play `attack` over the final strike
approach. Reserve `destroyed` for removal.

Keep free-flight clips in place with +Z forward. The renderer handles the
straight route, heading, banking, climb and descent, ground shadow and fighter
trail. The range circle is a map overlay and never part of the model.

- Fighter and Stealth Fighter `move` animate control surfaces and pulsing
  emissive exhaust. Hide the exhaust in the parked pose.
- Helicopter `idle` turns the rotors slowly. The `move` loop spins them faster.
  The renderer pitches the fuselage nose-down in flight.
- Wyvern and Sun Weaver `move` beat the wings without an engine trail.

| Clip | Use |
|---|---|
| `idle` | Standing in a territory |
| `move` | Travelling between territories |
| `attack` | Strike dive and pull-up, sampled once per pass |
| `destroyed` | Removed from play |

### Air mission presentation

The fighter, stealth fighter, helicopter, heavy bomber, Wyvern and Sun Weaver
GLBs contain a one-second `attack` pitch track, sampled over the final 32% of
the outbound leg. Keep rotations separate from moving parts in `move` so the
renderer can play both. The renderer adds the release, bank and turn home.
Patrols orbit with a sustained bank. Helicopters hover with a small drift.

Missile models use a launch plume and trailing light. A short burst marks an
interception before the territory. A normal impact flashes at the target.
Nuclear impacts expand a ring around a bright core and lift a fading cloud.
Scale the effect up at world zoom and temporarily dim labels. Fallout and
range boundaries are map overlays. All effects are visual and read engine
events without advancing time or changing combat.

Automatic fortification uses the same completed levels as manual work.
Remove the fort and facility visuals when the engine clears them.

## Models needed

### Earth forces

| Unit id | Name | Description |
|---|---|---|
| `infantry` | Infantry | Squad of three modern soldiers |
| `special_forces` | Special Forces | Squad of three, darker gear, night vision |
| `armored_vehicle` | Armored Vehicle | Six-wheeled infantry fighting vehicle with a small turret |
| `tank` | Main Battle Tank | Tracked heavy tank, long main gun |
| `artillery` | Artillery | Towed or self-propelled howitzer, barrel raised |
| `rocket_artillery` | Rocket Artillery | Truck with an angled multiple rocket launcher box |
| `aa_battery` | Anti-Air Battery | Fixed twin-barrel gun emplacement |
| `orbital_battery` | Orbital Missile Battery | Fixed heavy launcher with one large missile pointed skyward |
| `fighter` | Fighter Jet | Modern swept-wing jet |
| `helicopter` | Attack Helicopter | Gunship with stub wings and rotor |
| `transport` | Transport Ship | Wide-hulled troop and vehicle carrier |
| `destroyer` | Destroyer | Slim escort warship, one forward gun |
| `cruiser` | Cruiser | Larger warship with fore and aft guns |

### Elven

The Elven are technologically ahead of Earth but have never fought a modern combined army.
Their equipment should look elegant, ancient and advanced at once, not industrial.

| Unit id | Name | Description |
|---|---|---|
| `warrior` | Warriors | Squad of three tall armored soldiers with glowing visors |
| `skimmer` | Skimmer | Fast hovering wedge-shaped raider |
| `walker` | Walker | Four-legged heavy assault machine with a faceted body |
| `siege_caster` | Siege Caster | Low platform carrying a ringed energy projector |
| `wyvern` | Wyvern | Aircraft with a narrow body and broad glowing wings |
| `spire` | Spire | Tall crystalline landing beacon, about twice the height of other models |

## Interface, icons, and maps

The interface, icon sets, and illustrations are specified in `docs/UI_SPEC.md`. Map deliverables
are described in `docs/ASTRA_SETUP_PROMPT.md`.

## Not yet needed

Territory markers, mega city skylines, planets, and spacecraft are placeholders drawn in code.
They will be added to this spec when those parts of the game are built.

### Retaliation and home-front presentation

Keep airframe motion in the existing idle, move, attack and destroyed clip
vocabulary. Range contours use geographic distance, independent of model scale.
The engine emits impact events. The renderer draws a descending light streak,
growing shadow, flash and wider shockwave. Broken asteroids split into glowing
fragments. Keep the dark crater and pale rim until recovery ends. Fallout uses
a separate yellow-green overlay. Never let an effect advance the simulation.

Use the broadcast mast with red bands in the city district. Battle outcomes
and incoming asteroid timers use labels at both map scales. The capstone uses
a raised flag for the Charter and a battlement for Mobilization.

## Operational map and command assets

The atlas pairs public/earth/territories.geojson with src/data/water.json. Generate both
using design/atlas.py. Each MultiPolygon uses a unique map ID and longitude, latitude
coordinates. Keep the same coastline and Pacific seam in both exports. All six objectives
retain their own panorama and district. New rural and water regions use the relief texture.

Counters use a rectangle for Earth and a diamond for the Elven with an internal unit glyph,
count and strength rule. Preserve those differences in monochrome. Use the existing WebP
portraits in the selection tray. Overview rendering culls crowded labels and hides district
geometry. Keep route, arrival, fallback, battle progress and shore overlays separate from
model materials. Surface motion follows the short wrapped heading and interpolates hourly
progress with smooth easing. Land offsets provide visual separation only. Aircraft retain
the idle, move, attack and destroyed clip contract. Reduced motion suppresses decorative
updates. See [visual tokens](UI_SPEC.md) and [comparison images](../design/ui/).
