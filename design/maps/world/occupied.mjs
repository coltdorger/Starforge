// Defeat, occupation, hidden orders, a rising and a reload in an isolated browser profile.
// The late war is written into this private profile, because reaching it by hand takes hours.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
async function play(mode,width,height){
  const p=await browser.newPage({viewport:{width,height}}),errors=[],key='starforge.ops.6.'+mode
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(8000)
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const edit=async fn=>{await p.evaluate(`(()=>{const k=${JSON.stringify(key)},f=JSON.parse(localStorage.getItem(k));(${fn})(f);localStorage.setItem(k,JSON.stringify(f))})()`);await p.reload();await p.waitForSelector('#national button')}
  const shot=async n=>{if(shots)await p.screenshot({path:`${shots}/${mode}-${n}.png`})}
  const tab=async n=>p.click(await p.isVisible('#economy')?`#economy .econNav [data-act="${n}"]`:`#national [data-act="${n}"]`),close=()=>p.click('#economy [data-act="close"]')
  await p.goto((process.env.BASE_URL||'http://localhost:5173/')+'?map=provinces&command='+mode);await p.waitForSelector('#national button')
  await p.click('#contact')
  await edit(f=>{f.campaign.stage='Defeat';f.campaign.fall='Army';f.campaign.brief='Earth command collapsed.'})
  await tab('Campaign');await shot('1-defeat')
  await p.click('#economy [data-act="occupy"]')
  let f=await read()
  assert.equal(f.campaign.stage,'Occupied');assert.equal(f.occupation.stage,'Survive')
  await shot('2-opening')
  await p.click('#economy [data-act="Resistance"] >> nth=0')
  const supplies=f.occupation.supplies
  await p.click('#economy [data-act="order:network"]')
  f=await read();assert.equal(f.occupation.tasks.length,1);assert.equal(f.occupation.supplies,supplies-4)
  await shot('3-resistance');await close()
  assert.deepEqual(await p.$$eval('#national button',b=>b.map(x=>x.textContent)),['Resistance','Campaign','Research','Dispatch','Settings'])
  assert.equal(await p.getAttribute('#cellsMode','aria-pressed'),'true')
  // Orders also work straight from the map.
  const cell=await p.evaluate(k=>{const o=JSON.parse(localStorage.getItem(k)).occupation;return Object.keys(o.cells).filter(s=>o.cells[s].net>20&&!o.tasks.some(t=>t.state===s))[0]},key)
  const place=await p.evaluate(s=>[...document.querySelectorAll('#jumpTo option')].map(o=>o.value).find(v=>v.startsWith(s+'_')),cell)
  await p.selectOption('#jumpTo',place);await p.waitForTimeout(400)
  await shot('4-map')
  await p.click('.readActions button:text-is("Build network")')
  assert.equal((await read()).occupation.tasks.length,2)
  // Raise three bordering states to the edge of a rising.
  const group=await p.evaluate(async()=>{
    const {loadMap}=await import('/src/ops/map.ts'),raw=(await import('/src/data/ops/provinces.json')).default,{neighbors}=await import('/src/ops/occupation.ts')
    const k=Object.keys(localStorage).find(k=>k.startsWith('starforge.ops.6')),f=JSON.parse(localStorage.getItem(k)),map=loadMap(raw)
    const s=Object.keys(f.occupation.cells).filter(s=>f.occupation.cells[s].net>20).sort((a,b)=>neighbors(map,b).length-neighbors(map,a).length)[0]
    const g=[s,...neighbors(map,s).slice(0,3)]
    f.occupation.stage='Organize'
    for(const x of g)Object.assign(f.occupation.cells[x],{net:80,ready:4,garrison:1,heat:0})
    f.occupation.sweeps=[{state:g[3],due:f.hour+96}]
    localStorage.setItem(k,JSON.stringify(f));return g
  })
  await p.reload();await p.waitForSelector('#national button')
  assert.match(await p.innerText('#meters'),/Sweep/)
  await tab('Resistance')
  for(const s of group.slice(0,3))await p.check(`[data-option="rise:${s}"]`)
  await shot('5-rising');await p.click('#economy [data-act="rise"]')
  f=await read();assert.deepEqual([...f.occupation.rising.states].sort(),group.slice(0,3).sort())
  await close()
  for(let i=0;i<130&&(await read()).occupation.stage!=='Rise';i++)await p.click('#step')
  f=await read();assert.equal(f.occupation.stage,'Rise')
  assert.ok(f.divisions.filter(d=>d.owner!=='Elven').length>=12)
  assert.ok((await p.$$eval('#national button',b=>b.map(x=>x.textContent))).includes('Recruit'))
  await p.click('#cellsMode')
  await p.selectOption('#jumpTo',f.divisions.find(d=>d.owner!=='Elven').province);await p.waitForTimeout(500);await shot('6-war')
  await p.keyboard.press('Escape')
  for(let i=0;i<26;i++)await p.click('#step')
  for(const t of ['Resistance','Recruit','Industry','Intel','Logistics','Campaign']){await tab(t);assert.ok((await p.innerText('#econContent')).length>60,t);if(t==='Resistance')await shot('7-front');await close()}
  const hour=(await read()).hour
  await p.reload();await p.waitForSelector('#national button');assert.equal((await read()).hour,hour)
  await edit(f=>{f.occupation.anchor=99.999;f.hour=Math.ceil(f.hour/24)*24-1})
  await p.click('#step');await p.waitForTimeout(200)
  assert.equal((await read()).campaign.stage,'Silence')
  await tab('Campaign');assert.match(await p.innerText('#econContent'),/Silence/);await shot('8-end')
  assert.deepEqual(errors,[]);await p.close()
  console.log(mode,width,height,'defeat, hidden orders, sweep alert, rising, war screens, reload and ending passed')
}
try{await Promise.all([play('unified',1366,768),play('president',2560,1440)])}finally{await browser.close()}
