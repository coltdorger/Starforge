# Starforge UI spec for Astra 6.3

This is the complete specification of the Starforge interface as it exists in the Chapter 1
build. Everything described here already works in the game with plain placeholder styling.
Astra 6.3 designs how it looks and how it is laid out. Claude implements the design in code.

Run the game (`npm install`, `npm run dev`) and use it alongside this document. Where the two
disagree, the running game is right and this document has a bug; say so.

## 1. Ground rules

| Rule | Detail |
|---|---|
| Platform | Desktop browser. Mouse and keyboard. No touch layout yet |
| Minimum size | 1366 × 768. Must also look right at 1920 × 1080 and 2560 × 1440 |
| The map comes first | The 3D map fills the whole window. All interface sits on top of it. Keep the center of the screen clear |
| Readability | All text must be readable over a busy, moving 3D map. Panels need their own background |
| Keep the content | Every piece of information and every control listed here must survive the redesign. Layout, grouping, and styling are yours to change |
| No hover-only information | Tooltips may add detail, but nothing essential may be reachable only by hovering |
| Color is not the only signal | Faction, state, and good or bad must also be told apart by shape, icon, or label |
| Real time | Panels refresh about 8 times a second while the game runs. Designs must tolerate numbers changing in place |
| Tone | A serious war room. Semi-realistic, restrained, informative. Not cartoon, not neon arcade |

### Factions and semantic colors

The placeholder uses these. Replace the values, keep the meanings.

| Meaning | Placeholder | Used for |
|---|---|---|
| Earth forces | `#3fa7ff` blue | Owner rings, unit counts, friendly text |
| Elven | `#c04cff` violet, teal glow accents | Owner rings, unit counts, enemy text |
| Good | `#5fd38a` | Completed, liberated, gains |
| Bad | `#ff6b5e` | Lost, blocked, shortages |
| Warning | `#ffb340` | Countdown, decisions pending, exclusive choices |
| Selection | `#ffe066` | Selected territory |
| Landing alert | `#ff3b30` | Pulsing ring where an Elven landing is coming |
| Battle alert | `#ff9f0a` | Pulsing ring where a battle is under way |

## 2. Screen layout

```
+----------------------------------------------------------------------------------+
| TOP BAR: brand, date, speed, resources, morale, unity, alerts, status, save, new |
+--------------+---------------------------------------------------+---------------+
|              |                                                   |               |
|  TERRITORY   |                                                   |  COMMAND      |
|  PANEL       |                 3D MAP (full window)              |  PANEL        |
|  (left)      |                                                   |  (right)      |
|              |                                                   |  4 tabs       |
|              |                                                   |               |
+--------------+---------------------------------------------------+---------------+
                              toast (bottom center)
        modal layer (start, unit info, newspaper, decision, end) over everything
```

Placeholder sizes: top bar 44 px (wraps to two rows when narrow), side panels 310 px wide.
You may change these, dock panels differently, or make them collapsible, as long as the map
stays usable at 1366 × 768.

## 3. Top bar

Always visible. Left to right in the placeholder:

| Element | Content | Example | Notes |
|---|---|---|---|
| Brand | Game name | STARFORGE | Needs a logo or wordmark |
| Date | Day and hour | Day 12, 14:00 | One hour passes per second at 1x |
| Speed controls | Pause, 1x, 2x, 5x, 10x | 2x active | Exactly one is active. Pause is the state on load |
| Credits | Stock and net per day | 1,524 +611/d | Net can be negative; show that as bad |
| Manpower | Stock and net per day | 641 +209/d | |
| Materials | Stock and net per day | 535 +192/d | |
| Energy | Stock and net per day | 259 +88/d | Net can be negative |
| Research | Points per day only | 158/d | No stock; it flows straight into projects |
| Morale | 0 to 100% plus a word | 62% Steady | See section 9 |
| Unity | 0 to 100% plus a word | 58% Cooperative | See section 9 |
| Shortage warning | Only when credits or energy hit zero with negative income | Shortage: units fight at 75% | Bad color |
| Decision alert | Only while an event awaits an answer | Decision needed: Rolling Blackouts (31h) | Button. Reopens the decision dialog. Must be hard to miss |
| War status | Before landing: countdown. After: Elven stage and mega cities held | Elven fleet arrives in 23d 22h / Elven: Learning: siege weapons appear · Mega cities held 5/6 | The single most important line in the bar |
| Save | Button | Save | Saves to the browser. Game also autosaves daily |
| New game | Button | New game | Opens the start screen with a Cancel option |

