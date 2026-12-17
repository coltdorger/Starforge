# Campaign balance log

## Phase 1

The existing fuel capacities, 200 km reserve, 100 km per hour on station and six-hour servicing remain unchanged. See the aircraft table in DESIGN. Reuse the version 3 save format. The baseline is local commit 0204004 before the master task. Run tests/balance.mjs with Node for the seeded comparisons.

## Phase 2

Keep 180 damage per cruise missile, 100 HP per fort level, 4,000 and 12,000 km missile ranges, and the existing 75% interception ceiling. Show expected damage before overkill after weighting the missile share by arrival probability. No change to save shape.

## Phase 3 · save 3 → 4

Open ground costs go from 15 morale, 10 unity and 10 global support to zero. Remove the morale gate. Retain occupied/held/mega penalties of 24/32/40 morale and 16/24/30 unity. Replace global partner penalties with local 15/20/25 or 10 for adjacent open ground. Other partners gain 3 for a successful open strike. First kill-bearing detonation +6, subsequently +2, plus 1 per 3 kills up to 4 on top of normal losses and Spire rewards. Empty strikes still advance escalation 10 days. Retain 350/1,000 damage and 72 hours at 2 damage/hour.

Retaliation 25% +12 points per prior detonation +25 for a Spire +8 per stage, capped at 95%. Weight 100 for origin, 12 for mega, otherwise 1 + twice facilities + queue length up to 10. Standard global landing warning. Each local or neighboring stationary orbital/theater battery rolls 45/25%. Full hit uses blast damage, −16 morale (mega −25), −6 partner unity and 240 hours half yield/production. Fragments deal 20%, preserve buildings, −3 morale, −1 partner unity and 96 hours half output. Impact event weight 30, choose +3 morale/−4 unity or −3/+5. Impact hold 3.2 seconds, approach first third, ring radius 39 (13 broken) versus nuclear 29.

## Phase 4

Keep two concurrent automatic projects and one review every 24 hours after unit production. Recovering sites take zero slots. No new save fields.

## Phase 5 · save 4 → 5

Target minimum 5 → 45 while a mega remains. Daily upward drift 1 → 1.6, downward 1 unchanged. Quiet for 24 hours adds 0.2/day below target. Earth losses 0.15 → 0.1 per unit with a rolling 3/day ceiling. Keep 0.04 per enemy. Strike immunity 120h after work resumes. Ledger shows 24 and 168 hours.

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
