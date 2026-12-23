import {officers} from '../data/ops/formations'
import {profile,pattern,order,controls,type Forces,type Division} from './divisions'
import {distance,terrain,type ProvinceMap} from './map'
import {active,enemy,adjacent,held} from './warState'
import {detach,engage,fight,roster,finish} from './battle'
import {mod} from './nationState'
import {assign,available,book,command,contactEdges,guardTargets,lineBy,note,unique,
  type Command,type Line,type Trigger,type Offensive} from './plans'

const people=(f:Forces,a:number)=>f.armies[a].divisions.map(i=>f.divisions[i]).filter(d=>d.strength>0)
const mean=(ds:Division[],k:'strength'|'cohesion'|'supply')=>ds.reduce((sum,d)=>sum+d[k],0)/Math.max(1,ds.length)
const km=(map:ProvinceMap,x:string,y:string)=>distance(map.byId[x].center,map.byId[y].center)
// Positions do not change while the staff is thinking, so one index serves the whole pass.
let places:{f:Forces,map:Map<string,Division[]>}|undefined
const none:Division[]=[]
const at=(f:Forces,id:string)=>places?.f===f?places.map.get(id)??none:f.divisions.filter(d=>d.province===id&&active(d))
function locate(f:Forces){
  const map=new Map<string,Division[]>()
  for(const d of f.divisions)if(active(d)){
    const list=map.get(d.province)
    if(list)list.push(d)
    else map.set(d.province,[d])
  }
  places={f,map}
}
const targets=(p:Offensive)=>p.phases[p.stage]??p.objectives
const friendly=(f:Forces,id:string)=>!held(f).has(id)
const nearby=(map:ProvinceMap,cells:string[])=>unique(cells.flatMap(id=>adjacent(map,id).map(e=>e.id)))
const facing=(f:Forces,map:ProvinceMap,l:Line)=>unique([...l.cells,...nearby(map,l.cells)]).filter(id=>!friendly(f,id))

export function readiness(f:Forces,map:ProvinceMap,a:number){
  const ds=people(f,a),c=command(f,a),p=c.plan
  const here=lineBy(f,c.line)?.cells??(c.rally?[c.rally]:[])
  const placed=ds.filter(d=>!d.move&&!d.retreat&&d.supply>=75&&(!here.length||here.includes(d.province)))
  const local=new Set([...here,...nearby(map,here)])
  const stock=[...local].reduce((n,id)=>n+(f.war?.stock[id]??0),0)
  const demand=ds.reduce((n,d)=>n+profile(d).supply,0)
  const opposing=f.divisions.filter(d=>enemy(d)&&active(d)&&(local.has(d.province)||p?.objectives.includes(d.province)))
  const power=(troops:Division[])=>troops.reduce((n,d)=>n+d.strength*d.cohesion/10000,0)
  return {cohesion:mean(ds,'cohesion'),supply:mean(ds,'supply'),days:stock/Math.max(1,demand),
    ready:placed.length,total:ds.length,ratio:power(ds)/Math.max(1,power(opposing)),prep:p?.prep??0}
}
export function triggered(f:Forces,map:ProvinceMap,a:number,t:Trigger){
  const c=command(f,a),l=lineBy(f,c.line)
  if(!l)return false
  const army=people(f,a)
  switch(t.kind){
    case 'Days':return f.hour-c.since>=t.value*24
    case 'Strength':return mean(army,'strength')<t.value
    case 'Cohesion':return mean(army,'cohesion')<t.value
    case 'Broken':return l.cells.filter(id=>!friendly(f,id)).length>=t.value
    case 'Flank':return Object.entries(book(f).armies).some(([id,o])=>{
      const line=lineBy(f,o.line)
      return Number(id)!==a&&line&&line.cells.some(i=>!friendly(f,i)&&nearby(map,l.cells).includes(i))
    })
    case 'Odds':return readiness(f,map,a).ratio<t.value
    default:return false
  }
}
function dispatch(f:Forces,map:ProvinceMap,d:Division,id:string,reason:string,rail=false,withdraw=false){
  if(!available(d)||!d.cohesion)return false
  if(d.province===id){
    if(d.move?.staff)delete d.move
    return true
  }
  if(d.move?.path.at(-1)===id)return true
  const blocked=d.blockedRoute
  if(!withdraw&&blocked?.from===d.province&&blocked.to===id&&blocked.retry>f.hour)return false
  const long=km(map,d.province,id)>260
  if(map.landmass?.[d.province]!==map.landmass?.[id]&&!f.air||(!rail&&!long||order(f,map,[d.id],id,true,true))&&order(f,map,[d.id],id,false,true)){
    d.blockedRoute={from:d.province,to:id,retry:f.hour+24}
    note(f,d.army,'No land route to '+map.byId[id].name,d)
    return false
  }
  delete d.blockedRoute
  if(withdraw&&d.move){
    d.move.withdrawal=true
    if(!d.move.strategic)d.move.due=d.move.due.map(n=>f.hour+Math.ceil((n-f.hour)*.65*(1-Math.min(.4,mod(f,'withdraw')))))
  }
  note(f,d.army,reason+' → '+map.byId[id].name,d)
  return true
}
function withdrawUnit(f:Forces,map:ProvinceMap,d:Division,dest:string){
  if(d.pin||d.retreat||d.move&&!d.move.staff)return
  const battle=f.war?.battles.find(b=>b.id===d.battle)
  if(battle){
    detach(d,battle)
    if(!roster(battle.defense).length||!roster(battle.attack).length)finish(f,map,battle,!!roster(battle.attack).length)
  }
  dispatch(f,map,d,dest,'Planned withdrawal',true,true)
}

