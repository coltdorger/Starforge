import {battalions,companies,equipment,templates,type Template,type Gear,type Design} from '../data/ops/formations'
import {held,shortage,type War} from './warState'
import {distance,hours,route,type ProvinceMap} from './map'
import {bonus} from './nationState'
import {afloat,level,sealift,voyage} from './airsea'

export function stats(t:Template){
  if(!t.line.flat().length||t.line.length>5||t.line.some(c=>c.length>5)||
     t.support.length>5||new Set(t.support).size!==t.support.length)throw Error('Invalid division layout')
  const line=t.line.flat().map(id=>battalions[id])
  const all=[...line,...t.support.map(id=>companies[id])]
  type Stat=Exclude<keyof typeof line[number],'name'|'gear'>
  const sum=(key:Stat)=>all.reduce((s,b)=>s+b[key],0)
  const gear:Gear={}
  let cost=0
  for(const b of all)for(const k of Object.keys(b.gear) as (keyof Gear)[]){
    const n=b.gear[k]!
    gear[k]=(gear[k]??0)+n
    cost+=equipment[k].cost*n
  }
  const engineers=t.support.includes('engineers')
  return {men:sum('men'),gear,cost,frontage:sum('width'),speed:Math.min(...line.map(b=>b.speed)),
    soft:sum('soft'),hard:sum('hard'),air:sum('air'),defense:sum('defense'),breakthrough:sum('breakthrough'),
    hardness:sum('hardness')/line.length,armor:sum('armor')/line.length,piercing:Math.max(...all.map(b=>b.piercing)),
    supply:sum('supply')*(t.support.includes('logistics')?.8:1),fuel:sum('fuel'),recovery:2,
    entrenchRate:engineers?.5:.25,entrenchCap:engineers?25:15,suppression:sum('suppression'),
    trainingDays:line.some(b=>b.armor>=50)?120:60,engineers}
}
export const sheets=Object.fromEntries(Object.entries(templates).map(([id,t])=>[id,stats(t)])) as Record<Design,ReturnType<typeof stats>>
export type March={sea?:string,landing?:'sea'|'air',staff?:boolean,withdrawal?:boolean,path:string[],due:number[],strategic:boolean,started:number}
export type Division={
  id:number,name:string,owner:string,army:number,template:Design,province:string,
  blockedRoute?:{from:string,to:string,retry:number},diluted?:boolean,fit?:{definition:Template,sheet:ReturnType<typeof stats>},design?:string,upgrade?:number,
  strength:number,cohesion:number,xp:number,entrench:number,supply:number,
  pin:boolean,move?:March,host?:number,band?:number,landed?:number,battle?:number,isolated?:number,landing?:'sea'|'air',
  retreat?:{to:string,due:number,pursued:boolean},reason?:string,preparation?:number
}
export type Army={id:number,name:string,owner:string,commander:number,group:number,divisions:number[]}
export type Group={name:string,marshal:string,theater:string,armies:number[]}
export type Forces={
  mode:'president'|'unified',hour:number,armies:Army[],groups:Group[],divisions:Division[],
  industry?:import('./industry').Industry,nation?:import('./nationState').Nation,
  homeland?:string[],intel?:import('./intel').Intel,air?:import('./airsea').AirSea,campaign?:import('./campaign').Campaign,
  occupation?:import('./occupation').Occupation,
  hostile:string[],war?:War,plans?:import('./plans').Planning
}
export const profile=(d:Division)=>d.fit?.sheet??sheets[d.template]
export const pattern=(d:Division)=>d.fit?.definition??templates[d.template]
export const controls=(f:Forces,d:Division|Army)=>d.owner!=='Elven'&&(f.mode==='unified'||!!f.occupation||d.owner==='United States')
export function commandFactor(a:Army){
  return Math.min(1,24/Math.max(1,a.divisions.length))
}
export function reassign(f:Forces,ids:number[],target:number){
  const a=f.armies[target]
  if(!a||!controls(f,a)||ids.some(i=>!f.divisions[i]||!controls(f,f.divisions[i])))return 'Foreign command'
  for(const i of new Set(ids)){
    const d=f.divisions[i],old=f.armies[d.army]
    if(old===a)continue
    old.divisions=old.divisions.filter(n=>n!==i)
    a.divisions.push(i);d.army=target
  }
  return null
}
export function newArmy(f:Forces,ids:number[],group:number){
  const g=f.groups[group]
  if(!g||g.armies.length>=5)return 'Group full · choose a group with fewer than five armies'
  if(!ids.length||ids.some(i=>!f.divisions[i]||!controls(f,f.divisions[i])))return 'Select your divisions first'
  const id=f.armies.length
  const commander=Array.from({length:18},(_,i)=>i).find(i=>!f.armies.some(a=>a.commander===i))
  if(commander===undefined)return 'No general available'
  f.armies.push({id,name:'Army '+(id+1),owner:f.divisions[ids[0]].owner,commander,group,divisions:[]})
  g.armies.push(id)
  return reassign(f,ids,id)
}
export function moveGroup(f:Forces,id:number,target:number,before?:number){
  const a=f.armies[id],g=f.groups[target]
  if(!a||!g||!controls(f,a)||id===before)return
  if(a.group!==target&&g.armies.length>=5)return 'Group full'
  const old=f.groups[a.group]
  old.armies=old.armies.filter(i=>i!==id)
  a.group=target
  g.armies.splice(before===undefined?g.armies.length:g.armies.indexOf(before),0,id)
}
export function stop(f:Forces,ids:number[],pin=false){
  for(const i of ids){
    const d=f.divisions[i]
    if(!controls(f,d)||d.battle||d.retreat)continue
    delete d.move;d.pin=pin
  }
}

