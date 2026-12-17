// The doctrine tree: Earth's political and military choices.
//
// One doctrine is adopted at a time and each takes a number of in-game days. Some choices are
// mutually exclusive: adopting one closes the other and everything beneath it for the rest of
// the campaign. There is not enough time in one war to adopt everything, so the path chosen
// shapes how the player has to fight.
//
// `mods` are additive: 0.1 means +10%. They are summed across adopted doctrines and applied in
// the rules engine. `col` and `row` place the doctrine in the tree for the interface.

export interface Mods {
  /** Income multipliers. */
  credits: number;
  manpower: number;
  materials: number;
  research: number;
  /** Damage dealt by all Earth units. */
  attack: number;
  /** Damage dealt by Earth units of one class. */
  armor: number;
  infantry: number;
  air: number;
  /** Damage dealt by artillery and cruisers (units with range). */
  ranged: number;
  /** Added to the defense bonus of every Earth-held territory (0.1 = 10 points). */
  defense: number;
  buildSpeed: number;
  /** Movement speed of Earth armor. */
  armorSpeed: number;
  /** Fraction taken off the cost and build time of fortifications. */
  fortDiscount: number;
  /** Extra hours of warning before a landing. */
  warning: number;
  /** Slows Elven adaptation: 0.25 means each stage takes 25% longer to reach. */
  adaptSlow: number;
  /** Fraction by which morale losses are reduced. */
  moraleShield: number;
  /** Shifts the level Alliance Unity settles at. */
  unityTarget: number;
}

export type DoctrineBranch = 'Summit' | 'Command' | 'Warfare' | 'Society' | 'Intelligence';

export interface DoctrineDef {
  id: string;
  branch: DoctrineBranch;
  name: string;
  days: number;
  /** All of these must be adopted first. */
  requires: string[];
  /** Adopting any of these closes this doctrine for good. */
  excludes: string[];
  /** One-line rules summary shown to the player. */
  effect: string;
  /** Flavor text. */
  desc: string;
  mods: Partial<Mods>;
  /** One-time changes when adopted. */
  morale?: number;
  unity?: number;
  col: number;
  row: number;
}

