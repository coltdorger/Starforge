import type { Domain, Faction, UnitClass, UnitDef } from '../game/types';

// Unit stats live here, one row per unit, so they can be balanced without touching game logic.
//
// Elven technology is stronger unit for unit: roughly 3 human infantry per Warrior and
// 2 to 3 human vehicles per Elven vehicle on open ground. Humans win with numbers, terrain,
// fortifications, and combined arms (artillery, aircraft, ships) that the Elven do not field
// until they adapt.

type Atk = [infantry: number, armor: number, air: number, ship: number, structure: number];
type Cost = [credits: number, manpower: number, materials: number, energy: number];

function unit(
  id: string, name: string, faction: Faction, cls: UnitClass, domain: Domain, role: string,
  hp: number, armor: number, atk: Atk, speed: number, cost: Cost, buildHours: number, upkeep: number,
  extra: Partial<UnitDef> = {},
): UnitDef {
  return {
    id, name, faction, class: cls, domain, role, hp, armor,
    attack: { infantry: atk[0], armor: atk[1], air: atk[2], ship: atk[3], structure: atk[4] },
    range: 0, speed, sight: 1,
    cost: { credits: cost[0], manpower: cost[1], materials: cost[2], energy: cost[3] },
    buildHours, upkeep, cargo: 0, ...extra,
  };
}

