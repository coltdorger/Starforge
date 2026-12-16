# Chapter 1 · Defense of Earth

[World overview](../design/review/globe.webp) · [London district](../design/review/district.webp) · [Paris in combat](../design/review/campaign-battle.webp) · [Doctrines](../design/review/tree1366.webp)

## Campaign balance

All 180 scripted rules runs reached an ending within 200 in-game days. The first batch compared nine strategies on the same ten seeds. Active strategies won 44 of 80 campaigns. Leaving Earth unattended lost all ten. The second batch used seeds 1 through 30, overlapping a few of the first ten. See the [results by strategy and seed](chapter-one-campaigns.csv).

| Strategy | Wins in first 10 | Wins in 30-seed check |
| --- | ---: | ---: |
| Air | 9 | 17 |
| Mechanized | 7 | |
| City development | 7 | |
| Defense | 6 | |
| Combined | 4 | 11 |
| Naval | 4 | |
| Reserve | 4 | |
| Rapid | 3 | 14 |
| Idle | 0 | |

Air remains strong, especially on the original seeds. The larger sample gave a less lopsided result. These figures measure scripted decisions and include repeated seeds. They do not predict human win rates. The tuning pass reduced ordinary aircraft damage against Spires, rewarded mixed ground groups, adjusted repairs and costs, and prevented isolated enemy units from stalling reinforcement waves.

## Browser checks

Two automated Chrome campaigns began at New Game and advanced with an accelerated clock. Both saved and reloaded at hour 480. The first lost the last mega city on day 74. The second lost on morale on day 70. Both completed without page errors. A separate check loaded the last hour of winning and losing simulations and verified the ending, final newspaper and map review in Chrome.

The browser tests also visited all 70 territories, opened 49 district previews, checked both research queues, ordered units with the keyboard, commissioned construction, tested production refunds and confirmed and canceled strategic orders. A separate mixed-force battle fixture exercised the combat panel. Layout checks covered 1366 × 768, 1920 × 1080 and 2560 × 1440. Unit models are static meshes. Cities use stylized architecture and individually configured skylines.

## Reproduction

Use Node 24 and PowerShell. From the root, install with `npm ci`, run `npm test` and `npm run build`. Keep `npm run dev -- --port 5173 --strictPort` and `npm run preview -- --port 4175 --strictPort` running in separate terminals. With Chrome installed, run the following from the root.

```powershell
$env:SEEDS = '7,11,19,29,41,53,67,71,83,97'
node tests/campaign.mjs
$env:SEEDS = (1..30) -join ','
node tests/campaign.mjs air rapid combined
$env:SEEDS = '7'
$env:CHECKPOINT = '1'
node tests/campaign.mjs combined idle
Set-Location design/source
npm ci
node command-check.mjs
node game-smoke.mjs
$env:PLAY_URL = 'http://localhost:4175/'
node map-check.mjs
node end-check.mjs
node browser-campaign.mjs
$env:SEED = '29'
$env:PLAN = 'ground'
node browser-campaign.mjs
```

Each Chrome test uses an isolated profile. The campaign runner uses the normal game rules and serializes the state at hour 700. Browser fixtures use the development server for direct setup of specific encounters. The map, endings and full browser campaigns run on the production preview.
