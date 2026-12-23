import {findPath,orderMove,remainingHours,groupInfo} from './engine';
import {stackKey,efficiency} from './formations';
import {commandsUnit} from './presidency';
import {UNITS} from '../../src/data/units';
import {inside,sail,point} from './sea';
import {missile,combatRadius} from './air';
import type {Point} from '../../src/game/types';
import {distanceBetween,NODES} from '../../src/data/map';
import type {GameState,Unit,March} from '../../src/game/types';

export function detach(s:GameState,group:Unit[],type?:string,count=Infinity){
  const chosen=group.filter(u=>commandsUnit(s,u)&&(!type||u.type===type)).slice(0,count);
  const key=s.nextLock=(s.nextLock??0)+1;
  for(const u of chosen)u.lock=key;
  return chosen;
}
export function merge(s:GameState,group:Unit[]){
  const first=group[0];
  if(!first||group.some(u=>u.node!==first.node||u.move||!commandsUnit(s,u)))return false;
  if(group.some(u=>u.mission||u.position?.lon!==first.position?.lon||u.position?.lat!==first.position?.lat))return false;
  for(const u of group){
    delete u.lock;
    for(const k of ['march','stance','retreat','fallback','priority','bombard','station'] as const)
      Object.assign(u,{[k]:first[k]});
    if(u.dig!==first.dig)for(const v of group)delete v.dig;
  }
  return true;
}
export function halt(group:Unit[]){
  for(const u of group)if(!u.mission&&!u.carriedBy){
    u.march='hold';
    if(u.move?.progress)u.move.path.splice(1);
    else delete u.move;
  }
}
export interface Options {queue?:boolean;fast?:boolean;mode?:March;together?:boolean;priority?:number|string;point?:Point}
export interface Plan {error?:string;units:Unit[];hours:number;efficiency:number}
export function plan(s:GameState,ids:number[],dest:string,opts:Options={}):Plan{
  const selected=new Set(ids);
  const units=s.units.filter(u=>selected.has(u.id)).map(u=>structuredClone(u));
  const temp={...s,units:[...units,...s.units.filter(u=>!selected.has(u.id))]};
  const groups=new Map<string,Unit[]>();
  const fail=(error:string)=>({error,units:[],hours:0,efficiency:1});
  if(!units.length||!NODES[dest])return fail('Choose a stack and destination.');
  for(const u of units){
    if(!commandsUnit(s,u))return fail('Independent command.');
    const k=stackKey(temp,u);
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k)!.push(u);
  }
  const aim=opts.point;
  if(aim&&!inside(dest,aim))return fail('Pick open water in this zone.');
  for(const group of groups.values()){
    const together=groupInfo(group).cargo>0;
    for(const batch of opts.fast&&!together?group.map(u=>[u]):[group]){
      for(const u of batch){
        u.march=opts.mode??'move';
        if(opts.priority!==undefined)u.priority=opts.priority;
      }
      if(aim&&batch[0].node===dest&&batch.some(v=>UNITS[v.type].domain==='sea')){
        if(groupInfo(batch).land>groupInfo(batch).cargo)return fail('Select transports for the troops.');
        for(const u of batch){
          if(u.home)return fail('Select the fleet separately.');
          delete u.station;
          sail(u,aim,Math.min(...batch.map(v=>UNITS[v.type].speed)));
        }
        continue;
      }
      for(const u of batch)if(u.move?.aim){u.position=point(u);delete u.move}
      let goal=dest;
      if(batch[0].stance==='bombard'&&UNITS[batch[0].type].range){
        const adjacent=(k:string)=>NODES[dest].neighbors.includes(k);
        const start=batch[0].node;
        const firing=adjacent(start)?start:findPath(start,groupInfo(batch),adjacent)?.at(-1);
        if(!firing)return fail('No firing position.');
        goal=firing;
      }
      if(opts.queue&&batch.some(u=>u.mission))return fail('Recall or land aircraft before assigning a new sortie.');
      const error=orderMove(temp,batch.map(u=>u.id),goal,'human',opts.queue);
      if(error)return fail(error);
      if(aim)for(const u of batch){
        if(u.mission?.order==='patrol'){
          const km=distanceBetween(u.mission.origin,aim);
          if(km>combatRadius(u.fuel!))return fail('Patrol point beyond combat radius.');
          u.mission.aim=aim;u.mission.distance=km;
        }else if(u.move&&!u.mission)u.move.aim=aim;
      }
      if(goal!==dest)for(const u of batch)u.bombard=dest;
    }
  }
  const hours=Math.max(...units.map(u=>remainingHours(temp,u)));
  if(opts.together)for(const u of units)if(u.move&&!u.mission){
    const delay=hours-remainingHours(temp,u);
    if(delay>0)u.wait=delay;
  }
  const arriving=temp.units.filter(u=>commandsUnit(s,u)&&!u.lock&&(u.move?.path.at(-1)??u.node)===dest);
  return {units,hours,efficiency:efficiency(arriving)};
}

// A port marker may combine several branches with incompatible routes.
// Only a direct drag of a single mixed formation can leave a branch behind.
// Preserve embarked groups, explicit queued orders and command restrictions.
export function planDrag(s:GameState,ids:number[],dest:string,opts:Options={}):Plan{
  const full=plan(s,ids,dest,opts);
  if(!full.error||opts.queue||!NODES[dest])return full;
  const group=s.units.filter(u=>ids.includes(u.id));
  if(!group.length||NODES[group[0].node].kind==='sea'||group.some(u=>
    !commandsUnit(s,u)||u.move||u.mission||u.carriedBy||stackKey(s,u)!==stackKey(s,group[0])))return full;
  const mobile=group.filter(u=>!missile(u));
  const preferred=NODES[dest].kind==='sea'?'sea':'land';
  const sets=['land sea air','land sea',preferred+' air',preferred,'sea air','sea','air'];
  const tried=new Set([ids.slice().sort().join()]);
  for(const branches of sets){
    const subset=mobile.filter(u=>branches.split(' ').includes(UNITS[u.type].domain)).map(u=>u.id);
    const key=subset.sort().join();
    if(!subset.length||tried.has(key))continue;
    tried.add(key);
    const result=plan(s,subset,dest,opts);
    if(!result.error)return result;
  }
  return full;
}

export function commit(s:GameState,p:Plan){
  if(p.error)return;
  const lookup=new Map(p.units.map(u=>[u.id,u]));
  for(const u of s.units){
    const copy=lookup.get(u.id);
    if(copy){delete u.dig;delete u.wait;delete u.bombard;delete u.station;Object.assign(u,copy)}
  }
}
export function describe(group:Unit[]){
  const types=new Map<string,number>();
  for(const u of group)types.set(u.type,(types.get(u.type)??0)+1);
  return [...types].map(([id,n])=>n+' '+UNITS[id].name).join(', ');
}
