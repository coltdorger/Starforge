import { removeDestroyed } from './casualties';
import { distanceBetween, distKm, NODES, NODE_LIST } from '../../src/data/map';
import { UNITS } from '../../src/data/units';
import { addLog } from './core';
import { commandsUnit } from './presidency';
import { onLosses, publish } from './society';
import type { AirOrder, Faction, GameState, Point, Target, Unit } from '../../src/game/types';

export const RESERVE=200, HOLD=100, SERVICE=6;
export const combatRadius=(fuel:number)=>Math.max(0,(fuel-RESERVE)/2);
export const missile=(u:Unit)=>UNITS[u.type].missileRangeKm;
export const inTransit=(u:Unit)=>u.move?.lift==='air'||!!u.carriedBy||!!u.mission&&!!u.move;

export function base(s:GameState,id:string,side:Faction){
  const kind=NODES[id].kind;
  // Occupation production creates Sun Weavers in desert and coastal hatcheries.
  if(side==='elven'&&s.nodes[id].owner===side&&(NODES[id].terrain==='desert'||NODES[id].coastal))return true;
  if(side==='elven'&&s.units.some(u=>u.node===id&&u.type==='spire'&&u.hp>0))return true;
  if(kind==='sea')return s.units.some(u=>u.faction===side&&u.node===id&&u.type==='carrier'&&!u.move&&u.hp>0);
  return kind!=='region'&&s.nodes[id].owner===side;
}

export function serviceRate(s:GameState,u:Unit){
  return s.nodes[u.node].strike||(u.faction==='human'&&s.resources.energy<=0) ? .5 : 1;
}

export function reachError(u:Unit,dest:string,oneWay:boolean){
  const d=UNITS[u.type],full=d.missileRangeKm??d.flightRangeKm!;
  const range=d.missileRangeKm??(oneWay?u.fuel!:combatRadius(u.fuel!));
  const km=distKm(u.node,dest);
  if(km<=range)return null;
  const enough=km<=(oneWay||d.missileRangeKm?full:combatRadius(full));
  return Math.ceil(km)+' km away. Reach '+Math.floor(range)+' km. '+
    (enough?'Refuelling will put it in reach.':'Beyond full range. Refuelling will not help.');
}

export const launcher=(u:Unit)=>u.type==='destroyer'||u.type==='cruise_missile';
export const reloadHours=(u:Unit)=>u.type==='destroyer'?36:24;
export function airBlock(s:GameState,u:Unit,dest:string,order:AirOrder){
  if(launcher(u)){
    if(u.projectile||u.move||u.mission)return 'Stop to launch a missile.';
    if(order!=='strike')return 'Select a strike target.';
    if((u.reloadUntil??0)>s.hour)return 'Reloading for '+(u.reloadUntil!-s.hour)+'h.';
    const distance=distanceBetween(u.position??NODES[u.node],NODES[dest]);
    return distance<=4000?null:Math.ceil(distance)+' km away. Missile range 4,000 km.';
  }
  if(u.mission||u.move)return 'Already airborne. Recall the flight first.';
  if(missile(u))return order==='strike'?reachError(u,dest,true):'Missiles require an Attack order.';
  if(!u.home||u.home!==u.node||!base(s,u.node,u.faction))return 'No friendly base here.';
  if(order==='rebase'&&!base(s,dest,u.faction))return 'Select a friendly base.';
  if(order==='strike'&&Math.floor(u.ordnance!+1e-8)<1)return 'No ordnance available.';
  return reachError(u,dest,order==='rebase');
}

export function longitudeDelta(from:number,to:number){
  const dx=to-from;
  return Math.abs(dx)>180?dx-Math.sign(dx)*360:dx;
}

export function airPosition(u:Unit):Point{
  const m=u.mission;
  if(!m||!u.move||!m.distance)return m?.aim??u.position??NODES[u.node];
  const b=m.aim??NODES[u.move.path[0]],a=m.origin,f=u.move.progress/m.distance;
  return {lon:(a.lon+longitudeDelta(a.lon,b.lon)*f+540)%360-180,lat:a.lat+(b.lat-a.lat)*f};
}

export function launch(u:Unit,dest:string,order:AirOrder,target?:Target){
  const {lon,lat}=airPosition(u);
  const origin={lon,lat};
  u.mission={order,target,origin,originId:u.node,distance:distanceBetween(origin,NODES[dest]),airborneStart:!!u.mission};
  u.move={path:[dest],progress:0,speed:UNITS[u.type].speed,rough:false};

}

