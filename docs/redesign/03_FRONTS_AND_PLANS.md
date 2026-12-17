# 03. Fronts and plans

This is the heart of the redesign. The player draws intent on the map; the staff carries it
out. Everything here applies to an army, or to an army group (which divides the order among
its armies).

## 1. The orders

| Order | Drawn as | What the army does |
|---|---|---|
| Front | A stretch of the border with the enemy | Spreads along it, holds it, follows it as it moves |
| Defensive line | A line anywhere in friendly land | Occupies it, digs in, builds fieldworks |
| Withdrawal plan | An ordered chain of defensive lines with triggers | Falls back from line to line in good order |
| Offensive | An objective line or area in enemy land, with axes | Attacks from its front toward the objective |
| Main effort | A narrow axis inside an offensive, with chosen divisions | Concentrates, breaks through, exploits |
| Encirclement | Two main efforts that meet | Closes a pocket and holds its walls |
| Garrison | A set of states | Guards objectives, ports, airfields, coasts; suppresses resistance |
| Reserve | A rally area behind a front | Waits, rests, and is sent by the staff or the player where needed |
| Landing | A port of origin and a target coast | Prepares, embarks, and assaults from the sea |
| Air landing | An airfield of origin and target provinces | Drops airborne divisions |
| Exercise | None | Trains in place: gains experience, wears equipment |

An army holds one primary order (front, line, garrison or reserve) and may hold queued
orders (a withdrawal plan, an offensive) that wait for execution or for their trigger.

## 2. Fronts

### Creating one

- Select an army, press the Front tool, and click the border with the enemy: the front
  covers the whole contact line the army can reach.
- Or drag along the border to take only a stretch.
- Drag an end handle to extend or shorten it. Two armies' fronts cannot overlap; dragging
  into a neighbor's stretch asks which army gives way.
- Before the invasion there is no enemy border. Fronts can be drawn against a coast
  ("coastal front") or pre-planned against a predicted landing zone, and become live when
  the enemy arrives.

### How it behaves

- A front is a property of the border between controllers, so it moves with the fighting.
  It lengthens, shortens, bends, and splits around pockets automatically.
- The staff divides the front into **sectors** of a few provinces each and assigns divisions
  to sectors.
- Distribution is weighted, not even: more force goes where the enemy is stronger, where
  terrain is open, where objectives lie behind, and where a main effort is planned.
- A share of the army (default 20%, adjustable) is held one province back as the army's
  local reserve, and is fed in where a sector is failing.
- New divisions arriving for the army are placed without disturbing the rest.

### Sector posture

The player can leave the whole front on one posture or paint a posture onto any stretch.

| Posture | Behavior |
|---|---|
| Hold | Do not retreat. Fight until broken. For objectives that must not fall |
| Defend (default) | Hold, but retreat a beaten division and plug the gap with reserves |
| Delay | Give ground when pressed: fight, fall back one province, fight again. Preserves cohesion and costs the enemy time |
| Probe | Small attacks to pin the enemy and reveal strength. Stops at the first serious resistance |
| Attack | Take the next provinces when the odds allow |
| Screen | Minimum force. Report and fall back. For quiet sectors |

Posture is the main lever of manual play. A typical defensive setup is Hold on the cities,
Defend on the rivers, Screen in the mountains.

## 3. Defensive lines

The player can draw a line anywhere in land they control.

- **Drawing**: drag across the map. The line **snaps** to the best defensive course near the
  cursor: rivers first, then ridges and hill chains, then city edges, then state borders.
  Holding a modifier key draws freehand. The line is stored as an ordered list of provinces
  with a facing (which side the enemy is expected from).
- **Quality preview**: while drawing, each stretch is colored by how strong it would be
  (river, terrain, fieldworks, length per division available), and a readout gives total
  length, divisions needed for a solid defense, and the weakest stretch.
- **Occupying**: an army assigned to a line moves to it, spreads by the same sector rules as
  a front, and starts digging.
- **Unoccupied lines** are legal. They are plans: engineers and state construction can build
  fieldworks on them before any division arrives.
- **Named**: every line has a name (auto-named after its river or region, editable), shown
  on the map.

### Prepared positions

| Source | Effect | Speed |
|---|---|---|
| Entrenchment | Each division digs in where it stands, up to its cap | Fast: full in about 10 days; engineers speed it. Lost when the division leaves |
| Fieldworks | Built into the province, levels 0 to 5. Each level is a defense bonus and extra entrenchment cap. Stays when divisions leave | Slow: by divisions with engineers, or by state construction from the Industry screen |
| Fortification | The existing city fort levels, now the top fieldworks levels in urban and mountain provinces | As today, including automatic fortification |
| Obstacle belts | Mines and demolitions in front of a line: slow the attacker and cut his breakthrough for the first days | Built with fieldworks from level 2 |
| Bridges | Prepared for demolition on any line that follows a river | Blown when the line's last unit crosses |

