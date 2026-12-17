# 05. The strategy layer

Where the player spends most of their time between operations: deciding what the country
becomes. Four long-term systems (agenda, research, doctrine, laws), one short-term system
(decisions), and the economy that pays for all of it.

## 1. National meters and currencies

| Name | Kind | Source | Spent on or affects |
|---|---|---|---|
| Morale | Meter 0 to 100 | Existing rules | Income, combat, strikes, capitulation |
| Unity | Meter 0 to 100 | Existing rules | Income, combat, coalition |
| Mandate | Currency | +2 per day, modified by unity, agendas, advisers | Laws, decisions, appointments |
| Command points | Currency, cap 100 | Regenerates daily | Commander abilities |
| Army, air and fleet experience | Currency | Combat, exercises | Template edits, doctrine |
| Dollars | Currency | Existing treasury and inflation rules | Upkeep, programs, construction top-ups, Ministry campaigns |
| Manpower | Pool | Population × conscription law | Divisions and reinforcement |
| Materials | Flow per day | States | Production lines |
| Fuel | Stock with a cap | Refined from energy; replaces the Energy resource | Vehicles, aircraft, ships |
| Rare materials | Flow per day | A few states, and Elven wreck salvage | Advanced equipment |
| Research | Slots, not points | Agendas, campuses | The research tree |
| Industry | Factories | States | Construction and production |

Morale and unity keep their ledgers. Every other number in the top bar opens the same kind
of breakdown.

## 2. The agenda tree

The national program. It replaces the current doctrine tree as the centerpiece screen and
absorbs its political half.

- **One agenda at a time.** Each takes 35 or 70 days (a few capstones 105).
- **Size**: about 80 agendas per mode at launch, in six branches.
- **Structure**: prerequisites (all-of or any-of), mutually exclusive groups, and a few
  agendas hidden until a condition is met (first contact, first mega city lost, first Spire
  destroyed, first fleet shot down).
- **Rewards**: factories, research slots, research bonuses, national traits, templates,
  commanders, decisions unlocked, laws unlocked, events, doctrine discounts.
- **Time pressure**: 120 days of preparation is room for two or three agendas before
  contact. Nobody finishes the tree in one war.
- **Conditions**: some agendas need a state of the world: a morale level, a coalition
  partner's support, a technology, a held city.

### Branches

| Branch | Theme | Exclusive choice inside | Ends in |
|---|---|---|---|
| Command | Who leads Earth's forces | United Military Conference or Sovereign Commands (existing) | Combined Arms Academy or Home Guard |
| Industry | What the economy is for | Arsenal of Earth (mass output) or Precision Industry (quality and research) | War Economy or Salvage Economy |
| Society | What is asked of the people | Total Mobilization or Free Press Charter (existing) | Feeds Never Surrender |
| Science | Where research goes | Catch Up (copy Elven technology) or Leap Ahead (own programs) | Orbital Defense, then the space program of Chapter 2 |
| Intelligence | Knowing the enemy | Observation or Infiltration | Know Your Enemy; reveals Elven plans and templates |
| Strategy | How the war is fought | Hold Everything, Fortress Lines, or Deep Battle | Unlocks plan bonuses: line preparation, withdrawal quality, or offensive preparation |

- **Never Surrender** stays as the capstone beneath the branches with its existing
  requirements, variants and costs.
- **The Strategy branch is new** and matters most to this redesign. Fortress Lines makes
  prepared lines and withdrawals stronger; Deep Battle raises the preparation cap and
  exploitation speed; Hold Everything strengthens Hold posture and morale from held ground
  but weakens withdrawals. The choice sets the player's style for the war.
- **Modes**: Unified Earth has one tree. US President has the United States tree, with a
  Coalition branch replacing Command (alliances, lend-lease, joint commands). Other
  playable nations can get their own trees later.
- The existing 20 doctrines are placed in these branches with their current effects.

## 3. Research

- **Slots**, not a points pool: 3 at start, up to 6 from agendas and research campuses.
  Each slot works on one project.
- **Tree**: about 120 projects in tabs, laid out by tier in columns so prerequisites read
  left to right.

| Tab | Contents |
|---|---|
| Infantry and support | Small arms, support weapons, each support company |
| Armor and vehicles | Carriers, tanks, generations |
| Artillery and air defense | Guns, rockets, precision, theater defense |
| Air | Fighters, strike, bombers, transports, AWACS, stealth |
| Naval | Each ship class, sealift |
| Engineering | Fieldworks, bridging, radar, electronics, logistics |
| Industry | Factory output, efficiency, construction, extraction, rail |
| Strategic | Orbital tracking, orbital defense, cruise and nuclear weapons |
| Salvage | Unlocked by wrecks and captured gear: Elven-derived armor, power, guidance, shields |
| Space | Heavy lift rocketry and what follows, leading to Chapter 2 |

