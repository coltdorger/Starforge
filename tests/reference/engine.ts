import { assaultNumber, ASSAULTS, finalAssault, fleets, orbitalDefense } from './orbit';
import { civilianLoss, removeDestroyed } from './casualties';
// Starforge game rules. Plain TypeScript with no renderer or browser dependencies, so it can be
// unit tested and later run on a server. The whole game is one JSON-serializable GameState that
// advances one in-game hour per tick().

import {report as publishReport} from './ministry';
import {commandTurn} from './commander';
import {point,ENGAGE,surfaceLeg,contact,coastReach,stations,blockaded} from './sea';
import {distanceBetween} from '../../src/data/map';
import {stacks} from './formations';
import {captureHours,heldCity,manpower,mobilized,pledgeName,pledged,strain} from './resistance';
import {adjust} from './ledger';
import {finishBattles} from './battles';
import { efficiency,travelSpeed,flightRange } from './formations';
import { advanceAir, airBlock, base, checkBases, inTransit, launch, missile, syncCargo } from './air';
import { falloutTick, resolveStrikes, present } from './strikes';
import { contactTick } from './contact';
import { blocs, commandsUnit, entitled, governs, influencePerDay, inaugurate } from './presidency';
import { opening, commandRegions } from '../../src/data/forces';
import { LAND_NODES, MEGA_CITIES, NODES, NODE_LIST, distKm, type MapNode } from '../../src/data/map';
import { FORT_DEFENSE_PER_LEVEL, MAX_DEFENSE, MEGA_DEFENSE, TERRAIN } from '../../src/data/terrain';
import { TECHS, TECH_LIST } from '../../src/data/tech';
import { UNITS, retiredLift } from '../../src/data/units';
import { facilities, factoryRate } from './city';
import { addLog, pick, rand } from './core';
import {
  START_MORALE, START_UNITY, getMods, moraleCombat, moraleEconomy, newWeek, onCapture, onEnd, onGameStart,
  onInvasion, onLandingRepelled, onLosses, onSpireDestroyed, onTech, societyTick, unityCombat, unityEconomy,
} from './society';
import type { Faction, GameState, Resources, Unit, UnitClass } from '../../src/game/types';

export { addLog } from './core';

export const SAVE_VERSION = 12;
export const PREP_HOURS = 120 * 24;
export const WAVE_INTERVAL = 7 * 24;
export const WAVE_NOTICE = 72 + 24 + 36; // Orbital tracking, doctrine and the best regional bonus
export const CAPTURE_HOURS = 6;
export const QUEUE_LIMIT = 5;
export const FORT_COST = { credits: 60, materials: 40 };
export const FORT_HOURS = 24;
const SPIRE_SPAWN_HOURS = 60;
export const enemyCap=(s:GameState)=>s.presidency?320:150;
const AI_HOURS = 6;

export const STAGE_NAMES = [
  'Unprepared: infantry and vehicles only',
  'Learning: siege weapons appear',
  'Adapting: aircraft and anti-air appear',
  'Adapted: full combined arms, +15% damage',
];

// ---------- helpers ----------

export function hasTech(s: GameState, id: string): boolean {
  return !!s.techs[id];
}

export function unitsIn(s: GameState, node: string, faction?: Faction): Unit[] {
  return s.units.filter((u) => u.node === node && (!faction || u.faction === faction));
}

export function spawn(s: GameState, type: string, node: string): Unit {
  const def = UNITS[type];
  const u: Unit = { id: s.nextUnitId++, type, faction: def.faction, hp: def.hp, node };
  if(def.flightRangeKm){
    u.home=node;
    u.fuel=def.flightRangeKm;
    u.ordnance=def.sorties;
  }
  s.units.push(u);
  return u;
}

function isHolder(u: Unit): boolean {
  const c = UNITS[u.type].class;
  return c === 'infantry' || c === 'armor' || c === 'structure';
}

function isGround(u: Unit): boolean {
  const c = UNITS[u.type].class;
  return c === 'infantry' || c === 'armor';
}

/** How adapted the Elven are to human warfare. Rises with time since the invasion began. */
export function stageAt(s: GameState, hour: number): number {
  if (hour < s.invasionHour) return 0;
  const days = ((hour - s.invasionHour) / 24 + (s.escalation??0)) / (1 + getMods(s).adaptSlow);
  return days < 10 ? 0 : days < 25 ? 1 : days < 45 ? 2 : 3;
}

export function elvenStage(s: GameState): number {
  return stageAt(s, s.hour);
}

// ---------- setup ----------

export function createUnifiedGame(seed=1){return createGame(seed,'unified')}

export function createGame(seed = 1, mode:'president'|'unified'='president'): GameState {
  const s: GameState = {
    ledger:[],quietSince:0,activeBattles:{},history:[],streak:0,
    press:{funding:0,cred:80,lastHidden:-24,pending:[],hidden:[],active:[],fatigue:{}},
    autoFortify:true,
    version: SAVE_VERSION,
    rng: seed | 0,
    hour: 0,
    phase: 'prep',
    invasionHour: PREP_HOURS,
    resources: { credits: 1500, manpower: 400, materials: 300, energy: 150, research: 0 },
    shortage: false,
    techs: {},
    research: { technology: null, military: null },
    progress: {},
    units: [],
    nextUnitId: 1,
    nodes: {},
    landings: [],
    wavesSent: 0,
    waveScheduled: false,
    orbit:{charge:0,delay:0,wrecks:[]},
    nextWaveHour: PREP_HOURS,
    spiresDestroyed: 0,
    battles: [],
    log: [],
    morale: START_MORALE,
    unity: START_UNITY,
    doctrines: {},
    doctrine: null,
    doctrineHours: 0,
    event: null,
    nextEventHour: 72,
    eventsSeen: [],
    news: [],
    nextNewsId: 1,
    deaths: { military:0, civilian:0, since:0 },
    week: newWeek({ morale: START_MORALE, unity: START_UNITY }),
    lastStage: 0,
    endReason: '',
  };
  for (const n of NODE_LIST) {
    s.nodes[n.id] = { owner: n.kind === 'sea' ? 'none' : 'human', fort: 0, fortHours: 0, capture: 0, queue: [], strike: 0 };
  }
  for (const t of TECH_LIST) if (t.start) s.techs[t.id] = true;
  s.policy = 'balanced';
  if(mode==='president'){
    inaugurate(s,spawn);
    s.nextEventHour=24*31;
  }
  else for (const [node, types] of Object.entries(opening)) {
    for (const type of types.split(' ')) spawn(s, type, node).standing = true;
  }
  addLog(s, s.presidency?'Unidentified lights reported. The press awaits a statement.':'An Elven fleet reaches Earth in 120 days.', 'bad');
  onGameStart(s);
  return s;
}

// ---------- economy ----------

// Divide the old hinterland budget across the new districts. Cities retain full yields.
const districts=LAND_NODES.filter(n=>n.kind==='region');
const materialWeight=districts.reduce((sum,n)=>sum+(n.terrain==='plains'?4:n.terrain==='forest'?6:n.terrain==='mountains'?8:0),0);
const deserts=districts.filter(n=>n.terrain==='desert').length;

export function nodeYield(n: MapNode): Resources {
  const r: Resources = { credits: 0, manpower: 0, materials: 0, energy: 0, research: 0 };
  if (n.kind === 'sea') return r;
  if (n.kind === 'mega') {
    r.credits = 45; r.manpower = 12; r.materials = 10; r.energy = 8; r.research = 12;
  } else if (n.kind === 'city') {
    r.credits = 9; r.manpower = 3; r.research = 2;
  } else {
    r.manpower = 58/districts.length;
  }
  const big = n.kind === 'region' ? 2 : 1;
  if (n.terrain === 'plains') r.materials += 2 * big;
  if (n.terrain === 'forest') r.materials += 3 * big;
  if (n.terrain === 'mountains') r.materials += 4 * big;
  if (n.terrain === 'desert') r.energy += 4 * big;
  if(n.kind==='region'){
    r.materials*=272/materialWeight;
    r.energy*=96/(8*deserts);
  }
  if (n.terrain === 'urban' && n.kind === 'city') r.credits += 4;
  return r;
}

/** Net income per day: territory yields with tech bonuses, minus unit upkeep. */
export function printDollars(s:GameState){
  if(s.phase==='won'||s.phase==='lost')return;
  const t=s.treasury??={printed:0,inflation:0,peak:0};
  s.resources.credits+=1000;
  t.printed+=1000;
  t.inflation+=4;
  t.peak=Math.max(t.peak,t.inflation);
  addLog(s,'Issued $1,000. Inflation '+t.inflation+'%.','info');
}