export function fallBack(f:Forces,map:ProvinceMap,a:number,linked=true){
  const c=command(f,a),old=lineBy(f,c.line),idx=c.chain.indexOf(c.line??-1)
  const next=lineBy(f,c.chain[idx+1])
  if(!old||idx<0||!next||c.rear)throw Error('No next line available')
  const safe=next.cells.filter(i=>friendly(f,i))
  if(!safe.length)throw Error('Fallback positions lost')
  const ds=people(f,a).filter(d=>!d.pin&&!d.retreat&&(!d.move||d.move.staff))
  const sorted=[...ds].sort((d,e)=>Number(pattern(e).role==='Line')-Number(pattern(d).role==='Line')||e.cohesion-d.cohesion)
  const guards=sorted.filter(d=>old.cells.includes(d.province)).slice(0,Math.floor(ds.length/4))
  assign(f,next)
  if(c.plan)c.plan.state='Cancelled'
  for(const d of ds)if(d.move?.staff)delete d.move
  c.rear={from:old.id,until:f.hour+12,ids:guards.map(d=>d.id)}
  old.posture='Delay'
  if(idx+2===c.chain.length)next.posture='Hold'
  let i=0
  // Support columns take the road first. Line and mobile elements cover the exit.
  for(const d of ds.sort((x,y)=>Number(y.template==='fire')-Number(x.template==='fire'))){
    c.slots[d.id]=safe[i++%safe.length]
    if(!guards.includes(d))withdrawUnit(f,map,d,c.slots[d.id])
    else note(f,a,'Rear guard · delay for 12 hours',d)
  }
  note(f,a,'Fall back from '+old.name+' to '+next.name)
  if(linked&&c.linked)for(const id of f.groups[f.armies[a].group].armies){
    const ally=f.plans?.armies[id]
    if(id!==a&&ally?.linked&&!ally.rear&&ally.chain.includes(ally.line!)&&ally.chain.at(-1)!==ally.line){
      try{fallBack(f,map,id,false)}catch{note(f,id,'Linked fallback blocked · no safe destination')}
    }
  }
}
function demolition(f:Forces,map:ProvinceMap,a:number,c:Command){
  const r=c.rear!,old=lineBy(f,r.from)!
  if(f.hour<r.until)return
  for(const i of r.ids){
    const d=f.divisions[i]
    if(d.strength&&old.cells.includes(d.province)&&c.slots[i])withdrawUnit(f,map,d,c.slots[i])
  }
  if(f.hour<r.until+72&&people(f,a).some(d=>old.cells.includes(d.province)&&!lineBy(f,c.line)?.cells.includes(d.province)&&!d.pin&&!d.retreat))return
  if(f.war){
    for(const id of old.cells)if(!at(f,id).some(d=>!enemy(d)))f.war.stock[id]=0
    const crossings=old.cells.flatMap(id=>adjacent(map,id).filter(e=>lineBy(f,c.line)?.cells.includes(e.id)).map(e=>e.b.id))
    for(const n of unique([...old.edges,...crossings])){
      const b=map.borders[n]
      if(b.crossing==='bridge'&&!f.divisions.some(d=>active(d)&&!enemy(d)&&
        (old.cells.includes(d.province)&&[b.a,b.b].includes(d.province)||d.move&&[d.province,...d.move.path].some((id,i)=>
          id===b.a&&d.move?.path[i]===b.b||id===b.b&&d.move?.path[i]===b.a))))
        f.war.bridges[n]='destroyed'
    }
  }
  delete c.rear
  note(f,a,'Rear guard clear · depots emptied and bridges checked')
}