Automatic fortification (already built) is redirected: it now builds fieldworks along the
player's drawn lines first, in the order the lines are ranked, then around objectives.

## 4. Withdrawal plans

The loop the game is built around: give ground, fall back to a prepared line, mass, strike.

### Building one

1. Draw two or more defensive lines, front to rear.
2. With an army selected, press Withdrawal and click the lines in order. Arrows link them.
3. Set the trigger for leaving each line (below). Defaults are sensible.

### Triggers for leaving a line

| Trigger | Fires when |
|---|---|
| On order | The player presses Fall Back |
| Line broken | The enemy holds a set number of provinces behind the line (default 2) |
| Strength | The army's average cohesion or strength falls below a set level |
| Odds | The forecast for the line turns worse than a set ratio |
| Flank | A neighboring army's line has gone and this one would be turned |
| Time | After holding for a set number of days. For pure delay |
| Never | The line is final. Posture becomes Hold |

Several may be set at once; the first to fire wins. An army group can tie its armies
together so they step back as one.

### How a withdrawal runs

- **Rear guard**: a share of the army (default one quarter, chosen from the freshest Line
  divisions) holds on Delay posture while the rest moves.
- **Order of march**: support and artillery first, then infantry, then the rear guard. Mobile
  divisions cover gaps.
- **Speed**: a planned withdrawal moves at road speed on friendly rail and roads, faster
  than the attacker can follow across blown bridges and obstacle belts.
- **Cohesion**: divisions withdrawing under a plan do not suffer the cohesion loss of a
  forced retreat, and recover while they march.
- **Arrival**: divisions take assigned sectors on the next line. If it is a prepared line
  they receive its fieldworks at once and its entrenchment within a day.
- **Demolition**: bridges on the abandoned line are blown, depots are emptied or destroyed,
  and (by decision, with a morale cost) industry can be evacuated or wrecked.
- **Civilians**: evacuating a state ahead of a planned withdrawal saves lives and manpower
  and costs transport capacity. Abandoning a city without notice costs morale.
- **Abandoned ground**: counts as lost territory for morale, softened when the Dispatch can
  report an orderly withdrawal (Ministry rules), and softened further by the Defense in
  Depth doctrine.

### Why the attacker slows down

A withdrawal has to buy something. These rules make it work (numbers in `04`):

- The Elven outrun their supply as they move away from their Spires and landing grounds.
- Their shock bonus from landing expires.
- Each river and obstacle belt costs them time and cohesion.
- Earth's line shortens and thickens as it falls back onto better terrain.
- Earth's production and new divisions keep arriving.

## 5. Offensives

### Drawing

1. Select an army on a front. Press Offensive.
2. Drag an **objective line** in enemy land, or click an **objective area** (a state, a
   city, a Spire). A broad arrow is drawn from the front to it.
3. Optionally add **phase lines** between: the army pauses on each to regroup.
4. Optionally add a **main effort**: drag a narrow axis and assign divisions to it
   (by default, the staff picks the Assault and Mobile divisions).
5. Optionally set **flank guards**: which neighboring armies cover the shoulders.

Nothing moves until the player presses **Execute**.

### Preparation

While an offensive waits, it builds preparation.

| | |
|---|---|
| What it is | An attack and breakthrough bonus for the opening of the offensive |
| Gain | About 2% per day while divisions are in place and supplied; faster with a high Planning commander and Signals |
| Cap | 30%, raised by doctrine and agendas |
| Who owns it | The plan and its sectors, not individual divisions. A division moved by hand within the plan's area keeps it |
| Decay | Falls about 1% per day once the offensive is executing, and 3% per day if the plan is cancelled |
| Supply | An offensive also needs stock: depots serving the front must hold a set number of days of supply, shown as a readiness gauge |
| Visible to the enemy | Massing and preparation raise the chance the Elven notice, unless deception is used (decisions, Intel) |

A **readiness panel** shows, for the plan: preparation, supply stock, force ratio at the main
effort, air support assigned, expected first-week result, and what is still missing.

### Execution

- **Tempo**: Cautious (attack only at good odds, protect cohesion), Steady, Relentless
  (accept losses to keep moving).
- **Concentration**: the staff masses the main effort on the fewest provinces that the
  frontage rules allow, and attacks elsewhere only to pin.
- **Exploitation**: when a province falls and the next is weakly held, Mobile divisions go
  through at once without waiting for the line; Line divisions follow and hold the walls of
  the breach.
- **Phase lines**: on reaching one the army stops, re-forms a front and waits for cohesion
  and supply to pass a threshold, or for the player.
- **Culmination**: the staff warns when the offensive is running out of cohesion, supply or
  flanks, and recommends stopping. The player can set it to halt automatically.
- **On the objective**: the army forms a new front there and reports.

### Encirclements

- Draw two main efforts that meet; the staff recognizes the pocket and marks it.
- When the pocket closes: Mobile divisions hold the outer ring, Line divisions the inner.
- Pocketed enemy divisions are out of supply at once (`04`). The staff reduces the pocket on
  a chosen tempo.
