// Run CHECKPOINT=1 SEEDS=7 node tests/campaign.mjs combined idle at the project root first.
import fs from 'node:fs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const [plan,ending] of [['combined','won'],['idle','lost']]){
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(10000)
  const state=fs.readFileSync('../../node_modules/'+plan+'-7-final.json','utf8')
  await page.addInitScript(save=>localStorage.setItem('starforge.save.v1',save),state)
  await page.goto(process.env.PLAY_URL||'http://localhost:5173/')
  await page.click('#continue')
  await page.click('[data-a=speed][data-v="10"]')
  await page.locator('.ending').waitFor()
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('starforge.save.v1')).phase),ending)
  await page.screenshot({path:'node_modules/'+ending+'.png'})
  await page.click('.actions [data-a=paper]')
  await page.locator('.paper').waitFor()
  await page.screenshot({path:'node_modules/'+ending+'-paper.png'})
  await page.click('#modal [data-a=close]')
  await page.locator('#modal').waitFor({state:'hidden'})
  assert.deepEqual(errors,[])
  console.log(ending,'save, ending, newspaper, review passed')
  await page.close()
 }
} finally {await browser.close()}
