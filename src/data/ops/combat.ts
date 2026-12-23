// Phase 3 tuning. Hours, percentage points and daily supply units.
export const balance={
  overload:1.2, reserve:.18, signals:.22, tacticHours:12, cohesionHit:.24, strengthHit:.032,
  protectedHit:.1, exposedHit:.4, armorDamage:.5, armorShock:1.25,
  pursuit:35, overrunThreshold:30, retreatHours:8, grip:700,occupationHours:2,
  zeroHours:120, supplyInterval:6, capacity:2200, railCapacity:580, portCapacity:1350, local:60,
  landingHours:240, fadeHours:240, supplyRadius:5, fuel:9000, stock:480,
  xp:[.75,1,1.12,1.3,1.5],
  terrain:{plains:0,desert:0,hills:.2,forest:.15,jungle:.25,marsh:.35,mountains:.45,urban:.3,tundra:.1,sea:0}
}
export const hosts=[
  {name:'Warrior',base:'infantry',power:1.27},
  {name:'Skimmer',base:'mobile',power:1.15},
  {name:'Walker',base:'armor',power:1.18}
] as const