Each of the five resources, plus morale and unity, needs its own icon.

## 4. The map

A top-down 3D view. The camera pans by dragging and zooms with the wheel, from the whole world
down to a single territory. It does not rotate.

### Territories

57 land territories and 13 sea zones, listed with ids and positions in `src/data/map.ts`.

| Kind | Count | How the placeholder draws it | What it must communicate |
|---|---|---|---|
| Mega city | 6 | Large disc, thick owner ring, small skyline, bold uppercase label | The main objectives. Must dominate at any zoom |
| City | 43 | Disc colored by terrain, owner ring, label | Builds units, produces resources |
| Region | 8 | Same as city, dimmer label | Raw resources only, cannot build |
| Sea zone | 13 | Translucent blue disc, italic label | Ships and aircraft only |

Every land territory shows:

- **Terrain**: one of plains, forest, mountains, desert, urban. Must be recognizable on the
  map itself, not only in the panel.
- **Owner**: Earth or Elven. Changes during play.
- **Name label**.
- **State overlays**, any of which can be active at once: selected, landing incoming (with a
  "Landing in 14h" tag), battle in progress, being captured, fortified (levels 0 to 4, not
  shown on the map yet and should be), on strike (not shown on the map yet and should be).

Links between neighboring territories are drawn as lines: land routes and sea routes look
different. A few links wrap around the map edge (Pacific) and are not drawn at all yet.

### Units on the map

Units stand beside their territory, Earth forces on one side and Elven on the other, one model
per unit type with a count badge (×3). Fixed structures (batteries, Spires) sit on the
territory itself. Ground and naval units follow links. Aircraft fly straight across the
map, wrapping at the Pacific edge. At close and regional zoom, moving aircraft
bank into their heading, climb, cruise and descend above a ground shadow.
The renderer interpolates between hourly updates.

Selecting aircraft draws two spherical distance boundaries centered on the
home base, including wrapped sections at the map edges and polar distortion.
The turquoise line marks combat radius and the dashed blue line marks full
rebase range. Both shrink with fuel and use the shortest selected reach.
A missile has one launch circle. Cyan rings mark legal move destinations.
Orange indicates combat support. Clear selection to hide the overlays.
A refused flight gives distance, reach and whether refuelling would help.

#### Air orders and warnings

Each aircraft row shows home, fuel meter, remaining strikes and status.
Parked and Refuelling show readiness, with time to full fuel. Outbound,
On station, Striking and Returning describe active missions. Unit details
show full capacity, combat radius, service time and strike capacity. Missile
details show range and interception limits.

- Use Rebase for a friendly base, or move to a non-base to patrol. Recall
  sends an aircraft home early. Missiles only offer Attack.
- Attack pauses time and highlights eligible territories in red. Select one
  to see counts, weakest-member HP, projected focused damage and any enemy
  fortification. The missile preview shows the local interception chance.
  Choose a row and confirm. Escape or right-click cancels at any stage.
- Nuclear review covers the entire territory. Check ownership, affected
  units on both sides, infrastructure, fallout and political costs. Type
  `CONFIRM` to enable the separate launch button. A 3.2-second pause shows
  the detonation before the newspaper. A yellow-green map overlay, top bar
  warning and territory countdown remain while fallout is active.
- Review shows estimated morale, unity and retaliation risk. The top bar
  and map count down to impact. Afterward a crater persists while the panel
  shows remaining recovery hours and reduced yield. Fallout is separate.
