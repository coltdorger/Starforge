// Run with Vite serving the repository. Measure actual scheduled map paints.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://localhost:5173/design/maps/channel/')
 await p.waitForSelector('button[aria-pressed=true]')
 console.log(browser.version())
 for(const mode of ['World','Theater','Channel','London']){
   await p.getByRole('button',{name:mode}).click()
   const result=await p.evaluate(async()=>{
     const c=document.querySelector('canvas')
     const frame=()=>new Promise(requestAnimationFrame)
     function send(type,x){
       c.dispatchEvent(new PointerEvent(type,{pointerId:1,clientX:x,clientY:380,bubbles:true}))
     }
     // Use the browser's active mouse pointer.
     const original=c.setPointerCapture
     c.setPointerCapture=()=>{}
     send('pointerdown',680)
     const times=[]
     for(let i=0;i<192;i++){
       send('pointermove',680+Math.round(120*Math.sin(i/32)))
       times.push(await frame())
     }
     send('pointerup',680)
     c.setPointerCapture=original
     const dt=times.slice(12).map((t,i)=>t-times[i+11]).sort((a,b)=>a-b)
     return {fps:+(180000/(times[191]-times[11])).toFixed(1),p95:+dt[170].toFixed(1)}
   })
   console.log(mode,result)
 }
 await p.getByRole('button',{name:'London'}).click()
 await p.mouse.move(744,394)
 assert.match(await p.locator('#info').innerText(),/London/)
 await p.mouse.down()
 await p.mouse.move(692,350,{steps:10})
 await p.mouse.up()
 await p.mouse.wheel(0,-120)
 await p.waitForTimeout(100)
 assert.equal(await p.locator('button[aria-pressed=true]').count(),0)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
