# Starforge redesign: Theater Command

**Phase 5 is playable.** This is the original proposal. See [Progress](PROGRESS.md) for implementation evidence and [Delivery roadmap](08_DELIVERY_ROADMAP.md) for reviews, gaps and Phases 6–10.

This folder specifies a rework of how Starforge is played. The setting, the Elven, the home
front, the newspaper and the story stay. What changes is the level the player commands at.

| File | Covers |
|---|---|
| `00_OVERVIEW.md` | Vision, what changes, what stays, reference study, glossary |
| `01_MAP.md` | Provinces, states, regions, rivers, terrain, infrastructure |
| `02_FORCES.md` | Equipment, division templates, recruitment, reinforcement, command structure |
| `03_FRONTS_AND_PLANS.md` | Front lines, defensive lines, staged withdrawal, offensives, the staff AI |
| `04_COMBAT_AND_SUPPLY.md` | Province battles, frontage, cohesion, retreat, encirclement, supply |
| `05_STRATEGY.md` | Agenda tree, research, doctrine, laws, decisions, industry, air, sea, the Elven |
| `06_UI_SPEC.md` | Every screen of the new interface |
| `07_BUILD_PLAN.md` | Build phases, migration from the current code, tests, performance |
| `ASTRA_PROMPT.md` | The prompt that starts Astra 6.3 on this work |

## 1. The change in one paragraph

Today the player selects stacks of units and orders each one from tile to tile across 270
territories. After this redesign the player is a theater commander. The map has thousands of
provinces. Forces are divisions built from templates the player designs, grouped into armies.
The player draws front lines, defensive lines and offensives on the map and the staff moves
the divisions. Factories fill divisions with men and equipment automatically. Long-term
choices in an agenda tree, a research tree and a doctrine tree shape what kind of war the
player can fight. The player's time goes to where the line should be, where the reserves
are, and what the country builds next.

## 2. Design pillars

1. **Command fronts, not units.** One action should move an army. No order in normal play
   targets a single division unless the player chooses to step in.
2. **Trade space for time.** The war should move in phases: the invader arrives stronger,
   Earth gives ground to a prepared line, gathers strength behind it, and strikes back. The
   rules must make each of those the right decision at the right moment (section 4).
3. **Preparation decides battles.** Lines dug in advance, reserves in the right place,
   supplies stocked and a plan rehearsed should beat raw numbers.
4. **Long choices shape the war.** The agenda, research and doctrine trees are mutually
   limiting. Two campaigns with different trees should play differently.
5. **The staff is competent and explains itself.** Automated behavior is stable, predictable
   and tells the player why it did something. The player can always override it.
6. **One model from Earth to the stars.** Provinces, formations, fronts, supply and plans
   are general. The same rules drive fleets in orbit and across systems (section 6).
7. **An original game.** Starforge takes the idea of plan-driven grand strategy. Its look,
   layout, names, art, text and numbers are its own (section 7).

## 3. What changes and what stays

| Area | Today | After |
|---|---|---|
| Map | 199 land territories, 71 sea zones | About 2,400 land provinces in 199 states, about 350 sea provinces in 71 sea regions, about 40 air regions |
| Rivers | Not modelled | Major and minor rivers on province borders; crossing them is costly |
| Forces | Individual units in stacks | Divisions built from templates; armies; army groups; theaters |
| Orders | Per-stack move, attack, stance | Front lines, defensive lines, withdrawal plans, offensives, garrisons, reserves |
| On the map | 3D unit models and stack counters | Division, army and army-group counters by zoom; front lines; plan arrows; battle markers. Models appear only at close zoom and in panels |
| Combat | All units in a territory fight hourly | A battle per contested province, limited by frontage, decided by cohesion and strength |
| Retreat | Optional stance | Core rule. Beaten divisions fall back; cut-off divisions are destroyed |
| Supply | None | Supply flows from the capital through depots along rail and road; range and capacity limit both sides |
| Production | Per-city unit queues | National industry: factories on production lines fill a stockpile; divisions draw from it |
| Recruitment | Buy a unit | Queue divisions of a template; they train, deploy to an army, and reinforce automatically |
| Long-term choices | 20 doctrines, 24 techs | Agenda tree of about 80 items, research tree of about 120, doctrine trees for land, air and sea, laws, decisions |
| Aircraft | Per-squadron orders with fuel | Air wings on missions over air regions; range from base decides coverage |
| Navy | Fleets positioned inside sea zones | Task forces on missions over sea regions |
| Auto commander | Guards cities or counterattacks | Replaced by plans and the staff AI |

