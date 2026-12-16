// Standalone maquette inspection. No game state or application modules.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const $=id=>document.getElementById(id)
import {UNIT_LIST} from '../../src/data/units.ts'
const sheets={
 roster:['roster.png','All 34 models · Studio and overhead views'],
 guide:['../ui/style-guide.png','Faction palette, materials and silhouette guide'],
 command:['../ui/mockups/02-london-1920.png','London selected at 1920 × 1080'],
 compact:['../ui/mockups/02-london-1366.png','London selected at 1366 × 768'],
 doctrine:['../ui/mockups/05-doctrine.png','Doctrine tree with exclusive paths and adoption detail'],
 map:['../maps/earth/europe-north-africa.png','Europe and North Africa relief and territory sample']
}
const notes={
 infantry:'Three figures in field camouflage. Pale helmet bars keep the formation visible from above.',
 special_forces:'Staggered formation, charcoal equipment and twin night-vision lenses.',
 armored_vehicle:'Six tires and an angled nose distinguish the carrier from the tracked tank.',
 tank:'Low steel plates and dark running gear carry a dusty field pattern. Paired blue bars identify the faction.',
 artillery:'A long raised silhouette above a broad rear housing and a continuous track line.',
 rocket_artillery:'A four-axle truck with a forward cab and a raised, ribbed enclosure behind it.',
 aa_battery:'A low rotating silhouette with two elevated forms and a contrasting dish.',
 orbital_battery:'A tall, pale centerline stands between two dark support towers.',
 fighter:'Twin tails and swept wings in weathered gray, with paired sky-blue recognition bands.',
 helicopter:'A narrow tandem cockpit, four wide rotor blades and a long tapered tail.',
 transport:'A broad stern, ribbed cargo bays and two ochre cranes mark the carrier.',
 destroyer:'A narrow waterline and lettered landing deck distinguish the escort from the cruiser.',
 cruiser:'A wider bow, two masts and symmetrical deck shapes at the bow and stern.',
 warrior:'A trio of swept crests, split mantles and cyan visors.',
 skimmer:'Three swept points converge on a low prow. Open channels divide the shell.',
 walker:'Four arched legs carry a faceted mineral shell. Teal seams trace the spine.',
 siege_caster:'Four curved feet support an open cage of pearl and luminous teal rings.',
 wyvern:'A central spine framed by overlapping, individually swept wing plates.',
 spire:'A tall faceted crystal passes through luminous rings above six buttresses.'
}
const models=Object.fromEntries(UNIT_LIST.map(u=>[u.id,[u.faction==='human'?'Earth forces':'Elven',u.name,notes[u.id] ?? u.role]]))
const ids=Object.keys(models)
for(const faction of ['Earth forces','Elven']){
 const group=document.createElement('optgroup')
 group.label=faction
 for(const id of ids)if(models[id][0]===faction)group.append(new Option(models[id][1],id))
 $('unit').append(group)
}
$('unit').onchange=()=>location.hash=$('unit').value
$('previous').onclick=()=>location.hash=ids[(ids.indexOf(current)+ids.length-1)%ids.length]
$('next').onclick=()=>location.hash=ids[(ids.indexOf(current)+1)%ids.length]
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
 const squad=['infantry','special_forces','warrior'].includes(current)
 const ship=['transport','destroyer','cruiser'].includes(current)
 const direction=new T.Vector3(...({studio:squad?[.94,3.4,6.83]:ship?[3.9,4.15,5.68]:[4.05,2.86,5.83],top:[0,1,.000001],side:[1,.015,0]})[value]).normalize()
 // Fit the actual vertex cloud, including elevated and tall objects, into the viewport.
 model.updateMatrixWorld()
 camera.position.copy(direction)
 camera.lookAt(0,0,0)
 camera.updateMatrixWorld()
 const inverse=camera.quaternion.clone().invert()
 const points=[],bounds=new T.Box3()
 model.traverse(o=>{
  if(!o.isMesh)return
  const pos=o.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   const p=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).applyQuaternion(inverse)
   points.push(p);bounds.expandByPoint(p)
  }
 })
 const mid=bounds.getCenter(new T.Vector3())
 const slope=Math.tan(camera.fov*Math.PI/360)
 let dist=1.15
 for(const p of points){
  dist=Math.max(dist,p.z-mid.z+Math.max(Math.abs(p.x-mid.x)/(.86*camera.aspect),Math.abs(p.y-mid.y)/.787)/slope)
 }
 const look=mid.applyQuaternion(camera.quaternion)
 camera.position.copy(look).addScaledVector(direction,dist)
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
 if(Object.hasOwn(models,id)){$('returnModel').href='#'+id;$('unit').value=id}
 for(const a of document.querySelectorAll('nav a')){
   if(a.hash==='#'+id)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 }
 const plate=Object.hasOwn(sheets,id)
 $('model').hidden=plate;$('plate').hidden=!plate
 document.documentElement.style.setProperty('--accent',models[id]?.[0]==='Elven'?'#d5afff':'#93d4ff')
 if(plate){
   $('frame').classList.remove('full');$('scale').textContent='Actual size'
   $('frame').scrollTo(0,0)
   $('image').src=sheets[id][0];$('image').alt=$('plateName').textContent=sheets[id][1]
   return
 }
 const [faction,name,description]=models[id]
 $('faction').textContent=faction+'  /  '+(ids.indexOf(id)+1)+' of '+ids.length;$('modelName').textContent=name;$('summary').textContent=description
  const hasSheet=id==='tank'||id==='walker'
 $('study').href=hasSheet?id+'.png':'#roster'
 $('study').textContent=hasSheet?'View study sheet':'View all units'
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
