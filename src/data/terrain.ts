import type { Terrain, UnitClass } from '../game/types';

export interface TerrainDef {
  name: string;
  /** Damage reduction for the owner's ground units defending here. */
  defense: number;
  /** Travel time multiplier for land units entering. */
  move: number;
  /** Highest fortification level that can be built. */
  fortCap: number;
  /** Attack multiplier by attacker class when fighting here. */
  attack: Partial<Record<UnitClass, number>>;
  color: number;
  note: string;
}

export const TERRAIN: Record<Terrain, TerrainDef> = {
  plains: {
    name: 'Plains', defense: 0, move: 1, fortCap: 2,
    attack: { armor: 1.15 }, color: 0x6f8f4a,
    note: 'Open ground. Armor fights best here.',
  },
  forest: {
    name: 'Forest', defense: 0.15, move: 1.3, fortCap: 2,
    attack: { infantry: 1.2, armor: 0.8, air: 0.9 }, color: 0x2f6b3c,
    note: 'Cover favors infantry. Armor and aircraft are less effective.',
  },
  mountains: {
    name: 'Mountains', defense: 0.3, move: 1.8, fortCap: 4,
    attack: { infantry: 1.15, armor: 0.6, air: 0.9 }, color: 0x8a8178,
    note: 'Natural fortress. Can be fortified further than any other terrain. Armor struggles.',
  },
  desert: {
    name: 'Desert', defense: 0, move: 1.2, fortCap: 2,
    attack: { armor: 1.1, infantry: 0.9, air: 1.1 }, color: 0xc9a865,
    note: 'No cover. Armor and aircraft have the advantage.',
  },
  urban: {
    name: 'Urban', defense: 0.25, move: 1, fortCap: 3,
    attack: { infantry: 1.25, armor: 0.7 }, color: 0x7d8799,
    note: 'Street fighting favors infantry. Armor is vulnerable.',
  },
  ocean: {
    name: 'Ocean', defense: 0, move: 1, fortCap: 0,
    attack: {}, color: 0x163a5c,
    note: 'Only ships and aircraft can enter. Land units must be carried by transports.',
  },
};

export const FORT_DEFENSE_PER_LEVEL = 0.1;
export const MEGA_DEFENSE = 0.1;
export const MAX_DEFENSE = 0.7;
