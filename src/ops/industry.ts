import {equipment,templates,type Gear,type Template,type Design} from '../data/ops/formations'
import {controls,stats,profile,pattern,type Forces,type Division} from './divisions'
import {distance,type ProvinceMap} from './map'
import {adjacent} from './warState'
import {book} from './plans'

export type Family=keyof Gear
export const families=Object.keys(equipment) as Family[]
export const projects=['Civil','Arsenal','Shipyard','Refinery','Infrastructure','Rail','Depot','Port','Airfield','Fieldworks','Anti-air','Radar','Facility'] as const
export type Project=typeof projects[number]
export type Line={item:Family,gen:number,count:number,manual:boolean,eff:number,carry:number,out:number,short:string}
export type Site={slots:number,Civil:number,Arsenal:number,Shipyard:number,Refinery:number,Infrastructure:number,materials:number,rare:number,energy:number}
type Course={design:string,army:number,days:number,men:number,gear:Gear,modern:Gear}
type Order={design:string,army:number,target:number}
export type Industry={
  sites:Record<string,Site>,build:{id:string,kind:Project,work:number}[],assets:Record<string,Partial<Record<Project,number>>>,
  lines:Line[],stock:Gear,modern:Gear,loss:Gear,issued:Gear,output:Gear,
  designs:Record<string,{base:Design,t:Template}>,courses:Course[],standing:Order[],
  policy:'Off'|'Balanced'|'Quantity'|'Quality',imports:number,men:number,xp:number,fuel:number,
  reinforcement:number,garrisons:number,upgrades:number,autoFort:boolean,notes:string[],previousLoss:number
}
export const used=(s:Site)=>s.Arsenal+s.Civil+s.Refinery+s.Shipyard
export const factory=(k:Project)=>k==='Civil'||k==='Arsenal'||k==='Shipyard'||k==='Refinery'
export const level=(f:Forces,id:string,k:Project)=>f.industry?.assets[id]?.[k]??0
export const line=(item:Family,gen=0):Line=>({item,gen,count:0,manual:false,eff:.2,carry:0,out:0,short:''})
export function switchLine(l:Line,item:Family,gen:number){
  if(item===l.item&&gen===l.gen)return l.eff
  if(!equipment[item].generations[gen]||gen>1)throw Error('Generation unavailable')
  const eff=Math.max(.2,l.eff*(item===l.item?.75:.25))
  Object.assign(l,{item,gen,eff,carry:0,out:0,short:''})
  return eff
}
export function initialize(f:Forces,map:ProvinceMap,states:string[]){
  const sites:Industry['sites']={},designs:Industry['designs']={}
  for(const base of Object.keys(templates) as Design[])designs[base]={base,t:structuredClone(templates[base])}
  for(const id of new Set(states)){
    const ps=map.regions[id].provinces.map(i=>map.byId[i])
    const big=ps.some(p=>p.objective>=50),weight=big?4:1
    sites[id]={slots:weight*12+6,Civil:weight*2,Arsenal:weight*4,Shipyard:+ps.some(p=>p.port>0),
      Refinery:+big,Infrastructure:1,materials:200*weight,rare:12+ps.filter(p=>p.terrain==='mountains').length*12,energy:weight*14}
  }
  const scale=f.mode==='unified'?4:1
  const e:Industry={sites,designs,lines:families.map(k=>line(k)),stock:{},modern:{},build:[],assets:{},loss:{},issued:{},output:{},
    policy:'Balanced',imports:0,men:450000*scale,xp:100,fuel:9000,courses:[],standing:[],notes:[],previousLoss:0,
    reinforcement:80,upgrades:40,garrisons:30,autoFort:true}
  for(const k of families)e.stock[k]=Math.floor(scale*22000/equipment[k].cost)
  f.industry=e
  allocate(f)
  return e
}
export function capacity(f:Forces){
  const e=f.industry!,total={Civil:0,Arsenal:0,Shipyard:0,Refinery:0,materials:0,rare:0,energy:0}
  for(const [id,s] of Object.entries(e.sites)){
    if(f.war?.occupied.includes(id))continue
    for(const k of Object.keys(total) as (keyof typeof total)[])total[k]+=s[k]
  }
  total.Civil=Math.floor(total.Civil*.75)
  const trade=Math.min(e.imports,total.Civil)
  total.Civil-=trade;total.materials+=trade*100;total.rare+=trade*20+(f.campaign?.wrecks.length??0)*100
  return total
}
function add(g:Gear,k:Family,n:number){g[k]=(g[k]??0)+n}
function tell(e:Industry,s:string){e.notes.unshift(s);e.notes.length=Math.min(20,e.notes.length)}
export function demand(f:Forces){
  const e=f.industry!,field:Gear={},train:Gear={}
  for(const d of f.divisions)if(d.strength&&controls(f,d)){
    const goal=stats(e.designs[d.design??d.template].t)
    for(const k of families)add(field,k,Math.max(0,Math.ceil((goal.gear[k]??0)-(profile(d).gear[k]??0)*d.strength/100)))
  }
  for(const q of e.courses){
    const need=stats(e.designs[q.design].t).gear
    for(const k of families)add(train,k,Math.max(0,(need[k]??0)-(q.gear[k]??0)))
  }
  return {field,train}
}
export function allocate(f:Forces){
  const e=f.industry!,cap=capacity(f),need=demand(f)
  for(const ship of [true,false]){
    const lines=e.lines.filter(l=>(l.item==='ships')===ship)
    let left=ship?cap.Shipyard:cap.Arsenal
    for(const l of lines)if(l.manual||e.policy==='Off'){l.count=Math.min(left,l.count);left-=l.count}
    if(e.policy==='Off')continue
    const managed=lines.filter(l=>!l.manual)
    const weights=managed.map(l=>{
      const k=l.item,cost=equipment[k].cost
      const basic=['rifles','weapons','trucks','guns'].includes(k)
      const bias=e.policy==='Quantity'&&basic||e.policy==='Quality'&&!basic?3:1
      const gap=(need.field[k]??0)+(need.train[k]??0)-(e.stock[k]??0)
      return bias*(1+Math.max(0,gap*cost/2000))
    })
    const sum=weights.reduce((x,y)=>x+y,0)
    for(const [i,l] of managed.entries())l.count=Math.floor(left*weights[i]/sum)
    left-=managed.reduce((n,l)=>n+l.count,0)
    for(const l of managed)if(left-->0)l.count++
  }
}
export function produce(f:Forces){
  const e=f.industry!,pool=capacity(f)
  allocate(f);e.output={}
  for(const l of e.lines){
    l.short='';l.out=0
    if(!l.count)continue
    const item=equipment[l.item],work=120*l.count*l.eff
    const materials=work*item.materials/item.cost,rare=work*(l.gen||item.cost>=75?.08:0)
    const m=pool.materials/materials,r=rare?pool.rare/rare:1
    const ratio=Math.max(0,Math.min(1,m,r))
    if(ratio<1)l.short=m<r?'Materials':'Rare materials'
    pool.materials-=ratio*materials;pool.rare-=ratio*rare
    l.carry+=ratio*work/(item.cost*(l.gen?1.25:1))
    l.out=Math.floor(l.carry);l.carry-=l.out
    l.eff=Math.min(1,l.eff+.02*ratio)
    add(e.stock,l.item,l.out);add(e.output,l.item,l.out)
    if(l.gen)add(e.modern,l.item,l.out)
  }
  const fuel=Math.min(pool.energy,pool.Refinery*35)
  e.fuel=Math.min(50000,(f.war?.fuel??e.fuel)+fuel)
  if(f.war)f.war.fuel=e.fuel
}
export function editCost(old:Template,next:Template){
  const a=old.line.flat(),b=next.line.flat()
  let cost=next.support.filter(k=>!old.support.includes(k)).length*10
  for(const k of new Set(b))cost+=Math.max(0,b.filter(v=>v===k).length-a.filter(v=>v===k).length)*5+(a.includes(k)?0:20)
  return cost
}
export function saveDesign(e:Industry,id:string,t:Template,copy=false){
  const old=e.designs[id]
  stats(t)
  if(!t.name.trim())throw Error('Give the template a name')
  const cost=editCost(old.t,t)
  if(cost>e.xp)throw Error('Insufficient army experience')
  e.xp-=cost
  const key=copy?'design'+Object.keys(e.designs).length:id
  e.designs[key]={base:old.base,t:structuredClone(t)}
  return key
}
export function recruit(f:Forces,design:string,army:number,count:number,standing=false){
  const e=f.industry!
  if(!e.designs[design]||army!==-1&&(!f.armies[army]||!controls(f,f.armies[army]))||
     !Number.isInteger(count)||count<1||count>100)throw Error('Invalid recruitment order')
  if(standing){
    if(army<0)throw Error('Choose an army to maintain')
    e.standing=e.standing.filter(q=>q.army!==army||q.design!==design)
    e.standing.push({army,design,target:count})
  }else for(let i=0;i<count;i++)e.courses.push({design,army,days:0,gear:{},men:0,modern:{}})
}
function available(e:Industry,k:Family,t:Template){
  const stock=e.stock[k]??0,modern=e.modern[k]??0
  return t.allowed[k]?.length===1?t.allowed[k]![0]?modern:stock-modern:stock
}
function take(e:Industry,k:Family,n:number,t:Template){
  const modern=e.modern[k]??0
  const use=t.allowed[k]?.[0]===0&&t.allowed[k].length===1?0:t.priority==='Reserve'&&!t.allowed[k]?
    Math.max(0,n-((e.stock[k]??0)-modern)):Math.min(n,modern)
  add(e.stock,k,-n);add(e.modern,k,-use);add(e.issued,k,n)
  return use
}
export function cancelCourse(e:Industry,i:number){
  const [q]=e.courses.splice(i,1)
  e.men+=q.men
  for(const k of families){add(e.stock,k,q.gear[k]??0);add(e.modern,k,q.modern[k]??0)}
}
export function completion(e:Industry,q:Course){
  const s=stats(e.designs[q.design].t)
  return Math.min(q.men/s.men,...families.filter(k=>s.gear[k]).map(k=>(q.gear[k]??0)/s.gear[k]!),1)
}
export function deploy(f:Forces,map:ProvinceMap,q:Course){
  const e=f.industry!,{t,base}=e.designs[q.design],sheet=stats(t),ratio=completion(e,q)
  const army=f.armies[q.army]
  if(!army||!controls(f,army)||ratio<.5||q.men<sheet.men||q.days<1||!e.courses.includes(q))return false
  const safe=(id:string)=>!f.hostile.includes(id)&&(!f.war||f.war.supply[id]>0)&&!f.war?.battles.some(b=>b.province===id)
  // Recruit locally at a friendly hub on the objective's landmass. Field divisions
  // still have to march and cannot cross oceans through this deployment rule.
  const cmd=f.plans?.armies[q.army]
  const objective=cmd?.plan?.state==='Executing'?cmd.plan.objectives[0]:cmd?.rally
  const connected=new Set<string>()
  if(objective){
    connected.add(objective)
    for(const id of connected)for(const n of adjacent(map,id)){
      if(!f.hostile.includes(n.id))connected.add(n.id)
    }
  }
  const hub=[...connected].filter(id=>{
    const p=map.byId[id]
    return e.sites[p.state]&&!f.war?.occupied.includes(p.state)&&safe(id)&&(p.port||p.depot||level(f,id,'Depot')||level(f,id,'Port'))
  }).sort((a,b)=>distance(map.byId[a].center,map.byId[objective!].center)-distance(map.byId[b].center,map.byId[objective!].center))[0]
  const province=hub??army.divisions.map(i=>f.divisions[i].province).find(safe)??
    map.provinces.find(p=>e.sites[p.state]&&p.depot&&safe(p.id))?.id
  if(!province)return false
  const id=f.divisions.length
  const modern=families.reduce((n,k)=>n+(q.modern[k]??0)*equipment[k].cost,0)
  f.divisions.push({id,owner:army.owner,army:q.army,template:base,design:q.design,province,fit:{definition:t,sheet},
    name:(id+1)+' · '+t.name,strength:100*ratio,cohesion:80,xp:q.days>=sheet.trainingDays?1:0,
    pin:false,supply:100,entrench:0,upgrade:Math.min(1,modern/sheet.cost)})
  army.divisions.push(id);e.courses.splice(e.courses.indexOf(q),1)
  tell(e,t.name+' joined '+army.name+' in '+map.byId[province].name)
  return true
}
function train(f:Forces,map:ProvinceMap){
  const e=f.industry!
  for(const o of e.standing){
    const count=f.armies[o.army].divisions.filter(i=>(f.divisions[i].design??f.divisions[i].template)===o.design).length+
      e.courses.filter(q=>q.army===o.army&&q.design===o.design).length
    if(count<o.target)recruit(f,o.design,o.army,o.target-count)
  }
  for(const q of [...e.courses]){
    const t=e.designs[q.design].t,s=stats(t)
    if(q.men+e.men<s.men)continue
    e.men-=s.men-q.men;q.men=s.men
    for(const k of families){
      const n=Math.min(available(e,k,t),(s.gear[k]??0)-(q.gear[k]??0))
      if(n>0){add(q.gear,k,n);add(q.modern,k,take(e,k,n,t))}
      if(n<0){
        const modern=Math.min(-n,q.modern[k]??0)
        add(e.stock,k,-n);add(e.modern,k,modern);add(q.modern,k,-modern);add(q.gear,k,n)
      }
    }
    if(completion(e,q)>=.5)q.days=Math.min(s.trainingDays,q.days+1)
    if(q.days>=s.trainingDays&&completion(e,q)>=1)deploy(f,map,q)
  }
}

