// Run from the repo root with node tests/balance.mjs. One JSON line per campaign.
import {createServer} from 'vite'
const server=await createServer({logLevel:'error',cacheDir:'node_modules/.balance',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
const {createUnifiedGame,tick,visibleLandings,orderMove,queueBuild,startResearch,SAVE_VERSION}=await load('game/engine')
const {orderStrike}=await load('game/strikes')
const {resolveEvent,adoptDoctrine}=await load('game/society')
const {distKm,LAND_NODES}=await load('data/map')
const {UNITS}=await load('data/units')
const ministry=SAVE_VERSION>=5?await load('game/ministry'):null
function play(seed,profile){
 const s=createUnifiedGame(seed),prepared=!!process.env.PREPARED
 if(prepared)s.policy='manual'
 const active=profile!=='none',atomic=profile==='nuclear',cap=profile==='resistance'
 s.autoFortify=active
 const out={seed,profile,strikes:0,launches:0,blasts:0,impacts:0,suppressed:0,days:[],peak:0}
 const path=['world_summit','united_conference','joint_strike','combined_arms_academy','mobile_warfare','free_press_charter']
 if(cap)path.push('never_surrender')
 const research=[...(prepared?['industrial_surge','research_network','grid_hardening','early_warning','orbital_tracking','mil_tank']:[]),'mil_aa','mil_orbital_battery','mil_fighter','mil_artillery','mil_special_forces','fortifications_1','early_warning','orbital_tracking']
 while(s.hour<240*24&&!['won','lost'].includes(s.phase)){
  if(s.event)resolveEvent(s,0) && resolveEvent(s,1)
  while(s.press?.pending.length){
    const hide=profile==='suppress'
    ministry.report(s,hide)
    if(hide)out.suppressed++
  }
  if(s.hour%24===0){
   if(!s.doctrine)for(const id of path)if(!s.doctrines[id]&&!adoptDoctrine(s,id))break
   for(const id of research)if(!s.techs[id])startResearch(s,id)
   if(atomic&&s.hour>=24*100)queueBuild(s,'na_ny','nuclear_missile')
   if(prepared&&s.units.length<160){
    const cities=LAND_NODES.filter(n=>n.kind==='mega'&&s.nodes[n.id].owner==='human'&&!s.nodes[n.id].queue.length)
    const cycle=active?['tank','fighter','mechanized','artillery','airborne']:['tank','mechanized','artillery','airborne']
    for(const [i,n] of cities.entries())queueBuild(s,n.id,cycle[(s.hour/24+i)%cycle.length])
   }
   if(active&&ministry&&s.phase==='invasion'){
    s.press.funding=2
    for(const id of ['news','unity','recruit'])ministry.startCampaign(s,id)
   }
  }
  if((s.phase==='invasion'||prepared&&s.landings.length)&&s.hour%12===0){
   const enemy=s.units.filter(u=>u.faction==='elven')
   const goals=[...new Set([...enemy.map(u=>u.node),...(prepared?visibleLandings(s).map(l=>l.node):[]),...LAND_NODES.filter(n=>s.nodes[n.id].owner==='elven').map(n=>n.id)])]
   for(const [node,army] of Object.entries(Object.groupBy(s.units.filter(u=>u.faction==='human'&&!u.move&&!u.mission),u=>u.node))){
    const nearest=goals.slice().sort((a,b)=>distKm(node,a)-distKm(node,b))
    if(atomic)for(const u of army.filter(u=>['nuclear_missile','heavy_bomber'].includes(u.type))){
     const target=nearest.find(n=>enemy.some(e=>e.node===n&&e.type==='spire')&&!s.units.some(t=>t.mission?.target==='nuclear'&&t.move?.path[0]===n))
     if(target&&!orderStrike(s,[u.id],target,'nuclear'))out.launches++
    }
    if(nearest.includes(node))continue
    const ground=army.filter(u=>UNITS[u.type].domain==='land'&&(!prepared||u.type!=='airborne'))
    if(prepared){
     if(LAND_NODES.some(n=>n.id===node&&n.kind==='mega')&&nearest.length&&distKm(node,nearest[0])>3200)ground.splice(0,4)
     for(const u of army.filter(u=>u.type==='airborne'))for(const n of nearest)if(!orderMove(s,[u.id],n))break
    }
    if(ground.length)for(const n of nearest)if(!orderMove(s,ground.map(u=>u.id),n))break
    if(active&&s.phase==="invasion")for(const u of army.filter(u=>u.home&&!u.mission&&u.ordnance>=1&&u.fuel>.7*UNITS[u.type].flightRangeKm)){
     for(const n of nearest)if(!orderMove(s,[u.id],n))break
    }
   }
  }
  const last=s.log.at(-1)
  tick(s)
  if(s.hour%24===0)out.days.push(+s.morale.toFixed(2))
  if(s.log.at(-1)!==last)out.strikes+=s.log.filter(l=>l.hour===s.hour&&/general strike/i.test(l.msg)).length
  out.blasts+=s.effects.filter(e=>e.kind==='nuclear').length
  out.impacts+=s.effects.filter(e=>e.kind==='asteroid'||e.kind==='fragments').length
  if(s.morale>=99.99)out.peak++
 }
 return {...out,hours:s.hour,adopted:!!s.doctrines.never_surrender,result:s.phase,reason:s.endReason}
}
for(const seed of (process.env.SEEDS||'7,29,71').split(',').map(Number))
 for(const profile of (process.env.PROFILES||'none,air,suppress,nuclear,resistance').split(','))console.log(JSON.stringify(play(seed,profile)))
}finally{await server.close()}
