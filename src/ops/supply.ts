import {balance as cfg} from '../data/ops/combat'
import {occupation as ground} from '../data/ops/occupation'
import {profile,type Forces,type Division} from './divisions'
import {terrain,type ProvinceMap} from './map'
import {mod} from './nationState'
import {adjacent,enemy,report,shortage} from './warState'

export function loss(f:Forces,d:Division,amount:number,reason:string){
  if(!d.strength)return
  const w=f.war!,before=d.strength
  d.strength=Math.max(0,before-amount)
  if(enemy(d))w.hostLosses+=before-d.strength
  else {
    if(f.industry&&d.owner!=='Elven'){
      for(const [key,count] of Object.entries(profile(d).gear)){
        const k=key as keyof typeof f.industry.loss
        f.industry.loss[k]=(f.industry.loss[k]??0)+count*(before-d.strength)/100
      }
    }
    const men=profile(d).men
    w.losses+=Math.round(men*before/100)-Math.round(men*d.strength/100)
  }
  if(d.strength)return
  if(reason==='Surrendered')w.captured+=Math.round(profile(d).cost*before/400)
  const army=f.armies[d.army]
  if(army)army.divisions=army.divisions.filter(i=>i!==d.id)
  d.reason=reason
  delete d.move;delete d.retreat;delete d.battle
  report(f,d.name+' · '+reason)
}

