import { NODES,NODE_LIST,distKm } from '../data/map';
import { UNITS } from '../data/units';
import { commandsUnit } from './presidency';
import type { GameState, Unit } from './types';

export function stackKey(s:GameState,u:Unit){
  const side=u.faction==='elven'?'elven':commandsUnit(s,u)?'coalition':u.command;
  const m=u.move;
  return [side,u.node,m?.path.join('/'),m?.speed,m?.progress].join('|');
}
export function stacks(s:GameState){
  const result=new Map<string,Unit[]>();
  for(const u of s.units){
    const key=stackKey(s,u);
    const group=result.get(key);
    if(group)group.push(u);
    else result.set(key,[u]);
  }
  return [...result.values()];
}
export function efficiency(group:Unit[]){
  const counts={land:0,sea:0,air:0,static:0};
  for(const u of group)counts[UNITS[u.type].domain]++;
  const excess=Math.max(0,counts.land-10,counts.air-5,counts.sea-5);
  return Math.max(.8,1-excess*.012);
}
export function travelSpeed(group:Unit[],armorBonus=0){
  const land=group.filter(u=>UNITS[u.type].domain==='land'&&u.type!=='airborne');
  const flying=land.length>0&&!group.some(u=>UNITS[u.type].domain==='sea')&&group.reduce((n,u)=>n+UNITS[u.type].cargo,0)>=land.length;
  const movers=group.filter(u=>UNITS[u.type].domain!=='static'&&(!flying||!land.includes(u)));
  return movers.length?Math.min(...movers.map(u=>UNITS[u.type].speed*(UNITS[u.type].class==='armor'?1+armorBonus:1)))*efficiency(group):0;
}

export function flightRange(units:Unit[]) {
  const ranges=units.map(u=>UNITS[u.type].flightRangeKm).filter((r):r is number=>r!==undefined);
  return ranges.length ? Math.min(...ranges) : undefined;
}

export function reach(s:GameState,units:Unit[]){
  const support=new Set<string>(),air=new Set<string>();
  const node=units[0]?.node;
  const radius=flightRange(units);
  if(!node)return {support,air,radius,node};
  if(units.some(u=>Object.values(UNITS[u.type].attack).some(v=>v>0)))support.add(node);
  if(!s.battles.includes(node)&&units.some(u=>UNITS[u.type].range&&!u.move)){
    for(const id of NODES[node].neighbors)support.add(id);
  }
  if(radius)for(const n of NODE_LIST){
    if(n.id!==node && distKm(node,n.id)<=radius)air.add(n.id);
  }
  return {support,air,radius,node};
}
export type Reach=ReturnType<typeof reach>;
