# Campaign balance log

## Phase 1

The existing fuel capacities, 200 km reserve, 100 km per hour on station and six-hour servicing remain unchanged. See the aircraft table in DESIGN. Reuse the version 3 save format. The baseline is local commit 0204004 before the master task. Run tests/balance.mjs with Node for the seeded comparisons.

## Phase 2

Keep 180 damage per cruise missile, 100 HP per fort level, 4,000 and 12,000 km missile ranges, and the existing 75% interception ceiling. Show expected damage before overkill after weighting the missile share by arrival probability. No change to save shape.

## Phase 3 · save 3 → 4

Open ground costs go from 15 morale, 10 unity and 10 global support to zero. Remove the morale gate. Retain occupied/held/mega penalties of 24/32/40 morale and 16/24/30 unity. Replace global partner penalties with local 15/20/25 or 10 for adjacent open ground. Other partners gain 3 for a successful open strike. First kill-bearing detonation +6, subsequently +2, plus the battle casualty award on top of normal losses and Spire rewards. The initial 1 per 3 kills up to 4 was replaced by the shared Phase 5 award. Existing battles pay once. Empty strikes still advance escalation 10 days. Retain 350/1,000 damage and 72 hours at 2 damage/hour.

Retaliation 25% +18 points per prior detonation (initially +12) +25 for a Spire +8 per stage, capped at 95%. Weight 100 for origin, 12 for mega, otherwise 1 + twice facilities + queue length up to 10. Standard global landing warning. Each local or neighboring stationary orbital/theater battery rolls 45/25%. Full hit uses blast damage, −24 morale (mega −36), initially −16/−25, −6 partner unity and 240 hours half yield/production. Fragments deal 20%, preserve buildings, −3 morale, −1 partner unity and 96 hours half output. Impact event weight 30, choose +3 morale/−4 unity or −3/+5. Impact hold 3.2 seconds, approach first third, ring radius 39 (13 broken) versus nuclear 29.

## Phase 4

Keep two concurrent automatic projects and one review every 24 hours after unit production. Recovering sites take zero slots. No new save fields.

## Phase 5 · save 4 → 5

Target minimum 5 → 45 while a mega remains. Daily upward drift 1 → 1.6, downward 1 unchanged. Quiet for 24 hours adds 0.2/day below target. Earth losses 0.15 → 0.1 per unit with a rolling 3/day ceiling. Keep 0.04 per enemy. Strike immunity 120h after a strike ends. Ledger shows 24 and 168 hours.

Battle marker 6 hours. Fewer than 2 losses give no battle award. Base 0.55 per casualty up to 5 plus 2 for mega cities. Victories add 2 each for landing and Spire, 1 for worse starting odds and 0.5 per prior victory up to 2. Rolling 10/day award ceiling, extra at 5 before cap. Defeat costs 55% of base and resets streak. Draw if neither remains.

Two slots. Campaigns last 7 days, 9 with a station (180 credits, 80 materials, 48 hours, half local strike chance). Rest 72 hours or multiply by 0.65 on each repeat. Daily credits and maximum effects follow.

|Campaign|Cost|Benefit|
|---|---:|---|
|News|22|40% victory bonus|
|Recruit|28|12 manpower and 0.2 morale|
|Bonds|30|70 credits times morale fraction|
|Know|24|35% loss protection|
|Unity|20|0.7 unity and 0.2 morale|
|Rumor|18|50% reduction to strike risk, duration and hostile broadcast pressure|
|Allies|32|1.5 support per partner|

Funding 0/12/30/65 for 0/0.25/0.45/0.6 daily morale. Partner effects 35% except outreach. Credibility 80 initially, range 0–100, recovery 1 per honest day. Suppress ordinary captures or significant defeats to restore 75% times credibility at a cost of 12 trust. Default truth next hour. Each hidden story rolls 20% daily to leak for 150% of original loss and 15 trust. Charter +10 trust, recovery 2 and risk 32%. Mobilization ceiling 80, risk 8%, campaign prices ×0.75 rounded up. Hostile broadcasts add up to 5 loss at zero trust. Skeptical column and defection below 45. Journalist weight 10, +2 unity or −2 unity/+1 morale. Sensation weight 4, +2 or +5 morale for 90 credits. Defector weight 5, −3 morale or −100 credits/−1 unity.

