# Implementation requests for Claude

All 19 model IDs load in both development and the local production preview. The model pack is approximately 32.8 MiB and the loader requests the full set at startup. No game source or tests changed.

## Height and preview follow-up

- **Preserve altitude.** In src/render/models.ts the normalization step subtracts the model minimum Y. It cancels the modeled altitude on fighter, helicopter and wyvern and the smaller hover gap on skimmer. Preserve those four offsets when fitting the X/Z footprint, or restore them when placing the unit. Apply clearance once. The aircraft's lowest point is 48% of footprint length above the origin and the Skimmer's is 9%. Ground and naval models should still touch the ground plane. Check stationary and moving units as well as the rotating preview.
- **Compact desktop.** In a 1366 × 768 production preview the wrapped top bar overlapped the unit dialog heading. Put the modal above the top bar and keep Close visible. The standalone gallery centers the actual geometry for each view and uses a separate camera from the game.
- **Distribution.** Copy all 19 GLBs together to the same public directory in the release. If first-load latency is a concern, measure on a cold browser cache before deciding whether to defer unused units.

## Model presentation

- **Earth palette.** Update the asset spec to allow field camouflage on land units. Keep steel blue and gray on painted recognition marks, owner rings, stack labels and interface symbols. The revised tank reflects the request for a more realistic modern vehicle.
- **Preview framing.** In the 400 × 220 preview the tank occupies a small part of the available area. Center the orbit on the loaded bounds and fit the complete rotation inside a safe margin of about 12%. Keep the game footprint unchanged. A subtle contact shadow below the miniature helps show its weight.
- **Small scale.** At 32 pixels or less, pair the silhouette with a rectangular Earth counter or a split diamond for the Elven. Keep the count as text. Use an arrow for movement and crossed strokes for battle. At 16 pixels the tank alone loses its long axis against dark terrain.
- **Marker proposal.** Add reusable city, region and sea marker shapes. Use a square, hollow diamond and wave respectively. Let the renderer draw the owner ring, label, selection ticks and status overlays independently. Use a larger double ring for a mega city.
- **Skyline proposal.** Add a static skyline keyed by each of the six mega city node IDs. Use +Y up and the same centered origin convention as units. Aim for at most 2,000 triangles per skyline. Keep a simplified outline inside the double ring at long range.
- **Spire landing proposal.** At the existing arrival event, fade in a thin teal vertical trace, expand a violet ground ring once and reveal the Spire. Aim for 1.2 seconds. Under reduced motion, show the completed beacon immediately. Preserve the existing red pre-arrival ring, text timer and landing timing.

## Map decisions

- Preserve all IDs and coordinates pending a geography decision. In this sample, London sits at 2° W, 54° N in northern England. Paris (3° E, 47° N) and Casablanca (7° W, 32° N) also sit inland or south of their namesakes. Madrid (5° W, 40° N) is west of its namesake. The map data intentionally nudges positions. Please confirm whether a separate visual anchor is desirable for these labels. Changing simulation coordinates could affect distances.
- Keep territory fills, owner boundaries and links independent. The sample combines several countries under a single gameplay node. A shared boundary alone does not imply a legal move. Retain the link definitions for crossings such as London to Paris. Keep the current North Sea anchor even though it is north of the British Isles.
- Keep text within the unobstructed viewport. When a node leaves the map viewport, hide its label. Shift an edge label inward while its anchor is visible. Keep separate anchors for friendly and opposing stacks. The London samples propose west and east positions to avoid covering the city name.

## Interface decisions

- Pin the date, speed, stock, meters and countdown. Reserve a conditional row for shortages and pending decisions so these alerts never obscure the map or overlap Save and New game. Keep values tabular. Expose the contributing factors and trend for each meter before adding directional indicators.
- In the production panel, make the unit name open its details and the cost start an order. When all 13 types unlock, allow the production section to expand to panel height. Pin the queue and use compact rows. Expose disabled reasons with the control and make every action accessible from the keyboard. The current build hides non-coastal ship choices and puts some disabled reasons in hover titles. Section 5b asks for visible blocking reasons.
- Pair each tier 1 research project with its tier 2 child or children. Keep active work visible. Preserve both independent research slots, progress and prerequisites. Use a visible Resume label after a switch.
- On Doctrine, show the focused choice before confirmation. Compute the closure list from both excluded roots and all descendants. Once adoption starts, replace the idle warning with percent, time left, Cancel and the lost-progress warning. While adoption is underway, prevent a second choice as the engine already does. Restore tentative rival paths if canceled. At narrower widths, retain the eight data columns and provide scrolling with pinned headers and keyboard focus tracking.
- The bottom-right detail in the doctrine sheet illustrates consecutive states. Do not ship this annotation in the live screen. The asset spec describes static poses and mentions idle, while the current loader only loads the scene. All 19 GLBs are static and contain no animation clips.
