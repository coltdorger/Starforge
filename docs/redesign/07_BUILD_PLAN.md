# 07. Build plan

How to get from the current build to Theater Command without a long period where nothing
runs. Claude owns the rules engine and its tests. Astra 6.3 owns the map data, visual
design, counters, line styles, screens and models. Where a phase needs both, the rules land
first behind a flag and the interface follows.

## 1. Approach

- **Branch**: all redesign work on `theater-command`, merged to `main` only at the end of a
  phase that leaves the game playable. `main` keeps the current game until Phase 5.
- **New engine beside the old**: new rules live in `src/ops/` (operations) and new data in
  `src/data/ops/`. The old `src/game/engine.ts` movement and combat are removed in Phase 5,
  not edited in place.
- **Kept modules**, re-hooked: `society.ts`, `ministry.ts`, `presidency.ts`,
  `resistance.ts`, `casualties.ts`, `orbit.ts`, `strikes.ts` (targets become provinces),
  `ledger.ts`, events, doctrines data (moved into agendas), the newspaper.
- **Removed**: `formations.ts`, `orders.ts`, `commander.ts`, `forecast.ts`, `battles.ts`
  (replaced), `air.ts` and `sea.ts` (replaced by region missions), the selection tray and
  drag code, per-city queues.
- **Rules stay pure**: no renderer or browser imports in `src/ops` or `src/data`;
  deterministic with the seeded generator; JSON-serializable state.
- **Map-agnostic**: `src/ops` takes a map object (provinces, borders, states, regions). It
  must not import Earth data directly. Chapter 2 passes a different map.

## 2. Data model sketch

```ts
interface Province { id; state; terrain; center; neighbors: BorderId[]; coastal; objective; name }
interface Border   { id; a; b; type: 'land'|'river_minor'|'river_major'|'strait'|'coast'|'sea'; widthKm; rail; road }
interface StateDef { id; name; kind; provinces: string[]; population; slots; resources }
interface ProvinceState { controller; fieldworks; depot; port; airfield; antiAir; damage; fallout; capture; supply }
interface Template { id; name; role; priority; line: BattalionId[][]; support: CompanyId[]; allowed: Record<EquipFamily, number[]> }
interface Division { id; template; owner; army; province; strength; cohesion; xp; entrench; move?; battle?; manual?; pin? }
interface Army     { id; name; owner; group?; theater?; commander; divisions: number[]; orders: Order[]; reservePosture }
type Order =
  | { kind:'front'; borderSpan: FrontSpan; postures: SectorPosture[] }
  | { kind:'line'; line: LineId }
  | { kind:'withdraw'; chain: { line: LineId; triggers: Trigger[] }[]; at: number }
  | { kind:'offensive'; objective: Objective; phases: LineId[]; efforts: Effort[]; state:'waiting'|'executing'|'done'; prep: number; tempo }
  | { kind:'garrison'; states: string[]; guard: GuardFlags }
  | { kind:'reserve'; rally: string }
  | { kind:'landing'|'airLanding'; ... };
interface DefLine  { id; name; provinces: string[]; facing: 1|-1; owner }
interface Battle   { id; province; attackers: number[]; defenders: number[]; reserves; from: string[]; tactic; hours; log }
interface Industry { lines: ProductionLine[]; stock: Record<EquipId, number>; construction: BuildItem[] }
```

## 3. Phases

Each phase ends with tests green, type check and build clean, a browser check, and a short
note in `docs/redesign/PROGRESS.md` saying what works and what does not.

### Phase 0: agree the spec
- The user and Astra read this folder. Open questions (section 7) are answered.
- Astra delivers a direction package: counter symbol set, line and arrow style sheet, and
  mockups 1, 2, 3 and 9 from `06`, section 14.
- **Exit**: the user approves the direction.

### Phase 1: the province map
- Astra: the map pipeline (`01`, section 8), province polygons, rivers, names, overrides.
- Claude: the map loader, graph, validation tests, pathfinding over provinces with border
  costs, the id-texture picking scheme.
- Interface: draw provinces, rivers, state borders, labels by zoom; Terrain map mode; hover
  panel. The old game still runs on states.
- **Exit**: the map validates; panning and zooming hold 60 fps with every province drawn.

