// Run from the root with Vite on port 5173.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 const base='http://localhost:5173/design/ui/redesign/'
 await p.goto(base)
 await p.waitForSelector('canvas[data-done]',{timeout:10000})
 const ids=await p.locator('a').evaluateAll(as=>as.map(a=>a.hash.slice(1)))
 for(const id of process.argv.length>2?process.argv.slice(2):ids){
   await p.goto(base+'#'+id)
   await p.waitForSelector('canvas[data-done="'+id+'"]',{timeout:4000})
   const [width,height]=await p.locator('canvas').evaluate(c=>[c.width,c.height])
   assert.deepEqual([width,height],id==='02-compact'?[1366,768]:[1920,1080])
   await p.setViewportSize({width,height})
   await p.addStyleTag({content:'nav{display:none}canvas{max-height:none}'})
   await p.screenshot({path:'design/ui/redesign/'+id+'.png'})
   console.log(id,width,height)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
