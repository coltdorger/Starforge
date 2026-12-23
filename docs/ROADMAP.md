# Starforge roadmap

Start with [Theater Command delivery roadmap](redesign/08_DELIVERY_ROADMAP.md). It links the complete spec set, reviews Phases 0–5, identifies remaining work and sets exit checks for Phases 6–10. [Progress](redesign/PROGRESS.md) records the current playable build and the commands to verify it.

## Historical roadmap for the retired state-map game

The sections below describe the earlier campaign. Its units, saves and balance results are historical.

See [Chapter 1 playtest results](CHAPTER_ONE_QA.md) for the current balance pass.

### Earlier implementation

- Chapter 1, Defense of Earth: 120-day preparation, Elven landings, Spires, win and lose.
- 199 land territories and 71 sea zones, six mega cities, terrain, fortification.
- 35 active units, automatic researched airlift and sealift, and rechargeable cruise launchers.
- Two progressive research trees (24 items).
- Elven adaptation: no combined arms at first, escalating over four stages.
- Doctrine tree: 20 doctrines in four branches with mutually exclusive paths.
- Morale and Alliance Unity, with strikes at low morale and capitulation at zero unless the pledge is active.
- 21 random events with choices and consequences.
- The Earth Dispatch: weekly editions and extras generated from what happened in the game.
- Browser saves use version 12. See [balance and test evidence](BALANCE.md).
- Global relief map with 270 territory polygons, framed stack counters, route lines and a minimap.
- Individual panoramas and inspectable 3D districts in 49 cities.
- Assembly works, research campuses, field hospitals and coastal naval yards.
- Full-screen doctrine tree with exclusive choice confirmation, Home Front and combat reports.

- Presidential diplomacy, staged contact reports, automatic recruitment, stack splitting and range overlays.

### Air operations and the home front

- Direct patrols, carrier basing, diversion, rearming and mission animations.
- Focused aircraft and missile attacks, area strikes, fallout and asteroid response.
- Daily automatic fortification with local controls and a shared production reserve.
- Recorded battle outcomes, recovery, trend ledgers and the Ministry of Information.
- Broadcast station, public reporting decisions and four additional events.
- Never Surrender, both Society variants, resistance and government in exile.

### Command interface

- Resizable panels with fold tabs, critical alerts, clear view, first-use hints and configurable shortcuts.
- Selection tray, locks, control groups, movement previews, waypoints and synchronized arrival.
- Battle forecasts, stances, priority targets, digging, retreat and reinforcement.
- Water coordinates, fleet stations, coastal support bands and point patrols.
- [Campaign tuning and benchmark method](COMMAND_BALANCE.md) and [paired captures](../design/ui/).

- Auto commander with city priorities, automatic public reporting, dollar issuance and persistent wartime inflation.

## Future work

- Use printed dollars and saved inflation in reconstruction and the space economy.

- Check sustained frame pacing in a long-running campaign on additional laptop GPUs.
- Refine water segments around islands and add inter-zone station handoff.

See [After Earth](AFTER_EARTH.md) for the proposed branching story.

### Chapter 1 depth

9. Fog of war using each unit's sight value.
10. Reinforcement of depleted formations and additional unit animation.
11. Unit experience and veterancy.
12. Supply lines: units cut off from a friendly city weaken.
13. Elven doctrine choices of their own, so each campaign's enemy differs.
14. More events, including chains where one decision leads to another.
15. A guided first-time tutorial.
16. Hand-played balance passes. Current results come from automated campaigns and scripted browser play.
17. Sound and music.

### Chapter 2: the solar system

18. Rocketry research leading off Earth, starting from modern-era technology.
19. Time acceleration for long research and construction.
20. Solar system map with tile-based space and travel between planets.
21. Ships as individual objects, grouped into fleets, each with visible cargo.
22. Colonies on other planets, each with conquerable surface areas.
23. Points of interest to capture: shipyards, orbital defenses, mining outposts.
24. Planetary assault: suppress defenses, invade, bombard from orbit, or blockade.
25. Advanced research: quantum drives and larger ship classes.

### Chapter 3 and beyond: the galaxy

26. Galaxy map of connected solar systems. The galaxy still needs a name.
27. The counterattack on the Elven home systems.
28. Additional enemy factions.

### Platform

29. Multiplayer. The rules engine is already separate from rendering so it can run on a server.
30. Hosting the game online.
