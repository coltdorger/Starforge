import {art,white,sub,blue,gold,yellow,bg,icon} from './ink.mjs'
import {feature,merge} from 'topojson-client'
import {geoPath,geoEquirectangular} from 'd3-geo'
import {loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
import {NODE_LIST,LINK_LIST,NODES} from '../../src/data/map.ts'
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
const px=32,W=66*px,H=48*px,X=l=>(l+21)*px,Y=l=>(68-l)*px
const a=art(W,H),{c,rect,line,text,circle}=a
const trace=geoPath(geoEquirectangular().precision(0).scale(px*180/Math.PI).translate([X(0),Y(0)]).clipExtent([[-16,-16],[W+16,H+16]]),c)
const shapes=Object.entries(groups).map(([id,names])=>[id,merge(world,world.objects.countries.geometries.filter(g=>names.split('|').includes(g.properties.name)))])
c.beginPath();trace(feature(world,world.objects.land));c.fillStyle='white';c.fill()
let im=c.getImageData(0,0,W,H),buf=im.data
const raw=art(1792,2048)
for(let i=14;i<=20;i++)for(let j=7;j<=14;j++)raw.c.drawImage(await loadImage('node_modules/terrain/'+i+'-'+j+'.png'),(i-14)*256,(j-7)*256)
const bytes=raw.c.getImageData(0,0,1792,2048).data
const dem=Float32Array.from({length:1792*2048},(_,i)=>bytes[4*i]*256+bytes[4*i+1]+bytes[4*i+2]/256-32768)
function mix(x,y,t){return x+(y-x)*t}
const clamp=t=>Math.max(0,Math.min(t,1))
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],clamp(t)))
function sample(u,v,d=dem,w=1792){
 const k=Math.floor(v)*w+Math.floor(u),f=u%1
 return mix(mix(d[k],d[k+1],f),mix(d[k+w],d[k+w+1],f),v%1)
}
let seed=396
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const noise=Float32Array.from({length:(W+2)*(H+2)},()=>rand()-.5)
for(let y=0;y<H;y++){
 let lat=68-y/px,v=4096*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)-7*256
 for(let x=0;x<W;x++){
  const lon=x/px-21,u=(lon+180)*8192/360-14*256,k=(W*y+x)*4
  const f=s=>sample(x/s,y/s,noise,W+2),n=f(63)*.55+f(22)*.38+f(8)*.29+f(3)*.21+f(1)*.15
  const z=sample(u,v),slope=r=>(sample(u+r,v)-sample(u-r,v)+sample(u,v+r)-sample(u,v-r))/(2*r)
  const slopeLight=Math.tanh((slope(1)*.8+slope(3)*.57+slope(9)*.31)/215)
  const depth=Math.max(0,-z)
  let sea=blend([28,68,83],[7,27,46],Math.pow(depth/3900,.42))
  sea=sea.map(t=>t+(n+rand()-.5)*3+slopeLight*3)
  const arid=clamp((35-lat+n*3+Math.sin(lon*.33)*1.35)/3)+clamp((lon-31)/6)*clamp((40-lat)/6)
  const forest=clamp((lat-51)/7+n*2.7+z/1700+Math.cos(lon*.45)*.12)
  let land=blend([126,129,86],[49,84,68],forest)
  land=blend(land,[167,139,94],clamp((46-lat)/8+n)*.67)
  land=blend(land,[193,151,99],arid)
  land=blend(land,[123,117,106],(z-720+n*460)/1050*(1-clamp(arid)*.66))
  land=blend(land,[223,230,226],(z-2100+Math.max(0,lat-47)*70+n*600)/860)
  const light=.88+slopeLight*.48+n*.32+(rand()-.5)*(.092+forest*.16)
  let rgb=blend(sea,land.map(t=>t*light),buf[k+3]/255)
  for(let j=0;j<3;j++)buf[k+j]=rgb[j]
  buf[k+3]=255
 }
}
c.putImageData(im,0,0)
for(const [id,g] of shapes){
 c.beginPath();trace(g);c.lineJoin='round'
 c.strokeStyle='#0616238c';c.lineWidth=3.4;c.stroke()
 c.strokeStyle='#d1e1d6ad';c.lineWidth=1.25;c.stroke()
}
const nodes=NODE_LIST.filter(n=>X(n.lon)>0&&X(n.lon)<W&&Y(n.lat)>0&&Y(n.lat)<H)
for(const n of nodes.filter(n=>['mega','city'].includes(n.kind))){
 const x=X(n.lon),y=Y(n.lat),r=n.kind==='mega'?57:n.terrain==='urban'?37:22
 c.save();c.translate(x,y)
 const haze=c.createRadialGradient(0,0,0,0,0,r*1.65)
 haze.addColorStop(0,'#f9bd72ac');haze.addColorStop(1,'#f89c5300');rect(-2*r,-2*r,4*r,4*r,haze)
 for(let i=0;i<r*28;i++){
  const l=rand()*6.283,d=rand()**1.6*r
  const dx=Math.cos(l)*d,dy=Math.sin(l)*d*.72
  if(buf[4*(Math.round(y+dy)*W+Math.round(x+dx))]<38)continue
  rect(dx,dy,rand()*2+.5,1.2,rand()<.45?'#ffe2a3be':'#352f30a0')
 }
 c.restore()
}
for(let i=-20;i<45;i+=5)line([X(i),0,X(i),H],'#c4ffff17')
for(let i=20;i<68;i+=5)line([0,Y(i),W,Y(i)],'#c4ffff17')
a.save('node_modules/relief.png')
export function symbols(a,scale=1,ox=0,oy=0,size=1,selected=false){
 const {c,circle,line,rect,text,width}=a
 const pos=n=>[(X(n.lon)*scale+ox)/size,(Y(n.lat)*scale+oy)/size]
 c.save();c.scale(size,size)
 for(const [i,j] of LINK_LIST){
   const p=NODES[i],q=NODES[j],sea=p.kind==='sea'||q.kind==='sea'
   if(!nodes.includes(p)&&!nodes.includes(q))continue
   const pts=[...pos(p),...pos(q)]
   line(pts,'#00121d77',3,sea?[6,8]:[])
   line(pts,sea?'#8fd2f2a3':'#f5f3d4b0',1.6,sea?[6,8]:[])
 }
 for(let n of nodes){
  const [x,y]=pos(n),mega=n.kind==='mega',sea=n.kind==='sea',region=n.kind==='region'
  const col=mega&&selected?yellow:blue
  let r=mega?30:sea?12:region?9:11
  if(mega){
    circle(x,y,r+7,'#07162774',col,2)
    for(let i=0;i<4;i++){
     c.save();c.translate(x,y);c.rotate(i*Math.PI/2);line([-7,-r-11,7,-r-11],col,3);c.restore()
    }
  }
  circle(x,y,r,bg,sea?'#6ba5c1':blue,mega?3:2)
  if(mega){
    for(let i=-3;i<=3;i++){
     const h=[10,19,13,30,16,24,12][i+3]
     rect(x+i*6-2.5,y+12-h,5,h,i%2?blue:white)
     for(let j=3;j<h;j+=4)rect(x+i*6-1.5,y+12-j,2,1,bg)
    }
    line([x,y-18,x,y-23],white,1.6)
  }else if(sea)a.path('M2 9Q5 5 9 9T16 9T23 9M2 15Q5 11 9 15T16 15T23 15',x,y,17,blue)
  else if(region)a.path('M12 2L22 12L12 22L2 12Z',x,y,12,blue)
  else rect(x-4,y-4,8,8,blue)
  const label=mega?'L O N D O N':n.name,f=mega?'H':sea?'S':'B',fs=mega?24:18
  const lw=width(label,fs,f)+22,ly=y+(mega?63:32)
  rect(x-lw/2,ly-15,lw,30,'#06131ef2',mega?col:undefined)
  text(label,x,ly,fs,mega?col:sea?'#a8d8f6':white,f,'center')
  if(!sea){
   const m={plains:'M2 9H22M5 15H19',mountains:'M1 18L9 5L17 18ZM12 10L16 6L23 18H17',forest:'M12 2L4 13H8L3 19H21L16 13H20ZM12 19V23',urban:null,desert:'M1 17Q10 6 17 17M10 11Q15 6 22 16'}[n.terrain]
   const tx=x+lw/2+11
   rect(tx-12,ly-15,25,30,'#06131ef2')
   if(m)a.path(m,tx,ly,18,'#e5dbb6',2)
   else icon(a,7,tx,ly,18,'#e5dbb6')
  }
 }
 c.restore()
}
if(process.argv[1].endsWith('atlas.mjs')){
 symbols(a,1,0,0,1.23)
 rect(36,36,409,108,'#081621ee','#476275')
 rect(36,36,5,108,blue)
 text('EARTH    /    REGIONAL SURVEY     01',59,64,16,blue,'M')
 text('Europe & North Africa',58,105,40,white,'D')
 rect(36,H-80,640,46,'#081621ee')
 text('32 PX / DEG     +     5° GRID     /     EQUIRECTANGULAR     /     N ↑',55,H-57,15,sub,'M')
 a.save('../maps/earth/europe-north-africa.png')
}




