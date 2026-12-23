import {invasion as cfg,levels,lords,odds,stageDays,stages} from '../data/ops/lords'
import {hosts} from '../data/ops/combat'
import {profile,type Forces,type Division} from './divisions'
import {distance,hours,terrain,type ProvinceMap} from './map'
import {mod,story} from './nationState'
import {active,adjacent,enemy,held,random,report} from './warState'

export type Warband={id:number,lord:number,objective?:string,since:number,landed:number,target?:string}
export const lordOf=(f:Forces,d:Division)=>lords[f.war!.bands.find(b=>b.id===d.band)?.lord??0]

const fields=new WeakMap<ProvinceMap,Map<string,Map<string,number>>>()
/** Terrain-weighted distance to an objective over land. Static, so cached per map. */
export function field(map:ProvinceMap,goal:string){
  let cache=fields.get(map)
  if(!cache)fields.set(map,cache=new Map())
  let cost=cache.get(goal)
  if(cost)return cost
  cost=new Map([[goal,0]])
  const buckets:string[][]=[[goal]]
  for(let i=0;i<buckets.length;i++)for(const id of buckets[i]??[]){
    if(Math.round(cost.get(id)!*4)!==i)continue
    for(const {id:next,b} of adjacent(map,id)){
      const v=cost.get(id)!+terrain[map.byId[next].terrain][0]+(b.type==='river_major'?1:b.type==='river_minor'?.5:0)
      if(v>=(cost.get(next)??Infinity))continue
      cost.set(next,v);(buckets[Math.round(v*4)]??=[]).push(next)
    }
  }
  if(cache.size>60)cache.clear()
  cache.set(goal,cost)
  return cost
}

export function landHosts(f:Forces,map:ProvinceMap,site:string,count:number,share?:number){
  const w=f.war!,hostile=held(f)
  const defended=new Set(f.divisions.filter(d=>active(d)&&!enemy(d)).map(d=>d.province))
  const cells=[site]
  for(const id of cells){
    if(cells.length>=cfg.spread)break
    for(const {id:next} of adjacent(map,id))
      if(!cells.includes(next)&&!defended.has(next)&&cells.length<cfg.spread)cells.push(next)
  }
  const id=share??w.bands.length
  if(share===undefined)w.bands.push({id,lord:id%lords.length,since:f.hour,landed:f.hour})
  for(const cell of cells){
    if(!hostile.has(cell))f.hostile.push(cell)
    w.landings[cell]=f.hour;w.works[cell]=0
  }
  if(!w.spires.includes(site))w.spires.push(site)
  const kinds=w.adaptation>=3?[0,1,2,0,1]:w.adaptation>=1?[0,0,1,2]:[0,0,0,1]
  for(let i=0;i<count;i++){
    const host=kinds[i%kinds.length],h=hosts[host],n=f.divisions.length
    f.divisions.push({id:n,owner:'Elven',army:-1,host,band:id,landed:f.hour,name:h.name+' host '+(n+1),
      template:h.base,province:cells[i%cells.length],cohesion:100,strength:100,supply:100,entrench:0,xp:1,pin:false})
  }
  return id
}

/** Undefended ground within reach of something worth taking. */
export function landingSite(f:Forces,map:ProvinceMap,near?:string){
  const w=f.war!,hostile=held(f)
  const defended=new Set(f.divisions.filter(d=>active(d)&&!enemy(d)).map(d=>d.province))
  const cities=map.provinces.filter(p=>p.objective>=15&&!hostile.has(p.id))
  if(!cities.length)return
  const total=cities.reduce((n,p)=>n+p.objective,0)
  let roll=random(w)*total,city=near?map.byId[near]:cities[0]
  if(!near)for(const p of cities){roll-=p.objective;if(roll<=0){city=p;break}}
  // The fleet does not know where the government sits. Never open directly on top of it.
  const seat=map.byId[w.capital]?.center
  let best='',top=-Infinity
  for(const p of map.provinces){
    if(seat&&distance(p.center,seat)<450)continue
    if(p.terrain==='sea'||p.objective>=10||defended.has(p.id)||hostile.has(p.id))continue
    if(map.landmass![p.id]!==map.landmass![city.id])continue
    const km=distance(p.center,city.center)
    if(km>1100||km<90)continue
    const room=adjacent(map,p.id).filter(e=>!defended.has(e.id)).length
    const score=room*2-Math.abs(km-350)/60-terrain[p.terrain][0]*2+(p.coastal?2:0)+random(w)*3
    if(room>=3&&score>top){top=score;best=p.id}
  }
  return best||undefined
}
export function invade(f:Forces,map:ProvinceMap,near?:string,scale=1){
  const w=f.war!,wave=f.campaign?.wave??0,site=landingSite(f,map,near)
  if(!site)return
  const level=levels[f.nation?.difficulty??'Standard']
  const alive=f.divisions.filter(d=>enemy(d)&&d.strength).length
  const size=Math.min(cfg.maxHosts-alive,Math.round((wave?cfg.base+cfg.growth*wave:cfg.first)*level.size*scale))
  if(size<=0)return
  const id=landHosts(f,map,site,size),lord=lords[w.bands[id].lord]
  w.updated=-1
  const place=map.byId[site].name+', '+map.regions[map.byId[site].state].name
  report(f,(wave?'Assault '+wave:'First contact')+' · '+lord.name+' lands '+size+' hosts at '+place)
  story(f,'War',wave?lord.name+' descends on '+map.byId[site].name:'THEY ARE HERE',
    `${size} Elven hosts came down around ${place}. A Spire is already rising over the landing ground.`)
  return site
}

