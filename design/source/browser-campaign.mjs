// Play from New game through the ending in an isolated profile. The public
// debug clock advances time. Every other game action is a UI interaction.
import {chromium} from 'playwright'
import {NODES,MEGA_CITIES,distKm} from '../../src/data/map.ts'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1366,height:768}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(7000)
const path=process.env.PLAY_URL||'http://localhost:4175/'
const seed=Number(process.env.SEED||7)
const ground=process.env.PLAN==='ground'
await page.clock.setFixedTime(new Date(829*2147483648+seed))
const act=async(a,v)=>page.evaluate(([action,value])=>{
 const b=document.querySelector('[data-a="'+action+'"]'+(value?'[data-v="'+value+'"]':'')+':not(:disabled)')
 if(!b)return false
 b.click()
 return true
},[a,v])
const select=async id=>{
 await page.selectOption('#jump',id)
 await page.waitForFunction(name=>document.querySelector('#left h2')?.textContent===name,NODES[id].name)
}
const settle=()=>page.evaluate(()=>new Promise(resolve=>{
 const start=performance.now()
 const f=()=>performance.now()-start>=145?resolve():requestAnimationFrame(f)
 requestAnimationFrame(f)
}))
let orders=0,builds=0,events=0,fights=0
try{
 await page.goto(path)
 await page.click('#unified')
 await page.click('#modal [data-a=close]')
 await act('tab','research')
 await settle()
 await act('research','industrial_surge')
 await act('research',ground?'mil_tank':'mil_fighter')
 await act('tab','doctrine')
 await settle()
 await act('adopt','world_summit')
 await act('tab','research')
 let lastReport=-1
 for(let round=0;round<400;round++){
  await settle()
  for(let i=0;i<8&&await page.locator('#modal.show:not(:has(.ending))').count();i++){
    if(await act('choose'))events++
    else await act('close')
    await settle()
  }
  const s=await page.evaluate(()=>{
   const {state:s}=window.starforge
   return {hour:s.hour,phase:s.phase,units:s.units.filter(u=>!u.move).map(({node,type,faction})=>({node,type,faction})),nodes:s.nodes,
    tech:s.techs,research:s.research,battles:s.battles,spires:s.spiresDestroyed,credits:s.resources.credits,materials:s.resources.materials,
    alerts:[...document.querySelectorAll('.contacts [data-a=focus]')].map(b=>b.dataset.v)}
  })
  if(s.battles.length){
    if(!fights){await select(s.battles[0]);await page.screenshot({path:'node_modules/campaign-battle.png'})}
    fights++
  }
  if(s.phase==='won'||s.phase==='lost'){
    await page.locator('.ending').waitFor()
    console.log(JSON.stringify({seed,hour:s.hour,ending:s.phase,spires:s.spires,events,orders,builds,fights,errors}))
    assert(orders&&builds&&events&&fights)
    assert.deepEqual(errors,[])
    await page.screenshot({path:'node_modules/campaign-result.png'})
    break
  }
  if(Math.floor(s.hour/168)!==lastReport){
    lastReport=Math.floor(s.hour/168)
    console.log('hour',s.hour,'engagements',fights,'Spires destroyed',s.spires)
  }
  for(const [tree,items] of [['technology',['industrial_surge','early_warning','research_network','orbital_tracking','grid_hardening']],['military',['mil_fighter','mil_helicopter','mil_tank','mil_artillery']]]){
    if(!s.research[tree])for(const id of items)if(!s.tech[id]&&await act('research',id))break
  }
  for(let j=0;j<6&&s.credits>40;j++){
    const city=MEGA_CITIES[(j+round)%6].id
    if(s.nodes[city].owner!=='human'||s.nodes[city].queue.length>0||s.units.length>160)continue
    await select(city)
    const types=ground?(s.tech.mil_tank?['tank','mechanized','infantry']:['mechanized','infantry']):s.tech.mil_helicopter?['stealth_fighter','helicopter','fighter','mechanized']:s.tech.mil_fighter?['fighter','mechanized']:['mechanized']
    for(let i=0;i<3;i++){
     const type=types[(round+i+j)%types.length]
     if(await act('build',type)||await act('build','infantry'))builds++
    }
  }
  for(const home of new Set(s.units.filter(u=>u.faction==='human').map(u=>u.node))){
    if(!s.alerts.length||s.alerts.includes(home))continue
    const dest=s.alerts.sort((a,b)=>distKm(home,a)-distKm(home,b))[0]
    if(s.hour<720&&distKm(home,dest)>4000)continue
    await select(home)
    const troops=s.units.filter(u=>u.node===home&&u.faction==='human')
    const flying=troops.filter(u=>['fighter','helicopter','stealth_fighter'].includes(u.type))
    if(!ground&&flying.length)for(const u of flying)await act('plus',u.type)
    else if(!await act('all'))continue
    await page.click('#world')
    await settle()
    await page.locator('.node-label[data-node="'+dest+'"]').dispatchEvent('contextmenu',{button:2})
    orders++
  }
  if(s.hour===480){
    await act('save')
    await page.reload()
    await page.click('#continue')
    await page.click('[data-a=tab][data-v=research]')
    assert.equal(await page.evaluate(()=>window.starforge.state.hour),480)
  }
  await page.evaluate(n=>window.starforge.tick(n),s.hour<672?48:12)
  if(round===399)throw Error('No ending')
 }
}finally{await browser.close()}