export function recall(s:GameState,ids:number[]){
  const units=s.units.filter(u=>ids.includes(u.id));
  if(!units.length||units.length!==ids.length||units.some(u=>!commandsUnit(s,u)||!u.home||!u.mission||u.mission.order==='return'))return 'Select airborne aircraft.';
  if(units.some(u=>distanceBetween(airPosition(u),NODES[u.home!])>u.fuel!))return 'Insufficient fuel to turn back.';
  for(const u of units)launch(u,u.home!,'return');
  syncCargo(s);
  return null;
}

function lose(s:GameState,u:Unit,reason:string){
  u.hp=0;
  const text=UNITS[u.type].name+' lost near '+NODES[u.node].name+' · '+reason;
  addLog(s,text,'bad');
  if(u.faction==='human'){
    onLosses(s,1,0);
    publish(s,'extra','AIRCRAFT LOST',text,[{title:'Air command',text}]);
  }else onLosses(s,0,1);
}

function divert(s:GameState,u:Unit){
  const here=airPosition(u);
  const closest=NODE_LIST.filter(n=>base(s,n.id,u.faction))
    .map(n=>({id:n.id,km:distanceBetween(here,n)})).sort((a,b)=>a.km-b.km)[0];
  if(!closest||closest.km>u.fuel!)return lose(s,u,'no base within remaining fuel range');
  u.home=closest.id;
  launch(u,u.home,'return');
  addLog(s,UNITS[u.type].name+' diverted to '+NODES[u.home].name+'.','info');
}

// Keep cargo attached through recalls and diversions without sharing mutable
// order references. A JSON save/restore must behave exactly like live play.
export function syncCargo(s:GameState,units=s.units){
  for(const u of units){
    if(!u.carriedBy)continue;
    const transport=s.units.find(t=>t.id===u.carriedBy&&t.hp>0);
    if(!transport){u.hp=0;continue}
    u.node=transport.node;
    const move=transport.move;
    if(move)u.move={...move,path:[...move.path]};
    else{delete u.move;delete u.carriedBy}
  }
}

export function checkBases(s:GameState){
  for(const u of s.units){
    if(!u.home||!u.hp)continue;
    if(!base(s,u.home,u.faction)){
      if(u.mission)divert(s,u);
      else lose(s,u,'home base lost');
    }else if(u.mission?.order==='rebase'&&!base(s,u.move!.path[0],u.faction))divert(s,u);
  }
  syncCargo(s);
  removeDestroyed(s);
}

// Called before ground movement. Combat resolves all arriving strikes together.
export function advanceAir(s:GameState){
  const arrivals:Unit[]=[];
  for(const u of s.units){
    const d=UNITS[u.type],m=u.mission;
    if(!m){
      if(u.home&&base(s,u.node,u.faction)){
        const step=serviceRate(s,u)/SERVICE;
        u.fuel=Math.min(d.flightRangeKm!,u.fuel!+d.flightRangeKm!*step);
        u.ordnance=Math.min(d.sorties!,u.ordnance!+d.sorties!*step);
      }
      continue;
    }
    if(m.order==='station'){
      const margin=u.fuel!-distanceBetween(airPosition(u),NODES[u.home!])-RESERVE;
      u.fuel!-=Math.min(HOLD,Math.max(0,margin));
      if(margin<=HOLD)launch(u,u.home!,'return');
      continue;
    }
    const move=u.move!,dest=move.path[0];
    const km=Math.min(move.speed,m.distance-move.progress);
    move.progress+=km;
    if(u.home){
      u.fuel!-=km;
      if(u.fuel!< -1e-6||u.fuel!<=0&&move.progress<m.distance){
        lose(s,u,'out of fuel');
        continue;
      }
    }
    if(move.progress<m.distance)continue;
    u.node=dest;
    delete u.move;
    if(m.order==='strike'){
      if(u.ordnance)u.ordnance=Math.max(0,u.ordnance-1);
      arrivals.push(u);
    }
    else if(m.order==='patrol'){
      m.order='station';
      if(u.fuel!<=distanceBetween(airPosition(u),NODES[u.home!])+RESERVE)launch(u,u.home!,'return');
    }else{
      u.home=dest;
      u.fuel=Math.max(0,u.fuel!);
      delete u.mission;
    }
  }
  syncCargo(s);
  removeDestroyed(s);
  return arrivals;
}
