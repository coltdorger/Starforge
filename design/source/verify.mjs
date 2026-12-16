import fs from 'node:fs'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import {chromium} from 'playwright'
import {badges} from './insignia.mjs'
import {DOCTRINE_LIST} from '../../src/data/doctrines.ts'
import {nodes,glyphs} from './symbols.mjs'
import {white,blue,green,gold,sub,yellow,violet,red,bg} from './ink.mjs'
function contrast(a,b){
 const luminance=s=>s.slice(1).match(/../g).map(h=>parseInt(h,16)/255)
  .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
  .reduce((sum,c,j)=>sum+c*[.2126,.7152,.0722][j],.05)
 return luminance(a)/luminance(b)
}
for(const color of [white,blue,sub,green,gold,yellow,violet,red]){
 assert(contrast(color,'#1d303e')>4.5,color)
}
assert(contrast(blue,bg)>4.5)
assert.deepEqual(Object.keys(badges).sort(),DOCTRINE_LIST.map(o=>o.id).sort())
assert.deepEqual([...new Set(nodes.map(n=>n.terrain))].sort(),Object.keys(glyphs).sort())
console.log(nodes.map(n=>n.id).join(' '), '• all 6 terrain classes')
import {UNIT_LIST,UNITS} from '../../src/data/units.ts'
const totals={}
assert.deepEqual(fs.readdirSync('../../public/models/final').filter(n=>n.endsWith('.glb')).sort(),UNIT_LIST.map(u=>u.id+'.glb').sort())
for(const {id} of UNIT_LIST){
 const file=fs.readFileSync('../../public/models/final/'+id+'.glb')
 const v=await validator.validateBytes(new Uint8Array(file))
 assert.equal(v.issues.numErrors+v.issues.numWarnings,0)
 const bytes=file.readUInt32LE(12)
 const doc=JSON.parse(file.subarray(20,20+bytes).toString())
 const prim=doc.meshes.flatMap(m=>m.primitives)
 const positions=prim.map(p=>doc.accessors[p.attributes.POSITION])
 const n=positions.reduce((sum,p)=>sum+p.count,0)/3
 totals[id]=n
 assert(n>0&&n<=(['ship','structure'].includes(UNITS[id].class)?8000:5000))
 const tall=UNITS[id].domain==='air'?.48:id==='skimmer'?.09:0
 const span=Math.max(...[0,2].map(k=>Math.max(...positions.map(p=>p.max[k]))-Math.min(...positions.map(p=>p.min[k]))))
 for(let axis=0;axis<3;axis++){
   const lo=Math.min(...positions.map(p=>p.min[axis])),hi=Math.max(...positions.map(p=>p.max[axis]))
   assert(Math.abs(axis===1?lo-span*tall:hi+lo)<.0001)
 }
 assert.equal(doc.images.length,1)
 assert.equal(doc.images[0].mimeType,'image/png')
 const start=bytes+28+doc.bufferViews[doc.images[0].bufferView].byteOffset
 assert.equal(file.readUInt32BE(start+16),1024)
 assert.equal(file.readUInt32BE(start+20),1024)
 assert(doc.materials.every(m=>m.pbrMetallicRoughness.baseColorTexture.index===0))
 console.log(id,n,'triangles, origin verified, one embedded 1024² map, zero validator warnings or errors')
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const tab=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 tab.on('pageerror',e=>errors.push(e.message))
 tab.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.url())})
 const loaded=tab.waitForEvent('console',{predicate:m=>m.text().includes('Starforge: loaded final models')})
 await tab.goto('http://localhost:5173/')
 const message=(await loaded).text()
 for(const id in totals)assert(message.split('for ')[1].split(', ').includes(id))
 console.log(message)
 await tab.goto('http://localhost:5173/design/review/')
 const sheets={roster:[2222,4658],guide:[1920,1350],command:[1920,1080],compact:[1366,768],doctrine:[1920,1080],map:[2112,1536]}
 for(const id of [...Object.keys(totals),...Object.keys(sheets)]){
   const link='[href="#'+id+'"]'
   if(id in totals)await tab.locator('#unit').selectOption(id)
   else await tab.locator('nav a'+link).click()
   await tab.locator('nav a[aria-current=page]'+link).waitFor()
   if(id in totals){
    await tab.getByText('3D / '+id+'.glb').waitFor()
    assert.equal(await tab.locator('#tris').innerText(),totals[id].toLocaleString('en-US'))
    for(const name of ['studio','side','top']){
      await tab.locator('button[data-angle='+name+']').click()
      assert.equal(await tab.locator('[data-angle='+name+']').getAttribute('aria-pressed'),'true')
    }
    await tab.locator('button[data-light=game]').click()
    await tab.locator('canvas').press('ArrowDown')
    await tab.locator('canvas').press('Home')
    await tab.locator('button[data-light=studio]').click()
   }else{
    const size=await tab.locator('#image').evaluate(async img=>{
      await img.decode()
      return [img.naturalWidth,img.naturalHeight]
    })
    assert.deepEqual(size,sheets[id])
    await tab.locator('#scale').click()
    await tab.locator('#scale').click()
    console.log(id,...size)
   }
   assert(await tab.evaluate(()=>document.body.scrollWidth<=innerWidth))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
