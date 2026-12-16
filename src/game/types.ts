// Shared types for the game rules. Nothing in src/game or src/data may import the renderer.

export type Faction = 'human' | 'elven';
export type Owner = Faction | 'none';
export type UnitClass = 'infantry' | 'armor' | 'air' | 'ship' | 'structure';
export type Domain = 'land' | 'air' | 'sea' | 'static';
export type Terrain = 'plains' | 'forest' | 'mountains' | 'desert' | 'urban' | 'ocean';
export type TechTree = 'technology' | 'military';

export interface Resources {
  credits: number;
  manpower: number;
  materials: number;
  energy: number;
  research: number;
}

export interface UnitDef {
  id: string;
  name: string;
  faction: Faction;
  class: UnitClass;
  domain: Domain;
  role: string;
  hp: number;
  /** Fraction of incoming damage ignored, 0 to 1. */
  armor: number;
  /** Damage per hour against each target class. */
  attack: Record<UnitClass, number>;
  /** 0 = fights in its own territory, 1 = can also fire into an adjacent territory. */
  range: 0 | 1;
  /** Strategic speed in km per hour. */
  speed: number;
  /** Reserved for fog of war (not used in the Chapter 1 slice). */
  sight: number;
  cost: { credits: number; manpower: number; materials: number; energy: number };
  buildHours: number;
  /** Credits per day. */
  upkeep: number;
  /** Land units this ship can carry. */
  cargo: number;
  /** Military tech that unlocks it (human units). */
  requires?: string;
  upgradesTo?: string[];
  /** Elven only: adaptation stage at which the unit first appears. */
  minStage?: number;
  /** Elven only: anti-air attack gained once the Elven reach stage 2. */
  adaptAir?: number;
  /** Human structures: fraction of an Elven landing force shot down per battery. */
  landingDefense?: number;
}

export interface TechDef {
  id: string;
  tree: TechTree;
  tier: number;
  name: string;
  cost: number;
  requires: string[];
  effect: string;
  /** Researched at the start of the game. */
  start?: boolean;
}

export interface Unit {
  id: number;
  type: string;
  faction: Faction;
  hp: number;
  /** Territory the unit is in (its origin while it is moving along a leg). */
  node: string;
  move?: { path: string[]; progress: number; speed: number; rough: boolean };
}

export interface NodeState {
  owner: Owner;
  fort: number;
  /** Hours left on a fortification being built, 0 if none. */
  fortHours: number;
  /** Hours an invader has held the territory unopposed. */
  capture: number;
  queue: { type: string; remaining: number }[];
}

export interface Landing {
  hour: number;
  node: string;
  units: string[];
}

export interface LogEntry {
  hour: number;
  msg: string;
  kind: 'info' | 'good' | 'bad';
}

export type Phase = 'prep' | 'invasion' | 'won' | 'lost';

export interface GameState {
  version: number;
  rng: number;
  hour: number;
  phase: Phase;
  invasionHour: number;
  resources: Resources;
  shortage: boolean;
  techs: Record<string, boolean>;
  research: { technology: string | null; military: string | null };
  progress: Record<string, number>;
  units: Unit[];
  nextUnitId: number;
  nodes: Record<string, NodeState>;
  landings: Landing[];
  wavesSent: number;
  waveScheduled: boolean;
  nextWaveHour: number;
  spiresDestroyed: number;
  battles: string[];
  log: LogEntry[];
}
