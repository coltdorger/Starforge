import fs from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {feature} from 'topojson-client'
import clip from 'polygon-clipping'
import {LAND_NODES,NODE_LIST} from '../../src/data/map.ts'
const out='../../public/earth/'
fs.mkdirSync(out,{recursive:true})
const atlas=JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json'))
const raw=feature(atlas,atlas.objects.land).features[0].geometry.coordinates
// Split polygons crossing 180° before polygon clipping or the Russian coast
// creates a false ribbon across Greenland and the North Atlantic.
const land=raw.flatMap(poly=>{
 const ring=poly[0]
 if(!ring.some(([x],i)=>i&&Math.abs(x-ring[i-1][0])>180))return [poly]
 if(ring.some(([,y])=>y< -85)){
   const i=ring.findIndex(([x,y],j)=>j&&y> -85&&Math.abs(x-ring[j-1][0])>180)
   const points=ring.slice(i).concat(ring.slice(1,i)).filter(([,lat])=>lat> -89.9)
   return [[[...points,[180,points.at(-1)[1]],[180,-90],[-180,-90],points[0]]]]
 }
 const flat=poly.map(r=>r.map(([x,y])=>[x< -150?x+360:x,y]))
 return [-180,180].flatMap(a=>clip.intersection(flat,[[[a,-90],[a+360,-90],[a+360,90],[a,90],[a,-90]]])
   .map(p=>p.map(r=>r.map(([x,y])=>[x-(a>0?360:0),y]))))
})
const w=4096,h=2048,k=w/360
const canvas=createCanvas(w,h),c=canvas.getContext('2d')
const xy=([x,y])=>[(x+180)*k,(90-y)*k]
function path(line){
 let last=null
 for(const p of line){
  const [x,y]=xy(p)
  if(last===null||Math.abs(last-x)>w/2&&y<h-1)c.moveTo(x,y)
  else c.lineTo(x,y)
  last=x
 }
}
function paint(polys){
 c.beginPath()
 for(const poly of polys)for(const ring of poly){path(ring);c.closePath()}
}
paint(land);c.fillStyle='white';c.fill('evenodd')
const im=c.getImageData(0,0,w,h),pixels=im.data
const tiles=createCanvas(w,w),ctx=tiles.getContext('2d')
for(let i=0;i<16;i++)for(let j=0;j<16;j++)ctx.drawImage(await loadImage('node_modules/terrain4/'+i+'-'+j+'.png'),i*256,j*256)
const bytes=ctx.getImageData(0,0,w,w).data
const heights=Float32Array.from({length:w*w},(_,i)=>bytes[4*i]*256+bytes[4*i+1]+bytes[4*i+2]/256-32768)
let seed=82475
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const noise=Float32Array.from({length:w*h},()=>rand()-.5)
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,f)=>a+(b-a)*f
const blend=(a,b,f)=>a.map((v,i)=>mix(v,b[i],clamp(f)))
function sample(x,y,a=heights){
 const j=Math.floor(x),i=Math.floor(y)*w+j
 return mix(mix(a[i],a[i+1],x-j),mix(a[i+w],a[i+w+1],x-j),y%1)
}
for(let y=0;y<h;y++){
 const lat=90-y/k,L=Math.abs(lat),v=Math.max(12,Math.min(w-13,w*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2))
 for(let x=0;x<w;x++){
  const i=(y*w+x)*4,lon=x/k-180
  const f=s=>sample(x/s,y/s,noise)
  const n=f(65)*.6+f(20)*.39+f(7)*.3+f(2)*.25
  const z=sample(x,v),slope=r=>(sample(x+r,v)-sample(x-r,v)+sample(x,v+r)-sample(x,v-r))/(2*r)
  const light=Math.tanh((slope(1)*.91+slope(3)*.67+slope(9)*.36)/340)
  const sea=blend([37,86,100],[5,25,43],Math.pow(Math.max(0,-z)/4800,.42)).map(t=>t+light*6+(n+rand()-.5)*3)
  const dry=(cx,cy,a,b)=>clamp((1-((lon-cx)/a)**2-((lat-cy)/b)**2+n*.26)*3.2)
  const sand=Math.max(dry(17,24,40,12),dry(50,25,24,10),dry(133,-25,17,12),dry(-69,-23,7,12),dry(-111,32,12,10),dry(90,42,28,9),dry(19,-24,10,10))
  let rgb=blend([104,120,78],[34,81,65],Math.max((L-46)/11,(18-L)/11)+n*1.4)
  rgb=blend(rgb,[182,138,88],clamp(1-Math.abs(L-27)/15)*.55)
  rgb=blend(rgb,[193,150,105],sand)
  rgb=blend(rgb,[125,117,105],(z-820+n*600)/1300)
  rgb=blend(rgb,[202,220,224],Math.max((L-66+n*9)/12,(z-4100+L*36+n*720)/1100,lat< -62?1:0))
  const b=.93+light*.47+n*.27+(rand()-.5)*.129
  for(let j=0;j<3;j++)pixels[i+j]=mix(sea[j],rgb[j]*b,pixels[i+3]/255)
  pixels[i+3]=255
 }
}
c.putImageData(im,0,0)
const water=layer=>JSON.parse(fs.readFileSync('node_modules/terrain6/'+layer+'.geojson')).features
for(const lake of water('lakes')){
 paint(lake.geometry.type==='Polygon'?[lake.geometry.coordinates]:lake.geometry.coordinates)
 c.fillStyle='#153c50';c.fill()
}
for(const river of water('rivers_lake_centerlines')){
 if(+river.properties.scalerank>5)continue
 c.beginPath()
 for(const line of river.geometry.type==='LineString'?[river.geometry.coordinates]:river.geometry.coordinates)path(line)
 c.strokeStyle='#214c5db3';c.lineWidth=.75;c.stroke()
}
for(const n of LAND_NODES){
 const [x,y]=xy([n.lon,n.lat])
 for(let i=0;i<(n.kind==='mega'?580:n.kind==='city'?240:0);i++){
  const a=rand()*6.28,r=rand()**2*22,dx=x+r*Math.cos(a),dy=y+r*Math.sin(a)*.69
  c.fillStyle=rand()<.2?'#ffdc9999':'#b9ac9677';c.fillRect(dx,dy,rand()*2,1)
 }
}
for(let i=0;i<360;i+=10){
 c.beginPath();c.moveTo(i*k,0);c.lineTo(i*k,h);c.moveTo(0,i*k);c.lineTo(w,i*k)
 c.strokeStyle='#b3d8e615';c.lineWidth=.8;c.stroke()
}
fs.writeFileSync(out+'relief.webp',canvas.toBuffer('image/webp',93))
console.log('Relief rendered')
// Clipped Voronoi cells. Wrap longitudes and partition land separately from water.
function cells(n,group){
 const shapes=[]
 for(const shift of [-360,0,360]){
  const x=n.lon+shift,y=n.lat
  let ring=[[-180,-90],[180,-90],[180,90],[-180,90]]
  for(const q of group)for(const dx of [-360,0,360]){
   const a=q.lon+dx,b=q.lat
   if(!ring.length||a===x&&y===b)continue
   const dist=([u,v])=>(u-(a+x)/2)*(a-x)+(v-(b+y)/2)*(b-y)
   const next=[]
   for(let i=0;i<ring.length;i++){
    const p=ring[i],t=ring[(i+1)%ring.length],d=dist(p),e=dist(t)
    if(d<=0)next.push(p)
    if((d<0&&e>0)||(d>0&&e<0))next.push(p.map((v,j)=>mix(v,t[j],d/(d-e))))
   }
   ring=next
  }
  if(ring.length>2)shapes.push([[...ring,ring[0]]])
 }
 return shapes
}
const seas=NODE_LIST.filter(n=>n.kind==='sea')
const simplified=land.map(poly=>poly.map(r=>r.filter(([x,y],i)=>!i||i===r.length-1||i%3===0||Math.abs(x)===180)).filter(r=>r.length>=4)).filter(p=>p.length)
const features=[]
for(const n of NODE_LIST){
 const marine=n.kind==='sea',cellsForNode=cells(n,marine?seas:LAND_NODES)
 const coordinates=marine?clip.difference(cellsForNode,simplified):clip.intersection(cellsForNode,simplified)
 if(!coordinates.length)throw Error(n.id)
 features.push({type:'Feature',id:n.id,properties:{id:n.id,kind:n.kind},geometry:{type:'MultiPolygon',coordinates}})
}
fs.writeFileSync(out+'territories.geojson',JSON.stringify({type:'FeatureCollection',features},(_,v)=>typeof v==='number'?+v.toFixed(5):v))
console.log(features.length,'territories')
