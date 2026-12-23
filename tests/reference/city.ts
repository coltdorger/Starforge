import { governs } from './presidency';
import { NODES } from '../../src/data/map';
import { UNITS } from '../../src/data/units';
import type { GameState } from '../../src/game/types';

export const facilities: Record<string, {name:string; credits:number; materials:number; hours:number; effect:string}> = {
  station:{name:'Broadcast station',credits:180,materials:80,hours:48,effect:'Extends new campaigns by 2 days. Halves local strike risk.'},
  factory: {name:'Assembly works', credits:220, materials:115, hours:60, effect:'25% faster production of land units.'},
  lab: {name:'Research campus', credits:250, materials:90, hours:72, effect:'+6 research per day.'},
  hospital: {name:'Field hospital', credits:135, materials:65, hours:36, effect:'Restores 5 HP per hour to resting land units. Replaces truck repair.'},
  dock: {name:'Naval yard', credits:190, materials:95, hours:48, effect:'35% faster shipbuilding. Repairs resting ships by 4 HP per hour.'},
};

export function projectBlock(s: GameState, node: string, id: string): string | null {
  const n = NODES[node], ns = s.nodes[node];
  if (!Object.hasOwn(facilities,id) || !n || !['mega','city'].includes(n.kind) || ns.owner !== 'human') return 'Requires a friendly city.';
  if (s.phase === 'won' || s.phase === 'lost') return 'Campaign ended.';
  if(ns.fallout)return 'Construction suspended during fallout.';
  if (id === 'dock' && !n.coastal) return 'Requires a coastal city.';
  if(!governs(s,node))return 'Requires a coalition agreement.';
  if (ns.project) return 'Construction underway.';
  if (ns.facilities?.includes(id)) return 'Already built.';
  if ((ns.facilities?.length ?? 0) >= (n.kind === 'mega' ? 3 : 2)) return 'No building slots left.';
  const f = facilities[id];
  if (s.resources.credits < f.credits) return 'Needs dollars.';
  if (s.resources.materials < f.materials) return 'Needs materials.';
  return null;
}

export function commission(s: GameState, node: string, id: string): string | null {
  const reason = projectBlock(s,node,id);
  if (reason) return reason;
  const f = facilities[id];
  s.resources.credits -= f.credits;
  s.resources.materials -= f.materials;
  s.nodes[node].project = {id, left:f.hours};
  return null;
}

export function factoryRate(s: GameState, node: string, unit: string): number {
  const factor=s.nodes[node].recovery?.5:1;
  const has = s.nodes[node].facilities;
  if (UNITS[unit].domain === 'land' && has?.includes('factory')) return factor*1.25;
  if (UNITS[unit].domain === 'sea' && has?.includes('dock')) return factor*1.35;
  return factor*1;
}
