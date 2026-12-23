import {airsea as cfg,weapons,wingKinds,type AirMission,type FleetMission,type WingKind} from '../data/ops/airsea'
import {controls,type Forces} from './divisions'
import {distance,type Point,type ProvinceMap} from './map'
import {chance,mod,morale,story} from './nationState'
import {active,adjacent,enemy,held,report} from './warState'
import {loss} from './supply'

export type Wing={id:number,name:string,kind:WingKind,planes:number,max:number,base:string,region:number,mission:AirMission,lost:number}
export type Fleet={id:number,name:string,escorts:number,capitals:number,carriers:number,transports:number,
  port:string,sea:string,mission:FleetMission,strength:number}
export type AirSea={
  wings:Wing[],fleets:Fleet[],sup:Record<number,number>,foe:Record<number,number>,support:Record<number,number>,
  recon:number[],slow:Record<string,number>,cut:Record<string,number>,supremacy:Record<string,number>,shore:Record<string,number>,
  spire:Record<string,number>,fallout:Record<string,number>,asteroid?:{province:string,due:number}
}
type Index={region:Record<string,number>,centers:Point[],seas:string[],sea:Record<string,{id:string,km:number}[]>,ports:Record<string,string[]>}
const indexes=new WeakMap<ProvinceMap,Index>()
export function atlas(map:ProvinceMap):Index{
  const old=indexes.get(map)
  if(old)return old
  const region:Index['region']={},centers=map.air.map((states,i)=>{
    for(const s of states)region[s]=i
    // Average on the sphere so regions across the date line keep a sensible center.
    let x=0,y=0,z=0
    for(const s of states){
      const [lon,lat]=map.regions[s].center.map(v=>v*Math.PI/180)
      x+=Math.cos(lat)*Math.cos(lon);y+=Math.cos(lat)*Math.sin(lon);z+=Math.sin(lat)
    }
    return [Math.atan2(y,x)*180/Math.PI,Math.atan2(z,Math.hypot(x,y))*180/Math.PI] as Point
  })
  const sea:Index['sea']={},ports:Index['ports']={}
  for(const b of map.borders){
    if(b.type==='sea'){
      const km=distance(map.byId[b.a].center,map.byId[b.b].center)
      ;(sea[b.a]??=[]).push({id:b.b,km});(sea[b.b]??=[]).push({id:b.a,km})
    }
    if(b.type==='coast'){
      const [l,s]=map.byId[b.a].terrain==='sea'?[b.b,b.a]:[b.a,b.b]
      ;(ports[l]??=[]).push(s)
    }
  }
  const result={region,centers,sea,ports,seas:Object.values(map.regions).filter(r=>r.kind==='sea').map(r=>r.id)}
  indexes.set(map,result)
  return result
}
export const regionOf=(map:ProvinceMap,province:string)=>atlas(map).region[map.byId[province].state]??-1
export const regionName=(map:ProvinceMap,i:number)=>map.air[i]?map.regions[map.air[i][0]].name+' air region':'Unassigned'
export const coastSeas=(map:ProvinceMap,province:string)=>[...new Set((atlas(map).ports[province]??[]).map(s=>map.byId[s].state))]
export const level=(f:Forces,map:ProvinceMap,id:string,kind:'Airfield'|'Port')=>
  (kind==='Airfield'?map.byId[id].airfield:map.byId[id].port)+(f.industry?.assets[id]?.[kind]??0)