Kept as they are, with their hooks moved to the new systems: morale and unity, the Ministry
of Information, events, The Earth Dispatch, Never Surrender, the US President coalition,
nuclear strikes and asteroid retaliation, orbital defense and fleet shoot-downs, casualties,
city districts and panoramas, the treasury and inflation.

Retired: stacks, the selection tray, split and lock, per-unit stances, waypoints, fleet
positions inside sea zones, per-aircraft fuel and patrol orders, city production queues, the
auto commander. Their tests are removed with them. Old saves cannot be loaded.

## 4. The intended shape of a campaign

The redesign exists to produce this arc. Each phase is caused by rules, not scripted.

| Phase | What the player does | Rule that causes it |
|---|---|---|
| Preparation | Choose agendas, build industry, design templates, raise armies, dig lines on rivers and ridges behind the likely landing zones | 120 days before contact; lines gain strength with time and engineers |
| Shock | Hold what can be held, abandon what cannot, pull back in good order | Elven hosts land with a temporary shock bonus and full supply; forward lines are thin |
| Withdrawal | Fall back by stages to a prepared line, trading provinces for time | Withdrawal plans; divisions that retreat in order keep their cohesion; prepared lines give large defensive bonuses |
| Stabilization | Hold the line, rotate tired divisions, rebuild, cut Elven supply | Elven supply thins with distance from their Spires; their shock bonus expires; Earth production ramps |
| Build-up | Mass reserves behind one sector, stock supplies, rehearse the plan | Preparation bonus grows while a plan waits; supply must be stockpiled for an offensive |
| Counteroffensive | Break the line at a chosen point, encircle, destroy Spires | Breakthrough, encirclement and out-of-supply rules; Spires are the Elven supply sources |
| Liberation or collapse | Repeat on each front until the last fleet is shot down, or lose the will to continue | Existing victory, morale and Never Surrender rules |

If playtests show wars being won on the beaches or lost in the first week, the numbers are
wrong. Balance targets are in `07_BUILD_PLAN.md`.

## 5. Reference study

Reference: Hearts of Iron IV (Paradox Development Studio). I studied its systems from
tutorial and guide material and from my own knowledge of the game. The official wiki could
not be read during this study, so exact numbers from that game are not relied on anywhere in
this spec; Starforge's numbers are its own and will come from simulation.

Footage watched, with frames inspected at each chapter:

- "How to Use Every Battle Plan" (Fisch Noices): https://www.youtube.com/watch?v=sVss1eOZwpw
- "Hearts of Iron IV: Complete Beginners Guide 2025" (official channel):
  https://www.youtube.com/watch?v=WCqXIRRVZIY

No screenshots of that game are stored in this repository. They are someone else's
copyrighted art and this repository is public. The observations below are in words.

### What that game does that Starforge adopts as ideas

| Observed | Idea taken |
|---|---|
| Thousands of small provinces grouped into states; rivers drawn along province borders | Two-level map with rivers as borders (`01_MAP.md`) |
| Divisions shown as small counters with a type symbol, a count when stacked, and two bars for staying power and strength | Counter-based map with level-of-detail merging (`06_UI_SPEC.md`) |
| A front line is drawn along a border; assigned divisions spread along it by themselves | Front orders (`03_FRONTS_AND_PLANS.md`) |
| A fallback line can be drawn anywhere in friendly land; offensive arrows run from a front to an objective line; narrow spearheads for chosen divisions | Defensive lines, offensives, main efforts |
| A plan does nothing until executed, and has a caution setting | Execute and tempo controls |
| Waiting on a plan builds an attack bonus | Preparation |
| A division designer: a grid of battalions and support companies with a live stat sheet | Template designer (`02_FORCES.md`) |
| Factories assigned to production lines that grow more efficient the longer they run; output goes to a stockpile that fills units automatically | Industry and stockpile (`05_STRATEGY.md`) |
| A large branching focus tree, one item at a time, with exclusive branches | Agenda tree |
| Decisions bought with political points; laws; a research tree laid out by year | Decisions, laws, research |
| Two national meters whose tooltips list every modifier | Morale and unity ledgers (already built) |
| Air wings assigned to missions over regions; fleets assigned to missions over sea regions | Air and naval regions |
| A supply map mode coloring provinces from supplied to starved | Supply overlay |
| A bar of army commander portraits along the bottom; a row of alert icons at the top | Army bar and alerts |