export function incomePerDay(s: GameState): Resources {
  const r: Resources = { credits: 0, manpower: 0, materials: 0, energy: 0, research: 0 };
  for (const n of LAND_NODES) {
    if (s.nodes[n.id].fallout || s.nodes[n.id].owner !== 'human' || !governs(s,n.id)) continue;
    const y = nodeYield(n), factor=s.nodes[n.id].recovery?.5:1;
    r.credits += factor*y.credits; r.manpower += factor*y.manpower; r.materials += factor*y.materials;
    r.energy += factor*y.energy; r.research += factor*(y.research + (s.nodes[n.id].facilities?.includes('lab') ? 6 : 0));
  }
  // The US federal reserve sustains the early campaign before allies contribute.
  if(s.presidency){r.credits+=140;r.energy+=65;r.materials+=60;r.research+=s.hour>=720?100:80}
  if (hasTech(s, 'civil_mobilization')) r.manpower *= 1.25;
  if (hasTech(s, 'industrial_surge')) r.materials *= 1.25;
  if (hasTech(s, 'research_network')) r.research *= 1.25;
  if (hasTech(s, 'grid_hardening')) { r.energy *= 1.25; r.credits *= 1.15; }
  // Doctrines, then the home front: morale drives dollars and manpower, unity drives
  // materials and research.
  const m = getMods(s);
  r.credits *= 1.45*(1 + m.credits) * moraleEconomy(s)/(1+(s.treasury?.inflation??0)/100);
  r.manpower *= (1 + m.manpower) * moraleEconomy(s);
  r.materials *= (1 + m.materials) * unityEconomy(s);
  r.research *= (1 + m.research) * unityEconomy(s);
  for (const u of s.units) {
    if (!commandsUnit(s,u)) continue;
    const d = UNITS[u.type];
    // National budgets cover a share of existing forces. Newly commissioned groups pay full upkeep.
    const share = u.standing ? (s.presidency ? 0.24 : 0.65) : 1;
    if(u.projectile)continue;
    r.credits -= d.upkeep*strain(s) * share;
    r.energy -= d.cost.energy / 10*strain(s) * share;
  }
  return r;
}

function economy(s: GameState): void {
  const inc = incomePerDay(s);
  const res = s.resources;
  res.credits = Math.max(0, res.credits + inc.credits / 24);
  res.manpower = Math.max(0, res.manpower + inc.manpower / 24);
  res.materials = Math.max(0, res.materials + inc.materials / 24);
  res.energy = Math.max(0, res.energy + inc.energy / 24);
  res.research = inc.research;
  s.shortage = (res.credits <= 0 && inc.credits < 0) || (res.energy <= 0 && inc.energy < 0);

  const slots = (['technology', 'military'] as const).filter((k) => s.research[k]);
  for (const k of slots) {
    const id = s.research[k]!;
    s.progress[id] = (s.progress[id] ?? 0) + inc.research / 24 / slots.length;
    if (s.progress[id] >= TECHS[id].cost) {
      s.techs[id] = true;
      s.research[k] = null;
      addLog(s, `Research complete: ${TECHS[id].name}.`, 'good');
      onTech(s, TECHS[id].name);
    }
  }
}

// ---------- research ----------

/** Returns why a tech cannot be researched, or null if it can. */
export function researchBlock(s: GameState, id: string): string | null {
  const t = TECHS[id];
  if (!t) return 'Unknown technology.';
  if (s.techs[id]) return 'Already researched.';
  if(s.presidency && id==='orbital_tracking' && s.hour<1440)return 'Satellite upgrade at 60 days to arrival.';
  const missing = t.requires.filter((r) => !s.techs[r]);
  if (missing.length) return `Needs ${missing.map((m) => TECHS[m].name).join(', ')}.`;
  if (id === 'salvage_analysis' && s.spiresDestroyed < 1) return 'Destroy a Spire first.';
  return null;
}

export function startResearch(s: GameState, id: string): string | null {
  const block = researchBlock(s, id);
  if (block) return block;
  s.research[TECHS[id].tree] = id;
  return null;
}

// ---------- production and fortification ----------

export function buildBlock(s: GameState, node: string, type: string): string | null {
  const n = NODES[node], ns = s.nodes[node], d = UNITS[type];
  if (ns.fallout) return 'Construction suspended during fallout.';
  if (retiredLift(type))return 'Research strategic lift instead.';
  if (!d || d.faction !== 'human') return 'Unknown unit.';
  if (ns.owner !== 'human') return 'You do not control this territory.';
  if(!governs(s,node))return 'Requires a coalition agreement.';
  if (n.kind !== 'mega' && n.kind !== 'city') return 'Units are built in cities.';
  if (d.requires && !s.techs[d.requires]) return `Needs ${TECHS[d.requires].name}.`;
  if (d.domain === 'sea' && !n.coastal) return 'Ships need a coastal city.';
  if (ns.queue.length >= QUEUE_LIMIT) return 'Build queue is full.';
  const r = s.resources;
  if (r.credits < d.cost.credits) return 'Not enough dollars.';
  if (r.manpower < manpower(s,d.cost.manpower)) return 'Not enough manpower.';
  if (r.materials < d.cost.materials) return 'Not enough materials.';
  if (r.energy < d.cost.energy) return 'Not enough energy.';
  return null;
}

export function queueBuild(s: GameState, node: string, type: string): string | null {
  const block = buildBlock(s, node, type);
  if (block) return block;
  const d = UNITS[type], r = s.resources;
  const paidManpower=manpower(s,d.cost.manpower);
  r.credits-=d.cost.credits;
  r.manpower-=paidManpower;
  r.materials -= d.cost.materials; r.energy -= d.cost.energy;
  s.nodes[node].queue.push({ type, paidManpower, remaining: d.buildHours });
  return null;
}

export function cancelBuild(s: GameState, node: string, index: number): void {
  const [item] = s.nodes[node].queue.splice(index, 1);
  if (!item) return;
  const d = UNITS[item.type], r = s.resources;
  r.credits += d.cost.credits; r.manpower += item.paidManpower??d.cost.manpower;
  r.materials += d.cost.materials; r.energy += d.cost.energy;
}

export function fortCap(s: GameState, node: string): number {
  const cap = TERRAIN[NODES[node].terrain].fortCap;
  if (hasTech(s, 'fortifications_2')) return cap;
  if (hasTech(s, 'fortifications_1')) return Math.min(2, cap);
  return 0;
}

export function fortCost(s: GameState): { credits: number; materials: number; hours: number } {
  const k = 1 - Math.min(0.75, getMods(s).fortDiscount);
  return { credits: Math.round(FORT_COST.credits * k), materials: Math.round(FORT_COST.materials * k), hours: Math.round(FORT_HOURS * k) };
}

export function fortBlock(s: GameState, node: string): string | null {
  if(!governs(s,node))return 'Requires a coalition agreement.';
  const ns = s.nodes[node];
  if (ns.owner !== 'human') return 'You do not control this territory.';
  if(ns.fallout)return 'Construction suspended during fallout.';
  if (!hasTech(s, 'fortifications_1')) return 'Needs Fortifications I.';
  if (ns.fortHours && ns.autoFort)return null; // manual takeover of paid work
  if (ns.fortHours > 0) return 'Already building.';
  if (ns.fort >= fortCap(s, node)) return 'At the maximum level for this terrain and tech.';
  const cost = fortCost(s);
  if (s.resources.credits < cost.credits) return 'Not enough dollars.';
  if (s.resources.materials < cost.materials) return 'Not enough materials.';
  return null;
}

export function buildFort(s: GameState, node: string): string | null {
  const block = fortBlock(s, node);
  if (block) return block;
  if(s.nodes[node].autoFort&&s.nodes[node].fortHours){
    delete s.nodes[node].autoFort;
    return null;
  }
  const cost = fortCost(s);
  s.resources.credits -= cost.credits;
  s.resources.materials -= cost.materials;
  s.nodes[node].autoFort = false;
  s.nodes[node].fortHours = cost.hours;
  return null;
}

export const productionPlans = {
  balanced: ['mechanized','fighter','infantry','artillery','fighter','airborne','tank','mechanized','supply_truck','fighter','destroyer'],
  quantity: ['tank','infantry','fighter','infantry','tank','infantry'],
  quality: ['stealth_fighter','carrier','nuclear_missile','rocket_artillery','stealth_fighter','heavy_bomber','theater_defense','cruise_missile','special_forces','rocket_artillery','airborne','cruise_missile'],
};
export const autoReserve = { credits:320, manpower:90, materials:120, energy:50 };
export const forceGoal = 195;

export const dailyContracts=(s:GameState)=>s.policy==='quantity'?6:s.policy==='quality'?2:4;
export const productionGoal=(s:GameState)=>(s.commander?60:0)+(s.policy==='quantity'?40:0)+
  (s.presidency ? blocs.reduce((n,b)=>n+(entitled(s,b.name)?b.strength:0),45) : forceGoal);

