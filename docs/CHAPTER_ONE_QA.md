# Chapter 1 • Presidential campaign

[Press room](../design/review/briefing.webp) · [New York](../design/review/president.webp) · [Coalition summit](../design/review/summit.webp) · [Split stack](../design/review/split.webp) · [Range display](../design/review/air-range.webp) · [London district](../design/review/district.webp) · [All models](../design/review/roster.png)

## Scenario assumptions

The US, Russia, China and Europe start with 76, 54, 46 and 38 formations respectively. The remaining five delegations have 96 between them. These are fictional game weights. The alternate Unified Earth scenario uses approximate 2020 regional personnel shares from the [World Bank and IISS](https://data.worldbank.org/indicator/MS.MIL.TOTL.P1). No scenario represents present-day deployments.

The [Conflict of Nations unit guide](https://wiki.conflictnations.com/Units) informed the grouped orders, efficiency, speed, destination and ETA display. Starforge uses its own tuning. Each unit above the most overloaded domain’s threshold reduces group speed and combat efficiency by 1.2 percentage points, down to 80%. The thresholds are 10 land, 5 air and 5 sea. Combat considers the side present in the territory. Route estimates assume current road control and no interruption by fighting.

## Playtests

Fifty deterministic campaigns reached an ending. See the [seed results](chapter-one-campaigns.csv). The scripts used the same ten seeds per strategy and skipped single-use strategic strikes. The player script accepted the default joint statement, selected research, resolved events and deployed forces. The president strategy also sought agreements. The isolation strategy kept the US on its own. The passive and idle controls took no player actions. New contracts came from the production manager.

| Scenario | Strategy | Wins out of 10 |
| --- | --- | ---: |
| US President | Coalition diplomacy | 5 |
| US President | Isolation | 0 |
| US President | Passive | 0 |
| Unified Earth | Managed recruitment | 10 |
| Unified Earth | Idle | 0 |

These results compare scripted decisions. They are not estimates of human win rates. Unified Earth is considerably easier in this sample. The first Elven expedition in the coalition runs landed 173–177 formations plus 12 Spires. The scenario allows 150–200. The expedition enters at 82% health after transit. Later reinforcements enter at full health. Uncontested occupied territory produces a terrain-specific group every 120 hours. Subsequent waves still depend on Spires.

## Checks

The production build and 73 Vitest tests passed. Chrome checks covered the first statement, independent and allied control, diplomacy, save and reload, individual formation selection, invalid drops, cancellation, dragging a 3D stack and selected groups, keyboard movement and the range overlay. The map check visited 120 territories and opened 49 city previews. Layout checks covered 1366 × 768, 1920 × 1080 and 2560 × 1440. All 37 static models passed validation.

Victory and defeat were checked in Chrome by loading the final hour of two simulated campaigns. The full 120-day playthroughs ran in the headless rules engine. Browser checks used isolated profiles. Manual human testing and laptop performance testing remain useful.

## Reproduction

Use Node 24, PowerShell and Chrome. Install with `npm ci`, run `npm test` and `npm run build`, then leave `npm run dev -- --port 5173 --strictPort` running. In a second terminal at the repository root run the following.

```powershell
$env:SEEDS='7,11,19,29,41,53,67,71,83,97'
$env:NO_STRIKES='1'
node tests/campaign.mjs president isolation passive managed idle
$env:SEEDS='11'
$env:CHECKPOINT='1'
node tests/campaign.mjs president passive
Set-Location design/source
npm ci
node president-check.mjs
node strategy-check.mjs
node end-check.mjs
node command-check.mjs
node game-smoke.mjs
node map-check.mjs
npm run verify
```