### What players of that game criticise, and what Starforge does instead

| Criticism | Starforge rule |
|---|---|
| The automated front keeps shuffling divisions sideways, losing their dug-in bonus | Line stability: a division on a front keeps its sector unless a move is worth a stated threshold (`03`, section 8) |
| Executed plans attack evenly along the whole front and grind | Offensives have a weighted main effort; the staff concentrates and exploits breaks |
| Fallback lines are static and awkward; there is no real staged retreat | Withdrawal plans are a first-class order with triggers, rear guards and prepared positions |
| The planning bonus punishes stepping in by hand | Preparation belongs to the plan and the sector; a division moved by hand inside its plan keeps it |
| The automation does not say why it did something | Every staff action has a reason shown on hover and in a staff log |
| Too much to learn at once | Layered detail: a new player can win with default templates and three orders |

## 6. From Earth to fleets

The user's direction: this style of command becomes the core of the game, including fleet
battles later. The model is general on purpose.

| Concept | On Earth | In space |
|---|---|---|
| Province | A piece of land or sea | An orbital zone, a lane segment, a belt sector, a planetary surface province |
| State | A named region | A planet, a moon, a station cluster |
| Region | Air region, sea region | A solar system |
| River | A border that is costly to cross | A gravity well edge, a debris field, a jump point |
| Division | Battalions from a template | A squadron of hulls from a fleet template |
| Army | Up to 24 divisions under a general | A fleet of squadrons under an admiral |
| Front line | Border with enemy-held land | The contested surface between two fleets' zones of control |
| Defensive line | A river or ridge | A picket line across lanes, a planetary defense shell |
| Supply depot | Rail hub | Shipyard, fuel depot, forward base |
| Spire | Elven supply source on Earth | Elven anchorage |
| Planetary assault | Amphibious landing | Orbit-to-surface landing: suppress defenses, land, or bombard |

The rules engine must therefore treat "the map" as a graph of provinces with typed borders
and typed regions, not as Earth. Chapter 2 adds a second map that uses the same engine.

## 7. Originality rules

- No art, icons, portraits, fonts, sounds, text or screen layouts copied from another game.
- Starforge uses its own terms (glossary below) and its own interface layout.
- Counters use a symbology designed for Starforge that covers alien and space forces.
- Numbers are tuned by Starforge's own simulations.

## 8. Glossary

| Term | Meaning |
|---|---|
| Province | Smallest map cell. Movement, battles and control happen here |
| State | A named group of provinces. Holds industry, population and infrastructure |
| Theater | A player-defined group of armies and the area they are responsible for |
| Battalion | One building block of a division: a unit type with men and equipment |
| Template | A design for a division: which battalions and support companies it contains |
| Division | A formation built from a template. The smallest thing shown on the map |
| Host | An Elven division |
| Army | Up to 24 divisions under one commander. The thing the player gives orders to |
| Army group | Up to 5 armies under a senior commander |
| Cohesion | A division's ability to keep fighting. At zero it must retreat. Recovers with rest |
| Strength | The men and equipment a division actually has, against what its template calls for |
| Frontage | How much room a division takes in a battle. Each province border admits a limited total |
| Entrenchment | Defensive bonus a division builds while it stays put |
| Prepared line | A defensive line with fieldworks built in advance |
| Preparation | Attack bonus a plan builds while it waits, capped |
| Tempo | How aggressively the staff executes a plan: Cautious, Steady, Relentless |
| Posture | What a sector of a front is told to do: Hold, Defend, Delay, Probe, Attack |
| Main effort | The part of an offensive that gets the most force and the first reserves |
| Depot | A supply source on the rail and road network |
| Mandate | Political points earned daily and spent on laws, decisions and appointments |
| Agenda | One item in the national agenda tree |
| Shock | Temporary Elven combat bonus after a landing |
