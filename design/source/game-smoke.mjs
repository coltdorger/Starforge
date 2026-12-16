// Isolated browser context. No access to the player's browser storage.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(5000)
 const ready=page.waitForEvent('console',{predicate:m=>m.text().includes('loaded final models'),timeout:30000})
 await page.goto('http://localhost:5173/')
 await ready
 await page.click('#unified')
 await page.click('#modal [data-a=close]')
 const box=await page.locator('.node-label').filter({hasText:/^London$/}).boundingBox()
 await page.mouse.click(box.x+box.width/2,box.y+box.height/2-9)
 await page.locator('[data-a=category][data-v=Air]').click()
 await page.locator('#left [data-v=awacs]').press('Enter')
 await page.locator('#modal h1').filter({hasText:'AWACS'}).waitFor()
 await page.locator('#modal [data-a=close]').click()
 await page.locator('[data-a=category][data-v=Land]').click()
 await page.locator('[data-a=build][data-v=mechanized]').click()
 await page.locator('#left [data-a=cancel]').waitFor()
 assert.equal(await page.evaluate(()=>window.starforge.state.nodes.eu_lon.queue[0].type),'mechanized')
 await page.evaluate(async()=>{
   const {spawn}=await import('/src/game/engine.ts')
   const s=window.starforge.state
   s.phase='invasion'
   spawn(s,'spire','eu_lon')
   spawn(s,'cruise_missile','eu_lon')
   window.starforge.tick(0)
 })
 const order=page.locator('[data-a=strike][data-v=cruise_missile]')
 page.once('dialog',d=>d.dismiss())
 await order.click()
 assert.equal(await order.count(),1)
 page.once('dialog',d=>d.accept())
 await order.click()
 await order.waitFor({state:'detached'})
 assert.equal(await page.evaluate(()=>window.starforge.state.units.find(u=>u.type==='spire').hp),620)
 assert.deepEqual(errors,[])
 console.log('London: filters, keyboard preview, build queue, cancel and confirm strike passed')
}finally{await browser.close()}