function pickObjective(f:Forces,map:ProvinceMap,b:Warband,from:string){
  const style=lords[b.lord].style,hostile=held(f)
  let best:string|undefined,top=-Infinity
  for(const p of map.provinces){
    if(p.terrain==='sea'||hostile.has(p.id)||map.landmass![p.id]!==map.landmass![from])continue
    const value=style==='Raider'?p.objective*.6+p.depot*9+(p.port+p.airfield)*4:p.objective
    if(value<8)continue
    const score=value-distance(p.center,map.byId[from].center)*(style==='Reckless'?.025:.045)
    if(score>top){top=score;best=p.id}
  }
  return best
}

/** One warband's operational plan: hold contact thinly, mass on one axis, stay inside supply. */
function plan(f:Forces,map:ProvinceMap,b:Warband,all:Division[]){
  const w=f.war!,hostile=held(f),stage=w.adaptation,style=lords[b.lord].style
  const free=all.filter(d=>!d.move&&!d.battle&&!d.retreat&&hostile.has(d.province))
  if(!free.length)return
  const lead=free[Math.floor(free.length/2)].province
  if(!b.objective||hostile.has(b.objective)||f.hour-b.since>20*24){
    b.objective=pickObjective(f,map,b,lead);b.since=f.hour
  }
  const at=new Map<string,Division[]>(),earth=new Map<string,Division[]>()
  for(const d of f.divisions){
    if(!active(d))continue
    const m=enemy(d)?at:earth
    if(!m.has(d.province))m.set(d.province,[])
    m.get(d.province)!.push(d)
  }
  const goal=b.objective?field(map,b.objective):undefined
  const own=new Set(all.map(d=>d.province))
  // Cells the band can step into, with how many hosts could reach each from their positions.
  const options=new Map<string,number>()
  for(const id of own)for(const e of adjacent(map,id))if(!hostile.has(e.id))options.set(e.id,(options.get(e.id)??0)+1)
  const power=(ds:Division[]=[])=>ds.reduce((n,d)=>n+d.strength*d.cohesion/10000*(enemy(d)?1.35:d.template==='guard'?.5:1+(d.entrench/50)),0)
  const reach=(id:string)=>adjacent(map,id).filter(e=>hostile.has(e.id)).flatMap(e=>at.get(e.id)??[])
    .filter(d=>d.band===b.id&&!d.battle&&!d.retreat&&d.cohesion>=45&&d.supply>=(stage>1?60:35))
  const need=odds[style][stage]
  const ranked=[...options.keys()].map(id=>{
    const guards=power(earth.get(id)),mine=power(reach(id)),p=map.byId[id]
    const attack=1+guards*(1+p.objective/60)*(terrain[p.terrain][0]+(w.works[id]??0)*(stage>=2?.08:.2))
    const flank=stage>=4?adjacent(map,id).filter(e=>hostile.has(e.id)).length*1.5:0
    const progress=goal?(goal.get(lead)??60)-(goal.get(id)??60):0
    return {id,guards,ratio:mine/attack,mine,
      score:progress*(style==='Reckless'?2:1.4)+p.objective/6+flank+(style==='Raider'?p.depot*4+p.airfield*2:0)-(stage>=1?guards*1.6:guards*.3)}
  }).sort((x,y)=>y.score-x.score)
  const used=new Set<number>()
  const step=(d:Division,id:string)=>{
    const edge=adjacent(map,d.province).find(e=>e.id===id)
    if(!edge||used.has(d.id))return false
    const crossing=w.bridges[edge.b.id]??edge.b.crossing
    if(d.template==='armor'&&edge.b.type==='river_major'&&crossing!=='bridge')return false
    const t=hours(map.byId[d.province],map.byId[id],{...edge.b,crossing},{speed:9*(1-Math.min(.4,f.air?.slow?.[map.byId[id].state]??0))})
    if(!Number.isFinite(t))return false
    d.move={path:[id],started:f.hour,due:[f.hour+Math.max(1,Math.ceil(t))],strategic:false}
    used.add(d.id)
    return true
  }
  // Keep one host on every contact cell and beside each Spire before releasing the rest.
  const kept=new Set<number>()
  for(const [id,ds] of at){
    if(!own.has(id))continue
    const contact=adjacent(map,id).some(e=>earth.has(e.id))
    if(contact||w.spires.includes(id))for(const d of ds.filter(d=>d.band===b.id).sort((x,y)=>x.cohesion-y.cohesion).slice(0,w.spires.includes(id)&&contact?2:1))kept.add(d.id)
  }
  const efforts=stage===0?3:style==='Reckless'?2:1
  let mounted=0
  b.target=undefined
  for(const o of ranked){
    const local=(w.supply[o.id]??0)||Math.max(0,...adjacent(map,o.id).filter(e=>hostile.has(e.id)).map(e=>(w.supply[e.id]??0)*.7))
    if(!o.guards){
      // Open ground: one host walks in, two if it holds something.
      if(o.score<-14||local<18&&stage>0)continue
      const walkers=reach(o.id).filter(d=>!used.has(d.id)&&!kept.has(d.id))
      for(const d of walkers.slice(0,map.byId[o.id].objective>=10?2:1))step(d,o.id)
      continue
    }
    if(mounted>=efforts)continue
    b.target??=o.id
    if(local<25&&stage>0)continue
    if(o.ratio<need)continue
    mounted++
    for(const d of reach(o.id)){
      if(used.has(d.id)||stage>0&&kept.has(d.id)&&reach(o.id).length>2&&o.ratio>need*1.4)continue
      step(d,o.id)
    }
  }
  // Mass the rest behind the main effort, walking only through held ground.
  const target=b.target??ranked[0]?.id
  if(target){
    const hops=new Map<string,number>([[target,0]]),open=[target]
    for(const id of open){
      if(hops.get(id)!>14)break
      for(const e of adjacent(map,id))if(hostile.has(e.id)&&!hops.has(e.id)){hops.set(e.id,hops.get(id)!+1);open.push(e.id)}
    }
    for(const d of free){
      if(used.has(d.id)||kept.has(d.id)||d.cohesion<35)continue
      const here=hops.get(d.province)??99
      if(here<=1)continue
      const next=adjacent(map,d.province).filter(e=>(hops.get(e.id)??99)<here&&hostile.has(e.id))
        .sort((x,y)=>(at.get(x.id)?.length??0)-(at.get(y.id)?.length??0))[0]
      if(next&&(at.get(next.id)?.length??0)<8)step(d,next.id)
    }
  }
}

