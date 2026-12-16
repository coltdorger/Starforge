// Orthographic game-loader proofs, kept separate from the playable build.
import {chromium} from 'playwright'
import {art,bg,blue,white,violet,sub,stroke} from './ink.mjs'
import {loadImage} from '@napi-rs/canvas'
import {UNITS} from '../../src/data/units.ts'
import fs from 'node:fs'
const selected=process.argv.slice(2),ids=selected.length?selected:Object.keys(UNITS)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const tab=await browser.newPage()
 const loaded=tab.waitForEvent('console',{predicate:m=>m.text().includes('Starforge: loaded final')})
 await tab.goto('http://localhost:5173/')
 console.log((await loaded).text())
 for(const id of ids){
   const result=await tab.evaluate(async id=>{
    const T=await import('/node_modules/three/build/three.module.js')
    const {getModel,loadFinalModels}=await import('/src/render/models.ts')
    if(!getModel(id).getObjectByName(id))await loadFinalModels()
    const object=getModel(id)
    if(!object.getObjectByName(id))throw Error('Placeholder '+id)
    const scene=new T.Scene(),r=new T.WebGLRenderer({antialias:true,alpha:true})
    scene.add(object,new T.HemisphereLight(0xffffff,0x485362,2.05))
    for(const [x,y,z,b,col] of [[-4,6,4,2.5,0xffeedb],[2,3,-4,2.2,0xc2ddff],[4,1,2,.63,0xebf4ff]]){
      const sun=new T.DirectionalLight(col,b)
      sun.position.set(x,y,z);scene.add(sun)
    }
    object.updateMatrixWorld()
    const out=[]
    for(const [w,h,dir] of [[960,670,['infantry','special_forces','warrior'].includes(id)?[.91,3.4,6.81]:[3.75,4.55,5.85]],[600,670,[0,6,.00001]]]){
     r.setSize(w,h)
     const c=new T.OrthographicCamera(-1,1,1,-1,.01,30)
     c.position.set(...dir);c.lookAt(0,0,0);c.updateMatrixWorld()
     const bounds=new T.Box3()
     object.traverse(o=>{
      if(!o.isMesh)return
      const mx=c.matrixWorldInverse.clone().multiply(o.matrixWorld)
      const attr=o.geometry.attributes.position,q=new T.Vector3()
      for(let k=0;k<attr.count;k++)bounds.expandByPoint(q.fromBufferAttribute(attr,k).applyMatrix4(mx))
     })
     const mid=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
     const s=Math.max(size.x/w,size.y/h)*.552
     Object.assign(c,{left:mid.x-w*s,right:mid.x+w*s,top:mid.y+h*s,bottom:mid.y-h*s})
     c.updateProjectionMatrix();r.render(scene,c)
     out.push(r.domElement.toDataURL().split(',')[1])
    }
    r.dispose();r.forceContextLoss()
    return out
   },id)
   for(let i=0;i<2;i++)fs.writeFileSync('node_modules/'+id+'-'+i+'.png',Buffer.from(result[i],'base64'))
 }
}finally{await browser.close()}
const columns=Math.min(3,ids.length),cw=730,ch=380
const a=art(columns*cw+32,Math.ceil(ids.length/columns)*ch+98),{c,rect,text,line}=a
rect(0,0,a.w,a.h,bg)
text('STARFORGE    /    CHAPTER 01',26,41,31,white,'H')
text('UNIT STUDIES     /     THREE-QUARTER + OVERHEAD',a.w-26,41,17,sub,'M','right')
for(const [i,id] of ids.entries()){
 const def=UNITS[id],x=22+i%columns*cw,y=83+Math.floor(i/columns)*ch
 const color=def.faction==='human'?blue:violet
 rect(x,y,cw-12,ch-12,'#172634',stroke)
 rect(x,y,5,49,color)
 text(def.name,x+19,y+24,25,white,'D')
 text(def.faction==='human'?'EARTH':'ELVEN',x+cw-31,y+24,16,color,'M','right')
 line([x,y+49,x+cw-12,y+49],stroke)
 rect(x+439,y+50,278,ch-63,'#0e1a25')
 for(let j=0;j<2;j++){
   const pic=await loadImage('node_modules/'+id+'-'+j+'.png')
   c.drawImage(pic,x+(j?443:3),y+55,pic.width*.455,pic.height*.455)
 }
}
a.save(selected.length?'node_modules/check.png':'../review/roster.png')