- A battle result stays at the site for six hours. The log gives both losses
  and duration. Notable results also run in the Dispatch.
- In Intel, Automatic fortification sits beside production policy. The
  territory panel shows eligibility, queued priority or the reason for a
  delay. Exclude individual territories or take over paid work manually.

At world zoom the models are specks. Design a **zoomed-out representation**: compact stack
markers showing faction, rough strength, and whether the stack is moving or fighting.

### Map states to design

| State | Trigger |
|---|---|
| Selected territory | Left-click |
| Valid move target | Reachable labels are underlined. Cyan rings indicate flight destinations |
| Planned route | Dashed gold lines show ordered legs from the selected origin |
| Landing warning | Revealed 6 to 96 hours ahead depending on research and doctrine |
| Battle | Both factions present |
| Capture progress | 0 to 6 hours, shown as a filling ring or similar |
| Spire present | The beacon is the enemy's key asset; it should be visible from far out |

## 5. Territory panel (left)

Shows the selected territory. Four variants.

### 5a. Nothing selected

Title "Earth", subtitle "Chapter 1: Defense of Earth", and five short how-to-play lines. This
is the only tutorial in the game; consider a better first-time experience.

### 5b. Land territory held by Earth

| Block | Content | Example |
|---|---|---|
| Header | Name, kind, terrain | Lagos · Mega city · Urban |
| Terrain note | One sentence | Street fighting favors infantry. Armor is vulnerable. |
| Ownership | Holder and defense bonus | Held by Earth forces · Defense bonus 35% |
| Capture warning | Only while being captured | Being captured: 3/6h |
| Landing warning | Only when a landing is revealed here | Elven landing in 14h (6 units). Batteries here will shoot down 35%. |
| Yield | Five numbers per day | 45c · 12 mp · 10 mat · 8 en · 12 res |
| Fortification | Level, cap, progress, and a button with cost | Fortification 1/3 (building, 9h) · Fortify 60c · 40 mat |
| Your units | One row per unit type | see below |
| Elven forces | One row per unit type, if any | Walker ×2 · 64% |
| Production | Queue, then buildable units | see below |

**Unit row**: unit name (opens the unit info panel), count, average health %, "moving" flag,
and a selector to choose how many to order: minus, number, plus. Structures show "fixed"
instead of a selector. Below the rows: All, None, and the hint "then right-click a
destination". Orders are given by right-clicking a territory on the map.

**Production**: up to 5 queued items, each with name, time left (first item) or "queued", and
a cancel button. Then one row per unit the player can build here: name (opens unit info) and a
button showing the cost. A button is disabled with a reason when the player cannot afford it,
the queue is full, or the unit needs a coastal city. Units locked by research are listed by
name at the bottom. Mega cities show "double speed". A city on strike shows a warning and
builds nothing.

There are 13 buildable Earth units. Design the production list for all 13 visible at once.

### 5c. Land territory held by the Elven

Header, terrain note, ownership, Earth units present (with selectors), Elven units present.
No yield, fortification, or production.

### 5d. Sea zone

Header, terrain note, Earth ships and carried units, Elven units present.

## 6. Command panel (right)

Four tabs: **Research**, **Doctrine**, **News**, **Log**. The News tab shows an unread count.

### 6a. Research tab

Two trees side by side or stacked: **Technology** and **Military**. Each researches one
project at a time, and both run at once. Each tree has two tiers; every tier 2 item needs a
specific tier 1 item. Full list in `src/data/tech.ts` (10 technology, 12 military).

Each item shows: name, one-line effect, and one of these states:

| State | Shown as |
|---|---|
| Researched | "Done" |
| In progress | Percent and a progress bar |
| Available | "Research" button (or "Resume" if partly done) |
| Locked | Disabled button and the reason: "Needs Field Artillery." |

If a tree has nothing in progress, it shows the warning "Nothing being researched." This
matters: idle research is wasted, so make it prominent.

