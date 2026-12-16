// Standalone maquette inspection. No game state or application modules.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const $=id=>document.getElementById(id)
const sheets={
 guide:['../ui/style-guide.png','Faction palette, materials and silhouette guide'],
 command:['../ui/mockups/02-london-1920.png','London selected at 1920 × 1080'],
 compact:['../ui/mockups/02-london-1366.png','London selected at 1366 × 768'],
 doctrine:['../ui/mockups/05-doctrine.png','Doctrine tree with exclusive paths and adoption detail'],
 map:['../maps/earth/europe-north-africa.png','Europe and North Africa relief and territory sample']
}
const models={
 tank:['Earth forces','Main Battle Tank','Low steel plates and dark running gear carry a dusty field pattern. Paired blue bars identify the faction.'],
 walker:['Elven','Walker','Four arched legs support a faceted mineral shell. Teal seams trace the spine and separate the overlapping plates.']
}
const stage=$('stage'),scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.01,40)
const studio=new T.Group(),map=new T.Group()
scene.add(studio,map)
const loader=new GLTFLoader(),cache=new Map()
let r,controls,current,model,light='studio',angle='studio',ready=false
function render(){
 if(ready&&!$('model').hidden)r.render(scene,camera)
}
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h||!r)return
 r.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 if(angle&&model)view(angle)
 else render()
}
function mark(group,key,value){
 for(const el of $(group).querySelectorAll('button'))el.setAttribute('aria-pressed',String(el.dataset[key]===value))
}
function illuminate(value){
 light=value;studio.visible=value==='studio';map.visible=!studio.visible
 mark('lights','light',light);render()
}
function view(value){
 angle=value
 if(!model||!controls)return
 const tank=current==='tank'
 const look=new T.Vector3(0,tank?.188:.34,(tank&&angle==='studio')?-.08:0)
 const direction=new T.Vector3(...({studio:tank?[1.73,.855,1.737]:[1.66,1.51,3.27],top:[0,1,.000001],side:[1,.015,0]})[value])
 let dist=value==='studio'?(tank?2.42:3.75):value==='top'?3.94:(tank?2.13:3.05)
 dist*=Math.max(1,(value==='top'?(tank?.55:1):1.72)/camera.aspect)
 camera.position.copy(look).add(direction.normalize().multiplyScalar(dist))
 controls.target.copy(look);controls.update()
 mark('angles','angle',angle);render()
}
function start(){
 r=new T.WebGLRenderer({alpha:true,antialias:true})
 r.setPixelRatio(Math.min(2,devicePixelRatio))
 const canvas=r.domElement
 canvas.tabIndex=0;canvas.setAttribute('aria-label','Rotate the 3D model')
 canvas.setAttribute('aria-describedby','help')
 stage.append(canvas)
 controls=new OrbitControls(camera,canvas)
 controls.enablePan=false;controls.minDistance=1.1;controls.maxDistance=12
 controls.addEventListener('change',render)
 controls.addEventListener('start',()=>{angle=null;mark('angles','angle',null)})
 canvas.addEventListener('keydown',e=>{
   const k=e.key
   if(!['Home','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(k))return
   e.preventDefault()
   if(k==='Home')return view('studio')
   angle=null;mark('angles','angle',null)
   const v=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
   if(k==='ArrowLeft')v.theta-=.15
   if(k==='ArrowRight')v.theta+=.15
   if(k==='ArrowUp')v.phi-=.13
   if(k==='ArrowDown')v.phi+=.13
   if(k==='+'||k==='=')v.radius*=.9
   if(k==='-')v.radius*=1.1
   v.makeSafe()
   camera.position.setFromSpherical(v).add(controls.target);controls.update();render()
 })
 function sun(to,color,strength,x,y,z){
  const l=new T.DirectionalLight(color,strength);l.position.set(x,y,z);to.add(l)
 }
 studio.add(new T.HemisphereLight(0xf5faff,0x96afdb,1.65))
 sun(studio,0xfff4df,2.5,-3,5,2);sun(studio,0xbfeaff,2.2,1,2,-4);sun(studio,0xb6d1ff,.54,4,1,3)
 map.add(new T.HemisphereLight(0xffffff,0x33485e,2.6))
 sun(map,0xffffff,1.6,-60,120,80)
 new ResizeObserver(resize).observe(stage);ready=true
}
async function show(){
 const hash=location.hash.slice(1)
 const id=Object.hasOwn(models,hash)||Object.hasOwn(sheets,hash)?hash:'tank'
 current=id
 for(const a of document.querySelectorAll('nav a')){
   if(a.hash==='#'+id)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 }
 const plate=Object.hasOwn(sheets,id)
 $('model').hidden=plate;$('plate').hidden=!plate
 document.documentElement.style.setProperty('--accent',id==='walker'?'#d5afff':'#93d4ff')
 if(plate){
   $('frame').classList.remove('full');$('scale').textContent='Actual size'
   $('frame').scrollTo(0,0)
   $('image').src=sheets[id][0];$('image').alt=$('plateName').textContent=sheets[id][1]
   return
 }
 const [faction,name,description]=models[id]
 $('faction').textContent=faction;$('modelName').textContent=name;$('summary').textContent=description
 $('study').href=id+'.png'
 const src='/models/final/'+id+'.glb'
 $('download').href=src
 $('tris').textContent='…';$('status').textContent='Loading '+name
 try{
  if(!r)start()
  if(model){scene.remove(model);model=null}
  resize();illuminate(light)
  if(!cache.has(id))cache.set(id,loader.loadAsync(src))
  const data=await cache.get(id)
  if(current!==id)return
  model=data.scene
  const size=new T.Box3().setFromObject(model).getSize(new T.Vector3())
  model.scale.multiplyScalar(1.5/Math.max(size.x,size.z))
  let n=0
  model.traverse(o=>{if(o.isMesh)n+=(o.geometry.index||o.geometry.attributes.position).count/3})
  $('tris').textContent=n.toLocaleString('en-US')
  scene.add(model)
  view(angle||'studio')
  $('status').textContent='3D  /  '+id+'.glb'
 }catch(e){
  $('status').textContent='3D preview unavailable. Open the study sheet.'
  console.error(e)
 }
}
$('scale').onclick=()=>{
 const actual=$('frame').classList.toggle('full')
 $('scale').textContent=actual?'Fit to window':'Actual size'
}
for(const el of document.querySelectorAll('[data-angle]'))el.onclick=()=>view(el.dataset.angle)
for(const el of document.querySelectorAll('[data-light]'))el.onclick=()=>illuminate(el.dataset.light)
window.addEventListener('hashchange',show)
show()