export function initAirSea(f:Forces,map:ProvinceMap){
  const own=(id:string)=>!f.homeland||f.homeland.includes(map.byId[id].state)
  const fields=map.provinces.filter(p=>p.airfield&&own(p.id)).sort((a,b)=>b.objective-a.objective||a.id.localeCompare(b.id))
  const ports=map.provinces.filter(p=>p.port&&own(p.id)&&coastSeas(map,p.id).length).sort((a,b)=>b.objective-a.objective||a.id.localeCompare(b.id))
  const kinds:WingKind[]=['fighter','strike','fighter','bomber','fighter','strike','transport']
  const count=f.homeland?14:28,air:AirSea={wings:[],fleets:[],sup:{},foe:{},support:{},recon:[],slow:{},cut:{},supremacy:{},shore:{},spire:{},fallout:{}}
  for(let i=0;i<count&&fields.length;i++){
    const base=fields[i%Math.min(fields.length,count>>1)],kind=kinds[i%kinds.length]
    air.wings.push({id:i,name:(i+1)+' '+wingKinds[kind].name,kind,planes:cfg.planes,max:cfg.planes,base:base.id,
      region:regionOf(map,base.id),mission:'Reserve',lost:0})
  }
  const seas=new Set<string>()
  for(const p of ports){
    if(air.fleets.length>=(f.homeland?4:7))break
    const sea=coastSeas(map,p.id).find(s=>!seas.has(s))
    if(!sea)continue
    seas.add(sea)
    const i=air.fleets.length
    air.fleets.push({id:i,name:['First','Second','Third','Fourth','Fifth','Sixth','Seventh'][i]+' Fleet',escorts:14,capitals:4,
      carriers:i%2?0:1,transports:10,port:p.id,sea,mission:'In port',strength:100})
  }
  return f.air=air
}
export function reach(map:ProvinceMap,w:Wing,region=w.region){
  if(region<0)return 0
  const km=distance(map.byId[w.base].center,atlas(map).centers[region]),range=wingKinds[w.kind].range
  return km>range?0:Math.max(.25,1-km/range*.75)
}
export function assignWing(f:Forces,map:ProvinceMap,id:number,region:number,mission:AirMission){
  const w=f.air!.wings[id]
  if(mission!=='Reserve'&&!(wingKinds[w.kind].missions as readonly string[]).includes(mission))throw Error(wingKinds[w.kind].name+' cannot fly '+mission)
  if(mission!=='Reserve'&&!reach(map,w,region))throw Error('Out of range from '+map.byId[w.base].name)
  w.region=region;w.mission=mission
}
export function rebase(f:Forces,map:ProvinceMap,id:number,base:string){
  const w=f.air!.wings[id]
  if(!level(f,map,base,'Airfield')||held(f).has(base))throw Error('Choose a friendly airfield')
  if(f.air!.wings.filter(x=>x.base===base&&x.id!==id&&x.planes).length>=level(f,map,base,'Airfield')*3)throw Error('Airfield full')
  w.base=base
  if(!reach(map,w)){w.mission='Reserve';w.region=regionOf(map,base)}
}
export function raiseWing(f:Forces,map:ProvinceMap,kind:WingKind,base:string){
  const e=f.industry!,need=20
  if((e.stock.aircraft??0)<need)throw Error('Needs '+need+' aircraft in stock')
  if(!level(f,map,base,'Airfield')||held(f).has(base))throw Error('Choose a friendly airfield')
  e.stock.aircraft!-=need
  const id=f.air!.wings.length
  f.air!.wings.push({id,name:(id+1)+' '+wingKinds[kind].name,kind,planes:need,max:cfg.planes,base,region:regionOf(map,base),mission:'Reserve',lost:0})
  return id
}
const navy=(x:Fleet)=>(x.escorts*1.2+x.capitals*5+x.carriers*9)*x.strength/100

/** Send air and sea forces to where the war is. Used by the assistant and by default at first contact. */
export function assistAirSea(f:Forces,map:ProvinceMap){
  const a=f.air!,w=f.war
  if(!w)return
  const load=new Map<number,number>()
  for(const d of f.divisions)if(enemy(d)&&d.strength){const r=regionOf(map,d.province);load.set(r,(load.get(r)??0)+1)}
  if(!load.size){for(const x of a.wings)x.mission='Reserve';return}
  const taken=new Map<string,number>()
  for(const x of a.wings){
    if(!x.planes)continue
    const choices=[...load].filter(([r])=>r>=0)
    const score=([r,n]:[number,number])=>n*reach(map,x,r)/(1+(taken.get(x.kind+r)??0))
    let best=choices.sort((p,q)=>score(q)-score(p))[0]
    if(!best||!score(best)){
      // Move the wing to the airfield nearest the fighting instead of leaving it idle.
      const goal=choices[0]?.[0]
      if(goal===undefined)continue
      const base=map.provinces.filter(p=>p.airfield&&!held(f).has(p.id)&&a.wings.filter(y=>y.base===p.id).length<p.airfield*3)
        .sort((p,q)=>distance(p.center,atlas(map).centers[goal])-distance(q.center,atlas(map).centers[goal]))[0]
      if(!base)continue
      x.base=base.id;best=choices.find(c=>c[0]===goal)!
      if(!reach(map,x,goal))continue
    }
    const n=taken.get(x.kind+best[0])??0
    taken.set(x.kind+best[0],n+1)
    x.region=best[0]
    x.mission=x.kind==='fighter'?'Superiority':x.kind==='strike'?(n%2?'Interdiction':'Ground support'):x.kind==='bomber'?'Strategic strike':n%2?'Air supply':'Reconnaissance'
  }
  const hot=[...atlas(map).seas].sort((p,q)=>(a.supremacy[p]??1)-(a.supremacy[q]??1))
  for(const [i,x] of a.fleets.entries())if(x.strength>40&&(a.supremacy[hot[i]]??1)<.6){x.sea=hot[i];x.mission='Patrol'}
}

