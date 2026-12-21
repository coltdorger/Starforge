// Isolated Playwright profiles. Run with Vite serving the repository.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(const mode of ['unified','president']){
    const p=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(12000)
    const read=()=>p.evaluate(mode=>JSON.parse(localStorage.getItem('starforge.ops.3.'+mode)),mode)
    await p.goto(process.env.BASE_URL||'http://localhost:5173/')
    await p.click(mode==='unified'?'#opsEarth':'#opsUS')
    await p.click('#contact')
    await p.waitForTimeout(400)
    const expected=mode==='unified'?'Somme':'Passaic'
    assert.match(await p.innerText('#battlePanel'),new RegExp(expected))
    await p.click('#battleClose')
    await p.mouse.click(683,329)
    assert.ok(await p.isVisible('#battlePanel'))
    await p.selectOption('#posture','Hold')
    await p.click('#step')
    assert.equal((await read()).war.battles[0].defense.posture,'Hold')
    await p.click('#supplyMode')
    assert.ok(await p.isVisible('#supplyKey'))
    await p.click('#battleClose')
    await p.mouse.move(683,329)
    await p.waitForFunction(()=>document.querySelector('#readout').textContent.includes('Demand'))
    await p.reload()
    await p.click('#contact')
    await p.click('#forecast')
    const prediction=await p.innerText('#prediction')
    const [,outcome,elapsed,losses]=prediction.match(/(Attack|Defense) wins in (\d+) h · ([\d,]+)/)
    const initial=await read()
    await p.click('#rate');await p.click('#rate');await p.click('#pause')
    await p.waitForFunction(()=>document.querySelector('#battlePanel').innerText.includes('after '))
    const end=await read()
    assert.equal(end.hour-initial.hour,Number(elapsed))
    assert.equal(end.war.history[0].outcome,outcome)
    assert.equal(end.war.losses-initial.war.losses,Number(losses.replaceAll(',','')))
    assert.deepEqual(errors,[])
    console.log(mode,expected,prediction,'verified at hour',end.hour)
    await p.close()
  }
}finally{await browser.close()}
