import {art,white,sub,blue,gold,yellow,bg,icon} from './ink.mjs'
import {feature,merge} from 'topojson-client'
import {geoPath,geoEquirectangular} from 'd3-geo'
import {loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
import {nodes,symbols,glyphs,px,W,H,X,Y} from './symbols.mjs'
const world=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'))
const groups={
 eu_lon:'United Kingdom|Ireland|Isle of Man|Jersey|Guernsey',
 eu_par:'France|Belgium|Luxembourg|Monaco',
 eu_mad:'Spain|Andorra|Portugal',
 eu_ber:'Germany|Netherlands|Czechia|Poland|Denmark|Austria|Slovakia|Hungary',
 eu_rom:'Italy|Vatican|San Marino|Switzerland|Slovenia|Croatia|Bosnia and Herz.|Montenegro|Malta|Liechtenstein',
 eu_ist:'Turkey|Greece|Bulgaria|Serbia|Kosovo|Macedonia|Albania|Cyprus|N. Cyprus|Lebanon|Syria',
 eu_kyi:'Ukraine|Belarus|Romania|Moldova|Latvia|Lithuania|Estonia',
 eu_sto:'Norway|Finland|Sweden|Åland|Faeroe Is.|Iceland',
 eu_mos:'Russia',af_cas:'Morocco|W. Sahara',af_sah:'Algeria|Tunisia|Mali|Mauritania|Niger|Chad',
 af_cai:'Libya|Egypt|Israel|Palestine|Sudan',as_riy:'Saudi Arabia|Jordan|Iraq|Kuwait',as_teh:'Georgia|Azerbaijan|Armenia|Iran'
}

const a=art(W,H),{c,rect,line,text,circle}=a
const trace=geoPath(geoEquirectangular().precision(0).scale(px*180/Math.PI).translate([X(0),Y(0)]).clipExtent([[-16,-16],[W+16,H+16]]),c)
const shapes=Object.entries(groups).map(([id,names])=>[id,merge(world,world.objects.countries.geometries.filter(g=>names.split('|').includes(g.properties.name)))])
c.beginPath();trace(feature(world,world.objects.land));c.fillStyle='white';c.fill()
let im=c.getImageData(0,0,W,H),buf=im.data
const raw=art(3328,3584)
for(let i=28;i<=40;i++)for(let j=15;j<=28;j++)raw.c.drawImage(await loadImage('node_modules/terrain6/'+i+'-'+j+'.png'),(i-28)*256,(j-15)*256)
const bytes=raw.c.getImageData(0,0,3328,3584).data
const dem=Float32Array.from({length:3328*3584},(_,i)=>bytes[4*i]*256+bytes[4*i+1]+bytes[4*i+2]/256-32768)
function mix(x,y,t){return x+(y-x)*t}
const clamp=t=>Math.max(0,Math.min(t,1))
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],clamp(t)))
function sample(u,v,d=dem,w=3328){
 const k=Math.floor(v)*w+Math.floor(u),f=u%1
 return mix(mix(d[k],d[k+1],f),mix(d[k+w],d[k+w+1],f),v%1)
}
let seed=396
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const noise=Float32Array.from({length:(W+2)*(H+2)},()=>rand()-.5)
for(let y=0;y<H;y++){
 let lat=68-y/px,v=8192*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)-15*256
 for(let x=0;x<W;x++){
  const lon=x/px-21,u=(lon+180)*16384/360-28*256,k=(W*y+x)*4
  const f=s=>sample(x/s,y/s,noise,W+2),n=f(63)*.55+f(22)*.38+f(8)*.29+f(3)*.21+f(1)*.15
  const z=sample(u,v),slope=r=>(sample(u+r,v)-sample(u-r,v)+sample(u,v+r)-sample(u,v-r))/(2*r)
  const slopeLight=Math.tanh((slope(1)*.74+slope(3)*.78+slope(9)*.55)/190)
  const depth=Math.max(0,-z)
  let sea=blend([33,79,94],[6,25,43],Math.pow(depth/3900,.42))
  sea=sea.map(t=>t+(n+rand()-.5)*3+slopeLight*4)
  const arid=clamp((35-lat+n*3+Math.sin(lon*.33)*1.35)/3)+clamp((lon-31)/6)*clamp((40-lat)/6)
  const forest=clamp((lat-51)/7+n*2.7+z/1700+Math.cos(lon*.45)*.12)
  let land=blend([121,134,88],[40,79,64],forest)
  land=blend(land,[167,139,94],clamp((46-lat)/8+n)*.67)
  land=blend(land,[196,153,109],arid)
  land=blend(land,[123,117,106],(z-720+n*460)/1050*(1-clamp(arid)*.66))
  land=blend(land,[223,230,226],(z-2100+Math.max(0,lat-47)*70+n*600)/860)
  const dune=Math.sin((x+.36*y+f(18)*10+f(5)*4)*1.53)
  const light=.88+slopeLight*.43+n*.36+(rand()-.5)*(.091+forest*.18)+clamp(arid)*.025*dune
  let rgb=blend(sea,land.map(t=>t*light),buf[k+3]/255)
  for(let j=0;j<3;j++)buf[k+j]=rgb[j]
  buf[k+3]=255
 }
}
c.putImageData(im,0,0)
// The Nile floodplain and European river valleys read through the relief.
const physical=layer=>JSON.parse(fs.readFileSync('node_modules/terrain6/'+layer+'.geojson')).features
for(const river of physical('rivers_lake_centerlines')){
 const rank=Number(river.properties.scalerank),nile=river.properties.name==='Nile'
 if(rank>6)continue
 c.beginPath();trace(river)
 if(nile){c.strokeStyle='#4f6c45aa';c.lineWidth=5.5;c.stroke()}
 c.strokeStyle=nile?'#23586d':'#103c5088'
 c.lineWidth=nile?1.9:Math.max(.4,1.35-.155*rank);c.stroke()
}
for(const lake of physical('lakes')){
 c.beginPath();trace(lake);c.fillStyle='#204358';c.fill()
}
for(const [id,g] of shapes){
 c.beginPath();trace(g);c.lineJoin='round'
 c.strokeStyle='#0616238c';c.lineWidth=3.4;c.stroke()
 c.strokeStyle='#d1e1d6ad';c.lineWidth=1.25;c.stroke()
}