export function reinforce(f:Forces){
  const e=f.industry!,design=(d:Division)=>e.designs[d.design??d.template].t
  const priority=(d:Division)=>({Reserve:0,Normal:4,Elite:8}[design(d).priority])+
    (f.plans?.armies[d.army]?.plan?.axes.some(x=>x.ids.includes(d.id))?2:0)+(f.plans?.armies[d.army]?.line?1:0)
  const converted=new Set<string>()
  for(const d of f.divisions.filter(d=>controls(f,d)&&d.strength&&d.supply>=50&&!d.retreat&&!d.battle).sort((a,b)=>priority(b)-priority(a))){
    const key=d.design??d.template,t=design(d),s=profile(d)
    const rate=(t.role==='Garrison'?e.garrisons:e.reinforcement)*.05
    const missing=Math.min(100-d.strength,rate*d.supply/100)
    if(missing>0){
      const n=Math.min(missing,e.men*100/s.men,...families.filter(k=>s.gear[k]).map(k=>available(e,k,t)*100/s.gear[k]!))
      if(n>0){
        for(const k of families)if(s.gear[k])take(e,k,Math.ceil(s.gear[k]!*n/100-1e-8),t)
        e.men-=Math.ceil(n*s.men/100-1e-8)
        if(d.strength<50&&d.xp>0&&!pattern(d).support.includes('hospital')&&!d.diluted){d.xp--;d.diluted=true}
        d.strength=Math.min(100,d.strength+n)
        if(d.strength===100)delete d.diluted
      }
    }
    if(!e.upgrades||d.strength<99.99||d.move)continue
    if(!converted.has(key)&&JSON.stringify(t)!==JSON.stringify(pattern(d))){
      const next=stats(t)
      if(e.men>=next.men-s.men&&families.every(k=>available(e,k,t)>=(next.gear[k]??0)-(s.gear[k]??0))){
        for(const k of families){
          const delta=(next.gear[k]??0)-(s.gear[k]??0)
          if(delta>0)take(e,k,delta,t)
          if(delta<0)add(e.stock,k,-delta)
        }
        e.men-=next.men-s.men;d.fit={definition:t,sheet:next};d.name=(d.id+1)+' · '+t.name
        converted.add(key);tell(e,d.name+' refitted');continue
      }
    }
    if((d.upgrade??0)>=1)continue
    const k=families.find(k=>s.gear[k]&&e.modern[k]&&(!t.allowed[k]||t.allowed[k]!.includes(1)))
    if(k){
      const n=Math.min(e.modern[k]!,Math.ceil(s.gear[k]!*e.upgrades/500))
      add(e.modern,k,-n)
      d.upgrade=Math.min(1,(d.upgrade??0)+n*equipment[k].cost/s.cost)
    }
  }
}
export const buildCost=(kind:Project)=>factory(kind)?1800:kind==='Fieldworks'?120:600
export function queueBuild(f:Forces,map:ProvinceMap,id:string,kind:Project){
  const e=f.industry!,p=map.byId[id],site=e.sites[p.state]
  if(!site||f.hostile.includes(id)||f.war?.occupied.includes(p.state))throw Error('Choose a controlled province')
  if(kind==='Port'&&!p.coastal||kind==='Shipyard'&&!map.regions[p.state].provinces.some(i=>map.byId[i].coastal))throw Error('Coastal site required')
  if(factory(kind)&&used(site)+e.build.filter(b=>factory(b.kind)&&map.byId[b.id].state===p.state).length>=site.slots)throw Error('No factory slots')
  const existing=kind==='Infrastructure'?site.Infrastructure:kind==='Fieldworks'?(f.war?.works??book(f).works)[id]??0:level(f,id,kind)
  if(!factory(kind)&&existing+e.build.filter(b=>b.id===id&&b.kind===kind).length>=5)throw Error('Maximum level')
  e.build.push({id,kind,work:0})
}
function build(f:Forces,map:ProvinceMap){
  const e=f.industry!,works=f.war?.works??book(f).works
  if(e.autoFort&&e.build.length<4){
    const id=f.plans?.lines.filter(l=>l.kind==='Line').flatMap(l=>l.cells).find(id=>
      e.sites[map.byId[id].state]&&!f.hostile.includes(id)&&!f.war?.occupied.includes(map.byId[id].state)&&
      (works[id]??0)<5&&!e.build.some(b=>b.id===id))
    if(id)queueBuild(f,map,id,'Fieldworks')
  }
  let work=capacity(f).Civil
  for(const b of [...e.build]){
    const state=map.byId[b.id].state
    if(f.hostile.includes(b.id)||f.war?.occupied.includes(state))continue
    const n=Math.min(work,buildCost(b.kind)-b.work,60)
    b.work+=n;work-=n
    if(b.work<buildCost(b.kind))continue
    const site=e.sites[state]
    if(factory(b.kind)||b.kind==='Infrastructure')site[b.kind]++
    else if(b.kind==='Fieldworks')works[b.id]=Math.min(5,(works[b.id]??0)+1)
    else (e.assets[b.id]??={})[b.kind]=level(f,b.id,b.kind)+1
    e.build.splice(e.build.indexOf(b),1)
    tell(e,b.kind+' completed · '+map.byId[b.id].name)
  }
}
export function industryDay(f:Forces,map:ProvinceMap){
  const e=f.industry!
  e.issued={}
  // Recruitment is independent of civil factories diverted to trade.
  e.men+=Object.entries(e.sites).reduce((n,[id,s])=>n+(f.war?.occupied.includes(id)?0:s.slots),0)
  e.xp+=Object.values(f.plans?.armies??{}).filter(c=>c.primary==='Exercise').length*.25
  e.xp+=Math.min(5,((f.war?.losses??0)-e.previousLoss)/500)
  e.previousLoss=f.war?.losses??0
  produce(f);build(f,map);reinforce(f);train(f,map)
}