function raiseSpires(f:Forces,map:ProvinceMap){
  const w=f.war!,hostile=held(f)
  for(const [id,done] of Object.entries(w.raising)){
    if(!hostile.has(id)||!f.divisions.some(d=>enemy(d)&&active(d)&&d.province===id)){delete w.raising[id];continue}
    if(done>f.hour)continue
    delete w.raising[id];w.spires.push(id);w.updated=-1
    report(f,'New Spire completed at '+map.byId[id].name)
    story(f,'War','A new Spire over '+map.byId[id].name,'Elven supply now reaches further into '+map.regions[map.byId[id].state].name+'.')
  }
  if(Object.keys(w.raising).length>=w.bands.length)return
  for(const b of w.bands){
    const mine=f.divisions.filter(d=>d.band===b.id&&active(d)&&!d.battle&&!d.move&&hostile.has(d.province))
    if(mine.length<5||w.spires.length+Object.keys(w.raising).length>=cfg.spires*Math.max(1,w.bands.filter(x=>f.divisions.some(d=>d.band===x.id&&d.strength)).length))continue
    const site=mine.map(d=>d.province).find(id=>{
      if(adjacent(map,id).some(e=>!hostile.has(e.id)))return false
      return [...w.spires,...Object.keys(w.raising)].every(s=>distance(map.byId[s].center,map.byId[id].center)>420)
    })
    if(site){w.raising[site]=f.hour+cfg.raise;report(f,'Spire under construction at '+map.byId[site].name);return}
  }
}

export function elvenHour(f:Forces,map:ProvinceMap){
  const w=f.war!,age=f.hour-w.started
  if(age%12===0){
    const groups=new Map<number,Division[]>()
    for(const d of f.divisions){
      if(!enemy(d)||!active(d))continue
      const id=d.band??0
      if(!groups.has(id))groups.set(id,[])
      groups.get(id)!.push(d)
      d.band=id
    }
    for(const [id,ds] of groups){
      let b=w.bands.find(b=>b.id===id)
      if(!b)w.bands.push(b={id,lord:id%lords.length,since:f.hour,landed:w.started})
      plan(f,map,b,ds)
    }
  }
  if(age%24!==0||!f.campaign)return
  if(!f.occupation)raiseSpires(f,map)
  const slow=1+Math.max(-.5,mod(f,'adaptSlow'))
  const next=stageDays.filter(d=>age/24>=d*slow).length-1
  if(next>w.adaptation){
    w.adaptation=next
    report(f,'The Elven adapt · '+stages[next])
    story(f,'War','They are learning',`Field reports describe a change in Elven methods: ${stages[next].toLowerCase()}. Old assumptions will cost lives.`)
  }
  // Fresh warriors come down the Spires while a fleet remains overhead.
  if(f.campaign.wrecks.length<3&&!f.occupation?.broken)for(const d of f.divisions){
    if(!enemy(d)||!active(d)||d.battle||d.supply<75||d.strength>=100)continue
    if(w.spires.some(s=>distance(map.byId[s].center,map.byId[d.province].center)<500))d.strength=Math.min(100,d.strength+cfg.recover*(f.occupation?.4:1))
  }
}
