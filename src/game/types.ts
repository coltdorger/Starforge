// Shared types for the game rules. Nothing in src/game or src/data may import the renderer.

export type Faction = 'human' | 'elven';
export type Owner = Faction | 'none';
export type UnitClass = 'infantry' | 'armor' | 'air' | 'ship' | 'structure';
export type Domain = 'land' | 'missile' | 'air' | 'sea' | 'static';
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
  /** Aircraft fuel capacity expressed as full one-way range in km. */
  flightRangeKm?: number;
  sorties?:number;
  missileRangeKm?:number;
  /** Strategic speed in km per hour. */
  speed: number;
  /** Reserved for fog of war (not used in the Chapter 1 slice). */
  sight: number;
  cost: { credits: number; manpower: number; materials: number; energy: number };
  buildHours: number;
  /** Dollars per day. */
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

export type AirOrder='patrol'|'strike'|'rebase'|'return'|'station';
export type Target=number|'fort'|'nuclear';
export interface Point { lon:number; lat:number }
export interface AirMission {
  order:AirOrder;
  target?:Target;

  aim?:Point;
  originId:string;
  origin:Point;
  distance:number;
  airborneStart:boolean;
}
export type March='move'|'advance'|'hold';
export type Stance='standard'|'assault'|'probe'|'bombard'|'hold'|'defend'|'delay'|'ambush';
export interface Unit {
  reloadUntil?:number;
  projectile?:boolean;
  position?:Point;
  station?:{kind:'patrol'|'guard'|'escort'|'blockade'|'screen'|'shadow'|'close'|'avoid';target?:number;coast?:string;step?:number};
  stance?:Stance;
  retreat?:'never'|'outnumbered'|number;
  fallback?:string;
  withdrawing?:boolean;
  priority?:number|string;
  bombard?:string;
  dig?:number;
  wait?:number;
  lock?:number;
  march?:March;
  carriedBy?:number;
  home?:string;
  fuel?:number;
  ordnance?:number;
  mission?:AirMission;
  standing?: boolean;
  command?: string;
  id: number;
  type: string;
  faction: Faction;
  hp: number;
  /** Territory the unit is in (its origin while it is moving along a leg). */
  node: string;
  move?: { lift?:'air'|'sea'; aim?:Point; path: string[]; progress: number; speed: number; rough: boolean };
}

export interface NodeState {
  owner: Owner;
  fort: number;
  autoFort?: boolean;
  excludeFort?: boolean;
  protectedUntil?:number;
  landingHour?:number;
  recovery?:number;
  fallout?: number;
  fortDamage?: number;
  facilities?: string[];
  project?: { id: string; left: number };
  /** Hours left on a fortification being built, 0 if none. */
  fortHours: number;
  /** Hours an invader has held the territory unopposed. */
  capture: number;
  queue: { type: string; remaining: number; paidManpower?:number; auto?: boolean }[];
  /** Hours of strike left. Production here is halted while it lasts. */
  strike: number;
  occupationHours?: number;
}

export interface NewsStory {
  title: string;
  text: string;
}

export interface NewsIssue {
  id: number;
  hour: number;
  /** Weekly editions come out every 7 days; extras are printed when something big happens. */
  kind: 'weekly' | 'extra';
  headline: string;
  deck: string;
  stories: NewsStory[];
  morale: number;
  unity: number;
}

/** What has happened since the last weekly edition. */
export interface WeekStats {
  lost: string[];
  freed: string[];
  militaryDeaths: number;
  civilianDeaths: number;
  humanLosses: number;
  elvenLosses: number;
  spires: number;
  techs: string[];
  doctrines: string[];
  stories: NewsStory[];
  moraleStart: number;
  unityStart: number;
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

export type Policy = 'manual' | 'balanced' | 'quantity' | 'quality';
export interface Story {text:string;loss:number;hour:number;leaked?:number;node?:string}
export interface Battle {node:string;start:number;human:number;elven:number;odds:boolean;landing:boolean;spire:boolean}
export interface GameState {
  commander?:'defense'|'offense';
  priorityCity?:string;
  treasury?:{printed:number;inflation:number;peak:number};
  briefing?:{node:string;hour:number;kind:'lost'|'saved'};
  exileUntil?:number;
  defeatUntil?:number;
  nextLock?:number;
  ledger:{hour:number;key:'morale'|'unity';reason:string;actual:number}[];
  quietSince:number;
  activeBattles:Record<string,Battle>;
  history:(Battle & {end:number;winner:'human'|'elven'|'draw'})[];
  streak:number;
  press:{
    funding:number;cred:number;lastHidden:number;pending:Story[];hidden:Story[];
    active:{id:string;end:number;power:number}[];
    fatigue:Record<string,{until:number;power:number}>;
  };
  presidency?: { release?: 'open'|'joint'|'cautious'; firstWave?:number; influence:number; support:Record<string,number>; cooldown:Record<string,number> };
  escalation?:number;
  nuclearUses?:number; successes?:number; impacts?:number;
  asteroids?:{node:string;hour:number}[];
  effects?:{hour:number;node:string;kind:'impact'|'intercept'|'nuclear'|'asteroid'|'fragments'|'wreck';from:Point}[];
  autoFortify: boolean;
  policy?: Policy;
  productionFocus?: string;
  productionNote?: string;
  autoCount?: number;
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
  orbit:{charge:number;delay:number;wrecks:{node:string;hour:number;tech:string}[]};
  wavesSent: number;
  waveScheduled: boolean;
  nextWaveHour: number;
  spiresDestroyed: number;
  battles: string[];
  engagements?: Record<string,{hour:number; started:number; lastHuman?:number;lastElven?:number; human:number; elven:number; humanLoss:number; elvenLoss:number}>;
  log: LogEntry[];

  /** Public will to keep fighting, 0 to 100. At 0 the governments capitulate. */
  morale: number;
  /** How well Earth's nations are working together, 0 to 100. */
  unity: number;
  doctrines: Record<string, boolean>;
  /** Doctrine being adopted, and hours spent on it. */
  doctrine: string | null;
  doctrineHours: number;
  /** Event waiting for the player's decision. */
  event: { id: string; hour: number } | null;
  nextEventHour: number;
  eventsSeen: string[];
  news: NewsIssue[];
  nextNewsId: number;
  deaths: { military:number; civilian:number; since:number };
  week: WeekStats;
  lastStage: number;
  endReason: string;
}