export function airSeaDay(f:Forces,map:ProvinceMap){
  const a=f.air,n=f.nation,e=f.industry
  if(!a)return
  const w=f.war,hostile=held(f),stage=w?.adaptation??0,index=atlas(map)
  // Lost airfields and ports: evacuate with losses.
  for(const x of a.wings)if(hostile.has(x.base)){
    const next=map.provinces.filter(p=>p.airfield&&!hostile.has(p.id)).sort((p,q)=>distance(p.center,map.byId[x.base].center)-distance(q.center,map.byId[x.base].center))[0]
    x.planes=Math.floor(x.planes*.7);x.mission='Reserve'
    if(next)x.base=next.id
  }
  for(const x of a.fleets)if(hostile.has(x.port)){
    const next=map.provinces.find(p=>p.port&&!hostile.has(p.id)&&index.ports[p.id])
    x.strength*=.8
    if(next)x.port=next.id
  }
  a.sup={};a.foe={};a.support={};a.recon=[];a.slow={};a.cut={};a.shore={}
  const hosts:Record<number,number>={},supplied=(r:number)=>map.air[r]
  if(w)for(const d of f.divisions)if(enemy(d)&&d.strength){const r=regionOf(map,d.province);hosts[r]=(hosts[r]??0)+1}
  for(const [r,k] of Object.entries(hosts))a.foe[+r]=k*cfg.elvenAir[stage]
  let fuel=w?w.fuel:e?.fuel??0
  const sum=(r:number,kinds:AirMission[])=>a.wings.filter(x=>x.region===r&&kinds.includes(x.mission)).reduce((t,x)=>t+x.planes*reach(map,x)*(1+mod(f,'airRate')),0)
  const regions=new Set([...Object.keys(hosts).map(Number),...a.wings.filter(x=>x.mission!=='Reserve').map(x=>x.region)])
  for(const x of a.wings)if(x.mission!=='Reserve'){
    const cost=x.planes*wingKinds[x.kind].fuel*(1+mod(f,'fuelUse'))
    if(fuel<cost){x.mission='Reserve';continue}
    fuel-=cost
  }
  for(const r of regions){
    if(r<0)continue
    const fighters=sum(r,['Superiority','Intercept'])*(1+mod(f,'air')),foe=a.foe[r]??0
    const sup=(fighters-foe)/(fighters+foe+25)
    if(fighters||foe)a.sup[r]=sup
    const open=.45+.55*Math.max(0,sup+.2)
    const help=sum(r,['Ground support'])/260*open*(1+mod(f,'support'))
    if(help)a.support[r]=Math.min(cfg.supportCap*(1+mod(f,'support')),help)
    const cut=Math.min(cfg.interdictCap,sum(r,['Interdiction'])/280*open*(1+mod(f,'interdict')))
    if(cut)for(const s of supplied(r)){a.cut[s]=cut;a.slow[s]=cut*.7}
    if(a.wings.some(x=>x.region===r&&x.mission==='Reconnaissance'&&x.planes))a.recon.push(r)
    if(w){
      const bomb=sum(r,['Strategic strike'])/60*cfg.spireDamage*open*(1+mod(f,'missiles')*.5)
      if(bomb)for(const id of [...w.spires])if(regionOf(map,id)===r)hitSpire(f,map,id,bomb,'bombing')
      if(a.wings.some(x=>x.region===r&&x.mission==='Air supply'&&x.planes)){
        for(const id of w.pockets)if(regionOf(map,id)===r&&map.byId[id].airfield&&!w.airDrops.includes(id))w.airDrops.push(id)
      }
    }
    for(const x of a.wings)if(x.region===r&&x.mission!=='Reserve'&&foe){
      const risk=cfg.wreck*(foe/(foe+fighters+20))*(x.kind==='fighter'?1.6:1.2)*4/(1+mod(f,'air'))
      const lost=Math.min(x.planes,Math.floor(x.planes*risk+(n?chance(n):.5)))
      x.planes-=lost;x.lost+=lost
    }
  }
  if(w)w.fuel=Math.max(0,fuel)
  else if(e)e.fuel=Math.max(0,fuel)
  if(e)for(const x of a.wings){
    const k=Math.min(4,x.max-x.planes,Math.floor(e.stock.aircraft??0))
    if(k>0){x.planes+=k;e.stock.aircraft!-=k;e.issued.aircraft=(e.issued.aircraft??0)+k}
  }
  // Naval. The Elven have no ships: storms and raiders from occupied coasts threaten the lanes.
  a.supremacy={}
  const threat:Record<string,number>={}
  if(w)for(const id of f.hostile)for(const s of coastSeas(map,id))threat[s]=(threat[s]??0)+cfg.threat[stage]*(w.spires.includes(id)?2:.5)
  for(const s of index.seas){
    const own=a.fleets.filter(x=>x.sea===s&&x.mission!=='In port').reduce((t,x)=>t+navy(x)*(1+mod(f,'naval'))*(x.mission==='Patrol'?1.2:1),0)
    const foe=threat[s]??0
    if(own||foe)a.supremacy[s]=(own-foe)/(own+foe+5)
    for(const x of a.fleets)if(x.sea===s&&x.mission!=='In port'){
      if(foe)x.strength=Math.max(5,x.strength-Math.min(3,foe/Math.max(20,own)*1.2))
      if(x.mission==='Shore support'||x.mission==='Carrier operations')a.shore[s]=Math.min(.25,(a.shore[s]??0)+navy(x)/260*(1+mod(f,'landing')*.5))
    }
  }
  for(const x of a.fleets)if(x.mission==='In port'&&x.strength<100&&e){
    x.strength=Math.min(100,x.strength+1.5+Math.min(1.5,(e.stock.ships??0)*.5))
  }
  if(e&&(e.stock.ships??0)>=1){
    const x=[...a.fleets].sort((p,q)=>navy(p)-navy(q))[0]
    if(x){e.stock.ships!--;x.escorts+=1;x.transports+=1}
  }
  for(const [id,until] of Object.entries(a.fallout))if(until<=f.hour)delete a.fallout[id]
  asteroid(f,map)
}
export function hitSpire(f:Forces,map:ProvinceMap,id:string,damage:number,cause:string){
  const a=f.air!,w=f.war!
  a.spire[id]=(a.spire[id]??0)+damage
  if(a.spire[id]<100)return false
  delete a.spire[id]
  w.spires=w.spires.filter(s=>s!==id);w.landings[id]=-1e6;w.updated=-1
  report(f,'Spire destroyed by '+cause+' at '+map.byId[id].name)
  morale(f,4,'Spire destroyed')
  story(f,'War','Spire falls at '+map.byId[id].name,'The tower came down under '+cause+'. Elven units nearby have lost their supply.')
  return true
}

