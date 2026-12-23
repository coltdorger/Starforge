import {controls,type Forces} from './divisions'
import {assistIndustry,initialize,industryDay,capacity} from './industry'
import type {ProvinceMap} from './map'
import {uprising,warHour} from './war'
import {held,active,enemy,initWar,report} from './warState'
import {assistAirSea,airSeaDay,initAirSea} from './airsea'
import {invade,landingSite} from './elven'
import {scout} from './intel'
import {autonomyDay} from './autonomy'
import {initNation,nationDay,refresh,study} from './nation'
import {occupationHour,outcome} from './occupation'
import {mod,morale,story} from './nationState'

export const saveVersion=6
export const preparation=120*24,interval=21*24
export const fleets=['Vanguard','Siege fleet','Command fleet']
export const salvage=['Guidance arrays','Shield emitters','Interstellar drive']
export type Campaign={version:number,capital:string,first:string,stage:'Preparation'|'Invasion'|'Victory'|'Defeat'|'Occupied'|'Liberation'|'Escape'|'Silence',
  fall?:import('../data/ops/occupation').Cause,record?:import('./occupation').Outcome,
  charge:number,wave:number,wrecks:string[],morale:number,pledge:boolean,exile:boolean,brief:string,seed:number,
  spireKills?:number,cityLost?:boolean,held?:number,low?:number,warning?:string,quota?:Record<number,number>,homes?:Record<number,string>}