/** Rail or road to a friendly port, sea passage, then onward. Sea control and shipping limit it. */
function transit(f:Forces,map:ProvinceMap,d:Division,target:string,speed:number,options:Parameters<typeof route>[3]):March|string{
  const hostile=held(f),land=map.landmass!
  if(hostile.has(target))return 'Use Landing to assault a hostile shore'
  const ports=(mass:string,near:string)=>map.provinces.filter(p=>land[p.id]===mass&&!hostile.has(p.id)&&level(f,map,p.id,'Port'))
    .sort((a,b)=>distance(a.center,map.byId[near].center)-distance(b.center,map.byId[near].center)).slice(0,3)
  if(controls(f,d)&&afloat(f)>=sealift(f))return 'All '+sealift(f)+' sealift berths are in use'
  const leg=(from:string,to:string)=>{
    if(from===to)return {path:[from],hours:0,rail:true}
    const rail=route(map,from,to,{...options,strategic:true})
    if(rail)return {...rail,rail:true}
    const march=route(map,from,to,{...options,strategic:false,blocked:p=>hostile.has(p)})
    return march&&{...march,rail:false}
  }
  for(const a of ports(land[d.province],d.province))for(const b of ports(land[target],target)){
    const trip=voyage(f,map,a.id,b.id)
    if(!trip)continue
    const first=leg(d.province,a.id),last=first&&leg(b.id,target)
    if(!first||!last)continue
    const path:string[]=[],due:number[]=[]
    let time=f.hour
    const add=(l:typeof first)=>{
      for(let i=1;i<l.path.length;i++){
        const x=map.byId[l.path[i-1]],y=map.byId[l.path[i]]
        const edge=x.neighbors.map(k=>map.borders[k]).find(e=>e.a===y.id||e.b===y.id)!
        time+=hours(x,y,edge,{...options,strategic:l.rail});path.push(y.id);due.push(Math.ceil(time))
      }
    }
    add(first);time+=trip.hours;path.push(b.id);due.push(Math.ceil(time));add(last)
    return {path,due,strategic:true,started:f.hour,sea:b.id}
  }
  return 'No open sea lane to that coast'
}
/** Amphibious or airborne assault from the division's present port or airfield. */
export function assaultLanding(f:Forces,map:ProvinceMap,ids:number[],target:string,by:'sea'|'air',staff=false){
  const p=map.byId[target]
  if(!f.war||!p||!held(f).has(target))return 'Choose a hostile shore'
  if(by==='sea'&&!p.coastal)return 'Choose a coastal province'
  const lift=f.air?.wings.filter(w=>w.kind==='transport'&&w.mission==='Airborne'&&w.planes>=20&&distance(map.byId[w.base].center,p.center)<2500).length??0
  if(by==='air'&&!lift)return 'Assign a transport wing within 2,500 km to Airborne'
  const ready:[Division,number][]=[]
  for(const i of ids){
    const d=f.divisions[i]
    if(!staff&&!controls(f,d)||!d.strength||d.battle||d.retreat)continue
    if(by==='sea'){
      if(!level(f,map,d.province,'Port'))return d.name+' must embark from a port'
      const trip=voyage(f,map,d.province,target)
      if(!trip)return 'No open sea lane to that coast'
      ready.push([d,trip.hours])
    }else{
      if(d.template!=='airborne')return 'Only airborne brigades can drop'
      if(!level(f,map,d.province,'Airfield'))return d.name+' must depart from an airfield'
      ready.push([d,8])
    }
  }
  if(!ready.length)return 'Select divisions first'
  if(by==='sea'&&controls(f,ready[0][0])&&afloat(f)+ready.length>sealift(f))return 'Only '+(sealift(f)-afloat(f))+' sealift berths free'
  if(by==='air'&&ready.length>lift*2)return 'Each transport wing lifts two brigades'
  for(const [d,h] of ready){
    d.pin=false;d.entrench=0
    d.move={path:[target],due:[f.hour+h],started:f.hour,strategic:false,landing:by,staff,sea:by==='sea'?target:undefined}
  }
  return null
}

