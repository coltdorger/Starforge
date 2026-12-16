# Starforge · Chapter 1 art review

**All 19 Chapter 1 unit models are ready for integration.** Earth reads as a present-day military force. The tank wears dusty olive, clay and charcoal paint, with steel blue reserved for recognition markings. The Walker carries its weight on four curved limbs. A violet shell and teal seams define the Elven silhouette from above.

Run `npm ci` and `npm run dev` at the repository root. Open [the review gallery](http://localhost:5173/design/review/) on the port Vite prints. The gallery belongs to the design workspace and runs separately from the playable build. Choose a unit from the faction menu or step through with the previous and next buttons. Drag to orbit, use the wheel to zoom, or focus the canvas and use the arrow and plus/minus keys. Home returns to the default view. **Game map** reproduces the map's light setup. The study sheets use studio lighting and ground shadows.

| Review | Files |
|---|---|
| Complete collection | [19-unit contact sheet](review/roster.png) · [All GLBs](../public/models/final/) |
| Palette, surfaces and faction silhouettes | [One-page guide](ui/style-guide.png) |
| Earth | [Tank study](review/tank.png) · [tank.glb](../public/models/final/tank.glb) |
| Elven | [Walker study](review/walker.png) · [walker.glb](../public/models/final/walker.glb) |
| London selected | [1920 × 1080](ui/mockups/02-london-1920.png) · [1366 × 768](ui/mockups/02-london-1366.png) |
| Doctrine | [Full tree and two sequential interaction details](ui/mockups/05-doctrine.png) |
| Europe and North Africa | [Regional sample](maps/earth/europe-north-africa.png) · [Cartography and credits](maps/earth/README.md) |
| Handoff | [Requests for Claude](CLAUDE-REQUESTS.md) · [Art sources and verification](source/README.md) · [Type licenses](ui/fonts.md) |

The existing loader picks up all 13 Earth and 6 Elven static models from public/models/final. Each file uses +Y up, +Z forward, a centered footprint and an embedded 1024 × 1024 color atlas with metallic-roughness materials. Ground and naval units sit at Y = 0. The fighter, helicopter and Wyvern have elevated poses and the Skimmer has a small hover gap. The current game normalization removes this clearance. See the [height request](CLAUDE-REQUESTS.md). The tank has 4,920 triangles and the Walker 4,112. The materials use a baked visibility pass to keep recesses readable without real-time shadows.

The interface and regional map are **design samples**. The game still uses its original UI and map. The final interface, full world map, GeoJSON and later chapter concepts are separate milestones.

## Reading the mockups

London reproduces a Day 23, 06:00 Chrome playthrough with a level 1 fort, three infantry, an armored vehicle, one selected tank and two queued orders. Both running research projects and all seven top-bar readouts use that same snapshot. The upper order is 5 hours into an 18-hour build. The research columns show the visible portion of two independently scrolling trees.

The full-screen doctrine sheet uses that campaign's three adopted doctrines. Command is committed to United Military Conference. The gold brackets connect choices that close one another. **Mobile Warfare** has keyboard focus. Two examples below the tree show the next steps for that choice. They are annotations for review and appear separately in play. The engine prevents starting another adoption while one is underway.

The campaign coordinates are unchanged, including London's offset. Regional boundaries are proposals for grouping the land. Only the existing game links decide movement.
