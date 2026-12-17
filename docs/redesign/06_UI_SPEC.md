# 06. Interface spec

This replaces `docs/UI_SPEC.md` once the redesign is built. It describes every screen,
what it shows, and how the player acts on it. Astra 6.3 designs how it looks.

## 1. Ground rules

| Rule | Detail |
|---|---|
| Platform | Desktop browser, mouse and keyboard, 1366 × 768 and up |
| Style | The realistic, restrained command style already set in the current build. Keep its tokens and components; extend them |
| Original | No layout, icon, portrait or art copied from another game (`00`, section 7) |
| Map first | The map fills the window. Screens open as panels over it and never cover what they act on |
| One selection, one toolbar | What is selected decides the toolbar shown. Nothing else changes mode |
| Reasons everywhere | Any number can be opened to see what makes it up. Any staff action shows why |
| Three depths | Glance (map and bars), Panel (one click), Detail (a full screen). A new player lives in the first two |
| Keys | Every action has a rebindable key, shown on its control |
| Pausable | All orders can be given while paused |
| Performance | 60 frames per second at world zoom with the full map and late-war forces |

## 2. Screen layout

```
+------------------------------------------------------------------------------------+
| TOP BAR  flag | meters | currencies | industry | alerts row            date | speed |
+----+-----------------------------------------------------------------------+-------+
| S  |                                                                       | ALERT |
| C  |                                                                       | FEED  |
| R  |                         MAP                                           |       |
| E  |   fronts, lines, plans, counters, battle markers                      |       |
| E  |                                                                       +-------+
| N  |                                                                       | MAP   |
| S  |            [ ORDERS TOOLBAR when an army is selected ]                | MODES |
+----+-----------------------------------------------------------------------+-------+
| ARMY BAR  theaters > army groups > armies (commander, count, status)     | MINIMAP |
+------------------------------------------------------------------------------------+
```

Every bar and panel collapses, as in the current build. Clear view still hides everything.

## 3. Top bar

Left to right. Each item opens its breakdown or its screen.

| Item | Shows | Opens |
|---|---|---|
| Flag or seal | Player nation or Council | Government screen (agenda, laws, advisers) |
| Morale | Value, word, trend arrow | Ledger (existing) |
| Unity | Value, word, trend arrow | Ledger (existing) |
| Mandate | Stock and daily gain | Decisions |
| Manpower | Available and in the field | Recruit |
| Industry | Civil / arsenals / shipyards | Industry |
| Fuel | Stock, days left at current use | Logistics |
| Dollars | Stock, net per day, inflation | Treasury |
| Experience | Army / air / fleet | Doctrine |
| Command points | 0 to 100 | Commander abilities |
| Alerts row | Icons, see section 12 | The thing needing attention |
| War status | Countdown before contact; afterwards assault number, days to next, Elven stage, mega cities held, fleets left | Intel |
| Date and speed | Date, hour, pause, five speeds | |

## 4. Screen buttons (left edge)

One button and key each. A badge shows when something inside needs attention.

Government · Research · Doctrine · Industry · Production · Recruit · Logistics · Air ·
Naval · Home Front · Intel · Coalition (US President) · Dispatch.

## 5. The map

### Counters

The only representation of forces at theater and world zoom.

| Zoom | What draws |
|---|---|
| Close (a few provinces) | One counter per division, stacked per province, with an optional 3D model of the lead battalion |
| Theater | One counter per province group: role symbol of the majority and a count |
| World | One counter per army, sitting on its front, or per army group |

A division counter shows: faction frame shape, role symbol, cohesion bar, strength bar,
experience chevrons, and at most two state icons (moving, attacking, retreating, digging in,
out of supply, under air attack, under direct command). An army counter shows: commander
initials, division count, average cohesion and strength, order icon.

Faction is told by frame shape as well as color. Elven counters with unknown contents show
a question mark and an estimate range.

### Lines and plans

