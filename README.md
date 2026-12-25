# Starforge

**A grand strategy game about the defense of Earth, and about what comes after it. For Windows and Mac.** Three Elven fleets hang in orbit. You have 120 days to steer your nation, build your armies and draw your fronts. Then they land. And when they are beaten, a second chapter begins.

![A town on the Moon](https://github.com/coltdorger/Starforge/releases/download/playtest-0.2.0/colony.jpg)

### [Download the newest playtest](https://github.com/coltdorger/Starforge/releases/latest)

It is free and unfinished, and your opinion shapes what comes next. The download page says how to install it and what your computer will warn you about.

**Chapter 1: Defense of Earth**

- **Unified Earth** and **US President**: two campaigns against the landing, with industry, research, government, air, sea, trenches, and battles you can watch on the ground
- **Occupied Earth**: the war is lost, and you lead the resistance
- **Training**: twelve short lessons

**Chapter 2: The Long Road Out**

- A hundred years: rebuild the burned Earth, launch rockets, put stations together, found towns on the Moon and on Mars
- Draw your own ships and send them through a solar system that moves as the real one does
- Look into the dark with telescopes, and fight one last war in space

![A station with 24 ports](https://github.com/coltdorger/Starforge/releases/download/playtest-0.2.0/station.jpg)
![War on the map](https://github.com/coltdorger/Starforge/releases/download/playtest-0.2.0/war.jpg)

Found a problem, or got bored somewhere? Please [write it down here](https://github.com/coltdorger/Starforge/issues/new). *Report* on the title screen makes a file you can attach.

---

# The first version, in the browser

Everything below, and all the code in this repository, belongs to the first version of the game, which ran in a browser. The game for Windows and Mac grew out of it.


Play **Chapter 1, Defense of Earth**. You have 120 days to
prepare for an Elven invasion, then you fight to hold six mega cities and take the planet back.
The Elven are stronger unit for unit but have never fought a modern combined army, and they get
better the longer the war lasts.

## Play on a laptop

Download [the main branch ZIP](https://github.com/coltdorger/Starforge/archive/refs/heads/main.zip) and extract it, or pull the latest main branch. Install [Node.js 24](https://nodejs.org). On Windows, double-click **Start Starforge.cmd** in the extracted folder. Keep the terminal open while playing. On other platforms use the commands below.

Choose **US President** for the 300-formation campaign. The separate **Unified Earth** option starts with 137 formations under joint command and a smaller invasion. Existing saves keep their original forces and countdown. Browser saves are local to the device, browser profile and port.

```
npm ci
npm run dev -- --open
```

Then open the address it prints (usually http://localhost:5173).

| Command | What it does |
|---|---|
| `npm run dev` | Start the game locally with live reload |
| `npm test` | Run the rules tests |
| `npm run build` | Type-check and build a production copy into `dist/` |

## The first 120 days

- Issue the first public statement. Intel updates as satellite observations turn suspected sightings into a confirmed fleet.
- In **Intel → Coalition summit**, spend influence on negotiations. A delegation grants command of its industry and forces at 100% support. Automatic production only uses idle allied cities and protects resource reserves. Select Manual to stop new automatic contracts.
- Drag a counter to order it directly. Shift-drag to select a group. In the bottom tray, set the count and drag the tile to detach. Lock keeps formations separate. Right-click to order and Shift-right-click to add a waypoint.
- Select aircraft to see their combat and rebase ranges. Select a fleet to see eligible coastlines and right-click water to position it. Open F1 for controls and settings.
- Save version 12 upgrades versions 10 and 11. Older maps require a new campaign. See [interface](docs/UI_SPEC.md) and [tuning](docs/COMMAND_BALANCE.md).
- On first contact, 150–200 Elven formations arrive at 12 sites in the presidential campaign. Spires are counted separately. Occupied land produces new units after five uncontested days. Inspect captured regions for production timers.

[Playtest report and screenshots](docs/CHAPTER_ONE_QA.md) · [Proposed story for Chapters 2 and 3](docs/AFTER_EARTH.md)

## How to play

- Open **3D city** to inspect a district. Use **City buildings** to commission projects. Ordinary cities have two slots and mega cities have three. Naval yards require a coast.
- Click morale or unity to open the Home Front. Check Operations for live battles and select a battle to see losses.
- Left-click a territory to select it. Drag the map or use the arrow keys to pan. More map folds the side panels. Scroll to zoom.
- Build units in your cities from the left panel. Start research on the right; the technology
  and military trees each research one project at a time.
- To move units, choose how many with + or All, then right-click the destination.
- Research Strategic Airlift for automatic travel between friendly cities and Strategic Sealift for sea crossings.
- In Intel, choose Guard cities or Counterattack to delegate the war. Lock a formation to reserve it for manual control. A priority city gets extra defenders.
- Use Print $1,000 in Intel when cash runs low. Each issue adds four points of persistent inflation and reduces real revenue.
- Use the city production filters to browse Land, Air, Sea and Missiles. Select any unit name, including locked units, to see a 3D preview and the required research.
- Radar stations, mobile radar and AWACS improve local landing warnings. Only the best warning bonus applies. Stationary theater defense also helps neighboring regions.
- In peaceful regions, stationary supply trucks restore land units on friendly ground. Carriers restore aircraft. Repairs pause during shortages.
- Fire from a cruise battery or stopped destroyer. They reload after 24 or 36 hours respectively. Nuclear missiles require separate confirmation and are single-use.
- Artillery and cruisers fire into the next territory without being hit back.
- Terrain matters: armor on plains and desert, infantry in cities, forests and mountains.
  Mountains can be fortified further than anywhere else.
- Adopt doctrines in the Doctrine tab. Some choices close others for the rest of the war.
- Watch morale and unity in the top bar. Random events will ask you for decisions that move
  them, and The Earth Dispatch reports how the war and your choices are going.
- In Intel, choose Quantity for basic forces, Balanced for combined arms or Quality for advanced equipment. Nuclear launches always require your authorization.
- Track estimated human deaths and orbital defenses in Intel. Ten major assaults follow first contact at 21-day intervals. Destroy Spires to cut reinforcements and research orbital defenses to speed up fleet kills.
- Reclaim all territory and clear the invasion so Earth can shoot down the command fleet and salvage its drive. You lose if all six mega
  cities fall, or if morale collapses to zero.

The game saves in your browser once per in-game day and when you press Save.

See [Chapter 1 screenshots, campaign tests and balance results](docs/CHAPTER_ONE_QA.md).

## How the code is organized

```
src/
  data/      Game content as data: map, terrain, units, tech, doctrines, events.
  game/      The rules. engine.ts runs the war, society.ts runs the home front
             (morale, unity, doctrines, events, newspaper). No renderer or browser code.
  render/    Three.js top-down 3D view and model loading.
  ui/        Panels, top bar, and modals.
  main.ts    Wires the engine, view, and UI together.
tests/       Rules tests (Vitest).
docs/        Design, roadmap, and the model and interface specs for Astra 6.3.
public/models/final/   Final 3D models go here.
```

The rules in `src/game` never import from `src/render` or `src/ui`. The whole game is one
JSON-serializable state object advanced by `tick()`, so it can be tested without a browser and
moved to a server later for multiplayer.

## Adding or replacing a 3D model

Astra 6.3 is the primary designer of the visual models. Until a final model exists, the game
draws a simple placeholder shape for each unit.

To replace one, export it as `<unit id>.glb` and put it in `public/models/final/`. Reload the
game and it is used automatically. Unit ids and model requirements are in
[docs/ASSET_SPEC.md](docs/ASSET_SPEC.md).

## Documents

- [docs/DESIGN.md](docs/DESIGN.md): the rules, the Elven escalation, terrain, and the home front.
- [docs/ROADMAP.md](docs/ROADMAP.md): what is built, what is waiting on design, and what comes next.
- [docs/UI_SPEC.md](docs/UI_SPEC.md): every screen and element of the interface, for Astra 6.3.
- [docs/ASSET_SPEC.md](docs/ASSET_SPEC.md): every 3D model needed and its technical rules.
- [docs/ASTRA_SETUP_PROMPT.md](docs/ASTRA_SETUP_PROMPT.md): the prompt that starts Astra 6.3 on the project.