/** Shortest open sea passage between two ports. Contested lanes are avoided, lost lanes closed. */
export function voyage(f:Forces,map:ProvinceMap,from:string,to:string){
  const x=atlas(map),start=x.ports[from],end=new Set(x.ports[to]??[])
  if(!start||!end.size)return null
  const best=new Map(start.map(s=>[s,0])),open=new Set(start)
  while(open.size){
    let id='',cost=Infinity
    for(const k of open){const v=best.get(k)!;if(v<cost){id=k;cost=v}}
    if(end.has(id))return {hours:cfg.embark+Math.ceil(cost/cfg.seaSpeed)}
    open.delete(id)
    for(const e of x.sea[id]??[]){
      const sup=f.air?.supremacy[map.byId[e.id].state]??1
      if(sup<-.35)continue
      const v=cost+e.km*(sup<.1?1.8:1)
      if(v<(best.get(e.id)??Infinity)){best.set(e.id,v);open.add(e.id)}
    }
  }
  return null
}
export const sealift=(f:Forces)=>cfg.sealift+mod(f,'sealift')+Math.floor((f.air?.fleets??[]).reduce((n,x)=>n+x.transports*x.strength/100,0)/4)
export const afloat=(f:Forces)=>f.divisions.filter(d=>d.strength&&d.move?.sea&&controls(f,d)).length