/** Never displace a player order. */
export function manageProduction(s:GameState):void {
  const policy = s.policy;
  if (!policy || policy === 'manual' || s.phase==='won' || s.phase==='lost') return;
  const forces = s.units.filter(u=>commandsUnit(s,u));
  const batteries=forces.filter(u=>u.type==='cruise_missile'&&!u.projectile).length;
  const delegatedMix=batteries>=(s.presidency?42:32)
    ? ['tank','mechanized','tank','rocket_artillery','airborne','tank','mechanized']
    : ['cruise_missile','tank','cruise_missile','mechanized','rocket_artillery','cruise_missile','airborne','cruise_missile'];
  const mix=s.commander&&policy==='balanced'?delegatedMix:productionPlans[policy];
  const plan = mix.filter(t=>!UNITS[t].requires || s.techs[UNITS[t].requires!]);
  if (!plan.length) {
    s.productionNote = 'Research Advanced Aviation, Capital Ships, Orbital Defense, Special Operations or Rocket Artillery.';
    return;
  }
  const target=productionGoal(s);
  let nukes=forces.filter(u=>u.type==='nuclear_missile').length;
  let carriers=forces.filter(u=>u.type==='carrier').length;
  let total = forces.filter(u=>!u.projectile).length;
  const income = incomePerDay(s);
  const reserved = new Set<string>();
  for (const n of LAND_NODES) {
    if (s.nodes[n.id].owner!=='human') continue;
    for (const item of s.nodes[n.id].queue) {
      const d=UNITS[item.type];
      total++;
      if(item.type==='nuclear_missile')nukes++;
      if(item.type==='carrier')carriers++;
      income.credits-=d.upkeep*strain(s);
      income.energy-=d.cost.energy/10*strain(s);
    }
  }
  if (total>=target) { s.productionNote='Force target met, including queued orders.'; return; }
  if (s.shortage || income.credits<=0 || income.energy<=0) { s.productionNote='Holding for positive dollars and energy after upkeep.'; return; }
  const priority=(s.presidency?blocs:commandRegions).find(c=>c.name===s.productionFocus);
  const alerts=visibleLandings(s).map(l=>l.node).concat(s.battles);
  const candidates=LAND_NODES.filter(n=>{
    const ns=s.nodes[n.id];
    return governs(s,n.id) && n.kind!=='region' && ns.owner==='human' && !ns.strike && !ns.queue.length && !ns.capture &&
      !s.battles.includes(n.id);
  }).map(n=>{
    const local=forces.filter(u=>u.node===n.id&&!u.move).length;
    const urgent=alerts.some(id=>id===n.id||n.neighbors.includes(id));
    return {n,score:(priority?.nodes.includes(n.id)?50:0)+(urgent?20:0)+(n.kind==='mega'?3:0)-local};
  }).sort((a,b)=>b.score-a.score);
  const placed:string[]=[];
  for(let slot=0;slot<dailyContracts(s) && total<target;slot++){
    const liberation = policy==='balanced' && s.wavesSent && !s.landings.length &&
      !s.units.some(u=>u.faction==='elven'||u.type==='airborne') && s.techs.mil_special_forces &&
      LAND_NODES.some(n=>s.nodes[n.id].owner==='elven') && !LAND_NODES.some(n=>s.nodes[n.id].queue.some(q=>q.type==='airborne'));
    const start=(s.autoCount??0)%plan.length;
    const options=liberation?['airborne',...plan]:[...plan.slice(start),...plan.slice(0,start)];
    const type=options.find(id=>{
      if(id==='nuclear_missile'&&nukes>=3||id==='carrier'&&carriers>=4)return false;
      const d=UNITS[id];
      return income.credits>=d.upkeep*strain(s)&&income.energy>=d.cost.energy/10*strain(s)&&
        (Object.keys(autoReserve) as (keyof typeof autoReserve)[]).every(k=>
          s.resources[k]-(k==='manpower'?manpower(s,d.cost[k]):d.cost[k])>=autoReserve[k])&&
        candidates.some(({n})=>!reserved.has(n.id)&&!buildBlock(s,n.id,id));
    });
    if(!type){s.productionNote='Waiting for eligible cities, stockpile space, reserves or upkeep.';break}
    const d=UNITS[type];
    const city=candidates.find(({n})=>!reserved.has(n.id)&&!buildBlock(s,n.id,type))!.n;
    if (queueBuild(s,city.id,type)) break;
    s.nodes[city.id].queue[0].auto=true;
    if(type==='nuclear_missile')nukes++;
    if(type==='carrier')carriers++;
    reserved.add(city.id);
    total++;
    s.autoCount=(s.autoCount??0)+1;
    income.credits-=d.upkeep*strain(s);
    income.energy-=d.cost.energy/10*strain(s);
    placed.push(d.name+' · '+city.name);
  }
  if(placed.length){
    s.productionNote=placed.join(' / ');
    addLog(s,'Automatic orders · '+s.productionNote,'info');
  }
}

export const AUTO_FORT_LIMIT=2;
const priorities=['landing expected','front line','mega city','industry','yield'];

function fortPriority(s:GameState,n:MapNode,landings:Set<string>){
  const ns=s.nodes[n.id];
  if(landings.has(n.id))return 0;
  if(s.battles.includes(n.id)||n.neighbors.some(id=>s.nodes[id].owner==='elven'))return 1;
  if(n.kind==='mega')return 2;
  if(ns.facilities?.length||ns.queue.length)return 3;
  return 4;
}

function fortWait(s:GameState,id:string){
  const ns=s.nodes[id],cost=fortCost(s);
  if(!s.autoFortify)return 'Automatic fortification off';
  if(ns.excludeFort)return 'Excluded';
  if(ns.owner!=='human'||!governs(s,id))return 'Independent';
  if(ns.recovery)return 'Waiting: asteroid recovery';
  if(ns.fallout||ns.capture||ns.strike)return 'Waiting: '+(ns.fallout?'fallout':ns.capture?'capture':'strike');
  if(ns.fortHours)return ns.autoFort?'Fortifying automatically':'Manual construction';
  if(ns.fort>=TERRAIN[NODES[id].terrain].fortCap)return 'At terrain limit';
  if(ns.fort>=fortCap(s,id))return 'At research limit';
  if(s.resources.credits-cost.credits<autoReserve.credits||s.resources.materials-cost.materials<autoReserve.materials)return 'Waiting: reserve';
  return '';
}

export function fortStatus(s:GameState,id:string){
  return fortWait(s,id)||'Queued: '+priorities[fortPriority(s,NODES[id],new Set(visibleLandings(s).map(l=>l.node)))];
}

export function manageForts(s:GameState){
  if(!s.autoFortify)return;
  const landings=new Set(visibleLandings(s).map(l=>l.node));
  const candidates=LAND_NODES.filter(n=>!fortWait(s,n.id)).map(n=>({
    id:n.id, tier:fortPriority(s,n,landings), level:s.nodes[n.id].fort,
    yield:Object.values(nodeYield(n)).reduce((a,b)=>a+b,0)
  })).sort((a,b)=>a.tier-b.tier||a.level-b.level||b.yield-a.yield);
  let slots=AUTO_FORT_LIMIT-LAND_NODES.filter(n=>{
    const ns=s.nodes[n.id];
    return ns.autoFort&&ns.fortHours&&!ns.excludeFort&&!ns.strike&&!ns.capture&&!ns.fallout&&!ns.recovery&&governs(s,n.id);
  }).length;
  const started:string[]=[];
  for(const {id} of candidates){
    if(slots<=0||fortWait(s,id))break;
    if(buildFort(s,id))continue;
    s.nodes[id].autoFort=true;
    started.push(NODES[id].name);
    slots--;
  }
  if(started.length)addLog(s,'Automatic fortification · '+started.join(', '),'info');
}

function production(s: GameState): void {
  const speed = 1 + getMods(s).buildSpeed;
  let activeForts=0;
  for (const n of LAND_NODES) {
    const ns = s.nodes[n.id];
    if (ns.owner !== 'human'||ns.fallout) continue;
    if (ns.strike > 0) { if(!--ns.strike)ns.protectedUntil=s.hour+120; continue; } // a general strike halts all work here
    const paused=ns.autoFort && (ns.recovery||!s.autoFortify||ns.excludeFort||ns.capture||!governs(s,n.id)||activeForts>=AUTO_FORT_LIMIT);
    if(ns.autoFort&&!paused)activeForts++;
    if (!paused && ns.fortHours > 0 && --ns.fortHours === 0) {
      ns.fort++;
      if(!ns.autoFort)addLog(s, `${n.name} fortified to level ${ns.fort}.`, 'good');
    }
    if(!ns.fortHours)delete ns.autoFort;
    if (ns.project && (ns.project.left-=ns.recovery?.5:1)<=0) {
      const {id} = ns.project;
      (ns.facilities ??= []).push(id);
      delete ns.project;
      addLog(s, `${facilities[id].name} opened in ${n.name}.`, 'good');
    }
    const item = ns.queue[0];
    if (!item) continue;
    item.remaining -= factoryRate(s,n.id,item.type) * (n.kind === 'mega' ? 2 : 1) * speed;
    if (item.remaining <= 0) {
      ns.queue.shift();
      spawn(s, item.type, n.id);
    }
  }
}