## Phase 6 · save 5 → 6

Adoption 12 days (previous longest 9). Start above 25 morale. Morale floor 0 → 20 Charter or 12 Mobilization. Below 60, retain 55% of former morale penalties. For 120 hours after loss or defeat, recover up to 3 or 2.4/day respectively. Charter adds 15 trust, Mobilization campaign price multiplier 0.75 → 0.55. City fire +20%/+30%, doubled bonus if outnumbered. City fort contribution ×1.5 under existing defense cap. Partisans deal 6/10 daily per garrison unit. Elven capture 6 → 10 hours. Occupation production 120 → 180 hours and occupied Spire interval 60 → 90 hours. Liberation ×1.5. Strike duration ×0.6. Ten days in exile with at least one city.

Escalation +15 days. Newly scheduled beacon waves +25% rounded up. Manpower ×1.15 rounded up at purchase, credit and energy upkeep ×1.15. Unity target −5. Partner support ≥65 gives +20 support and 25 manpower, below 40 costs 10 support and one available idle infantry formation, otherwise −3 support.

## Campaign comparison

Unified Earth, 120 days preparation, 240-day cutoff. Run `node tests/balance.mjs`
with seeds 7, 29, 71. For the prepared runs set PREPARED=1 and
SEEDS=7,29,71,12,53,96. Use the same runner against the src tree from
0204004 for the local baseline. Both scenarios use the same player actions
on each version, without injecting extra income or altering combat. Seeds
are paired, but new rolls change later events. These small samples describe
the scripts, not a population win probability.

None uses ground forces without automatic forts, flight or Ministry. Air adds
automatic forts, patrols and honest reporting with medium funding and two
campaigns. Suppress hides every eligible loss. Nuclear adds frequent strikes
against Spires to Air. Resistance attempts the Charter capstone. Before the
changes, reporting, Ministry and pledge actions were unavailable so Air,
Suppress and Resistance had identical behavior. Prepared adds manual force
purchases, earlier economic research, defense of announced sites and separate
airborne orders across all five profiles. The initial script used default unit
production and only reacted after the invasion.

Days are mean campaign length. Morale is the mean of available campaign
daily means for days 1–60 / 61–120 / 121–127 / 128 onward. Missing final
intervals mean no run lasted that long. Counts are totals per profile.
Impacts include fragments. Percent at 100 uses hours at or above 99.99.

### Default before

| Profile | Wins | Days | Mean morale | Strikes | Capitulations | Launches/blasts | Impacts | Hidden | Pledges | % at 100 |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| none | 0/3 | 156.4 | 61.6/60.9/36.9/32.2 | 8 | 0 | 0/0 | 0 | 0 | 0 | 0.0 |
| air | 0/3 | 163.9 | 61.6/60.9/43.1/34.4 | 15 | 0 | 0/0 | 0 | 0 | 0 | 0.0 |
| suppress | 0/3 | 163.9 | 61.6/60.9/43.1/34.4 | 15 | 0 | 0/0 | 0 | 0 | 0 | 0.0 |
| nuclear | 0/3 | 141.4 | 61.6/60.9/24.2/37.0 | 6 | 1 | 7/7 | 0 | 0 | 0 | 0.0 |
| resistance | 0/3 | 163.9 | 61.6/60.9/43.1/34.4 | 15 | 0 | 0/0 | 0 | 0 | 0 | 0.0 |

### Default after

| Profile | Wins | Days | Mean morale | Strikes | Capitulations | Launches/blasts | Impacts | Hidden | Pledges | % at 100 |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| none | 0/3 | 150.6 | 61.7/60.9/38.7/48.3 | 1 | 0 | 0/0 | 0 | 0 | 0 | 0.0 |
| air | 0/3 | 159.8 | 61.7/60.9/47.7/61.8 | 0 | 0 | 0/0 | 0 | 0 | 0 | 0.09 |
| suppress | 0/3 | 150.6 | 61.7/60.9/41.5/45.3 | 3 | 1 | 0/0 | 0 | 111 | 0 | 0.0 |
| nuclear | 0/3 | 147.0 | 61.7/60.9/29.2/25.6 | 10 | 2 | 15/14 | 10 | 0 | 0 | 0.0 |
| resistance | 0/3 | 177.3 | 61.7/60.9/47.7/61.7 | 0 | 0 | 0/0 | 0 | 0 | 3 | 0.1 |

