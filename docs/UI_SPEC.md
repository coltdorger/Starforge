# Starforge command interface

## Workspace

The map fills the window behind independent instruments. The camera only reframes on an explicit focus, jump or zoom. Drag either inner panel edge to change its width. Fold a panel using its edge button or keyboard shortcut. A folded territory tab reports battles. The command tab flags decisions, unassigned research or doctrine and unread editions. The narrow top strip retains the clock, speed and highest priority alert. Select the alert to jump to the incident. Clear view retains emergency alerts. Restoring it preserves the prior layout.

The default side width is 23.8% of the viewport, clamped to 320–402 px at desktop sizes. User widths range from 320 px to 35% each. Edge tabs take 28 px. The 94 px header collapses to 36 px. The map control rail occupies 41 px. The selection tray uses 168 px or 202 px with fleet controls. Long rows scroll within the tray. Side columns scroll independently. Panel travel takes 130 ms. Compact layouts apply below 1150 px. Target sizes are 1366 × 768 and 2560 × 1440.

Settings live in browser storage under starforge.interface.1, separate from the campaign. They include widths, folds, tab, map controls, minimap, compass, hints, edge scrolling, reduced motion, color-blind palette, drag orders, risk prompts, key bindings and scale (90–120% in 5% steps). Hints appear once for 5.5 seconds as situations arise. Restore defaults resets bindings and hint history. Temporary clear view and unit groups are session state.

## Instruments

- **Top** shows daily rates and stocks, research, morale, unity, date, campaign countdown, pause, speeds of 1, 2, 5, 10 or 24, Save and New game. The social meters open Home Front details and trend records.
- **Territory** shows place, terrain, ownership, defense, warning, local output, capture and special conditions. Inspect the district, commission buildings, set fortification participation, queue or cancel production, inspect unit capabilities, choose types and issue orders. Independent commands link to the coalition summit. Selecting a fight brings live battle information to the top of the column.
- **Command** has Intel, Research, Doctrine, News and Log. Intel includes alerts, force totals, unattended objectives, recruitment policy, automatic defenses, regional priorities and reports. Use research slots concurrently. Inspect dependencies, exclusivity and cancellation in the doctrine tree. Editions, decisions, diplomacy and Ministry choices retain their own detail views.
- **Map** uses light solid land routes and dashed sea links. Hold the arrow keys to pan, including diagonally, or tap for a small step. Middle-drag also pans, the wheel zooms, the minimap jumps and the territory selector searches the atlas. Region names disappear at camera distance 66, ordinary names at 190 except alerts and selection. Nearby models switch to counters at 55. At 190 the overview suppresses local geometry. Occlusion prioritizes the selection, mega cities and alerts. Zoom in to resolve overlapping counters.
- **Dialogs** hold reading, inspection, settings and consequential choices. Map orders stay on the map. The preview gives occupants, route, obstacles, time, date and arrival efficiency. The territory column also provides destinations and a route action without hovering.

## Selection and orders

Click a counter to take its mobile units. Shift-click toggles membership. Double-click the lead type within 350 ms to gather matching visible units. Box-drag empty map space to collect visible counters. Drag begins after 5 px. Escape cancels targeting or clears selection. Control groups store unit identities. Idle and Combat cycle through eligible stationary stacks.

Each selection tile gives portrait, count, health and status. Click for one, Shift-click for all, use the wheel or type and press Enter. Drag the tile for an immediate detachment. Half rounds up. Type uses the active tile. Damaged selects units below full HP. Lock keeps the selection separate after arrival. Drop on a friendly stationary formation at the same location to merge. The tray shows the limits and efficiency. A prompt warns of inefficient merges or arrivals when enabled.

Right-click a target or drag a counter. Shift-right-click appends a surface waypoint. Selected paths carry cumulative hour labels. Move avoids enemy territory where possible. Advance fights and resumes. Hold stops after the committed leg. Fast releases units for individual travel unless transport capacity binds the group. Together delays shorter marches. Pointing at hostile ground shows the combined forecast and attack cursor. Choose an enemy marker or a priority type. Attack at an air base opens mission targeting. Pick a strike on the map. Recall an active sortie before retasking it. Solid inner and dashed outer flight limits distinguish return range and rebasing from adjacent support.

Choose a stance, loss threshold or outnumbered rule in the tray. Fallback arms the next right-click on an adjacent friendly destination. Dig in starts field works. The battle panel shows HP by type, damage dealt in the last hour, inbound times, terrain factors, forecast and controls. Reinforce offers the earliest available idle land group. The map bar gives Earth's share of local HP. The battle list puts the largest enemy HP advantage first.

At sea, right-click open water to sail or set an aircraft patrol center. The coast overlay marks eligible firing areas. Choose a station, coast or friendly vessel as applicable and press Assign. Manual sailing cancels a station. See [rules and tuning](COMMAND_BALANCE.md) for station behavior.

## Shortcuts

Open Keys or F1 to inspect and change bindings. Press Z to overlay two letters on visible buttons, selectors, fields and expandable sections. Type the pair to activate that control. These codes follow visible slots and can be swapped in settings. Scroll and invoke again for additional controls. Tab and Enter also work. Use Escape to dismiss the overlay.

| Default | Action |
|---|---|
| [ / ] / T / V | Fold left, right, top or clear view |
| ← / → / ↑ / ↓ | Pan left, right, up or down |
| Space / Home / = / - | Pause or resume, world, zoom in, zoom out |
| Ctrl + 0–9 / 0–9 | Store or recall |
| I / C / B | Idle, combat, battle list |
| M / A / H | Move, Advance, Hold movement |
| X / Y / D / L | Half, type, damaged, lock |
| F / Q | Fast, clear |
| G / J / K | Dig in, arrive together, fallback |
| F2–F5 | Standard, Assault, Probe, Bombard |
| F6–F9 | Hold defense, Defend, Delay, Ambush |

## Visual standards

Use Segoe UI or the platform UI font with tabular figures. Reserve IBM Plex Mono for numeric readouts. Body text is 15 px with 1.45 line height, controls are 14 px and compact text is 13 px. At viewport widths of 1800 px and above, increase each size by 1 px. Spacing increments are 4, 8 and 16 px. Radius is 2 px with no elevation. Use opaque surfaces #0d1319, #151d25 and #22303c. Rules use #405568. Text is #eef3f6 or #c2d1dd. Earth and Elven accents are #81ceff and #e2acff. Good, warning and danger use #80ddae, #ffd17e and #ff998c. The alternative palette uses #8cdbff and #ffc480 for sides and #9fe1cc, #ffdf94 and #ff9cb3 for status.

Use consistent flat actions, filled active choices, muted disabled states, visible keyboard focus, tab underlines and single-track meters. Distinguish sides by frame geometry. The [comparison captures](../design/ui/) show the main screen, selection, forecast, battle, fleet and world at 1366 × 768. The original views show the closest prior interaction for features that did not yet exist.