/** Damage reduction for the owner's ground units and structures defending a territory. */
export function defenseBonus(s: GameState, node: string): number {
  const n = NODES[node];
  if (n.kind === 'sea') return 0;
  let bonus = TERRAIN[n.terrain].defense + s.nodes[node].fort * FORT_DEFENSE_PER_LEVEL*(pledged(s)&&heldCity(s,node)?1.5:1) + (n.kind === 'mega' ? MEGA_DEFENSE : 0);
  if (s.nodes[node].owner === 'human') bonus += getMods(s).defense;
  return Math.min(MAX_DEFENSE, bonus);
}

// ---------- movement ----------

export interface GroupInfo {
  land: number;
  cargo: number;
  sea: boolean;
  fixed: boolean;
}

export function groupInfo(units: Unit[]): GroupInfo {
  const g: GroupInfo = { land: 0, cargo: 0, sea: false, fixed: false };
  for (const u of units) {
    const d = UNITS[u.type];
    if (d.domain === 'land' && u.type !== 'airborne') g.land++;
    if (d.domain === 'sea') g.sea = true;
    if (d.domain === 'static') g.fixed = true;
    g.cargo += d.cargo;
  }
  return g;
}

/** Whether a group may travel the link from a to b. */
export function edgeOk(g: GroupInfo, a: string, b: string): boolean {
  if (g.fixed) return false;
  const aSea = NODES[a].kind === 'sea', bSea = NODES[b].kind === 'sea';
  // Ships stay in sea zones and coastal ports, and never travel a land link.
  if (g.sea && !aSea && !bSea) return false;
  // Land units need enough transport capacity to enter or cross a sea zone.
  if (g.land > 0 && (aSea || bSea) && g.cargo < g.land) return false;
  return true;
}

function legCost(rough: boolean, a: string, b: string): number {
  const d = distKm(a, b), nb = NODES[b];
  return rough && nb.kind !== 'sea' ? d * TERRAIN[nb.terrain].move : d;
}

// Airlifts carry up to their capacity between bases. Other surface units use links.
function splitMovement(units:Unit[]) {
  const aircraft=units.filter(u=>UNITS[u.type].flightRangeKm);
  const capacity=groupInfo(aircraft).cargo;
  const cargo=units.filter(u=>UNITS[u.type].domain==='land' && u.type!=='airborne');
  const carried=cargo.slice(0,capacity);
  const linked=units.filter(u=>!aircraft.includes(u)&&!carried.includes(u));
  return {aircraft,carried,linked};
}

/** Collect all possible endpoints in one pass. Airborne groups may transit water. */
export function destinations(units: Unit[],s:GameState): Set<string> {
  const reached = new Set<string>();
  if (!units.length||units.some(u=>missile(u)||u.carriedBy)) return reached;
  const from = units[0].node;
  const radius=flightRange(units);
  if(radius!==undefined){
    const {linked,aircraft,carried}=splitMovement(units);
    const targets=linked.length ? destinations(linked,s) : new Set(NODE_LIST.map(n=>n.id));
    for(const id of targets){
      const rebase=base(s,id,units[0].faction);
      if(id===from||carried.length&&!rebase||aircraft.some(u=>airBlock(s,u,id,rebase?'rebase':'patrol')))targets.delete(id);
    }
    return targets;
  }
  const group = groupInfo(units);
  const troops=units.every(u=>UNITS[u.type].domain==='land'&&commandsUnit(s,u));
  if(troops&&s.techs.sealift)group.cargo=group.land;
  reached.add(from);
  for (const id of reached) {
    if(group.sea&&id!==from&&NODES[id].kind!=='sea')continue;
    for (const next of NODES[id].neighbors) {
      if (edgeOk(group, id, next)) reached.add(next);
    }
  }
  if(troops&&s.techs.airlift&&NODES[from].kind!=='sea'&&base(s,from,'human'))for(const n of LAND_NODES){
    if(base(s,n.id,'human')&&distKm(from,n.id)<=13200)reached.add(n.id);
  }
  reached.delete(from);
  if (units.some(u => u.type === 'airborne')) {
    for (const id of reached) if (NODES[id].kind === 'sea') reached.delete(id);
  }
  return reached;
}

/** Shortest legal route from a territory to the nearest one matching goal. Excludes the start. */
export function findPath(from: string, g: GroupInfo, goal: (id: string) => boolean,avoid?:(id:string)=>boolean,origin?:Pick<MapNode,"lon"|"lat">): string[] | null {
  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  for (;;) {
    let cur: string | null = null, best = Infinity;
    for (const [id, d] of dist) if (!done.has(id) && d < best) { best = d; cur = id; }
    if (cur === null) return null;
    if (cur !== from && goal(cur)) {
      const path: string[] = [];
      for (let at: string | undefined = cur; at && at !== from; at = prev.get(at)) path.unshift(at);
      return path;
    }
    done.add(cur);
    // A port can be a destination but never a shortcut between oceans.
    if(g.sea&&cur!==from&&NODES[cur].kind!=='sea')continue;
    for (const nb of NODES[cur].neighbors) {
      if (done.has(nb) || !edgeOk(g, cur, nb)||avoid?.(nb)) continue;
      const cost=origin&&cur===from?distanceBetween(origin,NODES[nb])*
        (g.land&&NODES[nb].kind!=='sea'?TERRAIN[NODES[nb].terrain].move:1):legCost(g.land>0,cur,nb);
      const d = best + cost;
      if (d < (dist.get(nb) ?? Infinity)) { dist.set(nb, d); prev.set(nb, cur); }
    }
  }
}

/** Orders a group of units in one territory to move. Returns an error message or null. */
export function orderMove(s: GameState, ids: number[], dest: string, faction: Faction = 'human',queue=false): string | null {
  const units = s.units.filter((u) => ids.includes(u.id) && u.faction === faction);
  if (!units.length) return 'Select units first.';
  if(faction==='human'&&units.some(u=>!commandsUnit(s,u)))return 'Independent command. Negotiate an agreement first.';
  const from = units[0].node;
  if (units.some((u) => u.node !== from)) return 'Units must start in the same territory.';
  if(units.some(u=>u.carriedBy||u.move?.lift==='air'))return 'Wait for the airlift to land before retasking.';
  if(units.some(missile))return 'Missiles require an Attack order.';
  // A committed surface leg is continuous. Replan from its end, or
  // from the last scheduled waypoint when extending a route.
  const current=units[0].move;
  const keep=current&&!current.aim&&!units[0].mission&&(queue||current.progress>0);
  if(from===dest&&!keep)return null;
  const radius=flightRange(units);
  if(radius!==undefined){
    const {aircraft,carried,linked}=splitMovement(units);
    const order=base(s,dest,faction)?'rebase':'patrol';
    if(carried.length&&order!=='rebase')return 'Airlift transport requires a friendly base.';
    for(const u of aircraft){
      const error=airBlock(s,u,dest,order);
      if(error)return error;
    }
    if(linked.length){
      const error=orderMove(s,linked.map(u=>u.id),dest,faction);
      if(error)return error;
    }
    for(const u of aircraft)launch(u,dest,order);
    const seats=aircraft.flatMap(u=>Array<number>(UNITS[u.type].cargo).fill(u.id));
    carried.forEach((u,i)=>{u.carriedBy=seats[i]});
    syncCargo(s,carried);
    return null;
  }
  if (NODES[dest].kind === 'sea' && units.some(u => u.type === 'airborne')) return 'Airborne infantry must land on land.';
  const g = groupInfo(units);
  if (g.fixed) return 'Batteries and other structures cannot move.';
  const prefix=keep?current.path.slice(0,queue?undefined:1):[];
  const start=prefix.at(-1)??from;
  const troops=faction==='human'&&units.every(u=>UNITS[u.type].domain==='land');
  if(troops&&!keep&&s.techs.airlift&&NODES[from].kind!=='sea'&&NODES[dest].kind!=='sea'&&
    base(s,from,'human')&&base(s,dest,'human')&&distKm(from,dest)<=13200){
    for(const u of units){
      delete u.dig;delete u.wait;delete u.bombard;
      u.move={lift:'air',path:[dest],speed:210,rough:false,progress:0};
    }
    return null;
  }
  if(troops&&s.techs.sealift)g.cargo=g.land;
  const avoid=units[0].march==='move'?(id:string)=>id!==dest&&(s.nodes[id].owner==='elven'||s.units.some(u=>u.node===id&&u.faction==='elven'&&!inTransit(u))):undefined;
  const goal=(id:string)=>id===dest;
  const origin=prefix.length?undefined:units[0].position;
  const path=start===dest?[]:findPath(start,g,goal,avoid,origin)??(avoid?findPath(start,g,goal,undefined,origin):null);
  if (!path) {
    if (g.sea && NODES[dest].kind !== 'sea' && !NODES[dest].coastal) return 'Ships cannot go inland. Send the land units separately.';
    if (g.land > 0 && g.cargo < g.land) return 'No land route. Research Strategic Sealift for ocean transport or Strategic Airlift between friendly cities.';
    return 'No route to that territory.';
  }
  const armorSpeed = faction === 'human' ? 1 + getMods(s).armorSpeed : 1;
  const speed = travelSpeed(units,armorSpeed-1);
  for (const u of units){
    delete u.dig;delete u.wait;delete u.bombard;delete u.station;
    const sea=troops&&s.techs.sealift&&[from,...prefix,...path].some(k=>NODES[k].kind==='sea');
    u.move={lift:sea?'sea':undefined,path:[...prefix,...path],progress:keep?current.progress:0,speed,rough:g.land>0};
  }
  return null;
}

