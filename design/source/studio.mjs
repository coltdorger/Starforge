// Lighting proof only. Load exactly the objects supplied by the running game.
// No mesh, color, camera or lighting changes are made to the game.
import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const tab=await browser.newPage()
 const loaded=tab.waitForEvent('console',{predicate:m=>m.text().includes('Starforge: loaded final models')})
 await tab.goto('http://localhost:5173/')
 console.log((await loaded).text())
 tab.on('console',m=>{if(m.type()==='error')console.warn(m.text())})
 for(const id of ['tank','walker']){
  const result=await tab.evaluate(async id=>{
   const T=await import('/node_modules/three/build/three.module.js')
   const {getModel}=await import('/src/render/models.ts')
   const model=getModel(id)
   if(!model.getObjectByName(id))throw Error('Missing '+id)
   const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
   const W=2000,H=1140
   r.setSize(W,H)
   r.shadowMap.enabled=true
   r.shadowMap.type=T.PCFShadowMap
   r.toneMapping=T.AgXToneMapping
   r.toneMappingExposure=1.07
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,W/H,.03,80)
   const tank=id==='tank'
   const target=new T.Vector3(0,tank?.183:.244,tank?-.091:0)
   camera.position.set(...(tank?[1.73,.855,1.737]:[1.66,1.51,3.27])).add(target)
   camera.lookAt(target)
   model.traverse(obj=>{
     if(obj.isMesh){
       obj.castShadow=true
       obj.receiveShadow=true
       obj.material.map.anisotropy=r.capabilities.getMaxAnisotropy()
     }
   })
   scene.add(model)
   const env=new T.Scene()
   env.background=new T.Color(0x545c69)
   for(const [pos,sz,intensity] of [
     [[-4,3,1],[4,1.8],4.5],[[4,1.6,-1],[4,.45],2.5],
     [[.2,4,-1],[4,3],2.3],[[-1,1.5,-5],[6,1.6],5.4],[[0,-3,0],[10,10],.064]
   ]){
     const box=new T.Mesh(new T.PlaneGeometry(...sz),new T.MeshBasicMaterial({color:new T.Color(intensity,intensity,intensity),side:T.DoubleSide}))
     box.position.set(...pos);box.lookAt(0,0,0);env.add(box)
   }
   const pm=new T.PMREMGenerator(r)
   scene.environment=pm.fromScene(env,.08).texture
   scene.environmentIntensity=.64
   function lamp(position,color,power,softness){
     const l=new T.DirectionalLight(color,power)
     l.position.set(...position)
     l.castShadow=true
     Object.assign(l.shadow.camera,{left:-1.55,right:1.55,bottom:-1.55,top:1.55,near:.1,far:13})
     l.shadow.camera.updateProjectionMatrix()
     l.shadow.mapSize.set(2048,2048);l.shadow.radius=softness
     l.shadow.normalBias=.0019;l.shadow.bias=-.00009
     scene.add(l)
   }
   lamp([-3,5,3.2],0xffebd5,3.6,4)
   lamp([1.3,1.9,-4],0xbce0ff,2.4,7)
   lamp([4,3,1],0xffefd9,.7,10)
   scene.add(new T.HemisphereLight(0xfffaff,0xa7a6a4,.47))
   let seed=17
   const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   // Speckled concrete. Ground tone and shadow are separate from the model atlas.
   const slab=document.createElement('canvas')
   slab.width=slab.height=1536
   const ctx=slab.getContext('2d')
   ctx.fillStyle='#565f65';ctx.fillRect(0,0,1536,1536)
   for(let n=8;n<=1024;n*=2){
     const layer=document.createElement('canvas');layer.width=layer.height=n
     const b=layer.getContext('2d'),pixels=b.createImageData(n,n)
     for(let j=0;j<n*n;j++){
       const g=rand()*138
       pixels.data.set([g,g+6,g+9,255],4*j)
     }
     b.putImageData(pixels,0,0)
     ctx.globalAlpha=.115;ctx.drawImage(layer,0,0,1536,1536)
   }
   const p=ctx.getImageData(0,0,1536,1536)
   for(let j=0;j<p.data.length;j+=4){
     let grain=(rand()-.5)*19+(rand()<.024?rand()*76-38:0)
     for(let k=0;k<3;k++)p.data[j+k]+=grain
   }
   ctx.putImageData(p,0,0)
   function texture(){
     const t=new T.CanvasTexture(slab)
     t.anisotropy=r.capabilities.getMaxAnisotropy()
     t.wrapS=t.wrapT=T.RepeatWrapping
     t.repeat.set(12,12)
     return t
   }
   const surface=texture()
   surface.colorSpace=T.SRGBColorSpace
   const floor=new T.Mesh(new T.PlaneGeometry(32,32),new T.MeshStandardMaterial({color:0xc8c9ca,map:surface,bumpMap:texture(),bumpScale:.00089,roughness:.84,metalness:.08}))
   floor.rotation.x=-Math.PI/2;floor.position.y=-.0004
   floor.receiveShadow=true
   scene.add(floor)
   const occlusion=document.createElement('canvas')
   occlusion.width=occlusion.height=1024
   const ink=occlusion.getContext('2d')
   ink.translate(512,512);ink.scale(512,512)
   function contact(x,z,rx,rz,a){
     ink.save();ink.translate(x,z);ink.scale(rx,rz)
     const g=ink.createRadialGradient(0,0,0,0,0,1)
     g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(.5,'rgba(0,0,0,'+a*.58+')');g.addColorStop(1,'rgba(0,0,0,0)')
     ink.fillStyle=g;ink.fillRect(-1,-1,2,2);ink.restore()
   }
   if(tank){
     for(let j=-4;j<=4;j++){
       contact(0,-.222+j*.103,.347,.244,.47)
       for(const s of [-1,1])contact(.204*s,-.222+j*.083,.087,.194,.86)
     }
   }else{
     contact(0,0,.688,.695,.54)
     for(const s of [-1,1])for(const t of [-1,1]){
       contact(s*.52,t*.637,.203,.203,.54)
       contact(s*.52,t*.637,.088,.107,.96)
     }
   }
   const shadow=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(occlusion),transparent:true,depthWrite:false}))
   shadow.rotation.x=-Math.PI/2;shadow.position.y=.0001;scene.add(shadow)
   r.render(scene,camera)
   const out=r.domElement.toDataURL('image/png').split(',')[1]
   pm.dispose();r.dispose()
   return out
  },id)
  fs.writeFileSync('node_modules/'+id+'-studio.png',Buffer.from(result,'base64'))
 }
}finally{await browser.close()}
