import type { TechDef, TechTree } from '../game/types';

// Both trees are progressive: every tier 2 item needs a specific tier 1 item.
// Effects are applied in src/game/engine.ts by tech id.

const T1 = 600;
const T2 = 1500;

function tech(id: string, tree: TechTree, tier: number, name: string, requires: string[], effect: string, start = false): TechDef {
  return { id, tree, tier, name, cost: tier === 1 ? T1 : T2, requires, effect, start };
}

export const TECH_LIST: TechDef[] = [
  // Technology tree
  tech('civil_mobilization', 'technology', 1, 'Civil Mobilization', [], '+25% manpower.'),
  tech('industrial_surge', 'technology', 1, 'Industrial Surge', [], '+25% materials.'),
  tech('fortifications_1', 'technology', 1, 'Fortifications I', [], 'Build fortifications up to level 2.'),
  tech('early_warning', 'technology', 1, 'Early Warning Radar', [], 'Landing sites are revealed 24 hours ahead instead of 6. Unlocks Radar Stations.'),
  tech('research_network', 'technology', 1, 'Research Network', [], '+25% research.'),
  tech('fortifications_2', 'technology', 2, 'Fortifications II', ['fortifications_1'], 'Fortify up to the terrain limit (mountains 4, urban 3).'),
  tech('grid_hardening', 'technology', 2, 'Grid Hardening', ['industrial_surge'], '+25% energy and +15% dollars.'),
  tech('orbital_tracking', 'technology', 2, 'Orbital Tracking', ['early_warning'], 'Landing sites revealed 72 hours ahead. Batteries shoot down 40% more.'),
  tech('salvage_analysis', 'technology', 2, 'Salvage Analysis', ['research_network'], 'Needs a destroyed Spire. +10% damage against the Elven.'),
  tech('heavy_lift', 'technology', 2, 'Heavy Lift Rocketry', ['industrial_surge'], 'First step toward the solar system (Chapter 2).'),

  // Military tree
  tech('mil_infantry', 'military', 1, 'Infantry Doctrine', [], 'Unlocks Infantry.', true),
  tech('mil_armored', 'military', 1, 'Mechanized Doctrine', [], 'Unlocks Armored Vehicles, Mechanized Infantry and Supply Trucks.', true),
  tech('mil_artillery', 'military', 1, 'Field Artillery', [], 'Unlocks Artillery.'),
  tech('mil_aa', 'military', 1, 'Air Defense', [], 'Unlocks Anti-Air Batteries and Mobile Radar.'),
  tech('mil_fighter', 'military', 1, 'Air Wings', [], 'Unlocks Fighter Jets and AWACS.'),
  tech('mil_naval', 'military', 1, 'Naval Yards', [], 'Unlocks Marines, plus Submarines and Destroyers at coastal cities.'),
  tech('airlift','military',2,'Strategic Airlift',['mil_fighter'],'Automatically fly ground formations between friendly cities up to 13,200 km apart at 210 km/h.'),
  tech('sealift','military',2,'Strategic Sealift',['mil_naval'],'Automatically embark ground formations for sea crossings at 35 km/h.'),
  tech('mil_special_forces', 'military', 2, 'Special Operations', ['mil_infantry'], 'Unlocks Special Forces and Airborne Infantry.'),
  tech('mil_tank', 'military', 2, 'Heavy Armor', ['mil_armored'], 'Unlocks Main Battle Tanks.'),
  tech('mil_rocket_artillery', 'military', 2, 'Rocket Artillery', ['mil_artillery'], 'Unlocks Rocket Artillery, Heavy Bombers and Cruise Missiles.'),
  tech('mil_orbital_battery', 'military', 2, 'Orbital Defense', ['mil_aa'], 'Unlocks Orbital Missile Batteries, Theater Defense and Nuclear Missiles.'),
  tech('mil_helicopter', 'military', 2, 'Advanced Aviation', ['mil_fighter'], 'Unlocks Attack Helicopters and Stealth Fighters.'),
  tech('mil_cruiser', 'military', 2, 'Capital Ships', ['mil_naval'], 'Unlocks Cruisers and Aircraft Carriers.'),
];

export const TECHS: Record<string, TechDef> = Object.fromEntries(TECH_LIST.map((t) => [t.id, t]));
