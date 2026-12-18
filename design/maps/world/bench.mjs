// Vite must be running on port 5173.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(process.env.BASE_URL||'http://localhost:5173/')
  await page.click('#provinceMap')
  await page.waitForSelector('#surface')
  console.log(browser.version())
  const check=async mode=>{
    await page.waitForTimeout(350)
    const result=await page.evaluate(async mode=>{
      const canvas=document.querySelector('#surface')
      const frame=()=>new Promise(requestAnimationFrame)
      const send=(type,x)=>canvas.dispatchEvent(new PointerEvent(type,{pointerId:1,clientX:x,clientY:395,bubbles:true}))
      const original=canvas.setPointerCapture
      canvas.setPointerCapture=()=>{}
      if(mode!=='Zoom')send('pointerdown',680)
      const times=[]
      for(let i=0;i<192;i++){
        if(mode==='Zoom')canvas.dispatchEvent(new WheelEvent('wheel',{clientX:680,clientY:395,deltaY:i%32<16?-120:120}))
        else send('pointermove',680+Math.round(mode==='Sustained'?-i*7:120*Math.sin(i/30)))
        times.push(await frame())
      }
      if(mode!=='Zoom')send('pointerup',680)
      canvas.setPointerCapture=original
      const samples=times.slice(12).map((t,i)=>t-times[i+11]).sort((a,b)=>a-b)
      return {fps:+(180000/(times[191]-times[11])).toFixed(1),p95:+samples[170].toFixed(1)}
    },mode)
    console.log(mode,result)
  }
  await check('World')
  await page.click('#plus');await page.click('#plus')
  await check('Theater')
  await page.selectOption('#jumpTo','eu_lon_01')
  await page.waitForTimeout(300)
  await page.keyboard.press('Escape')
  await page.mouse.move(683,395)
  await page.waitForTimeout(100)
  assert.match(await page.innerText('#readout'),/Thames/)
  await page.mouse.click(683,395)
  assert.equal(await page.getAttribute('#readout','data-lock'),'true')
  await page.keyboard.press('Escape')
  await page.mouse.down();await page.mouse.move(544,359,{steps:10});await page.mouse.up()
  await check('Close')
  await check('Sustained')
  await page.click('#home')
  await check('Zoom')
  await page.keyboard.press('t')
  assert.equal(await page.getAttribute('#atlasMode','aria-pressed'),'true')
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(250);await page.keyboard.up('ArrowRight')
  await page.click('header a')
  await page.click('#unified')
  await page.waitForFunction(()=>document.querySelector('#topbar')?.textContent.length>10)
  assert.deepEqual(errors,[])
  console.log('Hover, pin, pan, modes, title and Unified Earth OK')
}finally{await browser.close()}