/** Preview the actual order on detached unit records, including current road speeds. */
export function previewMove(s:GameState, ids:number[], dest:string) {
  const units=s.units.filter(u=>ids.includes(u.id)).map(u=>({...u}));
  if(units[0]?.node===dest)return {error:'Choose another territory'};
  const error=orderMove({...s,units:[...units,...s.units.filter(u=>!ids.includes(u.id))]},ids,dest);
  if(error)return {error};
  const last=units.reduce((a,b)=>remainingHours(s,a)>=remainingHours(s,b)?a:b);
  return {hours:remainingHours(s,last),path:last.move!.path};
}

function travelCost(u:Unit,at=u.node,next=u.move!.path[0],i=0){
  const m=u.move!;
  if(u.mission)return u.mission.distance;
  if((i===0&&u.position)||(i===m.path.length-1&&m.aim)){
    const {a,b}=surfaceLeg(u,at,next,i===0,i===m.path.length-1);
    return distanceBetween(a,b)*(m.rough&&NODES[next].kind!=='sea'?TERRAIN[NODES[next].terrain].move:1);
  }
  return legCost(m.rough,at,next);
}

export function legSpeed(s:GameState,u:Unit,at=u.node,next=u.move!.path[0]){
  const m=u.move!;
  if(m.lift==='sea'&&(NODES[at].kind==='sea'||NODES[next].kind==='sea'))return 35;
  const road=u.faction==='human'&&m.rough&&s.nodes[at].owner==='human'&&s.nodes[next].owner==='human'&&!s.battles.includes(at);
  return m.speed*(road?1.8:1);
}

export function remainingHours(s:GameState,u:Unit){
  const m=u.move;
  if(!m)return 0;
  let hours=u.wait??0,progress=m.progress,at=u.node;
  for(const [i,next] of m.path.entries()){
    const speed=legSpeed(s,u,at,next), cost=travelCost(u,at,next,i);
    const duration=Math.max(0,Math.ceil((cost-progress)/speed));
    hours+=duration;
    progress+=duration*speed-cost;
    at=next;
  }
  return hours;
}

/** 0 to 1 progress of a moving unit along its current leg (for drawing). */
export function moveFraction(u: Unit): number {
  if (!u.move || !u.move.path.length) return 0;
  return Math.min(1,u.move.progress/(travelCost(u)||1));
}

function movement(s: GameState): void {
  for (const u of s.units) {
    const m = u.move;
    if (!m||u.mission||u.carriedBy) continue;
    if(u.wait){if(!--u.wait)delete u.wait;continue}
    if(m.lift!=='air'&&u.march==='advance'&&!u.withdrawing&&s.units.some(o=>o.node===u.node&&o.faction!==u.faction&&!inTransit(o)&&contact(u,o)))continue;
    m.progress+=legSpeed(s,u);
    while (m.path.length) {
      const leg=travelCost(u);
      if (m.progress < leg) break;
      m.progress -= leg;
      u.node = m.path.shift()!;
      if(!m.path.length&&m.aim)u.position=m.aim;
      else delete u.position;
      if (!(u.type === 'airborne' && NODES[u.node].kind === 'sea') && s.units.some((o) => o.node === u.node && !inTransit(o) && o.faction !== u.faction&&contact(u,o))){
        if(u.march!=='advance')m.path.length=0;
        else m.progress=0;
        break;
      }
    }
    if (!m.path.length){u.move=undefined;delete u.withdrawing}
  }
  if(s.techs.sealift)return;
  // Legacy transports and unprotected troops at sea.
  for (const n of NODE_LIST) {
    if (n.kind !== 'sea') continue;
    const ships=unitsIn(s,n.id,'human').filter(u=>!inTransit(u));
    if(!ships.some(u=>UNITS[u.type].domain==='land'))continue;
    const groups=new Map<string,Unit[]>();
    for(const v of ships){
      const p=point(v),k=p.lon.toFixed(4)+','+p.lat.toFixed(4);
      if(!groups.has(k))groups.set(k,[]);
      groups.get(k)!.push(v);
    }
    for(const here of groups.values()){
    const g = groupInfo(here);
    let excess = g.land - g.cargo;
    if (excess <= 0) continue;
    for (const u of here) {
      if (excess > 0 && u.type !== 'airborne' && UNITS[u.type].domain === 'land') { u.hp = 0; excess--; }
    }
    removeDestroyed(s);
    addLog(s, `Troops were lost at sea in the ${n.name} when their transports sank.`, 'bad');
    }
  }
}

// ---------- the Elven invasion ----------

function landingForce(stage: number): string[] {
  const f = ['warrior', 'warrior', 'warrior', 'skimmer', 'skimmer', 'walker'];
  if (stage >= 1) f.push('siege_caster', 'warrior');
  if (stage >= 2) f.push('wyvern', 'wyvern', 'walker');
  if (stage >= 3) f.push('warrior', 'warrior', 'walker', 'siege_caster');
  return f;
}

export function reinforcement(s:GameState,stage:number){
  const force=landingForce(stage);
  if(pledged(s)&&s.units.some(u=>u.type==='spire'))force.push(...force.slice(0,Math.ceil(force.length*.25)));
  return force;
}

function scheduleWave(s: GameState): void {
  const stage = stageAt(s, s.nextWaveHour);
  const targets = MEGA_CITIES.filter((m) => s.nodes[m.id].owner === 'human');
  if (!targets.length) return;
  if(s.presidency&&!s.wavesSent){
    // Keep the first expedition on land components that can reach an objective.
    const approaches=new Set(MEGA_CITIES.map(n=>n.id));
    for(const id of approaches)for(const next of NODES[id].neighbors){
      if(NODES[next].kind!=='sea')approaches.add(next);
    }
    const sites=LAND_NODES.filter(n=>n.kind!=='mega'&&approaches.has(n.id)).map(n=>n.id);
    const total=firstWaveSize(s);
    for(let i=0;i<12;i++){
      const node=pick(s,sites);
      sites.splice(sites.indexOf(node),1);
      s.landings.push({node,hour:s.nextWaveHour,units:expedition(total,12,i)});
    }
    return;
  }
  const assault=assaultNumber(s,s.nextWaveHour);
  const count = assault ? (assault===ASSAULTS?5:3) : s.wavesSent === 0 ? 4 : stage < 2 ? 2 : 3;
  const used = new Set<string>();
  for (let i = 0, tries = 0; i < count && tries < 20; tries++) {
    const mega = pick(s, targets);
    // Prefer lightly defended approaches, alternating between inner and outer rings.
    const inner=mega.neighbors.filter(id=>NODES[id].kind!=='sea');
    const outer=[...new Set(inner.flatMap(id=>NODES[id].neighbors))].filter(id=>
      NODES[id].kind==='region'&&!inner.includes(id)&&!used.has(id));
    const options=i%2&&outer.length?outer:inner.filter(id=>!used.has(id));
    let site = mega.id;
    if (options.length) {
      const scored = options.map((id) => ({ id, n: unitsIn(s, id, 'human').length + rand(s) }));
      scored.sort((a, b) => a.n - b.n);
      site = scored[0].id;
    }
    if (used.has(site)) continue; // never two landings on the same site in one wave
    used.add(site);
    const units=reinforcement(s,stage);
    if(assault){
      const size=(s.presidency?14:11)+Math.floor(Math.min(ASSAULTS,assault)/3)+(assault%5===0?6:0);
      const base=landingForce(stage);
      while(units.length<size)units.push(base[units.length%base.length]);
    }else if(s.wavesSent)units.splice(6);
    s.landings.push({ hour: s.nextWaveHour, node: site, units });
    i++;
  }
}

/** Hours of warning the player gets before a landing site is revealed. */
export function warningHours(s: GameState): number {
  return (s.presidency && s.hour>=2160 ? 24 : 0) + (hasTech(s, 'orbital_tracking') ? 72 : hasTech(s, 'early_warning') ? 24 : 6) + getMods(s).warning;
}

export function regionalWarning(s: GameState, node: string): number {
  let bonus = 0;
  for (const u of s.units) {
    if (u.faction !== 'human') continue;
    if (u.node !== node && !NODES[node].neighbors.includes(u.node)) continue;
    if (u.type === 'radar_station') bonus = Math.max(bonus, 36);
    if (u.type === 'awacs') bonus = Math.max(bonus, 24);
    if (u.type === 'mobile_radar' && u.node === node) bonus = Math.max(bonus, 18);
  }
  return warningHours(s) + bonus;
}

