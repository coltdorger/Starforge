import {staffHour} from './staff'
import {elvenHour} from './elven'
import {balance as cfg,hosts} from '../data/ops/combat'
import {profile,advance,type Forces,type Division} from './divisions'
import {distance,hours,type ProvinceMap} from './map'
import {active,adjacent,enemy,held,initWar,report,shortage} from './warState'
import {engage,fight,pursuit,retreat,reinforce} from './battle'
import {bonus} from './nationState'
import {loss,sustain,updateSupply} from './supply'

export function land(f:Forces,id:string,count:number,spire=false){
  const w=f.war!
  if(f.divisions.some(d=>active(d)&&!enemy(d)&&d.province===id))throw Error('Landing ground defended')
  if(!held(f).has(id))f.hostile.push(id)
  w.landings[id]=f.hour
  if(spire)w.spires.push(id)
  for(let i=0;i<count;i++){
    const host=i%hosts.length,h=hosts[host],n=f.divisions.length
    f.divisions.push({id:n,owner:'Elven',army:-1,host,landed:f.hour,name:h.name+' host '+(n+1),
      template:h.base,province:id,cohesion:100,strength:100,supply:100,entrench:0,xp:1,pin:false})
  }
}

// Prefer an unoccupied bank next to a garrison. The caller chooses the theater.
export function contact(f:Forces,map:ProvinceMap,capital:string,preferred:string){
  if(f.war)return
  const defended=new Set(f.divisions.filter(active).map(d=>d.province))
  const candidates=[preferred,...defended]
  for(const id of candidates){
    if(!defended.has(id))continue
    const crossing=adjacent(map,id).find(x=>x.b.type.startsWith('river')&&!defended.has(x.id))
    if(!crossing)continue
    const w=initWar(f,capital)
    w.ai=true
    const source=crossing.id
    const back=adjacent(map,source).find(x=>!defended.has(x.id))
    land(f,source,2,!back)
    if(back)land(f,back.id,4,true)
    w.works[id]=1
    updateSupply(f,map)
    const battle=engage(f,map,id,f.divisions.filter(d=>enemy(d)&&d.province===source))
    if(battle)return battle
  }
}

function capture(f:Forces,map:ProvinceMap){
  const w=f.war!,present=new Map<string,boolean>(),taken=held(f)
  for(const d of f.divisions)if(active(d)&&enemy(d)!==taken.has(d.province))present.set(d.province,enemy(d))
  for(const id of Object.keys(w.capture))if(!present.has(id))delete w.capture[id]
  for(const [id,alien] of present){
    if(f.divisions.some(d=>d.province===id&&active(d)&&enemy(d)!==alien))continue
    const p=map.byId[id]
    w.capture[id]=(w.capture[id]??0)+1
    if(w.capture[id]<cfg.occupationHours+Math.ceil(p.objective/5))continue
    delete w.capture[id]
    if(alien)f.hostile.push(id)
    else {
      f.hostile=f.hostile.filter(x=>x!==id)
      w.spires=w.spires.filter(x=>x!==id)
      delete w.landings[id]
    }
    if(f.plans)w.updated=-1
    w.stock[id]=(w.stock[id]??0)/2
    w.works[id]=0
    survey(f,map,p.state)
    report(f,p.name+(alien?' lost':' liberated'))
  }
}
/** A state counts as occupied once most of its value is in Elven hands. */
function survey(f:Forces,map:ProvinceMap,state:string){
    const w=f.war!,region=map.regions[state]
    const total=region.provinces.reduce((n,i)=>n+map.byId[i].objective,0)
    const taken=region.provinces.reduce((n,i)=>n+(held(f).has(i)?map.byId[i].objective:0),0)
    w.occupied=w.occupied.filter(s=>s!==state)
    if(total?taken*2>total:region.provinces.filter(i=>held(f).has(i)).length*2>region.provinces.length)w.occupied.push(state)
}
/** Occupied ground with no host or Spire within reach rises up and rejoins its neighbours, one ring at a time. */
export function uprising(f:Forces,map:ProvinceMap){
  const w=f.war!,taken=held(f)
  const grip=[...new Set([...w.spires,...f.divisions.filter(d=>enemy(d)&&d.strength).flatMap(d=>[d.province,...d.move?[d.move.path.at(-1)!]:[]])])].map(id=>map.byId[id].center)
  const free=f.hostile.filter(id=>adjacent(map,id).some(e=>!taken.has(e.id))&&!grip.some(c=>distance(c,map.byId[id].center)<cfg.grip))
  if(!free.length)return 0
  const gone=new Set(free)
  f.hostile=f.hostile.filter(id=>!gone.has(id))
  for(const id of gone){delete w.capture[id];delete w.landings[id]}
  for(const s of new Set(free.map(id=>map.byId[id].state)))survey(f,map,s)
  w.updated=-1
  report(f,free.length+(free.length===1?' abandoned province rejoins':' abandoned provinces rejoin')+' Earth near '+map.byId[free[0]].name)
  return free.length
}

