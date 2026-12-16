# Starforge roadmap

What is built, what is waiting on design, and what comes next. Claude owns rules and code.
Astra 6.3 owns visual design: models, interface, and maps.

## Built and playable

- Chapter 1, Defense of Earth: 30-day preparation, Elven landings, Spires, win and lose.
- 57 land territories and 13 sea zones, six mega cities, terrain, fortification.
- 19 units with full stat blocks, land, air and naval movement, transports, stand-off fire.
- Two progressive research trees (22 items).
- Elven adaptation: no combined arms at first, escalating over four stages.
- Doctrine tree: 19 doctrines in four branches with mutually exclusive paths.
- Morale and Alliance Unity, with strikes at low morale and capitulation at zero.
- 17 random events with choices and consequences.
- The Earth Dispatch: weekly editions and extras generated from what happened in the game.
- Saving in the browser. 39 automated rules tests.

## Waiting on Astra 6.3 (design)

Specs: `docs/ASSET_SPEC.md`, `docs/UI_SPEC.md`. Setup prompt: `docs/ASTRA_SETUP_PROMPT.md`.

1. Visual direction package for approval: style guide, two sample models, one interface
   mockup, one map region.
2. 19 unit models as `.glb` in `public/models/final/`.
3. Interface design: tokens, style guide, 13 mockups, icon sets, in `design/ui/`.
4. Earth map: base image and territory outlines in `design/maps/earth/`.
5. Concept art for the solar system, a planet from orbit, and the galaxy.

## Next for Claude (code), in order

### To support Astra's design

1. Implement the interface design from `design/ui/` once approved.
2. Full-screen doctrine tree with connectors and a confirmation step for exclusive choices.
3. Load the Earth base map and territory outlines; draw terrain and borders from them.
4. Zoomed-out unit stack markers, planned-route lines, and valid-target highlighting.
5. Show fortification level, strikes, and capture progress on the map.
6. Add territory markers, mega city skylines, and the Spire landing effect to the model loader.
7. Expose a breakdown of what is moving morale and unity, for a tooltip or panel.
8. Play the `idle`, `move`, `attack`, and `destroyed` animation clips.

### Chapter 1 depth

9. Fog of war using each unit's sight value.
10. Unit repair and reinforcement in friendly territory.
11. Unit experience and veterancy.
12. Supply lines: units cut off from a friendly city weaken.
13. Elven doctrine choices of their own, so each campaign's enemy differs.
14. More events, including chains where one decision leads to another.
15. A guided first-time tutorial.
16. Hand-played balance passes. Balance so far comes from simulated games only.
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