export function visibleLandings(s: GameState) {
  if(s.presidency&&!s.wavesSent&&s.hour>=2640)return s.landings;
  return s.landings.filter(l => l.hour - s.hour <= regionalWarning(s, l.node));
}

/** Fraction of a landing force that batteries in a territory shoot down. */
export function landingDefense(s: GameState, node: string): number {
  let total = 0;
  for (const u of s.units) {
    if (u.faction !== 'human'||inTransit(u)) continue;
    if (u.type === 'theater_defense' && u.move) continue;
    if (u.node === node) total += UNITS[u.type].landingDefense ?? 0;
    else if (u.type === 'theater_defense' && NODES[node].neighbors.includes(u.node)) total += .08;
  }
  if (hasTech(s, 'orbital_tracking')) total *= 1.4;
  if(s.orbit.wrecks.length)total+=.15;
  if(s.orbit.wrecks.length>=2)total+=.10;
  return Math.min(0.75, total);
}

function expedition(total:number,sites:number,index:number){
  const types=landingForce(0);
  return Array.from({length:Math.floor(total/sites)+Number(index<total%sites)},(_,k)=>types[k%types.length]);
}

export function firstWaveSize(s:GameState){
  const readiness=s.units.reduce((v,u)=>v+(commandsUnit(s,u)&&!u.move?(UNITS[u.type].landingDefense??0)*10:0),0);
  const forts=MEGA_CITIES.reduce((v,n)=>v+s.nodes[n.id].fort,0);
  const local=s.landings.reduce((n,l)=>n+landingDefense(s,l.node),0);
  return 200-Math.min(50,Math.floor(readiness)+forts+(s.techs.orbital_tracking?5:0)+Math.round(local*8));
}
export function occupationType(node:string){
  const n=NODES[node];
  if(n.terrain==='mountains'||n.terrain==='urban')return 'shard_engine';
  if(n.terrain==='desert'||n.coastal)return 'sun_weaver';
  return 'thorn_guard';
}
export const occupationTime=120;
function invasion(s: GameState): void {
  const begins = s.phase === 'prep' && s.hour >= s.invasionHour;
  if (begins) {
    s.phase = 'invasion';
    addLog(s, 'The Elven fleet is in orbit. The invasion has begun.', 'bad');
  }
  const spires = s.units.some((u) => u.type === 'spire');
  // The expeditionary fleet navigates independently of local Spires.
  const assault=assaultNumber(s,s.nextWaveHour);
  // A reinforcement wave commits in its final 72 hours.
  if (s.wavesSent && !assault && !spires && s.waveScheduled && s.nextWaveHour - s.hour > 72) {
    s.landings = [];
    s.waveScheduled = false;
    addLog(s, 'The last Spire fell. Incoming reinforcements have lost their beacon.', 'good');
  }
  if (!s.waveScheduled && s.hour >= s.nextWaveHour - (s.presidency&&!s.wavesSent?240:WAVE_NOTICE+24) && (s.wavesSent === 0 || assault || (spires && s.nextWaveHour<finalAssault(s)))) {
    scheduleWave(s);
    s.waveScheduled = true;
  }
  if (s.hour >= s.nextWaveHour) {
    if (s.waveScheduled) { s.wavesSent++; s.waveScheduled = false; }
    s.nextWaveHour += WAVE_INTERVAL;
  }

  let slots = Math.max(0, enemyCap(s) - s.units.filter(u => u.faction === 'elven').length);
  const due = s.landings.filter((l) => l.hour <= s.hour);
  s.landings = s.landings.filter((l) => l.hour > s.hour);
  if(assault&&due.length){
    const title=assault>ASSAULTS?'Command fleet reserves':'Fleet assault '+assault+'/'+ASSAULTS;
    addLog(s,title+' · '+due.reduce((sum,l)=>sum+l.units.length,0)+' formations approaching '+due.length+' fronts.','bad');
  }
  if(begins&&s.presidency&&due.length){
    const total=firstWaveSize({...s,landings:due});
    s.presidency.firstWave=total;
    due.forEach((l,i)=>{l.units=expedition(total,due.length,i)});
    addLog(s,total+' Elven formations landed across '+due.length+' regions.','bad');
  }
  for (const l of due) {
    const beacon = unitsIn(s, l.node, 'elven').some(u => u.type === 'spire');
    // Reuse idle reserves once the board is full so an isolated island cannot
    // stall the campaign indefinitely. Never remove a beacon or active defender.
    const deficit = l.units.length + Number(!beacon) - slots;
    if (deficit > 0) {
      const reserves = s.units.filter(u => u.faction === 'elven' && u.type !== 'spire' &&
        s.nodes[u.node].owner === 'elven' && !s.battles.includes(u.node) &&
        !u.move && u.node !== l.node && !s.units.some(v => v.node === u.node && v.faction === 'human')).slice(0, deficit);
      s.units = s.units.filter(u => !reserves.includes(u));
      slots += reserves.length;
    }
    if (slots <= (beacon ? 0 : 1)) continue;
    const shield = begins&&s.presidency?0:landingDefense(s, l.node);
    let landed = 0;
    for (const type of l.units) {
      if (slots <= (beacon ? 0 : 1)) break;
      if (rand(s) < shield) continue;
      slots--;
      const arrival=spawn(s, type, l.node);
      if(begins&&s.presidency)arrival.hp*=.82;
      landed++;
    }
    const name = NODES[l.node].name;
    if (!landed) {
      addLog(s, `Batteries at ${name} destroyed an entire Elven landing force.`, 'good');
      onLandingRepelled(s);
      continue;
    }
    s.nodes[l.node].landingHour=s.hour;
    if (!beacon) { spawn(s, 'spire', l.node); slots--; }
    const lost = l.units.length - landed;
    addLog(s, `Elven forces landed at ${name}${lost ? ` (${lost} shot down on approach)` : ''}.`, 'bad');
  }

  if (begins) onInvasion(s, due.map((l) => l.node));

  // Spires bring down a steady trickle of reinforcements.
  const stage = elvenStage(s);
  const elvenCount = s.units.filter((u) => u.faction === 'elven').length;
  if (elvenCount >= enemyCap(s)) return;
  if(s.presidency&&s.phase==='invasion'){
    for(const n of LAND_NODES){
      const ns=s.nodes[n.id];
      if(ns.fallout||ns.owner!=='elven'||s.battles.includes(n.id)||blockaded(s,n.id))continue;
      ns.occupationHours=(ns.occupationHours??0)+1;
      if(ns.occupationHours<occupationTime*(pledged(s)?1.5:1))continue;
      ns.occupationHours=0;
      const type=occupationType(n.id);
      spawn(s,type,n.id);
      addLog(s,n.name+' produced a '+UNITS[type].name+'.','bad');
      if(--slots<=0)return;
    }
  }
  for (const sp of s.units.filter((u) => u.type === 'spire')) {
    if(s.nodes[sp.node].fallout)continue;
    if ((s.hour + sp.id * 7) % (SPIRE_SPAWN_HOURS*(pledged(s)&&s.nodes[sp.node].owner==='elven'?1.5:1)) !== 0) continue;
    if (unitsIn(s, sp.node, 'elven').length >= 12) continue;
    const roll = rand(s);
    let type = roll < 0.5 ? 'warrior' : roll < 0.8 ? 'skimmer' : 'walker';
    if (stage >= 1 && rand(s) < 0.15) type = 'siege_caster';
    if (stage >= 2 && rand(s) < 0.15) type = 'wyvern';
    spawn(s, type, sp.node);
    if (--slots <= 0) break;
  }
}

/**
 * Elven doctrine. They have never fought a modern combined army, so they simply mass their
 * ground forces and march on the nearest human mega city. What they field (siege weapons,
 * aircraft, anti-air) improves with their adaptation stage, not their tactics.
 */
function elvenAI(s: GameState): void {
  const byNode = new Map<string, Unit[]>();
  for (const u of s.units) {
    if (u.faction !== 'elven'||u.mission) continue;
    if (!byNode.has(u.node)) byNode.set(u.node, []);
    byNode.get(u.node)!.push(u);
  }
  for (const [node, all] of byNode) {
    if (s.units.some(u => u.node === node && u.faction === 'human' && !inTransit(u)&&isHolder(u))) continue;
    let movers = all.filter((u) => UNITS[u.type].domain !== 'static' && !u.move);
    if (all.some((u) => u.type === 'spire')) {
      const guard = movers.find((u) => u.type === 'warrior');
      movers = movers.filter((u) => u !== guard);
    }
    const groundReady=movers.length>=3;
    const {aircraft,linked}=splitMovement(movers);
    if(aircraft.length){
      const targets=[...destinations(aircraft,s)].filter(id=>s.nodes[id].owner==='human');
      targets.sort((a,b)=>Number(NODES[b].kind==='mega')-Number(NODES[a].kind==='mega')
        || distKm(node,a)-distKm(node,b));
      if(targets.length)orderMove(s,aircraft.map(u=>u.id),targets[0],'elven');
    }
    movers=linked;
    if(!groundReady||!movers.length)continue;
    const g = groupInfo(movers);
    const path =
      findPath(node, g, (id) => NODES[id].kind === 'mega' && s.nodes[id].owner === 'human') ??
      findPath(node, g, (id) => s.nodes[id].owner === 'human');
    if (!path || !path.length) continue;
    orderMove(s, movers.map((u) => u.id), path[path.length - 1], 'elven');
  }
}

