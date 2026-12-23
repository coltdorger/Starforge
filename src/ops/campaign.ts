import {controls,type Forces} from './divisions'
import {initialize,industryDay,capacity} from './industry'
import type {ProvinceMap} from './map'
import {contact,land,warHour} from './war'
import {active,adjacent,enemy,initWar,random,report} from './warState'
import {updateSupply} from './supply'

export const saveVersion=5
export const preparation=120*24,interval=21*24
export const fleets=['Vanguard','Siege fleet','Command fleet']
export const salvage=['Guidance arrays','Shield emitters','Interstellar drive']
export type Campaign={version:number,capital:string,first:string,stage:'Preparation'|'Invasion'|'Victory'|'Defeat',
  charge:number,wave:number,wrecks:string[],morale:number,pledge:boolean,exile:boolean,brief:string,seed:number}
export function begin(f:Forces,map:ProvinceMap,capital:string,first:string,seed=75319){
  const states=f.mode==='unified'?Object.values(map.regions).filter(s=>s.kind!=='sea').map(s=>s.id):
    f.divisions.filter(d=>controls(f,d)).map(d=>map.byId[d.province].state)
  initialize(f,map,[...states,map.byId[capital].state])
  f.campaign={version:saveVersion,capital,first,stage:'Preparation',charge:0,wave:0,wrecks:[],morale:65,
    pledge:false,exile:false,brief:'Prepare industry and raise divisions before day 121.',seed}
  return f
}
export const ended=(f:Forces)=>['Victory','Defeat'].includes(f.campaign?.stage??'')
function assault(f:Forces,map:ProvinceMap){
  const w=f.war!,c=f.campaign!
  const occupied=new Set(f.divisions.filter(active).map(d=>d.province))
  const cells=[...new Set(f.divisions.filter(d=>active(d)&&controls(f,d)).flatMap(d=>adjacent(map,d.province).map(e=>e.id)))]
    .filter(id=>!occupied.has(id)&&!f.hostile.includes(id))
  const id=cells[Math.floor(random(w)*cells.length)]
  if(id){
    land(f,id,4+Math.floor(c.wave/2),true)
    updateSupply(f,map)
    c.brief='Assault '+c.wave+' · Spire at '+map.byId[id].name
    report(f,c.brief)
  }
}
export function campaignHour(f:Forces,map:ProvinceMap){
  if(ended(f))return
  if(!f.campaign){warHour(f,map);return}
  const c=f.campaign,e=f.industry!
  if(f.hour%24===0)e.loss={}
  const before=f.war?.spires.length??0
  warHour(f,map)
  if(f.war&&before>f.war.spires.length){
    c.morale=Math.min(100,c.morale+6)
    c.brief='Spire destroyed · morale recovered'
  }
  if(!f.war&&f.hour>=preparation){
    contact(f,map,c.capital,c.first)
    if(!f.war){initWar(f,c.capital);assault(f,map)}
  }
  const w=f.war
  if(w&&c.stage==='Preparation'){
    c.stage='Invasion';w.ai=true;w.seed=c.seed;w.fuel=e.fuel;c.brief='First contact · destroy the Spires and hold the cities.'
  }
  if(f.hour%24===0)industryDay(f,map)
  if(!w)return
  const age=f.hour-w.started
  if(age>0&&age%interval===0&&c.wave<10){c.wave++;assault(f,map)}
  if(f.hour%24)return
  const cities=map.provinces.filter(p=>p.objective===50)
  const lost=cities.filter(p=>f.hostile.includes(p.id)).length
  c.morale=Math.max(0,Math.min(100,c.morale+.15-lost*.3-w.spires.length*.07))
  if(!f.divisions.some(d=>active(d)&&controls(f,d))||!c.morale||lost>=cities.length&&cities.length){
    if(c.pledge&&!c.exile&&f.divisions.some(d=>active(d)&&controls(f,d))){
      c.exile=true;c.morale=50;c.brief='Government in exile · restore a city'
    }else if(!c.exile||!c.morale||!f.divisions.some(d=>active(d)&&controls(f,d))){
      c.stage='Defeat';c.brief='Earth command collapsed.';return
    }
  }
  const n=c.wrecks.length
  const facilities=Object.entries(e.assets).filter(([id])=>!f.hostile.includes(id)).reduce((sum,[,v])=>sum+(v.Facility??0),0)
  c.charge=Math.min(210,c.charge+1+Number(capacity(f).Arsenal>=40)+Math.min(2,facilities))
  const clear=!w.spires.length&&!f.divisions.some(d=>enemy(d)&&d.strength)
  if(c.charge===210&&c.wave>=[3,7,10][n]&&(n<2||clear)){
    const site=map.provinces.find(p=>p.terrain!=='sea'&&!p.objective&&!f.hostile.includes(p.id)&&!c.wrecks.includes(p.id)&&!f.divisions.some(d=>active(d)&&d.province===p.id))
    if(!site)return
    c.wrecks.push(site.id);c.charge=0
    c.brief=fleets[n]+' down at '+site.name+' · recovered '+salvage[n]
    report(f,c.brief)
    if(n===2)c.stage='Victory'
  }
}