| Object | Drawn as |
|---|---|
| Front | Solid band along the border in the army's color. Tick marks where divisions stand. Thicker on Hold, dashed on Screen, chevrons on Attack |
| Enemy front | Hatched band on the enemy side |
| Defensive line | Toothed line, teeth facing the enemy. Hollow if unoccupied. Pips for fieldworks level. Name label |
| Withdrawal link | Thin arrow between lines with a trigger tag |
| Offensive | Broad translucent arrow from front to objective. Dim while waiting, bright while executing |
| Main effort | Narrow bright arrow inside the offensive |
| Phase line | Dashed line across the arrow, numbered |
| Objective | Outline around the target line or area |
| Pocket | Closed outline with the trapped force and days of supply |
| Garrison area | Faint state tint with guard icons |
| Reserve rally area | Dotted circle |
| Movement | Thin arrows: one color for moves, one for attacks, one for retreats |
| Strategic movement | Dashed line along rail |

Plans of unselected armies draw faintly; the selected army's plans draw fully.

### Battle markers

- A marker on the contested province's border, pointing from attacker to defender.
- Shows a 0 to 100 gauge of who is winning from the player's side, and a small icon for the
  worst problem (river, no supply, overcrowded, outflanked).
- Merges into a count at world zoom, colored by the worst battle.
- Click opens the battle panel (section 9).

### Province and state

- Hover: name, state, terrain, controller, frontage, fieldworks, supply, divisions, and the
  river on each border.
- Click a province: province panel (features, what is here, build options).
- Click a state label: state panel (industry, population, infrastructure, facilities,
  occupation, the existing city panorama and district view).

### Map modes

The ten modes in `01`, section 10: a row of buttons at bottom right, one key each.

## 6. Army bar (bottom)

- Rows by theater. Inside a theater, army groups with their armies beneath.
- Each army tile: commander portrait, name, divisions (for example 22/24), cohesion and
  strength bars, current order icon, and a status mark (idle, in combat, withdrawing,
  executing, low supply).
- Click selects; double-click moves the camera; shift-click adds; drag to reorder or to move
  an army into another group.
- A "+" tile creates an army from the selected divisions or an empty one for recruitment.
- Tabs switch the bar between Land, Air (wings by airfield) and Naval (fleets).

## 7. Army panel and orders toolbar

Shown when an army or army group is selected.

### Army panel (top left)

- Commander: portrait, skills, traits, abilities with command point costs.
- Summary: divisions by template, average cohesion, strength, experience, supply status.
- Current orders, each with its state (waiting, executing, complete) and the staff's
  one-line assessment.
- Division list: name, template symbol, cohesion and strength bars, state icon, current
  province. Sort and filter. Click to select a division; hover for the staff's reason.
- Buttons: reassign selected divisions, set reinforcement priority, change template,
  disband, exercise.

### Orders toolbar (bottom center)

One button and key per order, in this order:

Front · Defensive line · Withdrawal · Offensive · Main effort · Garrison · Reserve ·
Landing · Air landing | Posture brush · Edit · Assign divisions · Delete | **Execute** ·
Tempo (Cautious / Steady / Relentless).

- Choosing a tool changes the cursor and shows a one-line instruction.
- Escape or right-click leaves the tool.
- Execute is the only large, colored control. It shows the plan's readiness as a ring.

### Drawing interactions

| Tool | Interaction | Live feedback |
|---|---|---|
| Front | Click the border, or drag along it; drag end handles to resize | Length, divisions per 100 km, weakest sector |
| Defensive line | Drag; snaps to rivers, ridges, city edges; modifier for freehand | Per-stretch strength color, divisions needed, days to dig in |
| Withdrawal | Click lines front to rear | Travel time between lines, trigger chips to edit |
| Offensive | Drag an objective line or click an area; click the arrow to add phase lines | Distance, forecast, supply needed |
| Main effort | Drag an axis; pick divisions or accept the staff's | Force ratio on the axis, frontage used |
| Posture brush | Pick a posture, paint along a front | Sector highlights |
| Garrison | Click states; tick what to guard | Divisions needed |
| Reserve | Click a rally province | Rail time to each front in the theater |

