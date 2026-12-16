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
    { requires: 'mil_fighter', upgradesTo: ['helicopter'] }),
  unit('helicopter', 'Attack Helicopter', 'human', 'air', 'air', 'Hunts vehicles.',
    130, 0.1, [10, 18, 2, 4, 6], 180, [220, 5, 100, 20], 40, 8,
    { requires: 'mil_helicopter' }),
  unit('transport', 'Transport Ship', 'human', 'ship', 'sea', 'Carries 6 land units across sea zones. Unarmed.',
    150, 0.05, [0, 0, 0, 0, 0], 35, [120, 10, 70, 10], 30, 4,
    { requires: 'mil_naval', cargo: 6 }),
  unit('destroyer', 'Destroyer', 'human', 'ship', 'sea', 'Escort. Protects transports from ships and aircraft.',
    220, 0.2, [0, 0, 8, 16, 0], 45, [200, 15, 120, 20], 48, 8,
    { requires: 'mil_naval', upgradesTo: ['cruiser'] }),
  unit('cruiser', 'Cruiser', 'human', 'ship', 'sea', 'Bombards adjacent coastal territories from the sea.',
    320, 0.3, [14, 12, 6, 20, 18], 40, [320, 20, 180, 30], 60, 12,
    { requires: 'mil_cruiser', range: 1 }),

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
    180, 0.1, [12, 12, 12, 12, 6], 300, [0, 0, 0, 0], 0, 0, { minStage: 2 }),
  unit('spire', 'Spire', 'elven', 'structure', 'static', 'Landing beacon. Spawns reinforcements and guides new waves until destroyed.',
    800, 0.3, [6, 6, 4, 0, 0], 0, [0, 0, 0, 0], 0, 0, { minStage: 0 }),
];

export const UNITS: Record<string, UnitDef> = Object.fromEntries(LIST.map((u) => [u.id, u]));
export const UNIT_LIST = LIST;
export const HUMAN_UNITS = LIST.filter((u) => u.faction === 'human');
export const ELVEN_UNITS = LIST.filter((u) => u.faction === 'elven');
