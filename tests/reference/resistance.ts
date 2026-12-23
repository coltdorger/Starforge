import {DOCTRINE_LIST} from '../../src/data/doctrines';
import {MEGA_CITIES,NODES} from '../../src/data/map';
import type {GameState} from '../../src/game/types';
import {addLog} from './core';
import {US} from './presidency';

export const pledged=(s:GameState)=>!!s.doctrines.never_surrender;
export const mobilized=(s:GameState)=>!!s.doctrines.total_mobilization;
export const floor=(s:GameState)=>!pledged(s)?0:mobilized(s)?12:20;
export const pledgeName=(s:GameState)=>mobilized(s)?'Total Resistance':s.doctrines.free_press_charter?'We Shall Never Surrender':'Never Surrender';
export const strain=(s:GameState)=>pledged(s)?1.15:1;
export const manpower=(s:GameState,cost:number)=>Math.ceil(cost*strain(s));
export const heldCity=(s:GameState,id:string)=>s.nodes[id].owner==='human'&&['city','mega'].includes(NODES[id].kind);
export const captureHours=(s:GameState,id:string)=>pledged(s)&&s.nodes[id].owner==='human'?10:6;

export function requirements(s:GameState){
  const branch=(name:string)=>DOCTRINE_LIST.some(d=>d.branch===name&&s.doctrines[d.id]);
  return {
    'Emergency World Summit':!!s.doctrines.world_summit,
    'Command doctrine':branch('Command'),
    'Warfare doctrine':branch('Warfare'),
    'Society doctrine':branch('Society'),
    'Home Guard or Combined Arms Academy':!!(s.doctrines.home_guard||s.doctrines.combined_arms_academy),
    'Invasion underway':s.phase==='invasion',
    'A mega city held':MEGA_CITIES.some(m=>heldCity(s,m.id)),
    'Morale above 25%':s.morale>25
  };
}
export function declare(s:GameState){
  s.escalation=(s.escalation??0)+15;
  if(!mobilized(s))s.press.cred=Math.min(100,s.press.cred+15);
  for(const ns of Object.values(s.nodes))ns.strike=Math.ceil(ns.strike*.6);
  if(!s.presidency)return;
  const support=s.presidency.support;
  for(const [bloc,value] of Object.entries(support)){
    if(bloc===US)continue;
    if(value>=65){
      support[bloc]=Math.min(100,value+20);
      s.resources.manpower+=25;
      addLog(s,bloc+' commits reserves to the declaration.','good');
    }else if(value<40){
      support[bloc]=Math.max(0,value-10);
      const u=s.units.find(x=>x.command===bloc&&!x.move&&!x.mission&&!x.carriedBy&&x.type==='infantry'&&!s.battles.includes(x.node));
      if(u)s.units.splice(s.units.indexOf(u),1);
      addLog(s,bloc+' opposes the declaration.'+(u?' One formation withdrew.':''),'bad');
    }else support[bloc]=value-3;
  }
}