const LIST: UnitDef[] = [
  // ---- Human ----
  unit('infantry', 'Infantry', 'human', 'infantry', 'land', 'Cheap. Holds cities, forests and mountains.',
    100, 0, [10, 3, 1, 0, 4], 25, [40, 20, 5, 0], 12, 2,
    { requires: 'mil_infantry', upgradesTo: ['special_forces'] }),
  unit('special_forces', 'Special Forces', 'human', 'infantry', 'land', 'Elite infantry. Good against vehicles and Spires.',
    120, 0.1, [16, 12, 2, 0, 16], 30, [100, 30, 10, 0], 24, 4,
    { requires: 'mil_special_forces' }),
  unit('armored_vehicle', 'Armored Vehicle', 'human', 'armor', 'land', 'Fast. Good against infantry.',
    160, 0.2, [14, 8, 1, 0, 6], 45, [90, 8, 40, 0], 24, 4,
    { requires: 'mil_armored', upgradesTo: ['tank'] }),
  unit('tank', 'Main Battle Tank', 'human', 'armor', 'land', 'Heavy front-line unit. Best on plains and desert.',
    260, 0.35, [10, 22, 0, 0, 12], 35, [180, 8, 90, 10], 36, 7,
    { requires: 'mil_tank' }),
  unit('artillery', 'Artillery', 'human', 'armor', 'land', 'Fires into an adjacent territory without being hit back.',
    90, 0, [16, 12, 0, 6, 18], 25, [110, 8, 50, 0], 30, 4,
    { requires: 'mil_artillery', range: 1, upgradesTo: ['rocket_artillery'] }),
  unit('rocket_artillery', 'Rocket Artillery', 'human', 'armor', 'land', 'Heavier long-range fire.',
    100, 0, [24, 18, 0, 8, 22], 30, [190, 8, 80, 15], 40, 6,
    { requires: 'mil_rocket_artillery', range: 1 }),
  unit('aa_battery', 'Anti-Air Battery', 'human', 'structure', 'static', 'Fixed. Shoots down aircraft and part of any landing force.',
    150, 0.1, [0, 0, 20, 0, 0], 0, [80, 5, 40, 0], 18, 3,
    { requires: 'mil_aa', landingDefense: 0.1, upgradesTo: ['orbital_battery'] }),
  unit('orbital_battery', 'Orbital Missile Battery', 'human', 'structure', 'static', 'Fixed. Destroys drop ships before they land.',
    200, 0.2, [0, 0, 12, 0, 0], 0, [250, 5, 120, 40], 48, 8,
    { requires: 'mil_orbital_battery', landingDefense: 0.25 }),
  unit('fighter', 'Fighter Jet', 'human', 'air', 'air', 'Air superiority. Ground units without anti-air cannot hit it.',
    120, 0, [4, 6, 16, 6, 4], 400, [200, 5, 90, 20], 36, 8,
    { flightRangeKm: 10200, sorties: 2, requires: 'mil_fighter', upgradesTo: ['helicopter'] }),
  unit('helicopter', 'Attack Helicopter', 'human', 'air', 'air', 'Hunts vehicles.',
    130, 0.1, [10, 18, 2, 4, 6], 180, [220, 5, 100, 20], 40, 8,
    { flightRangeKm: 3800, sorties: 3, requires: 'mil_helicopter' }),
  unit('transport', 'Transport Ship', 'human', 'ship', 'sea', 'Carries 6 land units across sea zones. Unarmed.',
    150, 0.05, [0, 0, 0, 0, 0], 35, [120, 10, 70, 10], 30, 4,
    { requires: 'mil_naval', cargo: 6 }),
  unit('destroyer', 'Destroyer', 'human', 'ship', 'sea', 'Escort. Launches a conventional cruise missile every 36 hours while stationary.',
    220, 0.2, [0, 0, 8, 16, 0], 45, [200, 15, 120, 20], 48, 8,
    { requires: 'mil_naval', upgradesTo: ['cruiser'] }),
  unit('cruiser', 'Cruiser', 'human', 'ship', 'sea', 'Bombards adjacent coastal territories from the sea.',
    320, 0.3, [14, 12, 6, 20, 18], 40, [320, 20, 180, 30], 60, 12,
    { requires: 'mil_cruiser', range: 1 }),

  unit('stealth_fighter', 'Stealth Fighter', 'human', 'air', 'air', 'Takes 30% less damage while above half health.',
    125, .05, [5, 8, 23, 9, 4], 460, [340, 5, 165, 45], 64, 14, { flightRangeKm: 12200, sorties: 2, requires: 'mil_helicopter' }),
  unit('heavy_bomber', 'Heavy Bomber', 'human', 'air', 'air', 'Long-range support against Spires and Walkers.',
    185, .08, [12, 19, 0, 8, 32], 260, [330, 10, 125, 40], 54, 12, { flightRangeKm: 16200, sorties: 1, requires: 'mil_rocket_artillery', range: 1 }),
  unit('awacs', 'Early Warning Aircraft (AWACS)', 'human', 'air', 'air', 'Adds 24 hours of landing warning here and in neighboring regions.',
    95, 0, [0, 0, 0, 0, 0], 300, [190, 10, 85, 30], 38, 6, { flightRangeKm: 11200, sorties: 0, requires: 'mil_fighter' }),
  unit('airlift', 'Airlift', 'human', 'air', 'air', 'Move with up to three land units to fly them across sea zones at airlift speed.',
    125, 0, [0, 0, 0, 0, 0], 210, [220, 8, 95, 30], 42, 7, { flightRangeKm: 13200, sorties: 0, requires: 'mil_fighter', cargo: 3 }),
  unit('carrier', 'Aircraft Carrier', 'human', 'ship', 'sea', 'Repairs friendly aircraft here by 5 HP per peaceful hour. Provides adjacent support.',
    465, .24, [8, 11, 19, 13, 9], 32, [480, 50, 225, 55], 84, 17, { requires: 'mil_cruiser', range: 1 }),
  unit('submarine', 'Submarine', 'human', 'ship', 'sea', 'Supports nearby coasts. Takes half damage at sea.',
    175, .12, [6, 14, 0, 25, 19], 41, [225, 15, 105, 22], 44, 8, { requires: 'mil_naval', range: 1 }),
  unit('radar_station', 'Radar Station', 'human', 'structure', 'static', 'Adds 36 hours of landing warning here and in neighboring regions. Best warning bonus applies.',
    240, .15, [0, 0, 0, 0, 0], 0, [160, 8, 85, 25], 32, 4, { requires: 'early_warning' }),
  unit('mobile_radar', 'Mobile Radar', 'human', 'armor', 'land', 'Adds 18 hours of landing warning in its current region.',
    95, .05, [0, 0, 0, 0, 0], 48, [110, 6, 55, 15], 22, 3, { requires: 'mil_aa' }),
  unit('theater_defense', 'Theater Defense', 'human', 'armor', 'land', 'Adds 18% landing defense here and 8% in neighboring regions while stationary.',
    150, .12, [0, 0, 21, 0, 0], 32, [230, 12, 110, 26], 44, 8, { requires: 'mil_orbital_battery', landingDefense: .18 }),
  unit('supply_truck', 'Supply Truck', 'human', 'armor', 'land', 'Restores 3 HP per hour to stationary land units in peaceful friendly regions. Does not stack.',
    85, 0, [0, 0, 0, 0, 0], 47, [95, 5, 35, 5], 18, 3, { requires: 'mil_armored' }),
  unit('airborne', 'Airborne Infantry', 'human', 'infantry', 'land', 'Crosses sea zones independently. Must end movement on land.',
    85, 0, [12, 7, 1, 0, 9], 150, [125, 18, 24, 12], 24, 5, { requires: 'mil_special_forces' }),
  unit('mechanized', 'Mechanized Infantry', 'human', 'infantry', 'land', 'Protected infantry that can keep pace with armored columns.',
    165, .16, [14, 9, 2, 0, 7], 48, [135, 18, 52, 5], 28, 5, { requires: 'mil_armored' }),
  unit('marines', 'Marine Infantry', 'human', 'infantry', 'land', 'Deals 40% extra damage on coasts and another 20% with friendly ships.',
    135, .06, [13, 9, 1, 4, 11], 30, [95, 18, 18, 5], 20, 4, { requires: 'mil_naval' }),
  unit('cruise_missile', 'Cruise Missile Battery', 'human', 'air', 'missile', 'Fires a 180 HP missile and reloads automatically in 24 hours.',
    45, 0, [0, 0, 0, 0, 0], 550, [170, 0, 85, 25], 26, 2, { missileRangeKm: 4000, requires: 'mil_rocket_artillery' }),
  unit('nuclear_missile', 'Nuclear Missile', 'human', 'air', 'missile', 'Single use. Devastates a territory, leaves fallout and risks Elven retaliation.',
    50, 0, [0, 0, 0, 0, 0], 550, [650, 0, 260, 125], 108, 18, { missileRangeKm: 12000, requires: 'mil_orbital_battery' }),

  // ---- Elven ----
  unit('warrior', 'Warriors', 'elven', 'infantry', 'land', 'Core Elven troops.',
    210, 0.1, [16, 8, 0, 0, 8], 25, [0, 0, 0, 0], 0, 0, { minStage: 0, adaptAir: 3 }),
  unit('skimmer', 'Skimmer', 'elven', 'armor', 'land', 'Fast raider.',
    220, 0.2, [18, 14, 0, 0, 6], 60, [0, 0, 0, 0], 0, 0, { minStage: 0, adaptAir: 2 }),
  unit('walker', 'Walker', 'elven', 'armor', 'land', 'Heavy assault vehicle.',
    500, 0.35, [20, 30, 0, 0, 20], 20, [0, 0, 0, 0], 0, 0, { minStage: 0, adaptAir: 4 }),
  unit('siege_caster', 'Siege Caster', 'elven', 'armor', 'land', 'Elven artillery. Appears once they learn from ours.',
    200, 0.1, [22, 18, 0, 12, 25], 20, [0, 0, 0, 0], 0, 0, { minStage: 1, range: 1 }),
  unit('wyvern', 'Wyvern', 'elven', 'air', 'air', 'Elven aircraft. Appears late.',
    180, 0.1, [12, 12, 12, 12, 6], 300, [0, 0, 0, 0], 0, 0, { flightRangeKm: 7400, sorties: 2, minStage: 2 }),
  unit('thorn_guard', 'Thorn Guard', 'elven', 'infantry', 'land', 'Armored sentinels grown in occupied forests and plains.',
    175,.22,[14,7,3,0,8],32,[0,0,0,0],0,0,{minStage:1}),
  unit('sun_weaver', 'Sun Weaver', 'elven', 'air', 'air', 'A winged construct raised in occupied deserts and coastal ports.',
    105,.08,[8,8,10,9,6],190,[0,0,0,0],0,0,{ flightRangeKm: 5000, sorties: 2,minStage:1}),
  unit('shard_engine', 'Shard Engine', 'elven', 'armor', 'land', 'A slow crystal siege platform forged in captured mountains and cities.',
    260,.2,[11,15,0,0,18],18,[0,0,0,0],0,0,{range:1,minStage:1}),
  unit('spire', 'Spire', 'elven', 'structure', 'static', 'Spawns reinforcements. Takes half damage from aircraft except heavy bombers.',
    800, 0.3, [6, 6, 4, 0, 0], 0, [0, 0, 0, 0], 0, 0, { minStage: 0 }),
];

export const UNITS: Record<string, UnitDef> = Object.fromEntries(LIST.map((u) => [u.id, u]));
// Retain legacy definitions for loading version 10 orders and model assets.
export const retiredLift=(id:string)=>id==='airlift'||id==='transport';
export const UNIT_LIST = LIST.filter(u=>!retiredLift(u.id));
export const HUMAN_UNITS = UNIT_LIST.filter((u) => u.faction === 'human');
export const ELVEN_UNITS = LIST.filter((u) => u.faction === 'elven');