export function follow(f:Forces,map:ProvinceMap,l:Line){
  if(!f.hostile.length)return
  if(l.coastal&&command(f,l.army).chain.includes(l.id))return
  const candidates=unique([...l.cells,...nearby(map,l.cells)])
  const occupied=new Set(book(f).lines.filter(x=>x.army!==l.army&&x.kind==='Front').flatMap(x=>x.edges))
  const edges=new Map(candidates.map(id=>[id,contactEdges(f,map,id,false).filter(b=>!occupied.has(b.id))]))
  const ids=candidates.filter(id=>edges.get(id)!.length)
  if(!ids.length)return
  l.cells=ids;l.edges=ids.flatMap(id=>edges.get(id)!.map(b=>b.id));l.coastal=false
}

function distribute(f:Forces,map:ProvinceMap,a:number,c:Command,l?:Line){
  const ds=people(f,a)
  let cells=l?.cells??[]
  if(c.primary==='Garrison'){
    cells=guardTargets(map,c)
    const threatened=cells.filter(id=>map.byId[id].coastal&&contactEdges(f,map,id,false).length)
    if(threatened.length)cells=threatened
  }
  if(c.primary==='Reserve'&&c.rally){
    cells=[c.rally,...nearby(map,[c.rally]).filter(id=>friendly(f,id)&&map.byId[id].depot)]
    if(c.response!=='Hold back'){
      const gaps=Object.values(book(f).armies).flatMap(x=>lineBy(f,x.line)?.cells??[]).filter(id=>
        friendly(f,id)&&contactEdges(f,map,id,false).length&&
        !at(f,id).some(d=>!enemy(d)&&d.cohesion>35&&d.army!==a))
      if(gaps.length)cells=unique(gaps)
      else if(c.response==='Free'){
        const help=f.war?.battles.find(b=>b.elvenAttack)
        if(help)cells=[help.province]
      }
    }
  }
  cells=cells.filter(id=>friendly(f,id))
  if(!cells.length)return
  const weight=new Map(cells.map(id=>{
    const p=map.byId[id]
    const threat=adjacent(map,id).reduce((n,e)=>n+at(f,e.id).filter(enemy).length,0)
    const screen=(l?.paint[id]??l?.posture)==='Screen'
    return [id,screen?.3:1+threat+p.objective/20+terrain[p.terrain][1]/100]
  }))
  const rear=l?nearby(map,cells).filter(i=>friendly(f,i)&&!cells.includes(i)&&!contactEdges(f,map,i,false).length):[]
  const reserve=rear.length?Math.floor(ds.length*c.reserve/100):0
  const load=new Map<string,number>()
  const movable=ds.filter(available)
  const counts=new Map<string,number>()
  for(const d of ds){
    const pos=c.slots[d.id]
    if(pos&&cells.includes(pos)&&d.cohesion>=30&&!d.pin&&(!d.move||d.move.staff))counts.set(pos,(counts.get(pos)??0)+1)
  }
  const gaps=cells.filter(id=>!counts.get(id)&&contactEdges(f,map,id,false).length)
  const keep=new Set<number>()
  for(const d of movable){
    const pos=c.slots[d.id]
    if(!pos||(!cells.includes(pos)&&!rear.includes(pos)))continue
    if(d.cohesion<30&&rear.length&&!rear.includes(pos)){delete c.slots[d.id];continue}
    if(gaps.length&&rear.includes(pos)&&d.cohesion>=60){delete c.slots[d.id];continue}
    keep.add(d.id)
    load.set(pos,(load.get(pos)??0)+1)
  }
  let left=reserve-movable.filter(d=>keep.has(d.id)&&rear.includes(c.slots[d.id])).length
  for(const d of movable.sort((x,y)=>y.entrench-x.entrench||x.id-y.id)){
    if(keep.has(d.id))continue
    const gap=d.cohesion>=30?gaps.shift():undefined
    const pool=gap?[gap]:rear.length&&(d.cohesion<30||left>0&&!cells.includes(d.province))?rear:cells
    const rank=(id:string)=>((load.get(id)??0)+1)/(weight.get(id)??1)+km(map,d.province,id)/1000-
      (id===d.province?1+d.entrench/20:0)
    const dest=[...pool].sort((x,y)=>rank(x)-rank(y)).find(id=>{
      if(!f.war||c.override||d.province===id)return true
      const capacity=f.war.supply[id]??0
      return capacity>=((load.get(id)??0)+1)*profile(d).supply
    })
    if(!dest){delete c.slots[d.id];note(f,a,'Waiting · insufficient sector supply',d);continue}
    c.slots[d.id]=dest
    if(rear.includes(dest))left--
    load.set(dest,(load.get(dest)??0)+1)
  }
  for(const d of movable){
    const id=c.slots[d.id]
    if(!id||!friendly(f,id))continue
    if(!cells.includes(id)&&!rear.includes(id))continue
    dispatch(f,map,d,id,rear.includes(id)?'Rest in local reserve':c.primary==='Reserve'&&id!==c.rally?'Plug a gap':'Cover '+(l?.name??c.primary),c.primary==='Reserve')
  }
}