### Prepared before

| Profile | Wins | Days | Mean morale | Strikes | Capitulations | Launches/blasts | Impacts | Hidden | Pledges | % at 100 |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| none | 1/6 | 155.8 | 61.6/61.0/56.6/42.2 | 14 | 0 | 0/0 | 0 | 0 | 0 | 0.0 |
| air | 3/6 | 143.6 | 61.6/61.0/59.8/44.2 | 6 | 0 | 0/0 | 0 | 0 | 0 | 0.0 |
| suppress | 3/6 | 143.6 | 61.6/61.0/59.8/44.2 | 6 | 0 | 0/0 | 0 | 0 | 0 | 0.0 |
| nuclear | 6/6 | 123.5 | 61.6/61.0/21.6 | 6 | 0 | 20/19 | 0 | 0 | 0 | 0.0 |
| resistance | 3/6 | 143.6 | 61.6/61.0/59.8/44.2 | 6 | 0 | 0/0 | 0 | 0 | 0 | 0.0 |

### Prepared after

| Profile | Wins | Days | Mean morale | Strikes | Capitulations | Launches/blasts | Impacts | Hidden | Pledges | % at 100 |
|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| none | 1/6 | 157.2 | 61.7/61.0/67.8/64.5 | 0 | 0 | 0/0 | 0 | 0 | 0 | 0.05 |
| air | 3/6 | 143.9 | 61.7/61.0/72.3/78.7 | 0 | 0 | 0/0 | 0 | 0 | 0 | 0.13 |
| suppress | 3/6 | 145.4 | 61.7/61.0/69.8/49.6 | 4 | 1 | 0/0 | 0 | 164 | 0 | 0.0 |
| nuclear | 3/6 | 124.3 | 61.7/61.0/66.0 | 0 | 3 | 26/24 | 18 | 0 | 0 | 0.0 |
| resistance | 3/6 | 145.9 | 61.7/61.0/72.3/70.9 | 0 | 0 | 0/0 | 0 | 0 | 3 | 0.13 |

### Interpretation

The reactive script lost every campaign. All three pledges completed in that
group and prolonged defeat by 17.5 days on average against the Air comparison.
In the prepared group three wars ended in victory before the pledge finished.
All three that reached adoption eventually lost. Suppression hurt long-run
morale and caused a capitulation in each scenario, without changing the
prepared win count. Nuclear won 6/6 prepared runs both before and in the
first pass. Raising repeat risk and impact penalties brought it to 3/6 with
three capitulations. Those values need wider playtesting.

In a separate quiet recovery check (seed 7, no events, manual production,
auto forts off), 35 → 55 took 270 hours (11.25 days), or 214 hours (8.92 days)
with medium funding and one recruitment drive. No profile spent more than
0.13% of its game hours at the morale ceiling.

### Verification

Phases 1–6 passed 95, 96, 98, 99, 104 and 108 tests respectively. Each type
check and production build passed. Final revision 224db8d passed 110 tests
after adding two more asteroid scenarios. During development a changed
Dispatch ordering broke an old assertion, and an event edit and UI import
caused test and type errors. These were corrected before the phase commits. Vite flagged the main bundle above 500 kB.
Chrome loaded all 87 images. The air and surface checks used Berlin to Rome.
Fighter selection showed 5,000/10,200 km then 4,600/9,400 after two ticks.
The patrol returned, refueled and parked. A tank went via the Alps. Separate
fighter and helicopter rebases climbed from 0.32 to 3.72 and returned to
0.32. The browser checks also covered focused attacks, typed authorization,
fallout, a six-hour warning through impact, fort automation, the battle marker,
the day/week ledger, Ministry start/stop and suppression, locked requirements
and completed Charter adoption in a seeded game.
