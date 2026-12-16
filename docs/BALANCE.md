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