/** Fill anything a save from an earlier build does not have. Safe to call on a current save. */
export function upgrade(f:Forces,map:ProvinceMap){
  const c=f.campaign!
  if(f.mode==='president'&&!f.homeland&&!f.occupation)f.homeland=Object.keys(f.industry!.sites)
  if(!f.nation)initNation(f,c.seed)
  if(!f.air)initAirSea(f,map)
  if(f.war){f.war.bands??=[];f.war.raising??={}}
  c.quota??=Object.fromEntries(f.armies.map(a=>[a.id,a.divisions.length]))
  c.homes??=Object.fromEntries(f.armies.filter(a=>a.divisions.length).map(a=>[a.id,map.byId[f.divisions[a.divisions[0]].province].state]))
  c.version=saveVersion
  refresh(f)
  return f
}
export function begin(f:Forces,map:ProvinceMap,capital:string,first:string,seed=75319){
  const states=f.homeland??Object.values(map.regions).filter(s=>s.kind!=='sea').map(s=>s.id)
  initialize(f,map,[...states,map.byId[capital].state])
  f.campaign={version:saveVersion,capital,first,stage:'Preparation',charge:0,wave:0,wrecks:[],morale:65,
    pledge:false,exile:false,brief:'Prepare industry and raise divisions before day 121.',seed}
  return upgrade(f,map)
}
export const ended=(f:Forces)=>['Victory','Defeat','Liberation','Escape','Silence'].includes(f.campaign?.stage??'')
/** Open the war now. Called by the clock on day 121 or by the player's First contact button. */
export function startWar(f:Forces,map:ProvinceMap){
  if(f.war)return
  const c=f.campaign!,w=initWar(f,c.capital)
  w.ai=true;w.seed=c.seed;w.fuel=f.industry!.fuel
  c.stage='Invasion'
  // Open where the player can fight: beside the home theater.
  const site=invade(f,map,c.first)
  c.brief='First contact'+(site?' · landing at '+map.byId[site].name:'')+'. Hold the cities, then destroy the Spires.'
  assistAirSea(f,map);airSeaDay(f,map);scout(f,map);autonomyDay(f,map)
  return site
}
/** The occupied Earth clock. Once a rising starts, it runs on the same war rules as the first chapter. */
function underground(f:Forces,map:ProvinceMap){
  occupationHour(f,map,{
    war(){warHour(f,map);if(f.hour%6===0)scout(f,map)},
    day(){
      f.industry!.loss={};industryDay(f,map)
      if(f.nation!.assist&&f.hour%72===0)assistIndustry(f,map)
      airSeaDay(f,map);nationDay(f,map);autonomyDay(f,map)
    },
    study(){study(f,.4);refresh(f)}
  })
}
export function campaignHour(f:Forces,map:ProvinceMap){
  if(ended(f))return
  if(f.occupation){underground(f,map);return}
  if(!f.campaign){warHour(f,map);return}
  const c=f.campaign,e=f.industry!
  if(f.hour%24===0)e.loss={}
  const before=f.war?.spires.length??0
  warHour(f,map)
  if(f.war&&before>f.war.spires.length){
    c.spireKills=(c.spireKills??0)+before-f.war.spires.length
    morale(f,5,'Spire destroyed')
    c.brief='Spire destroyed · morale recovered'
  }
  if(!f.war&&f.hour>=preparation)startWar(f,map)
  const w=f.war
  if(f.hour%6===0&&w)scout(f,map)
  if(f.hour%24===0){
    industryDay(f,map)
    if(f.nation!.assist&&f.hour%72===0){assistIndustry(f,map);if(w)assistAirSea(f,map)}
    airSeaDay(f,map);nationDay(f,map)
    if(w&&f.hour%72===0)uprising(f,map)
    autonomyDay(f,map)
  }
  if(!w)return
  const age=f.hour-w.started
  if(c.wave<10&&!c.warning&&interval-age%interval===(48+Math.min(240,mod(f,'warning')))){
    const near=landingSite(f,map)
    if(near){
      c.warning=near
      story(f,'War','Fleet movement over '+map.regions[map.byId[near].state].name,'Observers expect a landing in that part of the world within days.')
      report(f,'Landing expected near '+map.byId[near].name)
    }
  }
  if(age>0&&age%interval===0&&c.wave<10){
    c.wave++
    const near=c.warning
    delete c.warning
    const site=invade(f,map,near)
    if(c.wave>=6)invade(f,map,undefined,.5)
    if(site)c.brief='Assault '+c.wave+' · Spire at '+map.byId[site].name
  }
  if(f.hour%24)return
  const total=map.provinces.reduce((n,p)=>n+Number(p.terrain!=='sea'),0)
  const change=f.hostile.length-(c.held??0)
  // People who could not leave in time. Civil defense laws and research save many of them.
  if(change>0)f.nation!.civilians+=Math.round(change*2600*(1-Math.min(.8,mod(f,'civil'))))
  c.held=f.hostile.length;c.low=Math.max(c.low??0,f.hostile.length/total)
  if(change)morale(f,Math.max(-1,Math.min(.8,-change*(change>0?.05:.05))),change>0?'Ground lost':'Ground liberated')
  const cities=map.provinces.filter(p=>p.objective===50)
  const lost=cities.filter(p=>held(f).has(p.id)).length
  if(lost&&!c.cityLost){c.cityLost=true;story(f,'War','A mega city has fallen','The government asks for calm. The army asks for time.')}
  morale(f,.15,'Endurance')
  if(lost)morale(f,-lost*.22,'Mega cities occupied')
  if(w.spires.length)morale(f,-Math.min(.25,w.spires.length*.03),'Spires standing')
  const field=f.divisions.some(d=>active(d)&&controls(f,d))
  if(!field||!c.morale||lost>=cities.length&&cities.length){
    if(c.pledge&&!c.exile&&field){
      c.exile=true;c.morale=45;c.brief='Government in exile · restore a city'
      story(f,'Home','The government goes on','From a cellar, a ship, or a borrowed desk. There will be no terms.')
    }else if(!c.exile||!c.morale||!field){
      c.stage='Defeat';c.brief='Earth command collapsed.'
      c.fall=!field?'Army':c.morale?'Cities':'Morale';c.record=outcome(f,map)
      story(f,'War','THE LINE IS BROKEN','Organized resistance has ended.');return
    }
  }
  const n=c.wrecks.length
  const facilities=Object.entries(e.assets).filter(([id])=>!held(f).has(id)).reduce((sum,[,v])=>sum+(v.Facility??0),0)
  c.charge=Math.min(210,c.charge+(1+Number(capacity(f).Arsenal>=40)+Math.min(2,facilities))*(1+mod(f,'charge')))
  const clear=!w.spires.length&&!f.divisions.some(d=>enemy(d)&&d.strength)
  if(c.charge>=210&&c.wave>=[3,7,10][n]&&(n<2||clear)){
    const site=map.provinces.find(p=>p.terrain!=='sea'&&!p.objective&&!held(f).has(p.id)&&!c.wrecks.includes(p.id)&&!f.divisions.some(d=>active(d)&&d.province===p.id))
    if(!site)return
    c.wrecks.push(site.id);c.charge=0
    c.brief=fleets[n]+' down at '+site.name+' · recovered '+salvage[n]
    report(f,c.brief);morale(f,8,'Fleet shot down')
    story(f,'War',fleets[n].toUpperCase()+' FALLS','Wreckage lit the sky above '+site.name+'. Recovery teams report '+salvage[n].toLowerCase()+'.')
    if(n===2){c.stage='Victory';story(f,'War','EARTH STANDS','The last fleet is down and no Spire remains. In the wreck, something is still transmitting.');c.record=outcome(f,map)}
  }
}
