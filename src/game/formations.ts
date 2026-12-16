import { NODES,distKm } from '../data/map';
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

export function reach(s:GameState,units:Unit[]){
  const support=new Set<string>(),air=new Set<string>();
  const node=units[0]?.node;
  if(!node)return {support,air};
  if(units.some(u=>Object.values(UNITS[u.type].attack).some(v=>v>0)))support.add(node);
  if(!s.battles.includes(node)&&units.some(u=>UNITS[u.type].range&&!u.move)){
    for(const id of NODES[node].neighbors)support.add(id);
  }
  // Twelve hours of flight along the actual movement graph, stopping at hostiles.
  const aircraft=units.filter(u=>UNITS[u.type].domain==='air');
  if(aircraft.length){
    const radius=travelSpeed(aircraft)*12;
    const best=new Map([[node,0]]), pending=[node];
    const occupied=new Set(s.units.filter(u=>u.faction==='elven').map(u=>u.node));
    while(pending.length){
      const id=pending.pop()!;
      for(const nb of NODES[id].neighbors){
        const d=best.get(id)!+distKm(id,nb);
        if(d>radius||d>=(best.get(nb)??Infinity))continue;
        best.set(nb,d);air.add(nb);
        if(!occupied.has(nb))pending.push(nb);
      }
    }
  }
  return {support,air};
}
export type Reach=ReturnType<typeof reach>;