function travel(f:Forces,map:ProvinceMap,d:Division){
  const m=d.move!,id=m.path[0],alien=enemy(d)
  const defenders=f.divisions.filter(t=>t.province===id&&active(t)&&enemy(t)!==alien)
  if(m.strategic&&(held(f).has(id)||defenders.length)){
    // Troops at sea return to the port they left. Everyone else halts in place.
    delete d.move;return
  }
  if(m.landing&&m.due[0]>f.hour)return
  if(defenders.some(t=>!t.move?.strategic)){
    const b=engage(f,map,id,[d])
    if(!b)delete d.move
    else if(m.staff&&d.reason?.startsWith('Probe'))b.attack.posture='Probe'
    return
  }
  if(m.due[0]>f.hour)return
  for(const t of defenders)retreat(f,map,t)
  pursuit(f,id,alien)
  d.province=m.path.shift()!
  m.started=m.due.shift()!
  if(!m.path.length){
    if(m.landing)d.cohesion=Math.max(1,d.cohesion-15)
    if(m.strategic&&!m.withdrawal)d.cohesion=Math.max(1,d.cohesion-25)
    delete d.move
  }
  reinforce(f,d)
}
export function warHour(f:Forces,map:ProvinceMap){
  staffHour(f,map)
  if(!f.war){advance(f);return}
  const w=f.war
  f.hour++
  if(f.plans?.atlantic===f.hour){
    const ground=['eu_bri_03','eu_bri_01','eu_bri_04','eu_bri_02','eu_ibe_02'].find(id=>
      !f.divisions.some(d=>active(d)&&d.province===id))
    if(ground){
      land(f,ground,12,true)
      w.ai=true;w.started=f.hour
      report(f,'Landing at '+map.byId[ground].name)
    }else report(f,'Beachhead denied · coast fully occupied')
  }
  if(w.updated<0||f.hour-w.updated>=cfg.supplyInterval)updateSupply(f,map)
  if(w.ai)elvenHour(f,map)
  for(const d of f.divisions){
    if(!d.strength)continue
    sustain(f,d)
    if(!d.strength||d.battle)continue
    if(d.retreat){
      if(d.retreat.due<=f.hour){
        const to=d.retreat.to
        if(held(f).has(to)!==enemy(d)||f.divisions.some(x=>active(x)&&x.province===to&&enemy(x)!==enemy(d)))loss(f,d,100,'Surrendered')
        else {d.province=to;delete d.retreat;reinforce(f,d)}
      }
      continue
    }
    if(d.move){
      if(d.move.withdrawal)d.cohesion=Math.min(100,d.cohesion+1)
      if(!d.cohesion){delete d.move;continue}
      if(enemy(d)!==held(f).has(d.province))d.move.due=d.move.due.map(n=>n+1)
      else travel(f,map,d)
    }else{
      const sheet=profile(d)
      d.cohesion=Math.min(100,d.cohesion+sheet.recovery*(1+bonus(f,d,'recovery'))*shortage(d.supply).recovery*(map.byId[d.province].objective>=10?1.25:1))
      d.entrench=Math.min(sheet.entrenchCap+bonus(f,d,'entrench')+(w.works[d.province]??0)*2,d.entrench+sheet.entrenchRate)
    }
  }
  for(const b of [...w.battles])fight(f,map,b)
  capture(f,map)
  if(w.updated<0)updateSupply(f,map)
}

// Replay exactly the same simulation, including the saved random stream and other engagements.
export function forecast(f:Forces,map:ProvinceMap,id:number,limit=72,step=warHour){
  const copy=structuredClone(f)
  const b=copy.war?.battles.find(x=>x.id===id)
  if(!b)return
  let elapsed=0
  while(!b.outcome&&elapsed<limit){step(copy,map);elapsed++}
  return {elapsed,outcome:b.outcome,losses:copy.war!.losses-f.war!.losses}
}