### Phase 2: divisions and command
- Battalions, support companies, equipment and templates as data. Stat computation.
- Divisions, armies, army groups, commanders. Conversion of starting forces into divisions.
- Counters at three zoom levels; the army bar; army panel; selecting.
- Manual division movement only (right-click), tactical and strategic.
- **Exit**: a new game shows Earth's forces as divisions in armies and they can be moved.

### Phase 3: combat and supply
- Province battles, frontage, cohesion and strength, modifiers, tactics, retreat, overrun,
  encirclement, capture and control.
- Supply network, depot reach, shortage effects, fuel. Supply map mode.
- Forecast by replay. Battle markers and the battle panel.
- Elven hosts on a simple placeholder AI that attacks toward objectives.
- **Exit**: a hand-driven fight along a river behaves as the spec says, shown by scenario
  tests (section 4).

### Phase 4: fronts and plans
- Fronts and sectors, postures, defensive lines with snapping, prepared positions,
  withdrawal plans with triggers, reserves, garrisons, offensives, main efforts, phase
  lines, preparation, execution, culmination, pockets.
- The staff AI with stability rules, reasons and the staff log.
- Orders toolbar, drawing tools, readiness panel, all line and arrow rendering.
- **Exit**: the worked example in `03`, section 11 can be played with about ten orders and
  no manual moves, and is covered by an automated scenario.

### Phase 5: industry, recruitment, logistics
- Factories, production lines, efficiency, stockpile, construction queue, resources.
- Recruit queue, training, deployment, standing orders, reinforcement, upgrades.
- Template designer. Production, Recruit, Industry and Logistics screens.
- The old unit, stack and queue systems are deleted. Save version bumps.
- **Exit**: the old game is gone and the new one is playable from preparation to an ending.
  Merge to `main`.

### Phase 6: the strategy layer
- Agenda tree (existing doctrines moved in, new branches written), research tree in slots,
  doctrine trees with mastery, laws, decisions, advisers, mandate, command points.
- Ministry, treasury and coalition actions moved into Decisions.
- Government, Research, Doctrine and Decisions screens.
- **Exit**: two campaigns with different Strategy branches measurably differ (section 5).

### Phase 7: air and sea by region
- Air regions, wings, missions, superiority. Sea regions, task forces, missions, supremacy.
- Landings and air landings. Strikes retargeted to provinces.
- Air and Naval screens and map modes.
- **Exit**: air superiority and interdiction change ground results in scenario tests.

### Phase 8: the Elven and the campaign
- Elven operational AI on the staff code: objectives, Spire placement, main efforts, lord
  personalities, learning by stage. Fog of war and Intel.
- Waves, shock, supply reach and escalation retuned. Coalition partners' own staffs.
- Balance by simulation to the targets in section 5.
- **Exit**: targets met across a seed set; a hand-played campaign by the user.

### Phase 9: finish
- Tutorial, assistants, alerts, settings, the Dispatch's new story types, sound hooks,
  performance pass, documentation rewrite (`DESIGN.md`, `UI_SPEC.md`, `ASSET_SPEC.md`,
  `ROADMAP.md`).

### Phase 10: toward fleets (design only in this plan)
- A second map type for a solar system using the same engine; fleet templates; orbital
  provinces; planetary assault as a landing. Specified in a later document.

## 4. Tests

Rules tests are deterministic scenarios on small hand-built maps, plus properties on the
real map.

| Area | Must prove |
|---|---|
| Map | Validation rules in `01`, section 8; shortest paths respect rivers and terrain |
| Templates | Stats sum correctly; editing costs experience; changes reach divisions over time |
| Combat | Frontage limits who fights; rivers and fieldworks cut attacks as specified; armor against piercing; a division at zero cohesion retreats; overrun; surrender with no way out |
| Forecast | Matches a real battle run on the same forces |
| Supply | Rail bottleneck caps a depot; reach falls with terrain and rivers; each shortage band applies; a pocket is cut off; a Spire supplies its pocket |
| Fronts | A front follows a moving border, splits around a pocket, and re-joins |
| Stability | Over 30 quiet days no division changes sector; after a small border change at most a set number move |
| Lines | Snapping follows the river; an unoccupied line can be built on; a prepared line grants its bonus on arrival |
| Withdrawal | Each trigger fires as specified; the rear guard holds; withdrawing divisions keep cohesion and arrive in sectors; bridges are blown |
| The intended arc | On a scripted map, a defender who withdraws to a prepared river line and counterattacks after build-up does measurably better than one who holds forward and one who never counterattacks |
| Offensive | Nothing moves before Execute; preparation grows, caps and decays; the main effort gets the concentration; exploitation follows a break; culmination stops it |
| Encirclement | Two efforts that meet form a pocket; the pocket starves and surrenders |
| Reserves | A Plug-gaps reserve moves to a breach; a Hold-back reserve does not |
| Manual control | A pinned or manually ordered division is left alone by the staff and keeps preparation inside the plan |
| Production | Efficiency grows and drops on switching; shortages slow the right line; stock flows by priority |
| Recruitment | Training needs men and gear; standing orders replace losses |
| Strategy | Exclusive agendas close rivals; research slots and ahead-of-time penalty; mastery gates doctrine |
| Air and sea | Coverage by range; superiority effects; supremacy gates landings |
| Home front | Existing society, Ministry, Never Surrender and nuclear tests still pass with province targets |
| Determinism | The same seed and orders give the same state hash after 200 days |

