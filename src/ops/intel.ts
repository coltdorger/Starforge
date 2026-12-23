import type {Forces} from './divisions'
import type {ProvinceMap} from './map'
import {mod} from './nationState'
import {active,adjacent,enemy} from './warState'
import {regionOf} from './airsea'

/** Last confirmed position of each Elven host. Serializable, refreshed every six hours. */
export type Intel={hour:number,seen:Record<number,{p:string,h:number}>}
export function scout(f:Forces,map:ProvinceMap){
  const intel=f.intel??={hour:0,seen:{}},watched=new Set<string>()
  const depth=1+Math.min(3,mod(f,'intel'))
  for(const d of f.divisions){
    if(!active(d)||enemy(d))continue
    let edge=[d.province]
    for(let i=0;i<depth;i++){
      const next:string[]=[]
      for(const id of edge)for(const e of adjacent(map,id))if(!watched.has(e.id)){watched.add(e.id);next.push(e.id)}
      edge=next
    }
  }
  const recon=new Set(f.air?.recon??[])
  intel.hour=f.hour
  for(const d of f.divisions){
    if(!enemy(d))continue
    if(!d.strength){delete intel.seen[d.id];continue}
    if(watched.has(d.province)||d.battle||recon.has(regionOf(map,d.province)))intel.seen[d.id]={p:d.province,h:f.hour}
    else if(intel.seen[d.id]&&f.hour-intel.seen[d.id].h>10*24)delete intel.seen[d.id]
  }
}
export const sighted=(f:Forces,id:number)=>!f.intel||f.intel.seen[id]?.h===f.intel.hour
export const known=(f:Forces,id:number)=>!f.intel||!!f.intel.seen[id]