/** Copy only what one engagement can change. The staff rolls its own dice and cannot see the real ones. */
function sandbox(f:Forces,id:string,troops:Division[]):Forces{
  const w=f.war!,divisions=f.divisions.slice(),armies=f.armies.slice()
  const battles=structuredClone(w.battles),busy=new Set(battles.flatMap(b=>[...roster(b.attack),...roster(b.defense)]))
  for(const d of f.divisions)if(d.province===id&&d.strength||busy.has(d.id)||troops.includes(d)){
    divisions[d.id]=structuredClone(d)
    if(d.army>=0)armies[d.army]={...f.armies[d.army]}
  }
  return {...f,divisions,armies,industry:f.industry&&{...f.industry,loss:{...f.industry.loss}},
    war:{...w,battles,history:[],reports:[],seed:(w.seed^(f.hour*2654435761))>>>0}}
}
// Use the live exchange and retreat rules on a private snapshot, without recursive staff decisions.
export function estimate(f:Forces,map:ProvinceMap,id:string,troops:Division[]){
  if(!f.war||!at(f,id).some(enemy))return {odds:1,losses:0,hours:0}
  const copy=sandbox(f,id,troops)
  const b=engage(copy,map,id,troops.map(d=>copy.divisions[d.id]))
  if(!b)return {odds:0,losses:0,hours:0}
  const start=b.hours
  while(!b.outcome&&b.hours-start<72)fight(copy,map,b)
  return {odds:b.outcome==='Attack'?1:b.outcome==='Defense'?0:.5,losses:copy.war!.losses-f.war.losses,hours:b.hours-start}
}

/** Chance of each result for a battle in progress, sampled with dice the real battle will not use. */
export function odds(f:Forces,map:ProvinceMap,id:number,samples=24){
  const real=f.war?.battles.find(b=>b.id===id)
  if(!real)return
  let attack=0,defense=0,hours=0,losses=0
  for(let i=0;i<samples;i++){
    const copy=sandbox(f,real.province,[])
    copy.war!.seed=(copy.war!.seed^Math.imul(i+1,0x9e3779b1))>>>0
    const b=copy.war!.battles.find(x=>x.id===id)!
    while(!b.outcome&&b.hours-real.hours<72)fight(copy,map,b)
    attack+=Number(b.outcome==='Attack');defense+=Number(b.outcome==='Defense')
    hours+=b.hours-real.hours;losses+=copy.war!.losses-f.war!.losses
  }
  return {attack:attack/samples,defense:defense/samples,open:1-(attack+defense)/samples,hours:hours/samples,losses:losses/samples}
}