// ---------- combat ----------

function attackValue(s: GameState, u: Unit, cls: UnitClass, stage: number): number {
  const d = UNITS[u.type];
  let v = d.attack[cls];
  if (cls === 'air' && u.faction === 'elven' && stage >= 2) v = Math.max(v, d.adaptAir ?? 0);
  return v;
}

/** Damage multipliers for Earth units from doctrines, morale and unity. */
function humanAttackMods(s: GameState) {
  const m = getMods(s);
  return {
    all: (1 + m.attack) * moraleCombat(s) * unityCombat(s),
    ranged: 1 + m.ranged,
    byClass: { armor: 1 + m.armor, infantry: 1 + m.infantry, air: 1 + m.air } as Partial<Record<UnitClass, number>>,
  };
}

function fire(
  s: GameState, attackers: Unit[], defenders: Unit[], node: string, scale: number,
  stage: number, damage: Map<number, number>,
): void {
  const n = NODES[node];
  const terrain = TERRAIN[n.terrain];
  const cover = defenseBonus(s, node);
  const human = humanAttackMods(s);
  const escort = attackers.some(u => UNITS[u.type].class === 'infantry') && attackers.some(u => UNITS[u.type].class === 'armor' && UNITS[u.type].attack.infantry > 0);
  for (const a of attackers) {
    const ad = UNITS[a.type];
    let targets = defenders.filter((t) => contact(a,t)&&attackValue(s, a, UNITS[t.type].class, stage) > 0);
    if (!targets.length) continue;
    const priority=targets.filter(t=>a.priority===t.id||a.priority===t.type);
    if(priority.length)targets=priority;
    // Pick a target: prefer what this unit is best at killing, and focus fire on damaged units.
    const weight = (t: Unit) => attackValue(s, a, UNITS[t.type].class, stage) * (2 - t.hp / UNITS[t.type].hp) ** 4;
    let total = 0;
    for (const t of targets) total += weight(t);
    let roll = rand(s) * total;
    let target = targets[0];
    for (const t of targets) {
      roll -= weight(t);
      if (roll <= 0) { target = t; break; }
    }
    const td = UNITS[target.type];
    let dmg = attackValue(s, a, td.class, stage) * (0.5 + 0.5 * (a.hp / ad.hp)) * scale;
    dmg *= terrain.attack[ad.class] ?? 1;
    if (a.faction === 'human') {
      if (escort && isGround(a)) dmg *= 1.15;
      if (s.shortage) dmg *= 0.75;
      if (hasTech(s, 'salvage_analysis')) dmg *= 1.1;
      dmg *= human.all * (human.byClass[ad.class] ?? 1) * (ad.range === 1 ? human.ranged : 1);
    } else if (stage >= 3) {
      dmg *= 1.15;
    }
    // Early aircraft operate unopposed, but ordinary fighters still need help
    // breaking a beacon. Heavy bombers keep their dedicated structure role.
    if (target.type === 'spire' && ad.class === 'air' && a.type !== 'heavy_bomber') dmg *= .5;
    if (a.type === 'marines' && n.coastal) dmg *= 1.4;
    if (a.type === 'marines' && s.units.some(u => u.node === a.node && UNITS[u.type].domain === 'sea' && u.faction === a.faction)) dmg *= 1.2;
    if (target.type === 'stealth_fighter' && target.hp > td.hp / 2) dmg *= .7;
    if(target.type==='submarine'&&n.kind==='sea')dmg*=.5*(1-.4*Math.min(1,distanceBetween(point(a),point(target))/(ENGAGE*.6)));
    dmg *= stanceFactor(a)*stanceFactor(target,true);
    if(a.stance==='ambush'&&s.nodes[node].owner===a.faction&&ambushTerrain(node)&&s.activeBattles[node]?.start===s.hour)dmg*=1.15;
    dmg *= 1 - td.armor;
    if (target.faction === s.nodes[node].owner && isHolder(target)) dmg *= 1-Math.min(MAX_DEFENSE,cover+digBonus(target));
    damage.set(target.id, (damage.get(target.id) ?? 0) + dmg);
  }
}

export const ambushTerrain=(node:string)=>['forest','mountains','urban'].includes(NODES[node].terrain);
export const digBonus=(u:Unit)=>Math.min(3,Math.floor((u.dig??0)/6))*.03;
function stanceFactor(u:Unit,incoming=false){
  if(u.stance==='assault')return 1.1;
  if(u.stance==='probe')return .9;
  if(u.stance==='delay')return incoming?.92:.94;
  return 1;
}
export function withdraw(s:GameState,g:Unit[]){
  const u=g[0];
  if(!u||g.some(v=>v.stance==='hold'||v.move||v.home||v.mission))return false;
  const locations=u.fallback?[u.fallback]:NODES[u.node].neighbors;
  for(const id of locations){
    if(!NODES[u.node].neighbors.includes(id)||s.nodes[id].owner==='elven'||s.units.some(v=>v.node===id&&v.faction==='elven'))continue;
    if(!edgeOk(groupInfo(g),u.node,id)||orderMove(s,g.map(v=>v.id),id))continue;
    for(const v of g)if(v.move)v.move.path=[id];
    for(const v of g){v.withdrawing=true;v.march='move'}
    return true;
  }
  return false;
}
export function combat(s: GameState): void {
  const stage = elvenStage(s);
  const byNode = new Map<string, { human: Unit[]; elven: Unit[] }>();
  for (const u of s.units) {
    if(inTransit(u)||u.withdrawing)continue;
    if(u.dig!==undefined&&!u.move)u.dig=Math.min(18,u.dig+1);
    if (!byNode.has(u.node)) byNode.set(u.node, { human: [], elven: [] });
    byNode.get(u.node)![u.faction].push(u);
  }
  const damage = new Map<number, number>();

  for (const [node, sides] of byNode) {
    if(NODES[node].kind==='sea'&&sides.human.length&&sides.elven.length){
      const humans=sides.human.filter(u=>sides.elven.some(v=>contact(u,v)));
      const elven=sides.elven.filter(u=>humans.some(v=>contact(u,v)));
      if(!humans.length){
        if(s.activeBattles[node])byNode.delete(node);
        continue;
      }
      sides.human=humans;sides.elven=elven;
    }
    if(sides.human.length&&sides.elven.length){
      for(const g of stacks({...s,units:sides.human})){
        const u=g[0];
        if(u.move||u.mission||u.stance==='hold'||u.retreat==='never'||(!u.retreat&&!['probe','delay'].includes(u.stance??'')))continue;
        const health=g.reduce((n,v)=>n+v.hp,0)/g.reduce((n,v)=>n+UNITS[v.type].hp,0);
        const rule=u.retreat??(u.stance==='probe'?15:30);
        if((rule==='outnumbered'?sides.human.length<sides.elven.length:100*(1-health)>=rule-1e-8)&&withdraw(s,g)){
          sides.human=sides.human.filter(v=>!v.withdrawing);
        }
      }
    }
    if (sides.human.length && sides.elven.length) {
      s.activeBattles[node]??={node,start:s.hour,human:0,elven:0,odds:sides.human.length<sides.elven.length,
        landing:s.nodes[node].landingHour===s.hour,spire:false};
      // Ranged units caught in close combat fight at half strength.
      for (const [att, def] of [[sides.human, sides.elven], [sides.elven, sides.human]] as const) {
        const defense=pledged(s)&&att===sides.human&&heldCity(s,node);
        const scale=efficiency(att)*(defense?1+(mobilized(s)?.3:.2)*(att.length<def.length?2:1):1);
        fire(s, att.filter((u) => UNITS[u.type].range === 0), def, node, scale, stage, damage);
        fire(s, att.filter((u) => UNITS[u.type].range === 1), def, node, 0.5*scale, stage, damage);
      }
      continue;
    }
    // Stand-off fire: artillery and cruisers hit an adjacent territory and take nothing back.
    const side = sides.human.length ? 'human' : 'elven';
    const enemy = side === 'human' ? 'elven' : 'human';
    const ranged = sides[side].filter((u) => UNITS[u.type].range === 1 && !u.move);
    if (!ranged.length) continue;
    // A larger group of ineligible targets must not suppress support for another neighbor.
    const missions = new Map<string,Unit[]>();
    for (const u of ranged) {
      let score = 0, dest = '';
      for (const nb of NODES[node].neighbors) {
        if(!coastReach(u,nb)||u.bombard&&nb!==u.bombard)continue;
        const count = byNode.get(nb)?.[enemy].filter(t => attackValue(s,u,UNITS[t.type].class,stage)>0).length ?? 0;
        if (count > score) { score=count; dest=nb; }
      }
      if (!dest) continue;
      if (!missions.has(dest)) missions.set(dest,[]);
      missions.get(dest)!.push(u);
    }
    for (const [dest,group] of missions) fire(s,group,byNode.get(dest)![enemy],dest,efficiency(sides[side]),stage,damage);
  }

  // Count fighting once per affected territory per hour, including stand-off fire.
  if(damage.size){
    const struck=new Set(s.units.filter(u=>(damage.get(u.id)??0)>0).map(u=>u.node));
    for(const id of struck)civilianLoss(s,id,'battle');
  }
  applyDamage(s,damage);
  finishBattles(s,byNode);
}