- The Elven can be pocketed, and so can Earth. A pocket around a Spire is a siege: the
  Spire supplies its defenders until it falls.

## 6. Reserves

- An army on Reserve rests behind a front at a rally area the player picks.
- **Strategic reserve**: reserve armies can be put at the disposal of an army group or the
  high command. The staff commits them to plug a breakthrough, reinforce a failing sector,
  or exploit a success, by posture: Hold back (player only), Plug gaps, or Free.
- Moving a reserve is strategic movement: by rail at high speed, limited by rail level.
- The single most useful thing a new player can do is keep one army in reserve. The
  tutorial says so.

## 7. Garrisons and rear security

- Assign an army to states. Tick what to guard: objectives, ports, airfields, coasts,
  depots, rail.
- Garrison divisions distribute themselves and suppress resistance and Elven raiders.
- Coastal garrisons react to landing warnings by concentrating on the threatened coast.

## 8. The staff AI

The staff is the system that turns orders into division movements. Its quality is the
quality of the game. Requirements:

### Stability

- A division assigned to a sector stays there. The staff may move it only if the move
  improves the plan's score by more than a threshold, or to plug a breach, or on a new order.
- No division is moved sideways along a front more than once in a set period unless the
  front itself has changed length by more than a set amount.
- A division that is entrenched is worth more where it is; the score counts the
  entrenchment it would lose.
- When a front changes, the staff shifts the fewest divisions needed.

### Judgment

- Before attacking a province the staff runs the same forecast the player sees and attacks
  only if it meets the tempo's threshold.
- Tired divisions are rotated out to the local reserve and fresh ones in, a few at a time.
- Templates are used by role: Line holds, Assault breaks in, Mobile exploits, Garrison
  never goes to a front unless ordered.
- Terrain is respected: armor is not sent into mountains or across major rivers without
  engineers; mountain infantry is preferred in mountains.
- Supply is respected: no more divisions are sent into an area than its supply can feed,
  unless the player overrides.

### Explanation

- Every staff action carries a one-line reason: "Moved 14th Infantry to the Rhine sector:
  enemy massing opposite", "Pulled 3rd Armored out: cohesion 22%".
- Reasons show on hovering a division, in the army panel, and in a filterable staff log.
- The readiness panel says what a plan lacks in plain words.

### Determinism and cost

- The staff is part of the rules engine: deterministic, seeded, no renderer access.
- It plans per army on a fixed schedule (proposed: sector assignment every 6 hours, attack
  decisions every hour), not every tick for every division.
- The Elven use the same staff code with their own priorities (`05`).

## 9. Stepping in by hand

The player may always command directly. It is never required and never punished.

- Selecting divisions and right-clicking a province gives a manual order. Those divisions
  are marked "under direct command" and the staff leaves them alone until released, or until
  their manual order completes (a setting).
- Manual moves inside the plan's area keep preparation.
- A division can be pinned to a province ("hold here"), which the staff respects.
- Battalions are never commanded. The smallest object is the division.

## 10. What the player sees

Detailed in `06_UI_SPEC.md`. In short:

- **Fronts**: a solid band along the border in the army's color, with tick marks where
  divisions stand, thicker where posture is Hold, dashed where Screen.
- **Defensive lines**: a toothed line facing the enemy; hollow if unoccupied; with small
  pips for fieldworks level.
- **Withdrawal plans**: thin arrows linking lines, with the trigger as a small tag.
- **Offensives**: broad translucent arrows to the objective; a narrow bright arrow for the
  main effort; phase lines as dashed lines. Dim while waiting, bright while executing.
- **Pockets**: outlined and labelled with the trapped force.
- **Orders toolbar**: at the bottom when an army is selected, one button and one key per
  order in section 1, plus Edit, Delete, Execute and Tempo.

## 11. Worked example

Elven hosts are expected on the French Atlantic coast. Before the landing the player:

1. Draws line "Loire" along the Loire and line "Seine" along the Seine. Both snap to the
   rivers. The readout says Loire needs 14 divisions, Seine 11.
2. Gives First Army a coastal front from Brest to Bordeaux, posture Delay.
3. Gives First Army a withdrawal plan: coast, then Loire (leave when broken or at 40%
   cohesion), then Seine (final).
4. Has engineers and state construction build fieldworks on Loire and Seine.
5. Keeps Second Army (armor) on Reserve near Orléans, posture Hold back.

The Elven land with shock. First Army delays, falls back across the Loire, blows the
bridges. The Elven attack across the river at a 50% penalty against fieldworks, outrun their
supply, and stall. The player draws an offensive for Second Army from the Loire's eastern
end toward Nantes with a main effort, waits two weeks for preparation and supply, and
executes. The pocket closes on the coast and the Spire behind it is besieged.

The player gave about ten orders in a month of game time and moved no division by hand.