All of these work while paused and can be undone.

## 8. Plan readiness panel

Opens from Execute or from a plan on the map.

- Preparation gauge and days to cap.
- Supply stock gauge and days of offensive it covers.
- Force ratio at the main effort and along the rest of the front.
- Air assigned; air superiority forecast.
- Forecast: expected progress in the first week, expected losses, chance of breakthrough.
- "What is missing" list in plain words, each with a button to fix or go there.
- Culmination settings: stop at a phase line, at a cohesion level, or never.

## 9. Battle panel

- Header: province, terrain, river, fieldworks; attacker and defender with commanders.
- A single bar showing who is winning, with the forecast trend.
- Both sides' divisions in the line with cohesion and strength bars; reserves waiting;
  frontage used against room available.
- Current tactic of each side.
- Every modifier in effect, grouped by source, for each side.
- Controls: change posture here, commit reserves, call off the attack, assign ground
  support, open the plan.
- A battle log by hour.

## 10. Strategy screens

Each opens as a large panel from the left edge. The map stays visible and usable beside it
where the screen acts on the map.

### Government

- **Agenda tree**: full screen, zoomable, with search. Branch headers; connectors;
  exclusive groups joined by a clear mark; states for each agenda (complete, in progress
  with days left, available, locked with the unmet requirement, closed by a rival choice,
  hidden).
- Hover shows effects in full. Starting an agenda that closes others asks for confirmation
  and names them.
- A "plan ahead" mode lets the player queue a path; the queue shows the total days.
- **Laws**: one row each, current option, and what each alternative would change.
- **Advisers**: cabinet and service chief slots with candidates.
- **National traits**: everything currently modifying the nation, with sources.

### Research

- Tabs by field; projects as tiles in tier columns with connectors.
- Slots along the top, each with its project, progress and days left; drag a project into a
  slot. An idle slot is an alert.
- Tile states: done, in progress, available, locked, ahead of its time (with the penalty).
- Salvage and Space tabs show what unlocks them.

### Doctrine

- Three trees (Land, Air, Sea). Opening choice across the top; four tracks beneath; each
  step shows cost in experience and mastery progress.
- A summary of what the current doctrine does to tactics, cohesion, preparation and
  withdrawal.

### Industry

- Left: states list with slots, factories by type, infrastructure, damage. Filter by
  theater, by threatened, by free slots.
- Right: the construction queue with drag ordering and progress.
- On the map: click a state or province to build there; a drawn line can be queued for
  fieldworks in one action.
- "Fix bottlenecks" for the selected army queues the rail and depot upgrades it needs.

### Production

- A list of lines: equipment icon and generation, factories assigned (stepper), efficiency
  bar, output per day, inputs with any shortage, stock and need.
- Add line, change type (with the efficiency loss shown before confirming), drag to
  reorder priority.
- The "meet demand" setting and its presets; lines it manages are marked.

### Recruit

- Left: templates with role, cost, training time, number in the field and in training.
  Buttons: Raise, Edit, Duplicate.
- Raise: number and destination army. Standing orders per army.
- Right: the training queue with progress, what each is waiting for, and Deploy early.
- **Template designer** (full screen): battalion grid and support slots on the left;
  stat sheet with change markers on the right; terrain preview; matchup preview; equipment
  needs; cost; experience cost; Save, Save as new, Reset.

### Logistics

- Stockpile table (`05`, section 7), national sliders for reinforcement, upgrades and
  garrisons, lend-lease, fuel, transport capacity (rail, sealift, airlift).
- Opens the Supply map mode alongside.

### Air

