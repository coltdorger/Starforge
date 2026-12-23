// Exercise the actual controls and isolated operations autosave in a fresh browser.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const click=selector=>p.locator(selector).click()
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starforge.ops.5.unified')))
  const paris='[data-division="8"]'
  const locate=async()=>{
    await click('[data-army="0"]')
    await click(paris)
    await click('#locate')
    await p.waitForTimeout(250)
  }
  await p.goto(process.env.BASE_URL||'http://localhost:5173/')
  await click('#opsEarth')
  await locate()
  await p.mouse.click(814,322,{button:'right'})
  assert.match(await p.innerText('#notice'),/March to Dijon/)
  const march=(await read()).divisions[8].move
  assert.ok(march.due[0]>1)
  await click('#step')
  await p.reload()
  await locate()
  assert.equal((await read()).hour,1)
  assert.match(await p.innerText(paris),/March → Dijon/)
  await click('#rate');await click('#rate')
  await p.keyboard.press('Space')
  await p.waitForFunction(()=>document.querySelector('[data-division="8"]')?.textContent.includes('Dijon')&&!document.querySelector('[data-division="8"]').textContent.includes('March'))
  await p.keyboard.press('Space')
  assert.equal((await read()).divisions[8].province,'eu_rhine_04')
  p.once('dialog',d=>d.accept())
  await click('#restart')
  await locate()
  await click('#rail')
  await p.mouse.move(683,299);await p.mouse.down()
  await p.mouse.move(815,322,{steps:10});await p.mouse.up()
  assert.match(await p.innerText('#notice'),/Rail to Dijon/)
  const rail=(await read()).divisions[8].move
  assert.ok(rail.strategic&&rail.due.at(-1)<march.due.at(-1))
  for(let i=0;i<rail.due.at(-1);i++)await click('#step')
  const arrived=(await read()).divisions[8]
  assert.equal(arrived.province,'eu_rhine_04')
  assert.equal(arrived.cohesion,63)
  await click('#hold')
  assert.equal((await read()).divisions[8].pin,true)
  await click('#release')
  await p.locator('[data-division="9"]').click({modifiers:['Shift']})
  await click('#createArmy')
  assert.deepEqual((await read()).armies.at(-1).divisions,[8,9])
  await p.selectOption('#assign','0')
  assert.equal((await read()).divisions[8].army,0)
  await click('header a');await click('#opsUS')
  await click('[data-group="0"]');await click('[data-army="4"]')
  assert.match(await p.innerText('#orders'),/Allied/)
  assert.deepEqual(errors,[])
  console.log('Passed both modes, tactical arrival with reload, drag rail arrival, cohesion, hold, release, army creation, reassignment and allied restriction.')
}finally{await browser.close()}
