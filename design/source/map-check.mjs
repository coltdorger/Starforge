import {chromium} from 'playwright'
import {NODE_LIST} from '../../src/data/map.ts'
import {profiles} from '../../src/data/cities.ts'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const shapes=JSON.parse(fs.readFileSync('../../public/earth/territories.geojson')).features
assert.deepEqual(shapes.map(f=>f.id).sort(),NODE_LIST.map(n=>n.id).sort())
for(const f of shapes){
 assert(f.geometry.coordinates.length>0)
 for(const poly of f.geometry.coordinates)for(const r of poly){
   assert.deepEqual(r.at(-1),r[0])
   for(let j=1;j<r.length;j++){
     const [x,y]=r[j]
     assert(Math.abs(x)<=180&&Math.abs(y)<=90)
     if(f.id==='eu_lon'&&y>64&&y<72)assert(Math.abs(x-r[j-1][0])<4,'False North Atlantic coastline')
   }
 }
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 page.setDefaultTimeout(10000)
 await page.goto(process.env.PLAY_URL||'http://localhost:5173/')
 await page.click('#unified')
 await page.click('#modal [data-a=close]')
 for(const n of NODE_LIST){
   await page.selectOption('#jump',n.id)
   await page.waitForFunction(name=>document.querySelector('#left h2')?.textContent===name,n.name)
   assert.equal(await page.locator('#left [data-a=district]').count(),profiles[n.id]?1:0)
   if(profiles[n.id]){
     await page.click('[data-a=district]')
     await page.locator('#preview').waitFor()
     await page.click('#modal [data-a=close]')
   }
 }
 await page.selectOption('#jump','eu_lon')
 await page.click('[data-a=tab][data-v=research]')
 await page.click('[data-v=industrial_surge]')
 await page.click('[data-v=mil_fighter]')
 await page.click('[data-a=buildings]')
 await page.click('[data-a=project][data-v=lab]')
 await page.click('[data-a=build][data-v=mechanized]')
 await page.click('[data-a=save]')
 await page.reload()
 await page.click('#continue')
 await page.click('[data-a=tab][data-v=research]')
 await page.getByText(/Research campus ·/).waitFor()
 await page.locator('#left [data-a=cancel]').waitFor()
 await page.locator('#right .bar').first().waitFor()
 await page.click('[data-a=cancel]')
 await page.locator('#left [data-a=cancel]').waitFor({state:'detached'})
 assert.deepEqual(errors,[])
 console.log(shapes.length,'territories,',Object.keys(profiles).length,'district previews, dual research, build, save, reload and refund passed')
}finally{await browser.close()}