Design this as a real tree with connecting lines from each tier 1 item to its tier 2 child.

### 6b. Doctrine tab

Earth's political and military choices. One doctrine is adopted at a time; each takes a fixed
number of days. Some choices are **mutually exclusive**: adopting one permanently closes the
other and everything beneath it. There is not enough time in a campaign to take everything.

This is the centerpiece screen for strategy and deserves a **full-screen tree view** in the
final design. The placeholder is a list in the side panel.

**Tree layout.** Each doctrine has a column and row in `src/data/doctrines.ts`:

| Row | Col 0 | Col 1 | Col 2 | Col 3 | Col 4 | Col 5 | Col 6 | Col 7 |
|---|---|---|---|---|---|---|---|---|
| 0 | | | | | Emergency World Summit | | | |
| 1 | United Military Conference | Sovereign Commands | Mobile Warfare | Massed Firepower | Defense in Depth | Total Mobilization | Free Press Charter | Global Observation Network |
| 2 | Joint Strike Doctrine | Fortress Earth | Deep Strike | Grand Battery | Elastic Defense | War Economy | War Bonds Drive | Know Your Enemy |
| 3 | Combined Arms Academy | Home Guard | | | | | | |

Branches: **Command** (cols 0 to 1), **Warfare** (cols 2 to 4), **Society** (cols 5 to 6),
**Intelligence** (col 7). Every row 1 doctrine needs the Summit. Each lower doctrine needs the
one directly above it.

**Exclusive groups** (pick one, the rest close):

- United Military Conference or Sovereign Commands
- Mobile Warfare or Massed Firepower or Defense in Depth
- Total Mobilization or Free Press Charter

Draw exclusivity clearly, for example a bracket or a crossed link joining the rivals.

**Each doctrine shows**: name, days to adopt, one-line effect, a line of flavor text, and its
state:

| State | Meaning | Placeholder |
|---|---|---|
| Adopted | Done, effects active | "Adopted", name in good color |
| In progress | Being adopted now | Percent, progress bar, time left, Cancel button (progress is lost) |
| Available | Can start now | Button labelled with the days |
| Locked | Needs its parent, or another doctrine is in progress | Disabled button with the reason |
| Closed | A rival was chosen; never available this game | "Closed", dimmed |

An available doctrine that would close others also shows a warning: "Closes Sovereign
Commands." Before the player commits to an exclusive choice, the final design should ask for
confirmation and name what will be closed.

If no doctrine is in progress, the tab shows the warning "No doctrine is being adopted."

All 20 doctrine slots have icons. The capstone changes insignia by Society path.

### 6c. News tab

A list of every issue of **The Earth Dispatch**, newest first. Each row: date, WEEKLY or
EXTRA, a "new" mark if unread, and the headline. Clicking opens the newspaper (section 7c).

### 6d. Log tab

A plain chronological list of everything that happened, newest first: date and one line.
Lines are neutral, good, or bad. Up to 80 lines. Examples: "Research complete: Field
Artillery.", "Elven forces landed at Dakar (2 shot down on approach).", "Tokyo has fallen to
the Elven.", "A general strike has shut down Paris for two days."

## 7. Modal screens

A modal pauses the game. Only one is open at a time.

### 7a. Start screen

Title, "Chapter 1: Defense of Earth", a three-sentence premise, and buttons: **Continue**
(only if a save exists, shows the saved date), **New game**, and **Cancel** (only when opened
from the top bar). This is the game's title screen and needs key art.

### 7b. Unit info panel

Opened by clicking any unit name. Shows the unit's name (in its faction color), one-line
role, a **rotating 3D preview of the model** (400 × 220 in the placeholder), and a stat table:

Class · Health · Armor % · Attack vs infantry · Attack vs armor · Attack vs air · Attack vs
ships · Attack vs structures · Range (own or adjacent territory) · Speed (km/h or Fixed) ·
Cargo (transports) · Landing defense (batteries) · Cost · Build time · Upkeep · Unlocked by ·
Upgrade path. Elven units show "First appears" instead of cost rows.

