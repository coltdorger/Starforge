# Starforge

An original real-time grand strategy game set in space, played in the browser.

This build is the first playable slice: **Chapter 1, Defense of Earth**. You have 30 days to
prepare for an Elven invasion, then you fight to hold six mega cities and take the planet back.
The Elven are stronger unit for unit but have never fought a modern combined army, and they get
better the longer the war lasts.

## Run it

You need [Node.js](https://nodejs.org) 20 or later.

```
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

| Command | What it does |
|---|---|
| `npm run dev` | Start the game locally with live reload |
| `npm test` | Run the rules tests |
| `npm run build` | Type-check and build a production copy into `dist/` |

## How to play

- Left-click a territory to select it. Drag to pan, scroll to zoom.
- Build units in your cities from the left panel. Start research on the right; the technology
  and military trees each research one project at a time.
- To move units, choose how many with + or All, then right-click the destination.
- Land units need transport ships (6 units each) to cross a sea zone.
- Artillery and cruisers fire into the next territory without being hit back.
- Terrain matters: armor on plains and desert, infantry in cities, forests and mountains.
  Mountains can be fortified further than anywhere else.
- You win when no Elven units, Spires, or Elven-held territory remain. You lose if all six mega
  cities fall.

The game saves in your browser once per in-game day and when you press Save.

## How the code is organized

```
src/
  data/      Game content as data: map, terrain, units, tech. Tune balance here.
  game/      The rules engine. Plain TypeScript, no renderer or browser code.
  render/    Three.js top-down 3D view and model loading.
  ui/        Panels, top bar, and modals.
  main.ts    Wires the engine, view, and UI together.
tests/       Rules tests (Vitest).
docs/        Design document and the asset spec for model artists.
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

## Design

See [docs/DESIGN.md](docs/DESIGN.md) for the rules, the Elven escalation, terrain, and what is
planned next (fleets, planetary assault, the solar system, and the wider galaxy).
