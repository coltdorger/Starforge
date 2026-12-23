import {assaultLanding,controls,order,type Army,type Forces} from './divisions'
import {afloat,level,sealift,voyage} from './airsea'
import {distance,type ProvinceMap} from './map'
import {adjacent,enemy,held} from './warState'
import {assign,book,command,execute,lineBy,note,queueAttack,type Line} from './plans'
import {readiness} from './staff'

export const automatic=(f:Forces,a:number)=>!controls(f,f.armies[a])||f.nation?.autonomy==='Full'
/** Divisions committed per Elven host, and the local edge wanted before attacking. */
const commitment=1.9,edge=1.25

/** Size each theater's force to its threat, cover the contact line, then strike the nearest Spire.
 *  Armies with explicit player orders are never touched. */
export function autonomyDay(f:Forces,map:ProvinceMap){
  const w=f.war
  if(!w||!f.nation)return
  const hostile=held(f),land=map.landmass!
  const km=(a:string,b:string)=>distance(map.byId[a].center,map.byId[b].center)
  const bands=w.bands.map(b=>{
    const hosts=f.divisions.filter(d=>d.band===b.id&&d.strength)
    return {id:b.id,hosts,at:hosts.length?hosts[hosts.length>>1].province:'',cells:[] as string[],force:0}
  }).filter(b=>b.hosts.length)
  // A Spire keeps raising hosts even when its garrison has marched away, so it always counts as a threat.
  for(const id of w.spires)if(!bands.some(b=>land[b.at]===land[id]&&km(b.at,id)<1200))
    bands.push({id:-1-map.provinces.findIndex(p=>p.id===id),hosts:[],at:id,cells:[],force:0})
  const contact=new Set<string>()
  for(const id of f.hostile)for(const e of adjacent(map,id))if(!hostile.has(e.id))contact.add(e.id)
  for(const id of contact){
    const near=bands.filter(b=>land[b.at]===land[id]).sort((x,y)=>km(x.at,id)-km(y.at,id))[0]
    near?.cells.push(id)
  }
  const free:Army[]=[]
  const covered=new Map<string,number>()
  for(const a of f.armies){
    if(!a.divisions.length)continue
    const c=command(f,a.id),l=lineBy(f,c.line)
    for(const id of l?.cells??[])covered.set(id,(covered.get(id)??0)+a.divisions.length/l!.cells.length)
    const auto=automatic(f,a.id)
    if(!auto||!['Idle','Reserve'].includes(c.primary)&&!c.auto){
      const b=l&&bands.find(b=>l.cells.some(id=>b.cells.includes(id)))
      if(b)b.force+=a.divisions.length
      if(c.auto&&!auto)c.auto=false
      continue
    }
    const b=bands.find(b=>b.id===c.band&&b.cells.length)
    if(b&&l?.cells.some(id=>contact.has(id))){b.force+=a.divisions.length;continue}
    if(c.auto){
      // The assigned threat is gone. Stand down where we are.
      c.primary='Idle';delete c.line;delete c.plan;delete c.band;c.slots={};c.auto=!controls(f,a)
    }
    free.push(a)
  }
  for(const b of bands.sort((x,y)=>y.hosts.length-x.hosts.length)){
    if(!b.cells.length)continue
    while(b.force<b.hosts.length*commitment+4){
      const pick=free.map(a=>{
        const home=f.divisions[a.divisions[a.divisions.length>>1]].province
        const same=land[home]===land[b.at],d=km(home,b.at)
        return {a,cost:d+(same?0:2500),ok:same?d<(controls(f,a)?9000:3500):controls(f,a)&&!f.occupation&&d<13000}
      }).filter(x=>x.ok).sort((x,y)=>x.cost-y.cost)[0]
      if(!pick)break
      const a=pick.a,c=command(f,a.id)
      free.splice(free.indexOf(a),1);b.force+=a.divisions.length
      const start=[...b.cells].sort((x,y)=>(covered.get(x)??0)-(covered.get(y)??0)||km(x,b.at)-km(y,b.at))[0]
      const cells=[start],limit=Math.max(3,Math.ceil(a.divisions.length/2.5))
      for(const id of cells)for(const e of adjacent(map,id))
        if(contact.has(e.id)&&!cells.includes(e.id)&&cells.length<limit)cells.push(e.id)
      // Contact cells are often split by peaks or lakes. Fill up with the nearest of the rest.
      if(cells.length<limit)cells.push(...b.cells.filter(id=>!cells.includes(id)&&km(id,start)<700).sort((x,y)=>km(x,start)-km(y,start)).slice(0,limit-cells.length))
      const data=book(f)
      data.lines=data.lines.filter(q=>q.id!==c.line)
      const line:Line={id:data.next++,army:a.id,kind:'Front',name:map.regions[map.byId[start].state].name.replace(/ Front$/,'')+' front',cells,edges:[],
        facing:1,posture:'Defend',paint:{},triggers:[],coastal:false}
      data.lines.push(line);assign(f,line);c.auto=true;c.band=b.id;c.reserve=15
      for(const id of cells)covered.set(id,(covered.get(id)??0)+a.divisions.length/cells.length)
    }
  }
  // An occupied landmass with no Earth force on it needs a landing. One army embarks at a time for each.
  const ashore=new Set(f.divisions.filter(d=>!enemy(d)&&d.strength).map(d=>land[d.province]))
  for(const mass of new Set([...w.spires,...bands.map(b=>b.at)].map(id=>land[id]))){
    if(ashore.has(mass)||!f.air)continue
    const aim=w.spires.find(s=>land[s]===mass)??bands.find(b=>land[b.at]===mass)!.at
    const hosts=new Map<string,number>()
    for(const d of f.divisions)if(enemy(d)&&d.strength)hosts.set(d.province,(hosts.get(d.province)??0)+1)
    const beach=f.hostile.filter(id=>land[id]===mass&&map.byId[id].coastal).sort((x,y)=>(hosts.get(x)??0)-(hosts.get(y)??0)||km(x,aim)-km(y,aim))[0]
    if(!beach)continue
    const port=map.provinces.filter(p=>!hostile.has(p.id)&&level(f,map,p.id,'Port')&&voyage(f,map,p.id,beach)).sort((x,y)=>km(x.id,beach)-km(y.id,beach))[0]
    if(!port)continue
    const force=[...free,...f.armies.filter(a=>command(f,a.id).landing===beach)]
      .filter(a=>a.divisions.length>=8).sort((x,y)=>Number(command(f,y.id).landing===beach)-Number(command(f,x.id).landing===beach)||
        km(f.divisions[x.divisions[0]].province,port.id)-km(f.divisions[y.divisions[0]].province,port.id))[0]
    if(!force)continue
    if(free.includes(force))free.splice(free.indexOf(force),1)
    const c=command(f,force.id),fit=force.divisions.map(i=>f.divisions[i]).filter(d=>d.strength>=50&&!d.battle&&!d.retreat)
    c.landing=beach
    const ready=fit.filter(d=>d.province===port.id&&!d.move&&d.cohesion>=70)
    if(ready.length>=Math.min(12,fit.length*.6)){
      const wave=controls(f,force)?ready.slice(0,Math.max(0,sealift(f)-afloat(f))):ready
      if(wave.length&&!assaultLanding(f,map,wave.map(d=>d.id),beach,'sea',true)){
        delete c.landing
        note(f,force.id,'Landing force sailed for '+map.byId[beach].name)
      }
    }else for(const d of fit)if(d.province!==port.id&&!d.move)order(f,map,[d.id],port.id,false,true)
  }
  const power=(alien:boolean,near:string,range:number)=>f.divisions.reduce((n,d)=>
    enemy(d)===alien&&d.strength&&!d.retreat&&km(d.province,near)<range?n+d.strength*d.cohesion/1e4:n,0)
  for(const a of f.armies){
    const c=command(f,a.id),l=lineBy(f,c.line)
    if(!c.auto||!l||c.band===undefined||!automatic(f,a.id)||c.plan&&['Executing','Regroup'].includes(c.plan.state))continue
    const from=l.cells.find(id=>contact.has(id))
    if(!from)continue
    const ours=power(false,from,900),theirs=power(true,from,900)
    l.posture=ours>theirs*.9?'Attack':'Defend'
    const r=readiness(f,map,a.id)
    const mine=bands.find(b=>b.id===c.band)
    const spots=w.spires.length?w.spires:mine?.hosts.map(d=>d.province)??[]
    const goal=spots.filter(id=>hostile.has(id)&&land[id]===land[from]).sort((x,y)=>km(x,from)-km(y,from))[0]
    if(!goal)continue
    if(!c.plan||c.plan.objectives[0]!==goal||['Complete','Cancelled','Halted'].includes(c.plan.state)){
      const prep=c.plan?.state==='Waiting'?c.plan.prep:0
      const p=queueAttack(f,a.id,[goal])
      p.tempo='Steady';p.halt=30;p.prep=prep
      note(f,a.id,'Staff preparing a counterattack on '+map.byId[goal].name)
    }
    if(c.plan!.prep>=.1&&r.cohesion>=65&&r.supply>=55&&power(false,goal,Math.max(1000,km(from,goal)+300))>power(true,goal,700)*edge)execute(f,a.id)
  }
}