// Plan the entire selection before committing any order. Identical origins and speeds share searches.
export function order(f:Forces,map:ProvinceMap,ids:number[],target:string,strategic=false,staff=false){
  if(!ids.length)return 'Select a division or army first'
  if(!map.byId[target]||map.byId[target].terrain==='sea')return 'Choose a land province'
  const zones=new Map<string,Set<number>>()
  if(f.war&&!strategic)for(const unit of f.divisions){
    if(unit.owner!=='Elven'||!unit.strength||unit.retreat)continue
    for(const i of map.byId[unit.province].neighbors){
      const b=map.borders[i],id=b.a===unit.province?b.b:b.a
      if(!zones.has(id))zones.set(id,new Set())
      zones.get(id)!.add(unit.id)
    }
  }
  const plans=new Map<string,March>(),taken=held(f)
  const pending=new Map<Division,March>()
  for(const i of new Set(ids)){
    const d=f.divisions[i]
    if(!d||d.owner==='Elven'||!staff&&!controls(f,d))return 'These divisions answer to an allied command'
    if(!d.strength||d.battle||d.retreat||!d.cohesion)return 'In combat, withdrawing or broken. Use the battle panel.'
    const sheet=profile(d)
    const speed=(f.war&&!f.war.fuel&&sheet.fuel?Math.min(5,sheet.speed):sheet.speed)*shortage(d.supply).speed*(1+bonus(f,d,'speed'))
    const engineers=sheet.engineers,armor=d.template==='armor'
    const key=[d.province,speed,engineers,armor].join('/')
    let march=plans.get(key)
    if(!march){
      const options={speed,engineers,armor,strategic,
        blocked:staff?(p:string)=>p!==target&&taken.has(p):undefined,
        crossing:(b:import('./map').Border)=>f.war?.bridges[b.id]??b.crossing,
        contested:(p:string)=>taken.has(p),
        slowed:(a:string,b:string)=>[...(zones.get(a)??[])].some(n=>zones.get(b)?.has(n)),
        friendly:(p:string)=>!taken.has(p)}
      const far=map.landmass?.[d.province]!==map.landmass?.[target]
      const result=far?null:route(map,d.province,target,options)
      // Ship around a front that cuts the land route, as well as between continents.
      if(!result&&f.air&&(far||staff&&!strategic)){
        const ship=transit(f,map,d,target,speed,options)
        if(typeof ship==='string')return ship
        march={...ship,staff};plans.set(key,march);pending.set(d,march);continue
      }
      if(!result)return (strategic?'No continuous friendly rail line from ':'No land route from ')+map.byId[d.province].name+'. No orders changed.'
      const path=result.path.slice(1)
      let time=f.hour
      const due=path.map((next,j)=>{
        const p=map.byId[result.path[j]]
        const edge=p.neighbors.map(k=>map.borders[k]).find(e=>e.a===next||e.b===next)!
        time+=hours(p,map.byId[next],edge,options)
        return Math.ceil(time)
      })
      march={path,due,strategic,started:f.hour,staff}
      plans.set(key,march)
    }
    pending.set(d,march)
  }
  for(const [d,m] of pending){
    d.pin=false
    if(!m.path.length){delete d.move;continue}
    d.move={...m,path:[...m.path],due:[...m.due]}
    d.entrench=0
  }
  return null
}
export function advance(f:Forces){
  f.hour++
  for(const d of f.divisions){
    const march=d.move
    if(!march){
      const sheet=profile(d)
      d.cohesion=Math.min(100,d.cohesion+sheet.recovery)
      d.entrench=Math.min(sheet.entrenchCap+2*(f.plans?.works[d.province]??0),d.entrench+sheet.entrenchRate)
      continue
    }
    if(march.withdrawal)d.cohesion=Math.min(100,d.cohesion+1)
    while(march.due.length&&march.due[0]<=f.hour){
      march.started=march.due.shift()!
      d.province=march.path.shift()!
    }
    if(!march.path.length){
      if(march.strategic&&!march.withdrawal)d.cohesion=Math.max(1,d.cohesion-25)
      delete d.move
    }
  }
}
