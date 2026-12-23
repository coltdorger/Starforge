import { LAND_NODES } from '../../src/data/map';
import { addLog } from './core';
import { publish } from './society';
import type { GameState } from '../../src/game/types';

export const ASSAULT_INTERVAL=21*24;
export const ASSAULTS=10;
export const assaultStart=(s:GameState)=>s.invasionHour+s.orbit.delay;
export const finalAssault=(s:GameState)=>assaultStart(s)+ASSAULT_INTERVAL*ASSAULTS;
export function assaultNumber(s:GameState,hour:number){
  const index=(hour-assaultStart(s))/ASSAULT_INTERVAL;
  if(!Number.isInteger(index)||index<=0)return 0;
  // The command fleet keeps deploying reserves until Earth can break its shields.
  if(index>ASSAULTS && !s.waveScheduled && readyToFinish(s))return 0;
  return index;
}

export const fleets=[
  {name:'Vanguard',after:3,tech:'Guidance arrays',benefit:'+15 percentage points to landing defense'},
  {name:'Siege fleet',after:7,tech:'Shield emitters',benefit:'+10 more points to landing defense'},
  {name:'Command fleet',after:10,tech:'Interstellar drive',benefit:'Recovered for the space program'},
];
export const requiredCharge=210;
export const readyToFinish=(s:GameState)=>s.orbit.wrecks.length>=fleets.length-1&&s.orbit.charge>=requiredCharge;
export function chargeRate(s:GameState){
  const guns=s.units.filter(u=>u.type==='orbital_battery'&&u.hp>0).length;
  return 1+Number(!!s.techs.orbital_tracking)+Number(!!s.techs.salvage_analysis)+
    Number(!!s.techs.mil_orbital_battery)+Math.min(2,guns);
}

export function orbitalDefense(s:GameState,cleared:boolean){
  const o=s.orbit,index=o.wrecks.length,fleet=fleets[index];
  if(!fleet)return;
  if(s.hour%24===0)o.charge=Math.min(requiredCharge,o.charge+chargeRate(s));
  if(o.charge<requiredCharge||s.hour<assaultStart(s)+fleet.after*ASSAULT_INTERVAL)return;
  // Their flagship stays shielded until its last ground beacon and escorts are gone.
  if(index===fleets.length-1&&!cleared)return;
  // Aim the reentry corridor at an evacuated, friendly region away from cities.
  const sites=LAND_NODES.filter(n=>n.kind==='region'&&s.nodes[n.id].owner==='human'&&
    !o.wrecks.some(w=>w.node===n.id)&&!s.battles.includes(n.id)&&!s.nodes[n.id].fallout);
  const site=sites.find(n=>n.terrain==='desert'&&!s.units.some(u=>u.node===n.id))??
    sites.find(n=>!s.units.some(u=>u.node===n.id))??sites[0];
  if(!site)return;
  o.charge=0;
  o.wrecks.push({node:site.id,hour:s.hour,tech:fleet.tech});
  (s.effects??=[]).push({node:site.id,hour:s.hour,kind:'wreck',from:{lon:site.lon,lat:site.lat}});
  const text=fleet.name+' destroyed over '+site.name+'. Salvage crews recovered '+fleet.tech+'.';
  addLog(s,text,'good');
  publish(s,'extra','ORBITAL DEFENSE BREAKS THE '+fleet.name.toUpperCase(),text,[
    {title:'Recovery operation',text:'Earth’s batteries forced the wreckage down over an evacuated region. '+fleet.benefit+'.'},
  ]);
}