export const DOCTRINE_LIST: DoctrineDef[] = [
  {
    id:'never_surrender',branch:'Summit',name:'Never Surrender',days:12,requires:['world_summit'],excludes:[],
    desc:'The government pledges to fight on even in exile.',
    effect:'No capitulation or terms. Stronger city defense, resistance, liberation and recovery. Hold a city and retake a mega city within 10 days. Larger waves, +15 days escalation, +15% manpower and upkeep costs, −5 unity target.',
    mods:{unityTarget:-5},col:4,row:4,
  },
  {
    id: 'world_summit', branch: 'Summit', name: 'Emergency World Summit', days: 3, requires: [], excludes: [],
    effect: 'Unity +5. Opens every doctrine path.',
    desc: 'Every government at one table for the first time in history. Nothing is agreed except that something must be.',
    mods: {}, unity: 5, col: 4, row: 0,
  },

  // ---- Command: who gives the orders ----
  {
    id: 'united_conference', branch: 'Command', name: 'United Military Conference', days: 7,
    requires: ['world_summit'], excludes: ['sovereign_commands'],
    effect: 'All units +5% damage. Unity +10, and Unity settles 15 points higher.',
    desc: 'One supreme command for all of Earth\'s forces. Generals who trained to fight each other now share a map.',
    mods: { attack: 0.05, unityTarget: 15 }, unity: 10, col: 0, row: 1,
  },
  {
    id: 'joint_strike', branch: 'Command', name: 'Joint Strike Doctrine', days: 8,
    requires: ['united_conference'], excludes: [],
    effect: 'Artillery, cruisers and aircraft +15% damage.',
    desc: 'Guns, ships and aircraft from a dozen nations firing on one schedule.',
    mods: { ranged: 0.15, air: 0.15 }, col: 0, row: 2,
  },
  {
    id: 'combined_arms_academy', branch: 'Command', name: 'Combined Arms Academy', days: 9,
    requires: ['joint_strike'], excludes: [],
    effect: 'Armor and infantry +10% damage.',
    desc: 'Every officer learns the one thing the Elven have never seen: arms that fight as a single body.',
    mods: { armor: 0.1, infantry: 0.1 }, col: 0, row: 3,
  },
  {
    id: 'sovereign_commands', branch: 'Command', name: 'Sovereign Commands', days: 7,
    requires: ['world_summit'], excludes: ['united_conference'],
    effect: 'Defense +8 in every territory you hold. Units build 10% faster. Unity -5, and settles 5 points lower.',
    desc: 'Each nation defends its own soil under its own flag. Nobody fights harder than on home ground.',
    mods: { defense: 0.08, buildSpeed: 0.1, unityTarget: -5 }, unity: -5, col: 1, row: 1,
  },
  {
    id: 'fortress_earth', branch: 'Command', name: 'Fortress Earth', days: 8,
    requires: ['sovereign_commands'], excludes: [],
    effect: 'Fortifications cost half and build in half the time. Defense +5.',
    desc: 'Every city a strongpoint, every pass a wall.',
    mods: { fortDiscount: 0.5, defense: 0.05 }, col: 1, row: 2,
  },
  {
    id: 'home_guard', branch: 'Command', name: 'Home Guard', days: 9,
    requires: ['fortress_earth'], excludes: [],
    effect: 'Manpower +20%. Infantry +10% damage.',
    desc: 'Shopkeepers, students and pensioners, armed and drilled on the village green.',
    mods: { manpower: 0.2, infantry: 0.1 }, col: 1, row: 3,
  },

  // ---- Warfare: how the army fights ----
  {
    id: 'mobile_warfare', branch: 'Warfare', name: 'Mobile Warfare', days: 7,
    requires: ['world_summit'], excludes: ['massed_firepower', 'defense_in_depth'],
    effect: 'Armor moves 30% faster and deals +10% damage.',
    desc: 'Hit the landing zones before the Spires take root. Speed is armor.',
    mods: { armorSpeed: 0.3, armor: 0.1 }, col: 2, row: 1,
  },
  {
    id: 'deep_strike', branch: 'Warfare', name: 'Deep Strike', days: 8,
    requires: ['mobile_warfare'], excludes: [],
    effect: 'Armor and aircraft +10% damage.',
    desc: 'Columns and air wings driving past the enemy line to the beacons behind it.',
    mods: { armor: 0.1, air: 0.1 }, col: 2, row: 2,
  },
  {
    id: 'massed_firepower', branch: 'Warfare', name: 'Massed Firepower', days: 7,
    requires: ['world_summit'], excludes: ['mobile_warfare', 'defense_in_depth'],
    effect: 'Artillery and cruisers +20% damage.',
    desc: 'The Elven have no answer to a gun line. Give them more gun line.',
    mods: { ranged: 0.2 }, col: 3, row: 1,
  },
  {
    id: 'grand_battery', branch: 'Warfare', name: 'Grand Battery', days: 8,
    requires: ['massed_firepower'], excludes: [],
    effect: 'Artillery and cruisers +15% damage. Materials +10%.',
    desc: 'Shell production becomes the first priority of every foundry on Earth.',
    mods: { ranged: 0.15, materials: 0.1 }, col: 3, row: 2,
  },
  {
    id: 'defense_in_depth', branch: 'Warfare', name: 'Defense in Depth', days: 7,
    requires: ['world_summit'], excludes: ['mobile_warfare', 'massed_firepower'],
    effect: 'Defense +10 in every territory you hold.',
    desc: 'Trade ground for time, and make them pay for every kilometer.',
    mods: { defense: 0.1 }, col: 4, row: 1,
  },
  {
    id: 'elastic_defense', branch: 'Warfare', name: 'Elastic Defense', days: 8,
    requires: ['defense_in_depth'], excludes: [],
    effect: 'Infantry +15% damage. Morale losses reduced by 20%.',
    desc: 'A line that bends is a line that has not broken. The public learns the difference.',
    mods: { infantry: 0.15, moraleShield: 0.2 }, col: 4, row: 2,
  },

  // ---- Society: what is asked of the people ----
  {
    id: 'total_mobilization', branch: 'Society', name: 'Total Mobilization', days: 6,
    requires: ['world_summit'], excludes: ['free_press_charter'],
    effect: 'Manpower +30%. Units build 15% faster. Morale -8. Cheaper campaigns and fewer leaks. Trust capped at 80.',
    desc: 'Conscription, rationing, curfews. Everyone serves, and nobody is asked.',
    mods: { manpower: 0.3, buildSpeed: 0.15 }, morale: -8, col: 5, row: 1,
  },
  {
    id: 'war_economy', branch: 'Society', name: 'War Economy', days: 8,
    requires: ['total_mobilization'], excludes: [],
    effect: 'Dollars +15%. Materials +20%.',
    desc: 'Car plants build tanks. Shipyards never close.',
    mods: { credits: 0.15, materials: 0.2 }, col: 5, row: 2,
  },
  {
    id: 'free_press_charter', branch: 'Society', name: 'Free Press Charter', days: 6,
    requires: ['world_summit'], excludes: ['total_mobilization'],
    effect: 'Morale +8. Morale losses reduced by 25%. Higher trust and recovery, more leaks.',
    desc: 'Tell people the truth, including the bad news, and they will hold longer than anyone expects.',
    mods: { moraleShield: 0.25 }, morale: 8, col: 6, row: 1,
  },
  {
    id: 'war_bonds', branch: 'Society', name: 'War Bonds Drive', days: 8,
    requires: ['free_press_charter'], excludes: [],
    effect: 'Dollars +20%. Morale +3.',
    desc: 'A public that believes in the war will pay for it.',
    mods: { credits: 0.2 }, morale: 3, col: 6, row: 2,
  },

  // ---- Intelligence: knowing the enemy ----
  {
    id: 'observation_network', branch: 'Intelligence', name: 'Global Observation Network', days: 6,
    requires: ['world_summit'], excludes: [],
    effect: 'Landing sites are revealed 24 hours earlier.',
    desc: 'Every telescope, radar and weather station on Earth, pointed up and wired together.',
    mods: { warning: 24 }, col: 7, row: 1,
  },
  {
    id: 'know_your_enemy', branch: 'Intelligence', name: 'Know Your Enemy', days: 9,
    requires: ['observation_network'], excludes: [],
    effect: 'All units +5% damage. The Elven adapt 25% more slowly.',
    desc: 'They are learning how we fight. Deny them the lessons, and learn theirs first.',
    mods: { attack: 0.05, adaptSlow: 0.25 }, col: 7, row: 2,
  },
];

export const DOCTRINES: Record<string, DoctrineDef> = Object.fromEntries(DOCTRINE_LIST.map((d) => [d.id, d]));

export function emptyMods(): Mods {
  return {
    credits: 0, manpower: 0, materials: 0, research: 0, attack: 0, armor: 0, infantry: 0, air: 0,
    ranged: 0, defense: 0, buildSpeed: 0, armorSpeed: 0, fortDiscount: 0, warning: 0, adaptSlow: 0,
    moraleShield: 0, unityTarget: 0,
  };
}
