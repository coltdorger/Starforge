import {controls,type Forces,type Division} from './divisions'
import {distance,terrain,type Border,type ProvinceMap} from './map'
import {adjacent,held} from './warState'

export const postures=['Defend','Hold','Delay','Probe','Attack','Screen'] as const
export type Posture=typeof postures[number]
export type Trigger={kind:'Order'|'Broken'|'Strength'|'Cohesion'|'Odds'|'Flank'|'Days'|'Never',value:number}
export type Line={
  id:number,army:number,name:string,kind:'Front'|'Line',cells:string[],edges:number[],facing:number,
  posture:Posture,paint:Record<string,Posture>,triggers:Trigger[],coastal:boolean
}
export type Offensive={
  pocket?:string[],objectives:string[],phases:string[][],stage:number,axes:{path:string[],ids:number[]}[],
  state:'Waiting'|'Executing'|'Regroup'|'Halted'|'Complete'|'Cancelled',prep:number,
  tempo:'Cautious'|'Steady'|'Relentless',halt:number,warning:string,started?:number
}
export type Command={
  primary:'Front'|'Line'|'Garrison'|'Reserve'|'Exercise'|'Idle',line?:number,
  chain:number[],since:number,reserve:number,rally?:string,response:'Hold back'|'Plug gaps'|'Free',
  guards:string[],flags:string[],slots:Record<number,string>,rear?:{until:number,ids:number[],from:number},
  plan?:Offensive,linked:boolean,override:boolean,auto?:boolean,band?:number,landing?:string
}
export type Planning={
  lines:Line[],next:number,armies:Record<number,Command>,works:Record<string,number>,
  log:{hour:number,army:number,text:string}[],atlantic?:number,construction:Record<string,number>
}
export function book(f:Forces):Planning{
  return f.plans??={lines:[],next:1,armies:{},works:{},log:[],construction:{}}
}
export function command(f:Forces,a:number):Command{
  return book(f).armies[a]??={primary:'Idle',chain:[],since:f.hour,reserve:20,response:'Hold back',
    guards:[],flags:['Objectives','Ports','Airfields','Depots'],slots:{},linked:false,override:false}
}
export const lineBy=(f:Forces,id?:number)=>f.plans?.lines.find(l=>l.id===id)
export const unique=<T>(items:T[])=>[...new Set(items)]
export const available=(d:Division)=>!!d.strength&&!d.pin&&!d.retreat&&!d.battle&&(!d.move||d.move.staff)
export function note(f:Forces,army:number,text:string,d?:Division){
  const log=book(f).log
  if(d){if(d.reason===text)return;d.reason=text;text=d.name+' · '+text}
  log.unshift({army,hour:f.hour,text})
  if(log.length>200)log.pop()
}
export function other(b:Border,id:string){return b.a===id?b.b:b.a}
export function quality(map:ProvinceMap,b:Border){
  if(b.type==='river_major')return 6
  if(b.type==='river_minor')return 5
  const a=map.byId[b.a],c=map.byId[b.b]
  if([a,c].some(p=>['mountains','hills'].includes(p.terrain)))return 4
  if([a,c].some(p=>p.terrain==='urban'))return 3
  return a.state!==c.state?2:1
}
export function contactEdges(f:Forces,map:ProvinceMap,id:string,coast:boolean){
  const taken=held(f)
  if(taken.has(id)||map.byId[id].terrain==='sea')return []
  return map.byId[id].neighbors.map(n=>map.borders[n]).filter(b=>coast?b.type==='coast':
    b.type!=='strait'&&b.type!=='coast'&&taken.has(other(b,id)))
}
export function trace(f:Forces,map:ProvinceMap,kind:Line['kind'],path:string[],free=false,hints:number[]=[],stretch=false){
  const cells:string[]=[],edges:number[]=[]
  const coast=kind==='Front'&&!path.some(id=>held(f).has(id)||contactEdges(f,map,id,false).length)
  const add=(id:string,b:Border)=>{
    if(!cells.includes(id))cells.push(id)
    if(!edges.includes(b.id))edges.push(b.id)
  }
  for(const id of unique(path)){
    const p=map.byId[id]
    if(!p)continue
    if(kind==='Front'){
      const nearby=held(f).has(id)||p.terrain==='sea'?p.neighbors.map(i=>other(map.borders[i],id)):[id]
      for(const q of nearby)for(const b of contactEdges(f,map,q,coast)){
        if(q===id||other(b,q)===id)add(q,b)
      }
    }else if(p.terrain!=='sea'&&!held(f).has(id)){
      const options=adjacent(map,id).map(e=>e.b)
      const chosen=options.filter(b=>hints.includes(b.id)).sort((a,b)=>Number(path.includes(other(a,id)))-Number(path.includes(other(b,id))))[0]??options.sort((a,b)=>quality(map,b)-quality(map,a))[0]
      if(chosen&&!free)add(id,chosen)
      else cells.push(id)
    }
  }
  // A single click claims its connected contact component. A stroke keeps its endpoints.
  if(kind==='Front'&&path.length===1&&!free&&!stretch){
    for(const id of cells)for(const {id:q} of adjacent(map,id))
      for(const b of contactEdges(f,map,q,coast))add(q,b)
  }
  const rivers=edges.flatMap(i=>map.borders[i].rivers)
  const name=(rivers[0]??(cells.length?map.regions[map.byId[cells[0]].state].name:'New'))+' '+kind.toLowerCase()
  return {cells:unique(cells),edges,name,coastal:coast}
}
export function measure(map:ProvinceMap,cells:string[],edges:number[]){
  const km=edges.length?edges.reduce((s,i)=>s+map.borders[i].widthKm,0):
    cells.slice(1).reduce((n,id,i)=>n+distance(map.byId[cells[i]].center,map.byId[id].center),0)
  const weak=[...cells].sort((a,b)=>terrain[map.byId[b].terrain][1]-terrain[map.byId[a].terrain][1])[0]
  return {km:Math.round(km),need:Math.max(cells.length,Math.ceil(km/100)),weak:map.byId[weak]?.name}
}
export function assign(f:Forces,l:Line){
  const c=command(f,l.army)
  for(const id of f.armies[l.army].divisions)if(f.divisions[id].move?.staff)delete f.divisions[id].move
  c.primary=l.kind;c.line=l.id;c.since=f.hour;c.slots={};delete c.rear
  note(f,l.army,'Occupy '+l.name)
}
export function drawLine(f:Forces,map:ProvinceMap,a:number,kind:Line['kind'],path:string[],options:
  {free?:boolean,hints?:number[],occupy?:boolean,replace?:boolean,edit?:number,stretch?:boolean}={}){
  if(!controls(f,f.armies[a]))throw Error('Allied command')
  const t=trace(f,map,kind,path,options.free,options.hints,options.stretch)
  if(!t.cells.length)throw Error(kind==='Front'?'Trace a coast or enemy border':'Draw on friendly ground')
  const data=book(f)
  if(kind==='Front'){
    const overlaps=data.lines.filter(l=>l.kind==='Front'&&l.army!==a&&l.edges.some(i=>t.edges.includes(i)))
    if(overlaps.length&&!options.replace)throw Error('Overlap with '+overlaps[0].name)
    for(const l of overlaps){
      l.edges=l.edges.filter(i=>!t.edges.includes(i))
      l.cells=l.cells.filter(id=>l.edges.some(i=>map.byId[id].neighbors.includes(i)))
    }
  }
  const old=lineBy(f,options.edit)
  if(old&&old.army!==a)throw Error('Choose the owning army')
  const l:Line=old??{...t,id:data.next++,army:a,kind,posture:'Defend',paint:{},triggers:[{kind:'Order',value:0}],facing:1}
  if(old)Object.assign(l,t,{name:old.name})
  else data.lines.push(l)
  if(options.occupy??(kind==='Front'||command(f,a).primary==='Idle'))assign(f,l)
  return l
}
export function chain(f:Forces,a:number,ids:number[]){
  if(ids.length<2||unique(ids).length!==ids.length||ids.some(id=>lineBy(f,id)?.army!==a))throw Error('Pick distinct lines, front to rear')
  const c=command(f,a)
  c.chain=[...ids]
  assign(f,lineBy(f,ids[0])!)
  lineBy(f,ids.at(-1))!.posture='Hold'
  lineBy(f,ids.at(-1))!.triggers=[{kind:'Never',value:0}]
}
export function queueAttack(f:Forces,a:number,objectives:string[]):Offensive{
  if(!objectives.length||objectives.some(id=>!held(f).has(id)))throw Error('Choose an enemy objective')
  const c=command(f,a)
  note(f,a,'Objective marked · awaiting Execute')
  return c.plan={objectives:unique(objectives),axes:[],phases:[],stage:0,state:'Waiting',prep:0,tempo:'Steady',halt:30,warning:''}
}
export function execute(f:Forces,a:number){
  const p=command(f,a).plan
  if(!p||['Cancelled','Complete'].includes(p.state))throw Error('Draw an offensive first')
  p.state='Executing';p.started??=f.hour;p.warning=''
  note(f,a,'Offensive released · '+p.tempo)
}
export function guardTargets(map:ProvinceMap,c:Command){
  return unique(c.guards.flatMap(s=>map.regions[s].provinces)).filter(id=>{
    const p=map.byId[id]
    return c.flags.some(k=>k==='Objectives'?p.objective:k==='Ports'?p.port:k==='Coast'?p.coastal:
      k==='Airfields'?p.airfield:k==='Depots'?p.depot:p.neighbors.some(i=>map.borders[i].rail))
  })
}