for(const n of nodes.filter(n=>['mega','city'].includes(n.kind))){
 const x=X(n.lon),y=Y(n.lat),r=n.kind==='mega'?76:n.terrain==='urban'?47:22
 c.save();c.translate(x,y)
 const haze=c.createRadialGradient(0,0,0,0,0,r*1.65)
 haze.addColorStop(0,'#f9bd72ac');haze.addColorStop(1,'#f89c5300');rect(-2*r,-2*r,4*r,4*r,haze)
 for(let i=0;i<r*28;i++){
  const l=rand()*6.283,d=rand()**1.6*r
  const dx=Math.cos(l)*d,dy=Math.sin(l)*d*.72
  if(buf[4*(Math.round(y+dy)*W+Math.round(x+dx))]<38)continue
  if(n.terrain==='urban'&&i%4===0){
    const q=rand()*3+.8
    rect(dx+1,dy+1,q,2,'#302e32ac');rect(dx,dy,q,2,'#bac2cbbb')
  }else rect(dx,dy,rand()*2+.5,1.2,rand()<.45?'#ffe2a3be':'#352f30a0')
 }
 c.restore()
}
for(let i=-20;i<45;i+=5)line([X(i),0,X(i),H],'#c4ffff17')
for(let i=20;i<68;i+=5)line([0,Y(i),W,Y(i)],'#c4ffff17')
a.save('node_modules/relief.png')
if(process.argv[1].endsWith('atlas.mjs')){
 symbols(a,1,0,0,1.23)
 rect(36,36,409,108,'#081621ee','#476275')
 rect(36,36,5,108,blue)
 text('EARTH    /    REGIONAL SURVEY     01',59,64,16,blue,'M')
 text('Europe & North Africa',58,105,40,white,'D')
 rect(36,145,409,52,'#081621ee','#476275')
 line([58,171,89,171],white,2)
 text('Land route',101,171,17,white,'S')
 line([239,171,276,171],blue,2,[6,5])
 text('Sea route',287,171,17,white,'S')
 const labels=['plains','forest','mountains','urban','desert','ocean']
 rect(1072,H-84,W-1108,52,'#081621f5','#476275')
 labels.forEach((label,i)=>{
   let x=[1106,1254,1402,1596,1744,1900][i],y=H-58
   if(label==='urban')icon(a,7,x,y,24,'#e5dbb6')
   else a.path(glyphs[label],x,y,24,'#e5dbb6',2)
   text(label[0].toUpperCase()+label.slice(1),x+23,y,19,white,'B')
 })
 rect(36,H-80,640,46,'#081621ee')
 text('32 PX / DEG     +     5° GRID     /     EQUIRECTANGULAR     /     N ↑',55,H-57,15,sub,'M')
 a.save('../maps/earth/europe-north-africa.png')
}