function assault(f:Forces,map:ProvinceMap,a:number,c:Command,p:Offensive){
  const r=readiness(f,map,a)
  const objective=targets(p)
  const junction=p.axes.find(x=>p.axes.some(y=>x!==y&&x.path.at(-1)===y.path.at(-1)))?.path.at(-1)
  if(junction&&friendly(f,junction)&&!p.pocket){
    const wall=unique(p.axes.flatMap(x=>x.path)).filter(i=>friendly(f,i))
    const trapped=nearby(map,wall).filter(i=>!friendly(f,i)&&(f.war?.pockets.includes(i)||
      f.war?.spires.includes(i)&&adjacent(map,i).every(e=>friendly(f,e.id))))
    if(trapped.length){
      p.pocket=trapped
      note(f,a,'Axes joined · contain '+trapped.map(i=>map.byId[i].name).join(', '))
    }
  }
  if(objective.every(id=>friendly(f,id))){
    if(p.stage<p.phases.length){
      p.stage++;p.state='Regroup';p.started=f.hour
      for(const d of people(f,a))if(d.move?.staff)delete d.move
      note(f,a,'Phase reached · regroup before advancing')
    }else{
      p.state='Complete';p.warning=''
      const data=book(f)
      const wall=unique([...p.objectives,...p.axes.flatMap(x=>x.path)]).filter(id=>friendly(f,id))
      const l:Line={id:data.next++,army:a,name:map.byId[p.objectives[0]].name+' front',kind:'Front',
        cells:wall,edges:[],posture:'Defend',paint:{},facing:1,coastal:false,triggers:[]}
      data.lines.push(l);assign(f,l);follow(f,map,l)
      for(const d of people(f,a)){
        const inner=l.cells.filter(id=>adjacent(map,id).some(e=>p.pocket?.includes(e.id)))
        const outer=l.cells.filter(id=>!inner.includes(id))
        const pool=pattern(d).role==='Line'?inner:outer
        if(pool.length)c.slots[d.id]=pool[d.id%pool.length]
      }
      note(f,a,'Objective secured · consolidate the new front')
    }
    return
  }
  if(r.cohesion<p.halt||p.halt&&r.supply<25){
    for(const d of people(f,a))if(d.move?.staff)delete d.move
    p.state='Halted';p.warning='Culmination · recover cohesion and supply'
    note(f,a,p.warning);return
  }
  const goals=objective.filter(id=>!friendly(f,id))
  const attackers=new Map<string,Division[]>()
  const troops=people(f,a)
  for(const d of troops){
    d.preparation=p.prep
    if(!available(d)||d.move||d.cohesion<(p.tempo==='Cautious'?65:p.tempo==='Steady'?40:15))continue
    if(!c.override&&d.supply<50)continue
    const axis=p.axes.find(x=>x.ids.includes(d.id))
    const route=axis?.path??[]
    const end=route.findIndex(id=>goals.includes(id))
    const dest=(p.stage<p.phases.length?route.slice(0,end+1):route).find(id=>!friendly(f,id))??goals[d.id%goals.length]
    if(!friendly(f,d.province))continue
    if(map.landmass?.[d.province]!==map.landmass?.[dest]&&!f.air){
      d.blockedRoute={from:d.province,to:dest,retry:f.hour+24}
      note(f,d.army,'No land route to '+map.byId[dest].name,d)
      continue
    }
    // Stage on friendly ground bordering the objective. Only release the last step after a replay.
    const approaches=adjacent(map,dest).filter(e=>friendly(f,e.id))
    const options=approaches.length?approaches.map(e=>e.id):
      f.hostile.filter(id=>map.landmass?.[id]===map.landmass?.[dest]).flatMap(id=>adjacent(map,id).filter(e=>friendly(f,e.id)).map(e=>e.id))
    let candidate='',best=Infinity
    for(const id of options){
      const score=km(map,id,dest)*(approaches.length?1:3)+km(map,id,d.province)
      if(score<best){candidate=id;best=score}
    }
    if(!candidate)continue
    if(!options.includes(d.province)||!approaches.length&&km(map,d.province,dest)>km(map,candidate,dest)){
      dispatch(f,map,d,candidate,axis?'Mass on main effort':'Stage for offensive')
      continue
    }
    const next=adjacent(map,d.province).filter(e=>!friendly(f,e.id)).sort((x,y)=>km(map,x.id,dest)-km(map,y.id,dest))[0]
    if(!next)continue
    if(d.template==='armor'&&(map.byId[next.id].terrain==='mountains'||next.b.type==='river_major'&&
      (f.war?.bridges[next.b.id]??next.b.crossing)!=='bridge'))continue
    if(!attackers.has(next.id))attackers.set(next.id,[])
    attackers.get(next.id)!.push(d)
  }
  if(!attackers.size&&troops.length&&!troops.some(d=>d.battle||d.move)){
    p.warning=troops.some(d=>d.blockedRoute)?'No land route · raise local divisions for this army':'Stalled · check supply, terrain and cohesion'
  }
  for(const [id,group] of attackers){
    const main=p.axes.flatMap(x=>x.ids)
    group.sort((x,y)=>Number(main.includes(y.id))-Number(main.includes(x.id))||
      Number(y.template==='mobile')-Number(x.template==='mobile'))
    const result=p.tempo==='Relentless'?{odds:1}:estimate(f,map,id,group)
    if(result.odds<(p.tempo==='Cautious'?1:p.tempo==='Steady'?.5:0)){
      p.warning='Forecast unfavorable at '+map.byId[id].name
      note(f,a,p.warning,group[0]);continue
    }
    p.warning=''
    for(const d of group)dispatch(f,map,d,id,main.includes(d.id)?'Main effort':'Advance · '+p.tempo)
  }
}
function prepare(f:Forces,map:ProvinceMap,a:number,c:Command){
  const p=c.plan!
  if(p.state==='Waiting'){
    const r=readiness(f,map,a)
    const planning=officers[f.armies[a].commander].planning
    const signals=people(f,a).some(d=>pattern(d).support.includes('signals'))
    if(r.ready)p.prep=Math.min(.3+mod(f,'prepCap'),p.prep+(.02/24)*(1+mod(f,'prepRate'))*(1+planning/50+(signals?.1:0))*r.ready/Math.max(1,r.total))
  }else if(p.state==='Regroup'){
    const r=readiness(f,map,a)
    if(f.hour-(p.started??0)>=12&&r.cohesion>=60&&r.supply>=75)p.state='Executing'
  }else if(p.state==='Executing'){
    p.prep=Math.max(0,p.prep-.01/24)
    assault(f,map,a,c,p)
  }else{
    if(p.state!=='Halted')p.prep=Math.max(0,p.prep-.03/24)
    for(const d of people(f,a))d.preparation=0
  }
}
function fortify(f:Forces){
  const data=book(f),works=f.war?.works??data.works
  const priority=unique(data.lines.filter(l=>l.kind==='Line').flatMap(l=>l.cells))
  for(const [rank,id] of priority.entries()){
    if(!friendly(f,id)||(works[id]??0)>=5)continue
    const engineers=at(f,id).filter(d=>!enemy(d)&&!d.move&&profile(d).engineers).length
    data.construction[id]=(data.construction[id]??0)+Math.min(2,engineers)+Math.max(.25,1-rank*.05)
    if(data.construction[id]>=96){works[id]=(works[id]??0)+1;data.construction[id]=0}
  }
}
/** Local attacks along sectors painted Attack or Probe. Empty ground is reoccupied without stripping the line. */
function push(f:Forces,map:ProvinceMap,a:number,l:Line){
  const army=people(f,a),taken=held(f),going=new Set(f.divisions.filter(d=>d.move&&!enemy(d)).map(d=>d.move!.path[0]))
  for(const id of l.cells){
    const posture=l.paint[id]??l.posture
    if(!['Attack','Probe'].includes(posture))continue
    const group=army.filter(d=>d.province===id&&available(d)&&!d.move&&d.cohesion>=(posture==='Attack'?65:75)&&d.supply>=50)
      .sort((x,y)=>y.cohesion-x.cohesion)
    if(!group.length)continue
    const goals=adjacent(map,id).filter(e=>taken.has(e.id)).map(e=>({id:e.id,foe:at(f,e.id).filter(enemy)}))
      .sort((x,y)=>x.foe.length-y.foe.length||map.byId[y.id].objective-map.byId[x.id].objective)
    const open=goals.filter(g=>!g.foe.length&&!going.has(g.id))
    if(open.length){
      const spare=group.filter(d=>pattern(d).role!=='Garrison')
      for(const g of open)if(spare.length>(goals.some(x=>x.foe.length)?1:0))dispatch(f,map,spare.pop()!,g.id,'Reoccupy')
      continue
    }
    const goal=goals[0]
    if(!goal)continue
    // Neighbours on the same objective join in, so attacks arrive from several sides.
    const force=army.filter(d=>available(d)&&!d.move&&d.cohesion>=65&&d.supply>=50&&pattern(d).role!=='Garrison'&&
      adjacent(map,goal.id).some(e=>e.id===d.province))
    if(posture==='Probe')force.splice(1)
    if(!force.length||posture==='Attack'&&force.length<goal.foe.length*.8)continue
    if(estimate(f,map,goal.id,force).odds>=(posture==='Attack'?1:.5))for(const d of force)dispatch(f,map,d,goal.id,posture)
  }
}
export function staffHour(f:Forces,map:ProvinceMap){
  if(!f.plans)return
  locate(f)
  try{staffPass(f,map)}finally{places=undefined}
}
function staffPass(f:Forces,map:ProvinceMap){
  if(!f.plans)return
  if(!f.industry)fortify(f)
  for(const [key,c] of Object.entries(f.plans.armies)){
    const a=Number(key)
    if(!controls(f,f.armies[a])&&!c.auto)continue
    let l=lineBy(f,c.line)
    if(c.rear)demolition(f,map,a,c)
    if(l&&!c.rear&&c.chain.includes(l.id)&&c.chain.at(-1)!==l.id&&l.triggers.some(t=>triggered(f,map,a,t))){
      try{fallBack(f,map,a);l=lineBy(f,c.line)}
      catch{if(f.hour%24===0)note(f,a,'No safe withdrawal destination')}
    }
    if(c.plan)prepare(f,map,a,c)
    if(c.plan&&['Executing','Regroup','Halted'].includes(c.plan.state))continue
    if(c.primary==='Exercise'){
      if(f.hour%24===0)for(const d of people(f,a).filter(available)){
        if(d.strength>75)d.strength=Math.max(75,d.strength-.03)
        if(f.hour%720===0)d.xp=Math.min(4,d.xp+1)
      }
      continue
    }
    if(l){
      for(const b of f.war?.battles??[]){
        if(!b.elvenAttack||!roster(b.defense).some(i=>f.divisions[i].army===a))continue
        const pos=l.paint[b.province]??l.posture
        b.defense.posture=c.rear||pos==='Delay'||pos==='Screen'?'Delay':pos==='Hold'?'Hold':'Normal'
      }
      for(const d of people(f,a)){
        if(l.cells.includes(d.province)&&!d.move&&!d.battle&&(f.war?.works[d.province]??f.plans.works[d.province]??0)>0)
          d.entrench=Math.min(profile(d).entrenchCap+10,d.entrench+1)
      }
    }
    if(c.rear)continue
    if(f.hour%6===0||f.hour===c.since){
      const breach=l?.triggers.some(t=>t.kind==='Broken')&&l.cells.some(id=>!friendly(f,id))
      if(l?.kind==='Front'&&!breach)follow(f,map,l)
      distribute(f,map,a,c,l)
    }
    if(c.plan?.state==='Complete'&&c.plan.pocket&&f.hour%6===0){
      const p=c.plan
      for(const id of p.pocket!.filter(i=>!friendly(f,i))){
        const group=people(f,a).filter(d=>available(d)&&!d.move&&d.cohesion>65&&d.supply>=50&&
          adjacent(map,id).some(e=>e.id===d.province)&&pattern(d).role==='Line')
        if(group.length&&estimate(f,map,id,group).odds>=(p.tempo==='Relentless'?0:p.tempo==='Cautious'?1:.5))
          for(const d of group)dispatch(f,map,d,id,'Reduce pocket')
      }
    }
    if(l&&f.war&&(f.hour+a)%6===0&&(!c.plan||['Complete','Cancelled','Waiting'].includes(c.plan.state)))push(f,map,a,l)
  }
}