Browser tests: drawing each order, the readiness panel, the battle panel, each screen
opening and acting, each map mode, the tutorial path, and layouts at 1366 × 768 and
2560 × 1440.

## 5. Balance targets

Measured over at least 30 seeded campaigns per player script.

| Target | Value |
|---|---|
| A scripted player who holds forward everywhere | Loses most mega cities; wins under 20% |
| A scripted player who withdraws to prepared lines, builds up and counterattacks | Wins 50 to 70% |
| A scripted player who withdraws and never counterattacks | Stalemate; long loss or exile |
| Share of land lost at the low point in a winning campaign | 15 to 35% |
| Front movement | The main front both retreats and advances by at least three states in a typical win |
| Elven advance from a landing before stalling against a prepared line | 2 to 5 provinces beyond their supply reach |
| Player orders per game day at 1x, average | Under 2 |
| Manual division orders in a winning scripted campaign | Zero |
| Campaign length for a win | 300 to 700 game days |
| Different Strategy agenda branches | Each wins at least 40% with its matching script and under 30% with a mismatched one |
| Staff shuffles | Under 2% of divisions change sector per quiet day |

## 6. Performance budget

| Item | Budget |
|---|---|
| Rules tick (one game hour) | Under 4 ms average, under 12 ms worst, with 1,000 divisions |
| Supply recompute | Every 6 game hours, under 20 ms, incremental where borders did not change |
| Staff planning | Per army on a schedule; under 3 ms per army |
| Rendering | 60 fps at world zoom; one batched mesh for provinces; instanced counters; lines as meshes, not DOM |
| Memory | Province rules data under 2 MB; polygon data under 8 MB, loaded once |
| Save size | Under 1.5 MB |
| Load time | Under 4 seconds on a mid-range laptop |

The rules engine should be able to run in a Web Worker so the interface stays smooth at
high game speeds. Decide in Phase 3 from measurements.

## 7. Open questions for the user

1. **Province count**: 2,400 land provinces at launch is proposed. Higher is possible at a
   cost in map-building and performance work.
2. **Playable nations**: US President and Unified Earth stay. Should other nations get
   their own agenda trees later?
3. **Capital for Unified Earth**: Geneva is proposed as the seat of the Council.
4. **Manual control**: this spec allows stepping in on single divisions. Should it be
   restricted further, or allowed as written?
5. **3D unit models on the map**: kept at close zoom only. Remove them from the map
   entirely, or keep?
6. **Per-aircraft orders** built this week are replaced by wings on region missions. The
   animations are kept as visuals. Acceptable?
7. **Fog of war** is introduced. Acceptable, or keep full visibility for Chapter 1?
8. **Old saves** will not load.
9. **Name**: "Theater Command" is a working title for the redesign, not the game.

## 8. Risks

| Risk | Mitigation |
|---|---|
| The staff AI is hard and decides whether the game is fun | It is a phase of its own with stability tests and a reasons log from the first day; build it on small maps first |
| The province map is a large data job | Generated by pipeline with overrides, not drawn by hand; validated by tests |
| Browser performance at this scale | Budgets above, measured each phase; worker thread if needed |
| Too much complexity for new players | Starting templates, assistants, tutorial, three depths of interface |
| Scope: this is most of a new game | Phases each leave something that runs; `main` keeps the current game until Phase 5 |
| Two builders editing the same files | Rules in `src/ops` (Claude), rendering and screens in `src/render` and `src/ui` (Astra), interfaces between them agreed per phase in `PROGRESS.md` |
