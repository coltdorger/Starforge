import {art,white,sub,bg,green,gold,yellow,blue,teal,violet,stroke,icon,button} from './ink.mjs'
import {brand} from './header.mjs'
import {loadImage} from '@napi-rs/canvas'
import fs from 'node:fs'
const samples=[
 {id:'tank',faction:'EARTH',unit:'Main Battle Tank',key:'01',color:blue,tri:4920,
  swatches:[['Olive','#656E51'],['Clay','#80684B'],['Rubber','#33332F'],['Steel','#91B3C9'],['Friendly',blue]],
  finish:'Matte field paint, dust at ground level and worn metal along exposed edges.',
  geometry:'Low rectangles, paired tracks and a broad, angled crown. Blue twin bars mark Earth units.',
  future:'Carry the flat decks, paired masses and painted bars through to orbital ships.',
  notes:['A painted chevron breaks up the roof at map scale.','Keep the hull low and the wheel line visible.','Dust gathers toward the ground. Blue stays on markings.']},
 {id:'walker',faction:'ELVEN',unit:'Walker',key:'02',color:violet,tri:4112,
  swatches:[['Obsidian','#352943'],['Violet','#67488D'],['Iris','#A38CC3'],['Pearl','#CDB69D'],['Emission',teal]],
  finish:'Veined mineral shells, pearl inlay and narrow channels of luminous teal.',
  geometry:'Four arched limbs frame a tapered core. Open space separates each foot from the body.',
  future:'Repeat the split fins, swept arches and luminous spine on larger vessels.',
  notes:['The central keel points forward between four arched limbs.','A low body hangs from overlapping mineral plates.','Keep teal in the seams and let the outer shell catch the light.']}
]
const images={}
for(const {id} of samples){
 images[id]={}
 for(const view of ['studio','top','profile','rear','low','front','hero']){
   images[id][view]=await loadImage('node_modules/'+id+(view==='hero'?'':'-'+view)+'.png')
 }
}
// Constrain orthographic views to their visible bounds, preserving aspect.
function fit(a,pic,x,y,w,h,anchor=.5){
 const t=art(pic.width,pic.height)
 t.c.drawImage(pic,0,0)
 const pixels=t.c.getImageData(0,0,t.w,t.h).data
 let left=t.w,right=0,upper=t.h,lower=0
 for(let iy=0;iy<t.h;iy++)for(let ix=0;ix<t.w;ix++){
   if(pixels[4*(iy*t.w+ix)+3]>40){
     left=Math.min(ix,left);right=Math.max(ix,right);upper=Math.min(iy,upper);lower=Math.max(iy,lower)
   }
 }
 const cw=right-left+1,ch=lower-upper+1
 const k=Math.min(w/cw,h/ch)
 a.c.drawImage(pic,left,upper,cw,ch,x+(w-k*cw)/2,y+(h-k*ch)*anchor,k*cw,k*ch)
}
function guide(){
 const a=art(1920,1350),{c,rect,text,line,grad}=a
 rect(0,0,1920,1350,bg)
 brand(a,50,51)
 text('CHAPTER  01    /    DEFENSE OF EARTH',1870,51,17,sub,'M','right')
 line([50,91,1870,91],stroke,2)
 text('Field recognition guide',50,142,58,white,'D')
 text('VISUAL DIRECTION    /    01',1870,151,16,gold,'M','right')
 for(let i=0;i<2;i++){
   const f=samples[i],x=50+922*i,pic=images[f.id]
   const w=898
   rect(x,198,w,845,'#10202d','#33495b')
   c.drawImage(pic.studio,x+1,199,w-2,511)
   rect(x,198,w,4,f.color)
   rect(x+1,560,w-2,151,grad(0,560,0,711,['#09172200','#0917226b','#091722f8']))
   rect(x+20,218,136,35,'#091622f2')
   text(f.key+'   '+f.faction,x+33,235,17,f.color,'M')
   text(f.unit,x+25,664,43,white,'D')
   text(f.tri.toLocaleString('en-US')+' TRIANGLES',x+w-24,673,16,white,'M','right')
   f.swatches.forEach(([name,hex],j)=>{
     const ox=x+24+j*171
     rect(ox,732,164,26,hex,'#94acbd55')
     text(name,ox,779,16,white,'B')
     text(hex,ox+164,779,14,sub,'M','right')
   })
   line([x+24,807,x+w-24,807],stroke)
   ;[['SURFACE',f.finish],['SILHOUETTE',f.geometry],['FLEETS',f.future]].forEach(([label,body],j)=>{
     const yy=839+j*44
     text(label,x+24,yy,16,f.color,'B')
     text(body,x+159,yy,17,white,'S','left',714)
   })
   line([x+24,954,x+w-24,954],stroke)
   text('MAP SCALE',x+24,998,16,sub,'B')
   fit(a,pic.top,x+165,966,63,63)
   fit(a,pic.top,x+272,982,32,32)
   text('64 px',x+238,999,13,sub,'M','center')
   text('32 px',x+339,999,13,sub,'M','center')
   text(i?'Four open arcs and a teal spine':'Long centerline and square shoulders',x+w-24,998,18,f.color,'B','right')
 }
 text('COMMAND INTERFACE',50,1090,28,white,'D')
 text('Barlow Condensed   /   IBM Plex Sans   /   IBM Plex Mono',1870,1090,16,sub,'M','right')
 line([50,1116,1870,1116],stroke)
 const states=[['Default','#1c3447','#45627b',white],['Hover','#294d66','#87c8ee',white],['Active',blue,blue,bg],['Disabled','#111f2a','#324652','#92a6b4']]
 states.forEach(([label,fill,edge,ink],i)=>{
   const x=50+147*i
   rect(x,1148,135,43,fill,edge)
   text(label,x+67,1169,17,ink,'B','center')
 })
 text('Square corners, a clear focus outline and a reason beside any lock.',50,1224,17,sub)
 line([666,1147,666,1246],stroke)
 icon(a,5,717,1163,24,green)
 text('Morale    61%   Steady',742,1163,19,white,'B')
 line([706,1190,1035,1190],stroke,6);line([706,1190,907,1190],green,6)
 line([903,1184,903,1196],white,2)
 text('Show a word and value together.',705,1224,17,sub)
 line([1091,1147,1091,1246],stroke)
 const bands=[['Selected',yellow],['Decision',gold],['Captured','#ff998d'],['Adopted',green]]
 bands.forEach(([s,color],i)=>{
  const x=1130+i*187
  rect(x,1152,5,32,color);text(s,x+16,1168,20,color,'B')
 })
 text('Use opaque panels and fixed-width figures over the moving map.',1130,1224,17,sub)
 line([50,1271,1870,1271],stroke)
 text('STUDIO LIGHTING    /    STATIC GAME MODELS    /    1024 × 1024 COLOR ATLASES',50,1310,15,sub,'M')
 text('DIRECTION REVIEW     01 / 01',1870,1310,15,blue,'M','right')
 a.save('../ui/style-guide.png')
}
function proof(f){
 const a=art(2000,1600),{c,rect,text,line}=a
 const pics=images[f.id],tank=f.id==='tank'
 rect(0,0,2000,1600,bg)
 brand(a,40,52)
 text(f.faction+'    /    '+f.unit.toUpperCase(),1000,52,32,white,'D','center')
 text('MODEL STUDY   /   '+f.key,1960,52,17,f.color,'M','right')
 rect(0,103,2000,3,f.color)
 c.drawImage(pics.studio,0,106,1480,844)
 rect(1480,106,520,844,'#152430')
 for(let i=0;i<520;i+=40)line([1480+i,106,1480+i,950],'#7892a821')
 for(let i=0;i<844;i+=40)line([1480,106+i,2000,106+i],'#7892a821')
 text('OVERHEAD',1511,146,18,sub,'M')
 text('+Z  ↓',1969,146,18,f.color,'M','right')
 fit(a,pics.top,1505,188,470,640)
 line([1511,855,1969,855],stroke)
 text('MAP SCALE',1511,904,17,sub,'M')
 for(let j=0;j<3;j++){
   const size=[64,32,16][j],x=1710+j*106
   fit(a,pics.top,x-size/2,904-size/2,size,size)
   text(size,x+size/2+8,904,14,white,'M')
 }
 for(let j=0;j<3;j++){
  const x=[0,768,1316][j],w=[768,548,684][j]
  rect(x,951,w,431,'#101e29',stroke)
  text(['SIDE PROFILE','FRONT','REAR QUARTER'][j],x+32,989,17,sub,'M')
  fit(a,pics[['profile','front','rear'][j]],x+34,1032,w-68,306)
 }
 text('VISUAL NOTES',40,1432,19,f.color,'B')
 text('STUDIO LIGHTING ABOVE     /     ORTHOGRAPHIC VIEWS BELOW',1960,1432,16,sub,'M','right')
 f.notes.forEach((s,i)=>{
  const x=40+653*i
  text(s,x,1480,19,white,'S','left',620)
 })
 line([40,1526,1960,1526],stroke)
 text('glTF 2.0    /    '+f.tri.toLocaleString('en-US')+' TRIANGLES    /    PBR    /    1024² EMBEDDED COLOR',40,1564,16,sub,'M')
 text(f.id+'.glb',1960,1564,18,f.color,'M','right')
 a.save('../review/'+f.id+'.png')
}
fs.mkdirSync('../review',{recursive:true})
guide()
for(const s of samples)proof(s)