export function strikeCheck(f:Forces,map:ProvinceMap,kind:keyof typeof weapons,target:string):string|null{
  const spec=weapons[kind],p=map.byId[target]
  if(!f.war||!p||p.terrain==='sea')return 'Choose a land target after contact'
  if(!held(f).has(target)&&!f.divisions.some(d=>enemy(d)&&active(d)&&d.province===target))return 'No Elven forces there'
  if((f.industry?.stock.missiles??0)<spec.missiles)return 'Needs '+spec.missiles+' missiles in stock'
  if(kind==='nuclear'&&!f.nation?.research.includes('nuclear_release'))return 'Research nuclear release first'
  if(kind==='nuclear'&&!f.nation?.authorized)return 'Authorize release under Decisions first'
  const launch=f.air?.fleets.some(x=>distance(map.byId[x.port].center,p.center)<spec.range)||map.provinces.some(q=>
    q.objective>=15&&!held(f).has(q.id)&&(!f.homeland||f.homeland.includes(q.state))&&distance(q.center,p.center)<spec.range)
  return launch?null:'No launch site within '+spec.range.toLocaleString('en-US')+' km'
}
export function strike(f:Forces,map:ProvinceMap,kind:keyof typeof weapons,target:string){
  const err=strikeCheck(f,map,kind,target)
  if(err)throw Error(err)
  const spec=weapons[kind],w=f.war!,a=f.air!,n=f.nation!,p=map.byId[target],power=1+mod(f,'missiles')
  f.industry!.stock.missiles!-=spec.missiles
  let hit=0
  const area=kind==='nuclear'?[target,...adjacent(map,target).map(e=>e.id)]:[target]
  for(const d of f.divisions){
    if(!d.strength||!area.includes(d.province)||kind==='cruise'&&!enemy(d))continue
    const share=d.province===target?1:.35
    d.cohesion=Math.max(0,d.cohesion-spec.cohesion*share)
    loss(f,d,spec.strength*share*power,'Destroyed by '+spec.name.toLowerCase())
    if(enemy(d))hit++
  }
  w.works[target]=Math.max(0,(w.works[target]??0)-spec.works)
  if(w.spires.includes(target))hitSpire(f,map,target,spec.spire*power,spec.name.toLowerCase())
  report(f,spec.name+' at '+p.name+' · '+hit+' hosts struck')
  if(kind==='nuclear'){
    for(const id of area)a.fallout[id]=f.hour+60*24
    if(p.objective)n.civilians+=Math.round(p.objective*4200*(1-Math.min(.8,mod(f,'civil'))))
    n.authorized=false
    // Striking the invader lifts spirits. The cost arrives from orbit instead.
    morale(f,hit?5:-6,hit?'Nuclear strike on the Elven':'Nuclear strike on empty ground')
    story(f,'War','Nuclear release over '+p.name,hit?hit+' Elven hosts were caught in the blast. The fallout zone is closed for sixty days.':'The weapon found no Elven army beneath it.')
    if(!a.asteroid&&(f.campaign?.wrecks.length??3)<3&&chance(n)<.4){
      const cities=map.provinces.filter(q=>q.objective>=15&&!held(f).has(q.id)&&(!f.homeland||f.homeland.includes(q.state)))
      const city=cities[Math.floor(chance(n)*cities.length)]
      if(city){
        a.asteroid={province:city.id,due:f.hour+72}
        report(f,'Asteroid inbound · '+city.name+' in 72 hours')
        story(f,'War','Asteroid diverted toward '+city.name,'The fleet answered in kind. Impact is three days away. Orbital defense may break it up, and evacuation has begun.')
      }
    }
  }
}
function asteroid(f:Forces,map:ProvinceMap){
  const a=f.air!,s=a.asteroid,n=f.nation
  if(!s||s.due>f.hour||!n)return
  delete a.asteroid
  const p=map.byId[s.province],shield=.2+(f.campaign?.charge??0)/420+mod(f,'charge')*.2
  if(chance(n)<shield){
    morale(f,3,'Asteroid broken up')
    story(f,'War','Asteroid broken up over '+p.name,'Orbital defense fragments rained harmlessly across the region.')
    return
  }
  const dead=Math.round(p.objective*9000*(1-Math.min(.85,mod(f,'civil'))))
  n.civilians+=dead
  const site=f.industry?.sites[p.state]
  if(site){site.Civil=Math.floor(site.Civil*.6);site.Arsenal=Math.floor(site.Arsenal*.6)}
  for(const d of f.divisions)if(d.strength&&d.province===s.province)loss(f,d,45,'Lost in the impact')
  morale(f,-9,'Asteroid strike on '+p.name)
  report(f,'Asteroid impact at '+p.name)
  story(f,'War','IMPACT · '+p.name,`An estimated ${dead.toLocaleString('en-US')} civilians were killed. Factories across the state are burning.`)
}