function applyDamage(s:GameState,damage:Map<number,number>){
  if (!damage.size) return;
  let humanDead = 0, elvenDead = 0;
  for (const u of s.units) {
    const d = damage.get(u.id);
    if (!d) continue;
    const reports = s.engagements ??= {};
    let report = reports[u.node];
    if (!report || report.hour < s.hour-1) {
      report = reports[u.node] = {hour:s.hour,started:s.hour,human:0,elven:0,humanLoss:0,elvenLoss:0};
    }
    if(report.hour!==s.hour){report.lastHuman=0;report.lastElven=0}
    report.hour=s.hour;
    const key=u.faction==='human'?'lastHuman':'lastElven';
    report[key]=(report[key]??0)+Math.min(u.hp,d);
    report[u.faction] += Math.min(u.hp,d);
    if (u.hp <= d) report[u.faction === 'human' ? 'humanLoss' : 'elvenLoss']++;
    u.hp -= d;
    if (u.hp > 0) continue;
    const battle=s.activeBattles[u.node];
    if(battle){battle[u.faction]++;if(u.type==='spire')battle.spire=true}
    if (u.faction === 'human') humanDead++; else elvenDead++;
    if (u.type === 'spire') {
      recordSpireLoss(s, u.node);
    }
  }
  if (humanDead || elvenDead) onLosses(s, humanDead, elvenDead);
  removeDestroyed(s);
}

function recordSpireLoss(s: GameState, node: string): void {
  s.spiresDestroyed++;
  addLog(s, `The Spire at ${NODES[node].name} has been destroyed.`, 'good');
  onSpireDestroyed(s, node);
}

function resupply(s: GameState): void {
  if (s.shortage) return;
  const depots = new Set<string>(), decks = new Set<string>();
  for (const u of s.units) {
    if (u.move || u.faction !== 'human' || s.battles.includes(u.node)) continue;
    if (u.type === 'supply_truck' && s.nodes[u.node].owner === 'human') depots.add(u.node);
    if (u.type === 'carrier') decks.add(u.node);
  }
  for (const u of s.units) {
    if (u.move || u.mission || u.faction !== 'human' || s.engagements?.[u.node]?.hour === s.hour) continue;
    const d = UNITS[u.type];
    if (u.hp >= d.hp) continue;
    const ns = s.nodes[u.node];
    const active = ns.owner === 'human' && !ns.strike && !s.battles.includes(u.node) && ns.facilities;
    if (d.domain === 'land') {
      const repair = active && active.includes('hospital') ? 5 : depots.has(u.node) ? 3 : 0;
      u.hp = Math.min(d.hp,u.hp + repair);
    }
    if (d.domain === 'sea' && active && active.includes('dock')) u.hp = Math.min(d.hp,u.hp + 4);
    if (d.domain === 'air' && decks.has(u.node)) u.hp = Math.min(d.hp, u.hp + 5);
  }
}

function capture(s: GameState): void {
  const holders = new Map<string, { human: number; elven: number; humanGround: number; elvenGround: number }>();
  for (const u of s.units) {
    if (!isHolder(u)||inTransit(u)||u.withdrawing) continue;
    if (!holders.has(u.node)) holders.set(u.node, { human: 0, elven: 0, humanGround: 0, elvenGround: 0 });
    const h = holders.get(u.node)!;
    h[u.faction]++;
    if (isGround(u)) h[u.faction === 'human' ? 'humanGround' : 'elvenGround']++;
  }
  for (const n of LAND_NODES) {
    const ns = s.nodes[n.id];
    const h = holders.get(n.id);
    const invader: Faction = ns.owner === 'human' ? 'elven' : 'human';
    const invaders = h ? (invader === 'human' ? h.humanGround : h.elvenGround) : 0;
    const defenders = h ? (invader === 'human' ? h.elven : h.human) : 0;
    if (!invaders || defenders) { ns.capture = 0; continue; }
    if (++ns.capture < captureHours(s,n.id)) continue;
    if(invader==='elven')civilianLoss(s,n.id,'capture');
    ns.owner = invader;
    delete ns.occupationHours;
    ns.capture = 0;
    ns.queue = [];
    delete ns.project;
    ns.fortHours = 0;
    delete ns.autoFort;
    ns.fortDamage=0;
    ns.fort = Math.floor(ns.fort / 2);
    onCapture(s, n.id, invader);
    if (invader === 'human') addLog(s, `${n.name} has been liberated.`, 'good');
    else addLog(s, `${n.name} has fallen to the Elven.`, 'bad');
  }
}

function checkEnd(s: GameState): void {
  if (s.phase !== 'invasion') return;
  const noMegas=!MEGA_CITIES.some(n=>heldCity(s,n.id));
  if(!noMegas)delete s.exileUntil;
  if(noMegas&&pledged(s)&&!s.exileUntil){
    s.exileUntil=s.hour+240;
    addLog(s,'Government in exile. Recapture a mega city within ten days.','bad');
  }
  if(noMegas&&(!pledged(s)||s.hour>=s.exileUntil!||!LAND_NODES.some(n=>heldCity(s,n.id)))){
    s.phase='lost';
    s.endReason=pledged(s)?pledgeName(s)+' held to the end. '+(s.hour>=s.exileUntil!?'The government in exile ran out of time.':'The last free city has fallen.'):'All six mega cities are in Elven hands. Organized resistance has ended.';
    addLog(s,s.endReason,'bad');
    onEnd(s);
    return;
  }
  if (!pledged(s)&&s.morale <= 0) {
    s.phase = 'lost';
    s.endReason = 'Public morale has collapsed. With their cities in revolt, Earth\'s governments have capitulated to the Elven.';
    addLog(s, 'Morale has collapsed. The governments of Earth have capitulated.', 'bad');
    onEnd(s);
    return;
  }
  const elvenLeft = s.units.some((u) => u.faction === 'elven');
  const occupied = LAND_NODES.some((n) => s.nodes[n.id].owner === 'elven');
  const cleared=s.hour>=finalAssault(s) && s.nextWaveHour>finalAssault(s) && s.wavesSent >= 1 && !s.landings.length && !elvenLeft && !occupied && !s.asteroids?.length;
  orbitalDefense(s,cleared);
  if(cleared&&s.orbit.wrecks.length===fleets.length){
    s.phase = 'won';
    s.endReason = 'The last Elven fleet has crashed. Earth is secure.';
    addLog(s, 'The ground war is over and Earth controls its skies.', 'good');
    onEnd(s);
  }
}

// ---------- main loop ----------

/** Advances the game by one in-game hour. */
export function tick(s: GameState): void {
  if (s.phase === 'won' || s.phase === 'lost') return;
  if(pledged(s))adjust(s,'morale',0,'Resistance floor');
  if(s.phase==='invasion'&&s.morale<=0){checkEnd(s);return}
  s.hour++;
  commandTurn(s);
  contactTick(s);
  economy(s);
  if(s.presidency&&s.hour%24===0)s.presidency.influence=Math.min(100,s.presidency.influence+influencePerDay(s));
  societyTick(s, elvenStage(s));
  checkBases(s);
  s.effects=[];
  const arrivals=advanceAir(s);
  production(s);
  if(s.hour%24===0){manageProduction(s);manageForts(s)}
  const damage=new Map<number,number>();
  falloutTick(s,damage);
  if(pledged(s)&&s.hour%24===0)for(const u of s.units){
    if(u.faction==='elven'&&!inTransit(u)&&s.nodes[u.node].owner==='elven')damage.set(u.id,(damage.get(u.id)??0)+(mobilized(s)?10:6));
  }
  const stage=elvenStage(s);
  for(const [id,raid] of resolveStrikes(s,arrivals,stage,damage,warningHours(s))){
    const defenders=present(s,id).filter(u=>u.faction==='elven');
    fire(s,defenders,raid,id,efficiency(defenders),stage,damage);
  }
  applyDamage(s,damage);
  stations(s);
  movement(s);
  invasion(s);
  combat(s);
  resupply(s);
  capture(s);
  checkBases(s);
  if (s.hour % AI_HOURS === 0) elvenAI(s);
  while(s.press.pending.length)publishReport(s,false);
  checkEnd(s);
}

export function megaCount(s: GameState, faction: Faction): number {
  return MEGA_CITIES.filter((m) => s.nodes[m.id].owner === faction).length;
}
