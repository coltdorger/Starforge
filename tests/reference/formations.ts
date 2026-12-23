import {coastReach} from './sea';
import { NODES,NODE_LIST,distKm } from '../../src/data/map';
import { UNITS } from '../../src/data/units';
import { combatRadius,base,missile } from './air';
import { commandsUnit } from './presidency';
import type { GameState, Unit } from '../../src/game/types';

export const mobileUnit=(u:Unit)=>!u.carriedBy&&!missile(u)&&UNITS[u.type].domain!=='static';

export function stackKey(s:GameState,u:Unit){
  const side=u.faction==='elven'?'elven':commandsUnit(s,u)?'coalition':u.command;
  const m=u.move;
  const mission=u.carriedBy?s.units.find(t=>t.id===u.carriedBy)?.mission:u.mission;
  return [side,missile(u)?u.type:undefined,u.node,u.position?.lon,u.position?.lat,m?.aim?.lon,m?.aim?.lat,mission?.aim?.lon,mission?.aim?.lat,u.station?.kind,u.station?.target,u.station?.coast,u.lock,m||u.march==='hold'?u.march:undefined,u.stance,u.retreat,u.fallback,u.priority,u.bombard,u.wait,u.dig,mission?.order,mission?.target,m?.path.join('/'),m?.speed,m?.progress].join('|');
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
  const counts={land:0,sea:0,air:0,missile:0,static:0};
  for(const u of group)counts[UNITS[u.type].domain]++;
  const excess=Math.max(0,counts.land-10,counts.air-5,counts.sea-5);
  return Math.max(.8,1-excess*.012);
}
export function travelSpeed(group:Unit[],armorBonus=0){
  const land=group.filter(u=>UNITS[u.type].domain==='land'&&u.type!=='airborne');
  const flying=land.length>0&&!group.some(u=>UNITS[u.type].domain==='sea')&&group.reduce((n,u)=>n+UNITS[u.type].cargo,0)>=land.length;
  const movers=group.filter(u=>mobileUnit(u)&&(!flying||!land.includes(u)));
  return movers.length?Math.min(...movers.map(u=>UNITS[u.type].speed*(UNITS[u.type].class==='armor'?1+armorBonus:1)))*efficiency(group):0;
}

export function flightRange(units:Unit[]) {
  const aircraft=units.filter(u=>u.fuel!==undefined);
  const ranges=(aircraft.length?aircraft:units).map(u=>u.fuel??missile(u)).filter((r):r is number=>r!==undefined);
  return ranges.length ? Math.min(...ranges) : undefined;
}

export function reach(s:GameState,units:Unit[]){
  const support=new Set<string>(),air=new Set<string>();
  const node=units.find(u=>u.home)?.home??units[0]?.node;
  const radius=flightRange(units);
  const aircraft=units.filter(u=>u.home);
  const inner=aircraft.length?Math.min(...aircraft.map(u=>combatRadius(u.fuel!)),radius!):undefined;
  const coasts=units.some(u=>UNITS[u.type].domain==='sea')&&node&&NODES[node].kind==='sea'?NODES[node].neighbors.filter(id=>NODES[id].kind!=='sea'):[];
  const envelope={coasts,support,air,radius,node,inner,attacking:false};
  if(!node)return envelope;
  // Combat is local to a patrol, even though its fuel circles stay at home.
  const location=units[0].node;
  if(units.some(u=>!u.move&&Object.values(UNITS[u.type].attack).some(v=>v>0)))support.add(location);
  if(!s.battles.includes(location)&&units.some(u=>UNITS[u.type].range&&!u.move)){
    for(const id of NODES[location].neighbors)if(units.some(u=>UNITS[u.type].range&&coastReach(u,id)))support.add(id);
  }
  if(radius&&!units.some(u=>u.mission||missile(u)))for(const n of NODE_LIST){
    if(n.id!==node && distKm(node,n.id)<=(base(s,n.id,units[0].faction)?radius:inner??radius))air.add(n.id);
  }
  return envelope;
}
export type Reach=ReturnType<typeof reach>;