- **Pacing**: tiers have an intended date. Researching ahead of it costs more time.
- **Salvage** is the catch-up mechanism: shooting down fleets and overrunning hosts gives
  research bonuses and unlocks, as today.
- The existing 24 technologies are placed in this tree.

## 4. Doctrine

Separate from agendas: how the forces fight. Three trees, bought with experience, each with
an exclusive opening choice and tracks under it.

| Tree | Opening choice (pick one) | Shapes |
|---|---|---|
| Land | Mobile Warfare, Massed Firepower, Defense in Depth (existing names) | Cohesion, frontage, tactics available, entrenchment, preparation, withdrawal |
| Air | Air Superiority, Ground Support, Strategic Strike | Mission efficiency, sortie rate, losses |
| Sea | Sea Control, Power Projection, Sea Denial | Task force missions, landings, convoy defense |
| Fleet (Chapter 2) | To be designed | Space fleets |

- Each tree has four tracks of five steps. Steps are bought with the matching experience.
- A track step also needs **mastery**: enough fighting of the relevant kind. A country that
  has never retreated in good order cannot max the withdrawal track on paper.
- Switching the opening choice is allowed once, at a heavy cost, and resets the tracks.
- Land doctrine and the Strategy agenda branch reinforce each other but are independent, so
  a player can pair, for example, Fortress Lines with Mobile Warfare for a counterpunch army.

## 5. Laws

Standing national settings. Changing one costs mandate and may need an agenda or a level of
morale or unity.

| Law | Options, mild to severe | Trade |
|---|---|---|
| Conscription | Volunteer, Selective service, General draft, Total levy | More manpower; less industry output and morale |
| Economy | Peacetime, Partial mobilization, War economy, Total war | More arsenals and less consumer industry; morale and dollar costs |
| Press | Free press, Wartime guidance, Censorship | Ties to Ministry credibility and leak risk (existing rules) |
| Trade and aid | Open, Coalition preference, Autarky | Imports and lend-lease against self-reliance |
| Civil defense | None, Shelters, Evacuation plans | Fewer civilian deaths and less morale loss; costs industry |
| Occupation policy (when liberating) | Restoration, Emergency administration | Speed of recovery against unity |

## 6. Decisions

A categorized list of actions with a mandate cost, sometimes a dollar cost, and conditions.
Timed, repeatable with a cooldown, or one-off. This screen absorbs several existing systems:

| Category | Examples |
|---|---|
| Ministry of Information | The existing campaigns, funding level, suppression choices |
| Treasury | Print dollars, war bonds, emergency budget (existing) |
| Mobilization | Call up reserves, emergency factory conversion, requisition transport |
| Front | Evacuate a state, scorched earth, declare a fortress city, relieve a commander |
| Coalition (US President) | Talks, aid, summits, joint command requests (existing) |
| Strategic weapons | Authorize nuclear release, deception operation before an offensive |
| Crisis | Appear when triggered: a strike, a mutiny, a refugee wave. Timed missions with a countdown |

- **Events** stay as they are (a pop-up with choices) and remain rare and consequential.
  Routine choices move here as decisions so the game stops less often.
- **Advisers and appointments**: a cabinet of up to five advisers and three service chiefs,
  each a mandate cost and a standing bonus. Unlocked by agendas.

## 7. Industry

### Factories

| Type | Does |
|---|---|
| Civil industry | Construction, and trade for resources. A share is taken by consumer needs, set by the economy law |
| Arsenals | Produce land and air equipment |
| Shipyards | Produce ships |
| Refineries | Turn energy into fuel |

Factories sit in states, limited by building slots, and are lost or damaged with the state.

### Production lines

- The Production screen is a list of lines. Each line makes one equipment type and has a
  number of factories assigned.
- **Efficiency**: a new line starts low and climbs to a cap over weeks. Switching a line to
  a related type keeps part of it; to an unrelated type, little. Long, stable runs win.
- **Inputs**: materials and rare materials per factory. A shortage slows the line and says
  which resource is short.
- **Output** goes to the national stockpile.
- **Automatic allocation**: a "meet demand" setting lets the staff assign factories to
  cover what templates and queued divisions need, keeping the player's manual lines fixed.
  The existing automatic production policies (Balanced, Quantity, Quality) become presets
  for this.

### Stockpile and logistics screen

- Every equipment type: in stock, needed by divisions in the field, needed by divisions in
  training, daily production, daily losses, and the trend.
- Shortages are flagged with what causes them and a button to open the relevant line.

### Construction

- A queue worked by civil industry: factories, infrastructure, rail, depots, ports,
  airfields, fieldworks, anti-air, radar, facilities.
