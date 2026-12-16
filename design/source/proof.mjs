import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1366,height:768}})
p.on('console',m=>{if(m.text().includes('Starforge:'))console.log(m.text())})
const loaded=p.waitForEvent('console',{predicate:m=>m.text().includes('Starforge: loaded final models')})
await p.goto('http://localhost:5173/')
await p.waitForFunction(()=>document.querySelector('#modal button'))
await loaded
for(const id of ['tank','walker']) for(const top of ['hero','top','profile','front','low','rear']){
 const png=await p.evaluate(async({id,top})=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const {getModel}=await import('/src/render/models.ts')
  const model=getModel(id)
  if(!model.getObjectByName(id))throw Error('Fallback: '+id)
  const r=new T.WebGLRenderer({antialias:true,alpha:true})
  r.setSize(1440,1196)
  const scene=new T.Scene(),c=new T.OrthographicCamera(-1.12,1.12,.93,-.93,.01,20)
  const mid=new T.Box3().setFromObject(model).getCenter(new T.Vector3())
  c.position.set(...({hero:[4.9,3.3,4.8],top:[0,6,.00001],profile:[6,.32,0],front:[0,1.55,6],low:[4.9,1.55,5],rear:[-4,2.45,-5]})[top]).add(mid)
  c.lookAt(mid)
  scene.add(model,new T.HemisphereLight(0xf5faff,0x96afdb,1.65))
  for(const [x,y,z,intensity,color] of [[-3,5,2,2.5,0xfff4df],[1,2,-4,2.2,0xbfeaff],[4,1,3,.54,0xb6d1ff]]){
    const light=new T.DirectionalLight(color,intensity)
    light.position.set(x,y,z)
    scene.add(light)
  }
  r.render(scene,c)
  const out=r.domElement.toDataURL()
  r.dispose()
  return out.split(',')[1]
 },{id,top})
 fs.writeFileSync('node_modules/'+id+(top==='hero'?'':'-'+top)+'.png',Buffer.from(png,'base64'))
}
}finally{await browser.close()}
