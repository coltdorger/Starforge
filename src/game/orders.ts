import {findPath,orderMove,remainingHours,groupInfo} from './engine';
import {stackKey,efficiency} from './formations';
import {commandsUnit} from './presidency';
import {UNITS} from '../data/units';
import {NODES} from '../data/map';
import type {GameState,Unit,March} from './types';

export function detach(s:GameState,group:Unit[],type?:string,count=Infinity){
  const chosen=group.filter(u=>commandsUnit(s,u)&&(!type||u.type===type)).slice(0,count);
  const key=s.nextLock=(s.nextLock??0)+1;
  for(const u of chosen)u.lock=key;
  return chosen;
}
export function merge(s:GameState,group:Unit[]){
  const first=group[0];
  if(!first||group.some(u=>u.node!==first.node||u.move||!commandsUnit(s,u)))return false;
  for(const u of group){delete u.lock;u.march=first.march}
  return true;
}
export function halt(group:Unit[]){
  for(const u of group)if(!u.mission&&!u.carriedBy){
    u.march='hold';
    if(u.move?.progress)u.move.path.splice(1);
    else delete u.move;
  }
}
export interface Options {queue?:boolean;fast?:boolean;mode?:March;together?:boolean;priority?:number|string}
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
  for(const group of groups.values()){
    const together=groupInfo(group).cargo>0;
    for(const batch of opts.fast&&!together?group.map(u=>[u]):[group]){
      for(const u of batch){
        u.march=opts.mode??'move';
        if(opts.priority!==undefined)u.priority=opts.priority;
      }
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

export function commit(s:GameState,p:Plan){
  if(p.error)return;
  const lookup=new Map(p.units.map(u=>[u.id,u]));
  for(const u of s.units){
    const copy=lookup.get(u.id);
    if(copy){delete u.dig;delete u.wait;delete u.bombard;Object.assign(u,copy)}
  }
}
export function describe(group:Unit[]){
  const types=new Map<string,number>();
  for(const u of group)types.set(u.type,(types.get(u.type)??0)+1);
  return [...types].map(([id,n])=>n+' '+UNITS[id].name).join(', ');
}