- Fieldworks along a drawn line can be queued as one item.
- Automatic fortification (existing) feeds this queue within its reserve rule.

### Resources and trade

- Materials, fuel and rare materials come from states; shortfalls can be imported for civil
  industry or received as coalition aid.
- Losing a resource state hurts specific lines, visibly.

## 8. Air war

Aircraft are no longer ordered one squadron at a time.

- **Wings**: groups of one aircraft type, based at an airfield, limited by its level.
- **Missions** are assigned per air region the wing can reach. Coverage of a region depends
  on range from the base.

| Mission | Effect |
|---|---|
| Air superiority | Contests the region. Superiority reduces enemy defense, breakthrough and speed there, protects other missions |
| Intercept | Attacks enemy bombers and raiders |
| Ground support | Adds damage to battles in the region |
| Interdiction | Cuts enemy supply: rail, trucks, depots, Elven supply reach |
| Strategic strike | Damages enemy-held built features and Spires |
| Reconnaissance | Raises intel on the region |
| Air supply | Feeds a pocket or a landing |
| Air transport | Lifts airborne divisions and strategic moves |
| Naval strike | Attacks ships in a sea region |

- **Losses, sortie rate, fuel and airfield damage** are tracked per wing. Fuel is drawn
  from the national stock; the per-aircraft fuel gauge is removed.
- **Elven air** arrives at the escalation stage it does today and contests regions the
  same way.
- **Cruise and nuclear weapons** remain deliberate, targeted decisions (`04`, section 11).
- Close-zoom flight animations are kept as visual flavor over active regions.

## 9. Naval war

- **Fleets** contain **task forces** of ships.
- **Missions** are assigned per sea region.

| Mission | Effect |
|---|---|
| Patrol | Finds the enemy, holds supremacy |
| Strike force | Waits in port and sorties when the enemy is found |
| Shore support | Adds fire to coastal battles and landings |
| Escort | Protects convoys and sealift |
| Landing support | Carries and covers an amphibious landing |
| Blockade | Denies enemy use of a coast |
| Carrier operations | Bases air wings at sea |

- **Supremacy** per sea region decides whether convoys, sealift and landings can pass.
- The Elven have no navy in Chapter 1. The naval system is built to the same model so that
  it carries over to space fleets, where the enemy has one.
- Positions inside a sea zone, built recently, become display only.

## 10. The Elven as an opponent

- **Structure**: hosts in warbands under lords, using the same staff code as the player.
- **Operational plan**: on each landing they pick objectives by value, Earth's industry and
  their own supply needs; raise Spires to extend supply; and mass for one main effort per
  front instead of attacking everywhere.
- **Learning**: the existing escalation stages. Early they attack frontally without combined
  arms and can be beaten by a prepared line. Later they probe for weak sectors, use siege
  hosts against fieldworks, air against supply, and try to encircle.
- **Lords** have personalities (reckless, methodical, raider) that change their plans.
  This covers the roadmap item "Elven doctrine choices of their own".
- **Waves, fleets, orbital victory, talks, retaliation**: unchanged in principle, retuned
  for the new scale.
- **Fog of war**: introduced now. The player sees Elven hosts adjacent to their own
  divisions, in air regions with reconnaissance, and in states with active resistance.
  Elsewhere, last known positions fade.

## 11. Coalition (US President mode)

- Each coalition member owns states, industry, divisions and armies, and runs its own staff.
- The player commands American forces and any armies partners place under joint command.
- Partner armies show their fronts and plans in muted colors. The player can **request**:
  hold this line, fall back to this line, support this offensive, lend this army. Acceptance
  depends on support (existing value), the risk to their homeland, and agendas.
- Lend-lease moves equipment between stockpiles.
- Unified Earth mode skips all of this: one command, lower technology, as today.

## 12. Campaign flow and victory

Unchanged in outline: preparation, first contact, major assaults on a schedule, Spires,
three fleets shot down to win, mega cities and morale to lose, Never Surrender and exile.
Retuned for the new scale. The 120-day preparation is now when the player builds industry,
designs templates, raises armies and digs lines.

## 13. Difficulty and assistance

| Setting | Effect |
|---|---|
| Staff autonomy | Advisory (staff proposes, player approves), Standard, or Full (staff also draws defensive lines and reserves for unassigned armies) |
| Economy assistant | Off, or manages production lines and construction to meet demand |
| Research and agenda assistant | Off, or picks by a chosen national style when a slot is idle |
| Enemy | Elven skill and bonus levels |
| Pause on | A list of events that pause the game, each switchable |

With every assistant on, the game should play itself competently so the player can learn
one layer at a time. With every assistant off, an expert has full control.