The five attack values are the heart of the combat system. Design them so a player can see at
a glance what a unit is good against, for example five icon-and-bar pairs.

### 7c. Newspaper

The Earth Dispatch, drawn as a newspaper front page. This is the game's voice: it tells the
player how the war is going in human terms.

| Part | Content | Length |
|---|---|---|
| Masthead | THE EARTH DISPATCH | fixed |
| Dateline | Date · WEEKLY EDITION or EXTRA EDITION · issue number | |
| Headline | All caps | 9 to 32 characters. Examples: TOKYO FALLS · THEY ARE HERE · FACTORIES RUN THROUGH THE NIGHT |
| Deck | One line under the headline | up to 80 characters |
| Stories | 1 to 6, each a short title and one paragraph | title up to 35 characters, text 80 to 330 characters |
| Footer | Public confidence % and Allied cooperation % at time of printing | |

**Weekly editions** print every 7 days with 3 to 6 stories: Countdown or From the Front, Know
the Enemy, The Home Front, Council and Science, and up to three stories about decisions the
player made that week. **Extra editions** open automatically when something big happens: fleet
detected, the landings, each mega city lost or liberated, the first Spire destroyed, each time
the Elven adapt, and the end of the war. Extras have 1 or 2 stories.

Design both layouts. Extras should feel urgent. A headline photograph or illustration slot
would add a great deal; there are about 15 distinct headline situations (listed in
`src/game/society.ts`), so a small set of illustrations could cover them.

### 7d. Decision dialog

A random event that needs the player's answer. There are 21 events in `src/data/events.ts`.

| Part | Content | Length |
|---|---|---|
| Tag | DECISION REQUIRED · hours left to answer | counts down from 48h |
| Title | Event name | up to 35 characters |
| Text | The situation | 140 to 240 characters |
| Options | 2 or 3 choices. Each has a label and its effects | label up to 30 characters |
| Effects line | Per option | Credits -150 · Unity +8 |
| Blocked option | Disabled, with reason | Not enough credits. |
| Warning | What happens if ignored | Unity drops by 3 |
| Decide later | Closes the dialog; the top bar alert stays | |

Effects use these eight labels: Credits, Manpower, Materials, Energy, Research, Morale, Unity,
and "Next Elven wave delayed". Show them with icons and make gains and losses obvious.
Options are real trade-offs, not good versus bad, so do not style one as the default.

Each event could carry an illustration; 21 would be needed.

### 7e. End screens

**Victory**: "EARTH IS RETAKEN", the date, and a line pointing to Chapter 2. **Defeat**:
"EARTH HAS FALLEN" and the reason, which is either all six mega cities lost or morale
collapsing to zero (capitulation). After the pledge show the last free city or expired exile ending instead. Buttons: New game, Look at the map. Both need key art.

## 8. Toasts

