# Starforge · Defense of Earth

Lead Earth through 120 days of preparation, an invasion and the battle for three fleets in orbit. The Theater Command campaign uses 2,400 land provinces and 350 sea zones. Steer the government, research and industry, give orders to armies, air wings and fleets, and keep the front supplied.

[Current build and known limits](docs/redesign/PROGRESS.md) · [Fleet chapter design](docs/redesign/09_FLEET_DESIGN.md) · [Complete specifications and future work](docs/redesign/08_DELIVERY_ROADMAP.md) · [After Earth](docs/AFTER_EARTH.md)

## Play

Use the [theater-command branch](https://github.com/coltdorger/Starforge/tree/theater-command). Install Node.js 24. On Windows, double-click **Start Starforge.cmd** and keep its terminal open. To run the development build from a terminal, use

```
npm ci
npm run dev -- --open
```

Open the printed address, usually [localhost:5173](http://localhost:5173/). Browser saves are specific to the device, profile and port. The Windows preview normally uses port 4173. Each mode saves separately. Saves from the previous province build are upgraded. Earlier stack and preview saves cannot be imported. Export and import saves under **Settings**.

- **Unified Earth** commands 264 divisions from Geneva.
- **US President** commands 76 divisions alongside allied armies.
- **Atlantic · Plans** is a separate rehearsal in France with prepared withdrawal orders.

## Your first campaign

1. Open **Government** and pick an agenda, then fill your slots in **Research** and choose a **Doctrine**. Prefer to focus on the front? Turn on the national assistant in **Settings**. Then choose **Industry** and queue two Facilities to accelerate orbital defense. **Production** allocates arsenals to demand. Choose Quantity, Balanced or Quality, and fix any lines you want to manage yourself.
2. Open **Recruit**. Raise infantry into strategic reserve. Training needs full manpower and at least half of each equipment type. Use Maintain count for standing orders. Check **Logistics** for missing supplies.
3. Select an army. Use F for a front, L for a defensive line, W to link fallback positions and R for reserve. Drag the map or pan with arrow keys. Scroll to zoom. Drag a counter or right-click to intervene directly.
4. Press Space to run. After contact, open **Campaign** to locate Spires. Select an army, press O and click an enemy objective. Add a main effort with M. Check Orders, then press Enter to execute. Assign trained reserves to a distant operation if a friendly local supply hub is available.
5. Send wings from **Air** and fleets from **Naval**. Pin a hostile province to strike it or land there. Read **Intel** to see what the enemy has learned.
6. If Earth falls, choose **Continue under occupation** to lead the resistance.
7. Hold the mega cities and protect morale. Defeat the hosts and eliminate Spires to bring down the final fleet and recover the interstellar drive.

## Development and checks

The simulation in `src/ops` takes the map and serializable campaign state as arguments. `src/data/ops` holds the Earth scenario and formation data. The display lives in `src/render` and `src/ui`. The former state-map engine is isolated in `tests/reference` for regression comparisons. Its historical features are listed in the [migration review](docs/redesign/08_DELIVERY_ROADMAP.md).

Run `npm test`, `npm run typecheck` and `npm run build`. With Chrome installed and Vite serving port 5173, run `npm run browser` and the command, combat, plans, strategic and occupied scripts under `design/maps/world`. Run `node design/maps/world/campaign.mjs --mobilize` for a seeded campaign using army orders, or `--idle` for the baseline.