type Reach={radius:number,alien:boolean,cells:[string,number][],edge:string[]}
const reaches=new WeakMap<ProvinceMap,Map<string,Reach>>()
/** Terrain cost from a source to every cell it can feed. Reused until control changes inside its reach. */
function spread(map:ProvinceMap,held:Set<string>,root:string,radius:number,alien:boolean){
  let cache=reaches.get(map)
  if(!cache)reaches.set(map,cache=new Map())
  const old=cache.get(root)
  if(old&&old.radius===radius&&old.alien===alien&&old.cells.every(([id])=>held.has(id)===alien)&&old.edge.every(id=>held.has(id)!==alien))return old.cells
  const costs=new Map([[root,0]]),open=[root],edge=new Set<string>()
  for(const id of open){
    for(const {id:next,b} of adjacent(map,id)){
      if(held.has(next)!==alien){edge.add(next);continue}
      const river=b.type==='river_major'?1:b.type==='river_minor'?.5:0
      const cost=costs.get(id)!+Math.max(.6,terrain[map.byId[next].terrain][0]+river-(alien?0:b.road*.15))
      if(cost>=radius||cost>=(costs.get(next)??Infinity))continue
      costs.set(next,cost);open.push(next)
    }
  }
  const cells=[...costs]
  cache.set(root,{radius,alien,cells,edge:[...edge]})
  return cells
}
// Widest path, so a longer high-level rail route beats a short single-track spur.
export function updateSupply(f:Forces,map:ProvinceMap){
  const assets=f.industry?.assets
  const w=f.war!,held=new Set(f.hostile),rail:Record<string,number>={},value:Record<string,number>={}
  const demand:Record<string,number>={},connected=new Set<string>()
  const sources=new Map<string,number>()
  const elven=new Map<string,number>()
  const land=map.provinces.filter(p=>p.terrain!=='sea')
  for(const d of f.divisions){
    if(!d.strength)continue
    demand[d.province]=(demand[d.province]??0)+profile(d).supply*(d.battle?1.4:1)
  }
  if(!held.has(w.capital))rail[w.capital]=3
  // Every surviving mega city can feed its own continent's railways.
  if(f.nation)for(const p of land)if(p.objective===50&&!held.has(p.id))rail[p.id]=3
  const queue=Object.keys(rail)
  for(const id of queue){
    for(const {id:next,b} of adjacent(map,id)){
      const level=Math.min(rail[id],Math.min(3,b.rail+Math.max(assets?.[id]?.Rail??0,assets?.[next]?.Rail??0)))
      if(!level||held.has(next)||level<=(rail[next]??0)||(w.bridges[b.id]??b.crossing)==='destroyed')continue
      rail[next]=level;queue.push(next)
    }
  }
  for(const p of land){
    const id=p.id
    if(held.has(id)){
      const age=f.hour-w.landings[id]
      if(w.spires.includes(id))elven.set(id,cfg.capacity)
      else if(age<cfg.landingHours+cfg.fadeHours)
        elven.set(id,cfg.capacity*Math.min(1,1-(age-cfg.landingHours)/cfg.fadeHours))
      continue
    }
    const port=(p.port||assets?.[id]?.Port)&&!w.closedPorts.includes(id)?cfg.portCapacity:0
    const air=(p.airfield||assets?.[id]?.Airfield)&&w.airDrops.includes(id)?100:0
    const flow=id===w.capital?w.capacity:Math.min(w.capacity,(rail[id]??0)*cfg.railCapacity*(1+mod(f,'rail')))
    if(id===w.capital||port||air||(p.depot||assets?.[id]?.Depot)&&flow)sources.set(id,Math.max(port,air,flow))
  }
  // Connectivity is separate from practical reach. A distant connected province can run short.
  for(const id of [...sources.keys(),...elven.keys()])connected.add(id)
  for(const id of connected){
    for(const {id:next} of adjacent(map,id)){
      if(held.has(next)===held.has(id))connected.add(next)
    }
  }
  const elapsed=w.updated<0?0:(f.hour-w.updated)/24
  w.pockets=[]
  for(const p of land){
    // An occupation force lives off the land it holds, badly.
    if(f.occupation&&held.has(p.id))value[p.id]=ground.local
    if(!connected.has(p.id))w.pockets.push(p.id)
    else if(!held.has(p.id))value[p.id]=cfg.local+Math.min(30,p.objective)+(p.depot+(assets?.[p.id]?.Depot??0))*15
  }
  // A source contributes once per destination along its cheapest terrain path.
  function push(root:string,budget:number,alien:boolean){
    const radius=alien?cfg.supplyRadius+w.adaptation:cfg.supplyRadius+mod(f,'supplyRange')+(w.trucks[root]??0)+(assets?.[root]?.Depot??0)+((f.industry?.sites[map.byId[root].state]?.Infrastructure??1)-1)*.25
    const costs=spread(map,held,root,radius,alien)
    let load=0
    for(const [id,c] of costs)load+=(demand[id]??0)/(1-c/radius)
    const available=alien?budget:budget+(w.stock[root]??0)
    const share=Math.min(1,available/Math.max(1,load))
    for(const [id,c] of costs){
      const cut=alien?1-(f.air?.cut[map.byId[id].state]??0):1
      const delivered=cut*Math.min(available*(1-c/radius),Math.max(demand[id]??0,100*(1-c/radius))*share)
      value[id]=(value[id]??0)+delivered
    }
    if(!alien)w.stock[root]=Math.max(0,Math.min(cfg.stock,(w.stock[root]??0)+(budget-load)*elapsed))
  }
  for(const [id,flow] of sources)push(id,flow,false)
  for(const [id,flow] of elven)push(id,flow,true)
  w.rail=rail;w.supply=value;w.demand=demand;w.updated=f.hour
  for(const d of f.divisions){
    if(!d.strength)continue
    const need=demand[d.province]
    d.supply=need?Math.min(100,100*(value[d.province]??0)/need):100
  }
}
export function sustain(f:Forces,d:Division){
  const effects=shortage(d.supply)
  if((d.move||d.battle)&&!enemy(d))f.war!.fuel=Math.max(0,f.war!.fuel-profile(d).fuel/24*(1+mod(f,'fuelUse')))
  d.isolated=d.supply===0?(d.isolated??0)+1:0
  if(d.isolated>=cfg.zeroHours){loss(f,d,100,'Surrendered');return}
  if(effects.attrition)loss(f,d,effects.drain?.09:.025,'Attrition')
  if(effects.drain)d.cohesion=Math.max(0,d.cohesion-.5)
}