One short line at the bottom center for about 3.5 seconds. Used for refused actions ("No land
route. Land units need transport ships (6 units each) to cross the sea."), "Game saved in this
browser.", and new weekly editions ("THE LINE HOLDS — new edition in the News tab."). Design an
error style and a neutral style.

## 9. Morale and Unity

Two meters the player manages throughout the war. Both run 0 to 100 and are neutral at 60.

| | Morale | Alliance Unity |
|---|---|---|
| Means | The public's will to keep fighting | How well Earth's nations work together |
| Affects | Credits and manpower income, and combat strength | Materials and research income, and combat strength |
| Rises with | Liberating territory, destroying Spires, enemy losses, some decisions and doctrines | Shared-command doctrines, conciliatory decisions |
| Falls with | Losing territory (a mega city is a heavy blow), own losses, shortages, harsh decisions | Disputes, favoritism, indecision (ignored events), losing mega cities |
| At zero | Capitulation unless Never Surrender has set a floor | No loss, but heavy penalties |

| Range | Morale word | Unity word | Placeholder color |
|---|---|---|---|
| 75 to 100 | Defiant | United | Good |
| 50 to 74 | Steady | Cooperative | Good |
| 25 to 49 | Shaken | Strained | Warning |
| 0 to 24 | Breaking | Fractured | Bad |

Below 25 morale a general strike can shut a city down for up to two days.
Both meters show a 24-hour trend. Select either to see the target, combat and
income effects, and applied changes by source over 24 and 168 hours.

Open Ministry of Information from that screen. The card shows credibility,
funding levels, daily prices and benefits, two slots, fatigue, hours remaining,
stop controls and hidden stories with leak times. An editorial decision pauses
play and quotes the actual loss, possible refund and leak stakes. The official
version runs immediately on suppression. A leak triggers an extra.

The bottom of Doctrine shows Never Surrender from the start. Check marks
distinguish finished branch requirements and live world conditions. Its name,
badge and effects reflect Society. Click the 12-day button when eligible.
The top bar counts down exile. The defeat screen names the pledge and cause.

## 10. Icons## 10. Icons needed

Deliver as SVG, single color plus optional accent, legible at 16 px and 32 px.

| Set | Count | Items |
|---|---|---|
| Resources | 5 | Credits, manpower, materials, energy, research |
| Meters | 2 | Morale, unity |
| Unit classes | 5 | Infantry, armor, air, ship, structure |
| Terrain | 6 | Plains, forest, mountains, desert, urban, ocean |
| Territory kinds | 4 | Mega city, city, region, sea zone |
| Map states | 6 | Landing incoming, battle, capturing, fortified, strike, Spire |
| Controls | 9 | Pause, 1x, 2x, 5x, 10x, save, new game, close, cancel |
| Units | 37 | One per unit, for lists and zoomed-out map markers. Ids in `docs/ASSET_SPEC.md` |
| Technologies | 22 | One per item in `src/data/tech.ts` |
| Doctrines | 20 | One per item in `src/data/doctrines.ts` |
| Factions | 2 | Earth forces, Elven |

Optional illustrations: 21 events, about 15 newspaper headline situations, start screen,
victory, defeat.

## 11. What to deliver

Put everything in `design/ui/` in the repository.

| File | Content |
|---|---|
| `tokens.json` | Colors, type scale, spacing, radii, shadows, as named design tokens |
| `style-guide.pdf` or `.png` | Panels, buttons in all states (normal, hover, active, disabled), tabs, rows, progress bars, meters, badges, tooltips |
| `mockups/*.png` | One per screen and state listed below, at 1920 × 1080, plus the main screen at 1366 × 768 |
| `icons/*.svg` | The sets in section 10, named by id (for example `unit-tank.svg`, `doctrine-world_summit.svg`) |
| `fonts.md` | Fonts used, with license. They must be free to embed in a web game |

Mockups required:

1. Main screen, nothing selected, preparation phase
2. Main screen, Earth mega city selected with units and a production queue
3. Main screen during the invasion: a battle, a landing warning, an Elven-held territory selected
4. Research tab with items in every state
5. Doctrine tree, full screen, with doctrines in every state including a closed branch
6. News tab list
7. Newspaper, weekly edition
8. Newspaper, extra edition
9. Decision dialog with three options, one of them blocked
10. Unit info panel, one Earth and one Elven unit
11. Start screen
12. Victory and defeat screens
13. The map at three zoom levels: world, continent, single territory

## 12. Coming later (concept art only for now)

These are not built. They are described in `docs/DESIGN.md` and `docs/ROADMAP.md`, and the
visual language chosen now has to stretch to them:

- Fleet management: individual ships, grouped into fleets, each showing what it carries.
- Planetary assault: choosing between suppressing defenses, invading, bombarding from orbit,
  and blockading.
- Solar system view with tile-based space, shipyards, orbital defenses, and mining outposts.
- Planet seen from orbit with conquerable surface areas.
- Galaxy map.
