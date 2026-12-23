// Reproducible headless playthroughs via the same player actions and hourly simulation as the UI.
import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'
const server=await createServer({cacheDir:"node_modules/.campaign",server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'})
try{
const {orderStrike}=await server.ssrLoadModule('/tests/reference/strikes.ts')
const {createGame,tick,queueBuild,buildFort,orderMove,visibleLandings,startResearch,megaCount}=await server.ssrLoadModule('/tests/reference/engine.ts')
const {resolveEvent,adoptDoctrine}=await server.ssrLoadModule('/tests/reference/society.ts')
const {DOCTRINE_LIST}=await server.ssrLoadModule('/src/data/doctrines.ts')
const {NODES,MEGA_CITIES,distKm,LAND_NODES}=await server.ssrLoadModule('/src/data/map.ts')
const {UNITS}=await server.ssrLoadModule('/src/data/units.ts')
const {commission}=await server.ssrLoadModule('/tests/reference/city.ts')
const {negotiate,commandsUnit,blocs}=await server.ssrLoadModule('/tests/reference/presidency.ts')
const plans={
 president:['mil_orbital_battery',[]],
 isolation:['mil_orbital_battery',[]],
 passive:['',[]],
 cities:['mil_fighter mil_aa mil_tank',['mechanized','tank','fighter','mobile_radar','radar_station','supply_truck','awacs']],
 reserve:['mil_artillery',['infantry','artillery','infantry','armored_vehicle']],
 mechanized:['mil_tank',['mechanized','tank','supply_truck','mechanized']],
 air:['mil_fighter mil_helicopter',['fighter','stealth_fighter','helicopter','infantry']],
 combined:['mil_artillery mil_rocket_artillery mil_fighter',['mechanized','artillery','supply_truck','heavy_bomber','rocket_artillery','cruise_missile','awacs']],
 defense:['mil_aa mil_orbital_battery',['mechanized','mobile_radar','theater_defense','nuclear_missile','infantry']],
 rapid:['mil_special_forces mil_fighter',['airborne','special_forces','airlift','mechanized']],
 naval:['mil_naval mil_cruiser',['marines','submarine','carrier','fighter','destroyer','mechanized']],
 managed:['mil_fighter mil_artillery mil_tank mil_naval',[]],
 idle:['',[]]
}
function play(seed,plan){
 const [mil,cycle]=plans[plan]
 const presidential=['president','isolation','passive'].includes(plan)
 let s=createGame(seed,presidential?'president':'unified'),orders=0,low=0,loss=0,peak=0,events=0,minCities=6,round=0,spent=0
 if(!presidential && plan!=='managed' && plan!=='idle')s.policy='manual'
 const builds={},trace=[]
 for(;s.hour<24*280 && !['won','lost'].includes(s.phase);){
  if(plan==='president' && s.hour%24===0){
    for(const i of [3,1,2,4,5,6,7,8]){
      const b=blocs[i]
      if(negotiate(s,b.name,'aid'))negotiate(s,b.name,'talks')
    }
  }
  if(s.event && plan!=='idle' && plan!=='passive')for(const i of [0,1,2])if(!resolveEvent(s,i)){events++;break}
  if(s.hour%6===0 && plan!=='idle' && plan!=='passive'){
   if(plan==='cities'&&s.hour<480){
    const n=MEGA_CITIES[Math.floor(s.hour/72)%6]
    if(!s.nodes[n.id].facilities?.length&&!s.nodes[n.id].project)commission(s,n.id,s.hour<145?'lab':'factory')
   }
   for(const [tree,ids] of [['technology','industrial_surge early_warning grid_hardening research_network orbital_tracking'],['military',mil+' mil_artillery mil_fighter mil_aa mil_tank mil_special_forces']]){
    if(!s.research[tree])for(const id of ids.split(' '))if(!s.techs[id]&&!startResearch(s,id))break
   }
   if(!s.doctrine)for(const d of DOCTRINE_LIST)if(!adoptDoctrine(s,d.id))break
   for(let i=0;i<6 && !presidential && plan!=='managed';i++){
    const city=MEGA_CITIES[(round+i)%6].id
    if(s.nodes[city].queue.length)continue
    if(plan==='cities'&&s.hour<430&&s.resources.materials<170)continue
    if(s.nodes[city].fort===0 && !s.nodes[city].fortHours)buildFort(s,city)
    if(s.wavesSent && !s.units.some(u=>u.faction==='elven') && !s.landings.length)continue
    if(s.units.length>155 && s.hour<s.invasionHour)continue
    const choices=cycle.filter(t=>s.techs[UNITS[t].requires])
    if(plan==='naval'&&!NODES[city].coastal)choices.push('infantry')
    // Save for a flagship before distributing smaller contracts.
    if(plan==='naval' && s.techs.mil_cruiser && !builds.carrier){
      if(!queueBuild(s,city,'carrier'))builds.carrier=1
      continue
    }
    if(!choices.length)continue
    const type=choices[(Math.floor(round/4)+i)%choices.length]
    const caps={supply_truck:6,awacs:3,mobile_radar:4,airlift:4,carrier:3,submarine:6,theater_defense:8,nuclear_missile:2}
    const pick=(builds[type]||0)>=(caps[type]??Infinity)?(plan==='naval'?'marines':'mechanized'):type
    if(!queueBuild(s,city,pick))builds[pick]=(builds[pick]||0)+1
   }
   round++
   const foes=s.units.filter(u=>u.faction==='elven')
   const threats=[...new Set([...foes.map(u=>u.node),...visibleLandings(s).map(l=>l.node),...LAND_NODES.filter(n=>s.nodes[n.id].owner==='elven').map(n=>n.id)])]
   // If only occupied territory remains, procure airborne formations for isolated islands.
   if(!foes.length && threats.length && s.wavesSent && !s.landings.length){
     const airborne=s.units.filter(u=>u.type==='airborne').length
     const queued=LAND_NODES.some(n=>s.nodes[n.id].queue.some(q=>q.type==='airborne'))
     if(!airborne&&!queued){
       if(!s.techs.mil_special_forces)startResearch(s,'mil_special_forces')
       else if(!presidential&&plan!=='managed')for(const n of LAND_NODES)if(!queueBuild(s,n.id,'airborne'))break
     }
   }
   const here=Object.groupBy(s.units.filter(u=>commandsUnit(s,u)&&!u.move),u=>u.node)
   for(const [node,army] of Object.entries(here)){
    if(foes.some(u=>u.node===node)){
     for(const u of army)if(!process.env.NO_STRIKES && u.type.endsWith('_missile')&&!orderStrike(s,[u.id],node,u.type==='nuclear_missile'?'nuclear':s.units.find(t=>t.node===node&&t.type==='spire')?.id))spent++
     continue
    }
    if(!threats.length||threats.includes(node))continue
    const dist=id=>distKm(node,id)
    const sorted=[...threats].sort((a,b)=>dist(a)-dist(b))
    if(s.phase==='prep'&&dist(sorted[0])>4000)continue
    const groups=Object.groupBy(army,u=>u.type==='airborne'?'drop':UNITS[u.type].domain)
    for(const [kind,batch] of Object.entries(groups)){
     if(kind==='static')continue
     if(kind==='land'&&NODES[node].kind==='mega'&&dist(sorted[0])>3200)batch.splice(0,4)
     if(!batch.length)continue
     for(const dest of sorted)if(!orderMove(s,batch.map(u=>u.id),dest)){orders++;break}
    }
   }
  }
  const before=s.units.filter(u=>u.faction==='human').length
  const checkpoint=process.env.CHECKPOINT?JSON.stringify(s):''
  tick(s)
  if(checkpoint&&['won','lost'].includes(s.phase))writeFileSync('node_modules/'+plan+'-'+seed+'-final.json',checkpoint)
  if(s.hour===700)s=JSON.parse(JSON.stringify(s))
  peak=Math.max(peak,s.units.filter(u=>u.faction==='elven').length)
  loss+=Math.max(0,before-s.units.filter(u=>u.faction==='human').length)
  minCities=Math.min(minCities,megaCount(s,'human'))
  if(s.shortage)low++
  if(s.hour%168===0)trace.push([s.hour/24,s.units.length,s.spiresDestroyed,Math.round(s.morale)])
 }
 if(s.phase==='invasion')console.error('Unfinished',plan,seed,s.units.filter(u=>u.faction==='elven').map(u=>u.node),LAND_NODES.filter(n=>s.nodes[n.id].owner==='elven').map(n=>n.id))
 if(peak>(presidential?320:150))throw Error('Enemy cap exceeded')
 return {plan,seed,landing:s.presidency?.firstWave,partners:s.presidency?Object.values(s.presidency.support).filter(x=>x>=100).length:0,automated:s.autoCount??0,result:s.phase,hours:s.hour,waves:s.wavesSent,spires:s.spiresDestroyed,minCities,loss,low,peak,orders,spent,events,builds,trace}
}
for(const plan of process.argv.length>2?process.argv.slice(2):Object.keys(plans))
 for(const seed of (process.env.SEEDS||'7,29,71').split(',').map(Number))console.log(JSON.stringify(play(seed,plan)))
}finally{await server.close()}
