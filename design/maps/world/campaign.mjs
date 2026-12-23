// Play from a fresh deployment with only army-level orders, no state edits.
import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'})
try{
  const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
  const {loadMap,distance}=await load('ops/map')
  const {earthForces}=await load('data/ops/earthForces')
  const {begin,ended,campaignHour}=await load('ops/campaign')
  const {queueAttack,execute,command}=await load('ops/plans')
  const {queueBuild,recruit}=await load('ops/industry')
  const map=loadMap(JSON.parse(readFileSync('src/data/ops/provinces.json','utf8')))
  const f=begin(earthForces(map,'unified'),map,map.provinces.find(p=>p.name==='Geneva').id,'eu_par_04')
  for(let i=0;i<2;i++)queueBuild(f,map,f.campaign.capital,'Facility')
  if(process.argv.includes('--mobilize')){
    for(const a of f.armies)recruit(f,'infantry',a.id,18,true)
    recruit(f,'infantry',-1,66)
    f.campaign.pledge=true
  }
  const point=id=>map.byId[id].center
  let orders=0
  while(!ended(f)&&f.hour<730*24){
    campaignHour(f,map)
    if(f.hour%24||!f.war)continue
    if(f.hour%1200===0)console.log('Day',f.hour/24,'Spires',f.war.spires.length,'Orders',orders)
    if(process.argv.includes('--idle'))continue
    const busy=new Set()
    for(const a of f.armies){
      const plan=f.plans?.armies[a.id]?.plan
      if(plan?.state==='Executing'){
        if(process.argv.includes('--mobilize')&&f.hour-plan.started===24*14)recruit(f,'infantry',a.id,6)
        else busy.add(plan.objectives[0])
      }
    }
    const goals=process.argv.includes('--mobilize')?new Set(f.war.spires):new Set([...f.war.spires,...f.divisions.filter(d=>d.host!=null&&d.strength).map(d=>d.province)])
    for(const goal of goals){
      if(busy.has(goal)||!f.hostile.includes(goal))continue
      const candidates=f.armies.filter(a=>a.divisions.length&&command(f,a.id).plan?.state!=='Executing')
      const score=a=>Math.min(...a.divisions.map(i=>distance(point(f.divisions[i].province),point(goal))))+
        (command(f,a.id).plan?.state==='Halted'&&command(f,a.id).plan?.objectives[0]===goal?20000:0)
      const a=candidates.sort((x,y)=>score(x)-score(y))[0]
      if(!a)break
      const plan=queueAttack(f,a.id,[goal])
      plan.tempo='Relentless'
      if(process.argv.includes('--mobilize')){plan.halt=0;command(f,a.id).override=true;for(const q of f.industry.courses.filter(q=>q.army===-1).slice(0,6))q.army=a.id}
      execute(f,a.id);orders++
    }
  }
  const state=JSON.stringify(f)
  console.log({days:f.hour/24,stage:f.campaign.stage,orders,losses:f.war.losses,wrecks:f.campaign.wrecks,
    spires:f.war.spires,hosts:f.divisions.filter(d=>d.host!=null&&d.strength).length,
    bytes:Buffer.byteLength(state),hash:createHash('sha256').update(state).digest('hex')})
  if(!ended(f)){
    for(const a of f.armies){
      const plan=command(f,a.id).plan
      if(plan?.state==='Executing'){
        const goal=plan.objectives[0]
        console.log(a.id,map.byId[goal].name,plan.warning,a.divisions.slice(0,4).map(i=>{
          const d=f.divisions[i]
          return [d.province,d.supply,d.cohesion,d.reason]
        }))
      }
    }
    process.exitCode=1
  }
}finally{await server.close()}