- Air regions on the map with superiority bars.
- Left: airfields with their wings. Drag a wing onto a region and pick a mission.
- Each wing: type, aircraft ready, mission, efficiency from range, losses.

### Naval

- Sea regions on the map with supremacy.
- Left: fleets and task forces. Assign regions and a mission.

### Home Front

- The existing morale and unity ledgers, strikes, the Ministry of Information, casualties,
  occupation and resistance by state.

### Intel

- Known Elven warbands, lords and host types; landing warnings; fleets in orbit; orbital
  defense charge; escalation stage; predicted next assault.
- The staff log (all staff actions with reasons), filterable by army.

### Coalition (US President)

- Partners with support, their forces, their fronts.
- Requests (hold, fall back, support, lend) and lend-lease.

### Decisions

- Opened from Mandate. Categories as in `05`, section 6, each decision with cost,
  conditions, effect and time. Timed crises at the top with countdowns.

### Dispatch

- The newspaper, unchanged, with new story types for lines held, withdrawals, pockets and
  offensives.

## 11. Dialogs

- **Event**: unchanged in content. Rarer than today.
- **Confirmation**: only for irreversible choices (exclusive agendas, nuclear release,
  scorched earth, disbanding).
- **Start and end screens**: unchanged, with the mode choice.

## 12. Alerts

Top row, icon only until hovered; click goes there.

Idle research slot · no agenda · idle factories · production shortage · unassigned
divisions · army without orders · plan ready · offensive culminating · line broken ·
pocket formed (ours or theirs) · low supply · fuel low · landing warning · asteroid inbound ·
decision waiting · crisis timer · mega city threatened · strike.

The right-hand feed lists recent events in words, each clickable, with filters. What pauses
the game is a setting per alert.

## 13. First-time experience

A guided opening over the first 30 days of preparation, skippable:

1. Look at the map: states, provinces, rivers.
2. Pick an agenda and a research project.
3. Open Recruit, raise ten divisions into a new army.
4. Draw a coastal front.
5. Draw a defensive line on a river behind it and link a withdrawal.
6. Put a second army in reserve.
7. Later, when the line holds: draw and execute an offensive.

Contextual hints from the current build are kept and rewritten.

## 14. Mockups to deliver

At 1920 × 1080, plus the main screen at 1366 × 768. In `design/ui/redesign/`.

1. Main screen at world zoom: fronts, army counters, alerts.
2. Main screen at theater zoom: an army selected, front with postures, a defensive line
   behind it, a withdrawal link, the orders toolbar.
3. Close zoom: division counters, rivers, fieldworks pips, a battle marker.
4. Drawing a defensive line with snapping and the strength readout.
5. An offensive waiting, with the readiness panel.
6. An offensive executing with a main effort and a closing pocket.
7. Battle panel.
8. Army bar in all three tabs.
9. Agenda tree, full screen, with every agenda state.
10. Research screen.
11. Doctrine screen.
12. Production screen.
13. Recruit screen and the template designer.
14. Industry screen with a line queued for fieldworks.
15. Logistics screen beside the Supply map mode.
16. Air screen with regions.
17. Each map mode, one frame.
18. The counter symbol set: every role for Earth and Elven, at three sizes.
19. The line and arrow style sheet: every object in section 5.

## 15. Icons and symbols needed

| Set | Count |
|---|---|
| Role symbols for counters (Earth) | about 20 |
| Role symbols for counters (Elven) | about 10 |
| Order tools | 12 |
| Postures | 6 |
| State icons on counters | 8 |
| Map features (depot, port, airfield, bridge, fieldworks, objective) | 8 |
| Agendas | about 80 |
| Research projects | about 120 (family icons with tier marks are acceptable) |
| Doctrine steps | about 70 (same) |
| Equipment | about 40 |
| Battalions and support companies | 24 |
| Laws, advisers, decisions categories | about 30 |
| Alerts | 18 |
| Map modes | 10 |
| Currencies and meters | 12 |
