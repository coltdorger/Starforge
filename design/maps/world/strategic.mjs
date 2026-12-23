// Strike and landing buttons, plus a save from the previous build, in an isolated browser profile.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1366,height:768}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(8000)
  const read=(v=6)=>p.evaluate(v=>JSON.parse(localStorage.getItem('starforge.ops.'+v+'.unified')),v)
  const url=(process.env.BASE_URL||'http://localhost:5173/')+'?map=provinces&command=unified'
  await p.goto(url);await p.waitForSelector('#national button')
  await p.click('#contact')
  // Give this private profile the stock and research a late war would have.
  await p.evaluate(()=>{
    const k='starforge.ops.6.unified',f=JSON.parse(localStorage.getItem(k))
    f.industry.stock.missiles=5000;f.nation.research.push('nuclear_release');f.nation.authorized=true
    localStorage.setItem(k,JSON.stringify(f))
  })
  await p.reload();await p.waitForSelector('#national button')
  const start=await read(),spire=start.war.spires[0]??start.hostile[0]
  await p.selectOption('#jumpTo',spire);await p.waitForTimeout(400)
  const labels=await p.$$eval('.readActions button',b=>b.map(x=>x.textContent))
  assert.ok(labels.includes('Cruise strike')&&labels.includes('Nuclear strike'),labels.join())
  await p.click('.readActions button:text-is("Cruise strike")')
  const cruise=await read()
  assert.ok(cruise.industry.stock.missiles<5000)
  await p.click('.readActions button:text-is("Nuclear strike")')
  const nuked=await read(),life=f=>f.divisions.filter(d=>d.owner==='Elven').reduce((n,d)=>n+d.strength,0)
  assert.ok(!nuked.nation.authorized)
  assert.ok(life(nuked)<life(cruise))
  assert.ok(nuked.campaign.morale>=cruise.campaign.morale)
  // Selected divisions get a landing button on a hostile coast, and a plain reason when they cannot embark.
  await p.evaluate(()=>{
    const k='starforge.ops.6.unified',f=JSON.parse(localStorage.getItem(k))
    f.hostile.push('eu_bri_03')
    for(const i of f.armies[0].divisions){f.divisions[i].province='eu_rom_01';delete f.divisions[i].move}
    localStorage.setItem(k,JSON.stringify(f))
  })
  await p.reload();await p.waitForSelector('#national button')
  await p.click('[data-army="0"]');await p.selectOption('#jumpTo','eu_bri_03');await p.waitForTimeout(400)
  await p.click('.readActions button:text-is("Land here")')
  assert.match(await p.innerText('#notice'),/Embarking for Nantes/)
  const sailing=(await read()).divisions.filter(d=>d.move?.landing==='sea').length
  assert.ok(sailing>0)
  await p.evaluate(()=>{
    const f=JSON.parse(localStorage.getItem('starforge.ops.6.unified'))
    delete f.nation;delete f.air;delete f.intel;f.campaign.version=5
    localStorage.clear();localStorage.setItem('starforge.ops.5.unified',JSON.stringify(f))
  })
  await p.reload();await p.waitForSelector('#national button')
  await p.click('#step')
  const moved=await read()
  assert.equal(moved.campaign.version,6);assert.ok(moved.nation&&moved.air)
  assert.equal(moved.divisions.length,nuked.divisions.length)
  assert.ok(await read(5))
  assert.deepEqual(errors,[])
  console.log('Cruise and nuclear strikes, landing order and previous save passed')
}finally{await browser.close()}
