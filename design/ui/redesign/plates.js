// Authored at 1 CSS px per output pixel. These are static design studies.
const canvas=document.querySelector('canvas'), g=canvas.getContext('2d')
const nav=document.querySelector('nav')
const path='../../maps/channel/'
const img=src=>{const a=new Image();a.src=src;return a.decode().then(()=>a)}
const get=src=>fetch(src).then(r=>r.json())
const [map,shade,relief,atlas]=await Promise.all([get(path+'provinces.geojson'),img(path+'shade.webp'),img('../../../public/earth/relief.webp'),get('../../../public/earth/territories.geojson'),document.fonts.load('14px Plex')])
const bg='#0d1319',panel='#151d25',tile='#22303c',rule='#405568',white='#eef3f6',dim='#c2d1dd',blue='#81ceff',mint='#70e4ca',gold='#ffce79',pink='#fe9288',violet='#d8acff',ink='#09111a'
let W,H,small
function box(x,y,w,h,fill,edge){
  if(fill){g.fillStyle=fill;g.fillRect(x,y,w,h)}
  if(edge){g.strokeStyle=edge;g.lineWidth=1;g.strokeRect(x+.5,y+.5,w-1,h-1)}
}
function txt(t,x,y,size=15,color=white,weight=500,align='left',mono=false,max=Infinity){
  g.font=(mono?'500':weight)+' '+size+'px '+(mono?'Plex':'"Segoe UI",sans-serif')
  g.textBaseline='middle';g.textAlign=align;g.fillStyle=color
  const width=g.measureText(t).width
  if(width>max*1.15)console.warn('tight',t,width,max)
  g.fillText(t,x,y,Math.min(width+.1,max))
}
const mid=(t,x,y,s=15,c=white,b=600,max)=>txt(t,x,y,s,c,b,'center',false,max)
const num=(t,x,y,s=14,c=dim,align='left')=>txt(t,x,y,s,c,500,align,true)
function form(p,fill,edge,width=1,dash=[]){
  if(fill){g.fillStyle=fill;g.fill(p,'evenodd')}
  if(edge){g.strokeStyle=edge;g.lineJoin='round';g.lineCap='round';g.lineWidth=width;g.setLineDash(dash);g.stroke(p);g.setLineDash([])}
}
function line(pts,col,w=1,dash=[],fill){
  const p=new Path2D()
  for(const [x,y] of pts)p.lineTo(x,y)
  if(fill)p.closePath()
  form(p,fill,col,w,dash)
}
function circle(x,y,r,fill,col,width=1,dash=[]){const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);form(p,fill,col,width,dash)}
function local(x,y,f,a=0,s=1){g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);f();g.restore()}
function badge(t,x,y,col=dim,size=14){
  const w=t.length*size*.602+22
  box(x-w/2,y-13,w,26,ink,col+'88');num(t,x,y,size,col,'center')
}
function bar(x,y,w,k,color=mint,h=5){box(x,y,w,h,'#354858');box(x,y,Math.round(w*k),h,color)}
function heading(n,name,note){
  box(0,0,W,H,bg);box(0,0,W,115,panel)
  num('STARFORGE    /    THEATER COMMAND     •     PHASE 00',40,27,15,blue)
  txt(name,40,75,35,white,600)
  txt(note,W-42,77,17,dim,500,'right')
  num('VISUAL STANDARD   /   '+n,W-42,27,14,blue,'right')
  box(0,114,W,1,rule)
}
// Each mark lives in its own 24-unit square. Same ink weight across both sets.
const symbols={
 'Line':'M3 5V19M21 5V19M3 12H21M12 8V16',
 'Assault':'M2 17L12 6L22 17M6 21L12 14L18 21',
 'Mobile':'M3 4L11 12L3 20M12 4L20 12L12 20',
 'Garrison':'M3 4H21V13L12 21L3 13ZM7 9H17M12 9V15',
 'Special':'M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z',
 'Infantry':'M4 4L20 20M20 4L4 20M12 1V6',
 'Mountain':'M1 19L9 5L14 13L18 8L23 19ZM7 10L10 12L12 10',
 'Marines':'M12 3V18M7 8H17M2 12Q12 27 22 12M2 16V12H6M18 12H22V16',
 'Airborne':'M2 11A10 8 0 0 1 22 11ZM3 11L12 21L21 11M12 3V21',
 'Special forces':'M12 1L16 10L12 23L8 10ZM2 8L6 14M22 8L18 14',
 'Motorized':'M2 6H14V15H2ZM14 9H19L22 15H14M8 19A2 2 0 1 1 4 19A2 2 0 1 1 8 19M20 19A2 2 0 1 1 16 19A2 2 0 1 1 20 19',
 'Mechanized':'M5 6H19Q26 12 19 18H5Q-2 12 5 6ZM7 6L17 18M17 6L7 18',
 'Tank':'M6 7H18A5 5 0 0 1 18 17H6A5 5 0 0 1 6 7ZM12 12L21 3',
 'Artillery':'M4 19L20 3M12 3H20V11M5 13A4 4 0 1 0 11 19M14 16L19 21',
 'Rocket artillery':'M2 15L14 3M7 20L19 8M15 20L22 13M10 3H14V7M15 8H19V12',
 'Anti-tank':'M2 5L12 19L22 5M6 12H18M12 2V9',
 'Air defense':'M2 18Q12 0 22 18M12 5V21M8 8L12 3L16 8',
 'Attack helicopter':'M2 5H22M12 5V10M3 10H15L21 15H9ZM2 7V13M10 19H20',
 'Home guard':'M3 11L12 3L21 11V20H3ZM9 20V13H15V20',
 'Warrior':'M3 4Q2 16 12 21Q22 16 21 4L12 15ZM12 2V10',
 'Skimmer':'M1 5L12 10L23 5L17 14L12 12L7 14ZM6 19Q12 15 18 19',
 'Walker':'M1 21L5 9L12 3L19 9L23 21M7 21L12 10L17 21M6 9H18',
 'Siege':'M2 16L8 12L4 5L12 9L20 5L16 12L22 16L12 21ZM12 1V5',
 'Sky':'M12 22Q9 11 1 3L10 7L12 3L14 7L23 3Q15 11 12 22Z',
 'Mixed':'M1 6L9 9L12 1L15 9L23 6L17 17L12 23L7 17ZM8 13L12 17L16 13',
 'Engineers':'M2 18V9H22V18M6 18Q12 5 18 18M6 5V9M18 5V9',
 'Reconnaissance':'M1 12Q12 -3 23 12Q12 27 1 12ZM16 12A4 4 0 1 0 8 12A4 4 0 1 0 16 12',
 'Signals':'M4 21L13 4L12 13H20L11 21M5 4L2 11',
 'Field hospital':'M8 2H16V8H22V16H16V22H8V16H2V8H8Z',
 'Logistics':'M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22',
 'Maintenance':'M17 2L12 7L17 12L22 7Q23 16 14 15L6 22L2 18L9 10Q8 1 17 2Z',
 'Field artillery':'M2 19H22M5 14L17 2M11 14L22 3',
 'Military police':'M2 3H22V12L12 22L2 12ZM7 7L12 13L17 7',
 'Unknown':'M6 7Q7 2 12 2Q21 2 17 10L12 14V16M12 20V21'
}
const orders=['M3 12H20M14 5L21 12L14 19','M3 21L20 4M9 4H20V15','M21 19L13 12L21 5M12 19L4 12L12 5','M2 19H22M4 16L17 3M12 3L18 9','M5 6H19V19H5ZM2 22L22 2','M2 14L10 10L12 2L14 10L22 14M4 20L12 16L20 20','M5 4L19 13L12 14L9 21Z','M6 3H18V12L12 20L6 12ZM12 20V23']
function glyph(name,x,y,size=23,col=white){
  const d=symbols[name]||name
  local(x,y,()=>{g.translate(-12,-12);form(new Path2D(d),null,col,size<16?3:2.2)},0,size/24)
}
const status=['Moving','Attacking','Retreating','Digging in','No supply','Air attack','Direct','Pinned']
const sizes=[[46,32],[63,43],[84,56]]
function counter(x,y,name,enemy=false,sz=1,count=0,act=0,xp=2,second=-1,co=.76,st=.92){
 const [w,h]=sizes[sz],k=w/2,v=h/2,a=enemy?violet:blue,cut=enemy?w*.15:0
 local(x,y,()=>{
   const frame=enemy?[[-k,0],[-k+cut,-v],[k-cut,-v],[k,0],[k-cut,v],[-k+cut,v]]:[[-k,-v],[k,-v],[k,v],[-k,v]]
   line(frame,ink,5,[],ink);line(frame,a,1.7,[],enemy?'#2f223f':'#132a3e')
   if(!enemy)box(-k+2,-v+2,3,h-4,blue)
   const u=k-6-cut*.65,unknown=name==='Unknown',bh=sz===0?2:3
   if(!unknown){
     bar(-u,v-2*bh-4,u*2,co,mint,bh);bar(-u,v-bh-2,u*2,st,gold,bh)
     for(let j=0;j<=xp;j++){
       const t=(j-xp/2)*(sz+5)
       line([[t-2,-v+4],[t,-v+2],[t+2,-v+4]],a,1.4)
     }
   }
   if(symbols[name])glyph(name,count?-u*.41:0,unknown?0:-2,[15,21,29][sz],white)
   else mid(name,-11,-2,14,blue,700)
   if(count)mid(count,u*.48+1,unknown?0:-1,unknown?13:12+sz*3,white,700,unknown?32:24)
   if(act>=0&&!unknown)for(const [i,id] of [act,second].entries()){
     if(id<0)continue
     const xx=k-1-i*(14+sz*2),yy=-v
     circle(xx,yy,7+sz,ink,rule)
     glyph(orders[id],xx,yy,11+sz*2,id===4||id===5?pink:gold)
   }
 })
}
function counterPlate(support=false){
 heading(support?'18B':'18A',support?'Attachments & signals':'Formation counters','Cyan rectangle  /  Earth      •      Faceted violet  /  Elven      •      46 × 32     63 × 43     84 × 56')
 const names=Object.keys(symbols)
 const sets=support?[names.slice(25,32).concat(['Air defense','Anti-tank','Military police']),status,[]]:
 [names.slice(0,10),names.slice(10,19),names.slice(19,25).concat(names.slice(0,4))]
 const heads=support?['SUPPORT COMPANIES','STATE ICONS','READING THE FRAME']:['EARTH   /   ROLE & INFANTRY','EARTH   /   LINE BATTALIONS','ELVEN   /   HOST & ROLE']
 sets.forEach((rows,i)=>{
   const x=38+i*624
   num(heads[i],x,154,16,blue)
   rows.forEach((name,j)=>{
     const y=226+j*80
     box(x,y-38,595,76,j%2?panel:'#19232e')
     if(support&&i===1){
       glyph(orders[j],x+40,y,27,j===4||j===5?pink:gold)
       txt(name,x+77,y,18)
     }else txt(name,x+18,y,18)
     for(let t=0;t<3;t++)counter(x+[282,391,526][t],y+2,support&&i===1?'Line':name,i===2,t,t===1?7:0,j%8,j%5,t===2&&i!==1?(j+2)%7:-1)
   })
 })
 if(!support){
   box(662,908,595,76,panel)
   txt('Special  /  Elven',680,946,18)
   for(let t=0;t<3;t++)counter(662+[282,391,526][t],946,'Special',true,t,t===1?3:0,4,4)
 }else{
   const x=1286
   counter(x+72,243,'Unknown',true,2,'4–7',-1)
   txt('Unconfirmed host count',x+152,244,18)
   for(const [i,n] of ['Green','Trained','Seasoned','Veteran','Elite'].entries()){
      counter(x+72,346+i*80,'Tank',false,2,0,-1,i)
      txt(n,x+152,346+i*80,18)
   }
   for(const [i,t] of ['Cohesion    /    upper bar','Strength    /    lower bar'].entries()){
     bar(x+25,767+i*50,92,i?.9:.6,i?gold:mint,7);txt(t,x+152,771+i*50,18)
   }
   counter(x+72,916,'AR',false,2,22,3,3)
   txt('Army    /    initials & division count',x+152,917,18)
 }
 num('01     /     EXPOSURE AT NATIVE SIZE',40,1031,14,dim)
 txt(support?'One to five chevrons indicate experience. Hidden enemy statistics stay blank.':'Glance, theater and inspection sizes. Support roles and state key on sheet 18B.',1880,1031,16,dim,500,'right')
}


// Geography is projected from the committed polygons. Operations are illustrative.
const provinces=map.features.map(f=>f.properties),lookup=Object.fromEntries(provinces.map(p=>[p.id,p]))
function segments(geometry){
 const out=[]
 function walk(a){if(typeof a[0][0]==='number')out.push(a);else a.forEach(walk)}
 walk(geometry.coordinates);return out
}
function geographic(geo,project){
 const p=new Path2D()
 for(const l of segments(geo))l.forEach((v,i)=>i?p.lineTo(...project(...v)):p.moveTo(...project(...v)))
 return p
}
const hues={plains:'#596d54',urban:'#96755f',forest:'#324f45',marsh:'#416865',mountains:'#847c71',hills:'#827459',sea:'#15384e'}
function region(x,y,w,h,a,b,s){
 const project=(u,v)=>[x+w/2+(u-a)*s*.67,y+h/2+(b-v)*s]
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
 box(x,y,w,h,'#102b3a')
 for(const f of map.features)form(geographic(f.geometry,project),hues[f.properties.terrain])
 g.globalCompositeOperation='overlay';g.globalAlpha=.84;g.drawImage(shade,...project(-6,55),17*s*.67,14*s)
 g.globalCompositeOperation='source-over';g.globalAlpha=1
 for(const tier of [false,true])for(const e of map.borders){
   if(!!e.river!==tier||e.type==='strait')continue
   const p=geographic(e.geometry,project)
   const state=lookup[e.a].state!==lookup[e.b].state
   if(e.river){
     const d=(e.type==='river_major'?3:1.5)*(s>400?1.55:1)
     form(p,null,'#092937',d+2.5);form(p,null,'#7edaff',d)
   }else form(p,null,e.type==='coast'?'#8ebec8':e.type==='sea'?'#8bbfde49':state?'#dcccc29f':'#101c2399',state?1.7:1)
 }
 for(let j=x;j<x+w;j+=94)box(j,y,1,h,'#c8edff0e')
 for(let j=y;j<y+h;j+=94)box(x,j,w,1,'#c8edff0e')
 box(x,y,w,h,'#06182221')
 g.restore()
 return project
}
function ribbon(pts,color,width,dash=[]){
 line(pts,ink+'ce',width+3,dash);line(pts,color,width,dash)
}
function along(points,gap,draw,offset=gap/2){
 let t=offset
 for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[u,v]=points[i],d=Math.hypot(u-x,v-y)
   for(;t<d;t+=gap)local(x+(u-x)*t/d,y+(v-y)*t/d,draw,Math.atan2(v-y,u-x))
   t-=d
 }
}
const postures=['Hold','Defend','Delay','Probe','Attack','Screen']
function front(pts,kind=1,col=blue,enemy=false){
 if(enemy){
   line(pts,'#682e3b9a',21)
   along(pts,8,()=>line([[-4,-9],[4,9]],pink,1.6));return
 }
 ribbon(pts,col,[10,6,5,4,7,4][kind],kind===5?[11,8]:[])
 along(pts,33,()=>{
   line([[0,0],[0,8]],col,2.5)
   if(kind===0)line([[-6,0],[-6,8]],col,2.5)
   if(kind===2)line([[-5,7],[0,13],[5,7]],gold,2)
   if(kind===3)circle(0,-8,3,ink,col,2)
   if(kind===4)line([[-6,-6],[0,-13],[6,-6]],col,3)
 })
}
function defensive(pts,occupied=true,levels=3,spacing=26){
 ribbon(pts,gold,3)
 along(pts,spacing,()=>line([[-7,0],[0,-10],[7,0]],gold,2,[],occupied?gold:ink))
 along(pts,spacing*4,()=>{for(let j=0;j<5;j++)circle(j*7-14,9,2.7,j<levels?gold:ink,'#332a25')})
}
function arrow(pts,color,kind='move'){
 const [x,y]=pts.at(-1),[u,v]=pts.at(-2)
 const wide=kind==='offensive'||kind==='waiting',dash=['rail','withdraw'].includes(kind)?[8,6]:[]
 const d=wide?28:kind==='effort'?11:9
 const a=Math.atan2(y-v,x-u)
 const body=[...pts.slice(0,-1),[x-d*Math.cos(a),y-d*Math.sin(a)]]
 if(wide){
   line(body,color,36);line(body,kind==='waiting'?'#415164':'#2688a5',31)
 }else ribbon(body,color,kind==='effort'?6:2.7,dash)
 local(x,y,()=>line([[0,0],[-d*1.5,-d],[-d,0],[-d*1.5,d]],color,2,[],wide?kind==='waiting'?'#415164':'#2688a5':color),a)
}
function battle(x,y,value,angle=0){
 local(x,y,()=>{
   line([[20,-14],[42,0],[20,14]],ink,3,[],gold)
   circle(0,0,28,ink,pink,5)
   const p=new Path2D();p.arc(0,0,28,-Math.PI/2,Math.PI*(value/50-.5))
   form(p,null,mint,5)
 },angle)
 num(value,x,y,20,white,'center');circle(x+20,y+22,11,ink,gold)
 glyph('M2 9Q6 5 12 9T22 9M2 16Q6 12 12 16T22 16',x+20,y+22,16,gold)
}
function stylePlate(){
 heading('19','Fronts, lines & movement','Theater scale    /    Ink follows the assigned army. Direction and rhythm carry the order.')
 const captions=[...postures.map(n=>'Front   /   '+n),'Enemy front','Prepared   /   occupied','Prepared   /   vacant','Withdrawal link','Offensive   /   waiting','Offensive   /   executing','Main effort','Phase line & objective','Pocket','Garrison','Reserve rally','Move   /   attack   /   retreat','Strategic rail','Battle   /   river crossing']
 captions.forEach((n,i)=>{
   const x=32+i%4*468,y=135+181*Math.floor(i/4)
   box(x,y,451,166,panel,rule)
   num(('0'+(i+1)).slice(-2),x+15,y+20,14,blue)
   txt(n,x+53,y+20,17,white,600)
   region(x+1,y+40,449,125,1.28+(i%4)*.56,49.25-Math.floor(i/4)*.18,138)
   local(x+226,y+105,()=>{
     const pts=[[-185,18],[-96,7],[-36,-16],[56,-4],[116,-19],[185,-16]]
     if(i<=6)front(pts,i,blue,i===6)
     if(i===7||i===8){defensive(pts,i===7,i===7?4:2);badge('SEINE',-130,-25)}
     if(i===9){defensive([[-180,-40],[-160,41]]);defensive([[156,-40],[177,44]],false);arrow([[-142,0],[143,0]],gold,'withdraw');badge('Cohesion < 40%',0,-18,gold)}
     if(i>=10&&i<=13){
       g.globalAlpha=i===10?.58:.88;arrow([[-172,15],[-63,12],[20,-9],[142,-11]],blue,i===10?'waiting':'offensive');g.globalAlpha=1
       if(i===12)arrow([[-163,15],[-63,12],[20,-9],[135,-11]],'#fff6ce','effort')
       if(i===13){ribbon([[-21,-47],[-7,41]],white,2,[6,6]);badge('II',-43,-37);circle(166,-11,26,null,gold,3)}
     }
     if(i===14){line([[-142,1],[-94,-40],[45,-45],[141,-7],[109,36],[-37,43]],pink,3,[],'#642d4099');badge('7 hosts  /  2 days',0,0,pink)}
     if(i===15){line([[-116,28],[-150,-30],[75,-44],[159,-3],[105,39]],blue,1,[],'#81ceff33');for(let x of [-89,0,88])glyph('Garrison',x,0,31,white)}
     if(i===16){circle(0,0,45,'#16263b66',mint,3,[1,7]);counter(0,0,'Mobile',false,0,3,-1)}
     if(i===17)for(const [j,c] of [blue,pink,gold].entries()){const d=j===2?-1:1;arrow([[-174*d,j*32-31],[176*d,j*32-31]],c)}
     if(i===18){line(pts,dim,6);along(pts,9,()=>line([[0,-6],[0,6]],ink,2));arrow(pts,blue,'rail')}
     if(i===19){front(pts);battle(0,0,64,-.9)}
   })
 })
}


const tools=['M3 6V18M21 6V18M3 12L12 8L21 12M12 8V14','M1 17L6 7L12 17L18 7L23 17Z','M2 5H18L22 9V15L18 19H3M9 13L3 19L9 24','M2 16L13 5L16 8L22 2V14L19 11L8 22Z','M3 21L20 4M9 4H20V15','Garrison','M4 7L12 2L20 7V17L12 22L4 17ZM9 12H15','Marines','Airborne','M2 21L7 14L10 17L2 21M8 12L18 2L22 6L12 16Z','M4 20L8 13L18 3L22 7L12 17ZM3 21H21','M2 4H11V13H2ZM13 11H22V20H13Z','M4 6H20M8 6V3H16V6M6 9L8 21H16L18 9']
const screens=['Government','Research','Doctrine','Industry','Production','Recruit','Logistics','Air','Naval','Home front','Intel','Dispatch']
const icons=['M2 9L12 3L22 9ZM5 12V18M12 12V18M19 12V18M2 21H22','M8 3H16M10 3V10L3 21H21L14 10V3M8 15H16','M2 4L12 7L22 4V17L12 20L2 17ZM12 7V20','M2 21V3H6L7 12L14 7V12L22 7V21ZM7 16H9M14 16H16','Maintenance','Infantry','Logistics','M12 2L14 9L22 14V16L14 14L15 21H9L10 14L2 16V14L10 9Z','Marines','Home guard','Reconnaissance','M4 3H20V21H4ZM8 8H16M8 12H16M8 16H13']
function portrait(x,y,s,i){
 const skin=['#c9906b','#9a644a','#d6a788','#ac7452','#d7af88'][i],hair=['#394553','#171d26','#baa58e','#302727','#70503b'][i]
 local(x,y,()=>{
   g.beginPath();g.rect(0,0,64,72);g.clip()
   box(0,0,64,72,'#35495a')
   for(let k=-64;k<66;k+=8)line([[k,72],[k+65,0]],'#486073')
   const poly=(pts,col)=>line(pts,null,0,[],col)
   poly([[0,72],[3,58],[23,50],[40,49],[60,57],[67,72]],'#192935')
   poly([[23,40],[39,39],[41,54],[33,62],[22,52]],skin)
   poly([[16,27],[19,13],[41,9],[48,22],[44,42],[36,50],[30,50],[20,41]],skin)
   poly([[17,30],[18,17],[27,21],[27,32],[31,38],[26,43],[37,49],[29,50],[20,42]],'#47262265')
   poly([[30,36],[35,27],[38,38],[32,38]],'#764534')
   poly([[17,34],[12,20],[18,8],[30,4],[45,8],[50,16],[47,28],[42,17],[25,19],[20,32]],hair)
   if(i%2===0)poly([[11,14],[9,9],[38,1],[55,9],[44,16],[27,15],[18,21]],'#192a39')
   if(i===0||i===4)circle(38,9,3,gold)
   line([[23,27],[30,28]],hair,2);line([[38,27],[43,26]],hair,2)
   line([[25,30],[29,30]],ink,1.6);line([[38,30],[42,30]],ink,1.6)
   line([[30,42],[38,42]],'#643832',1.6)
   poly([[22,50],[33,61],[43,50],[35,72],[29,72]],dim)
   poly([[11,55],[21,50],[32,72],[17,61],[21,59]],'#334757')
   poly([[53,55],[43,50],[33,72],[48,61],[44,59]],'#334757')
   box(7,58,8,3,gold);box(50,58,8,3,gold)
 },0,s/64)
}
function chrome(view){
 const world=view===1
 box(0,0,W,84,bg);box(0,0,W,52,panel)
 glyph('Special',29,26,30,blue);txt('STARFORGE',54,26,small?15:18,blue,700)
 const stats=[['MORALE','74  Steady ↗'],['UNITY','81  United →'],['MANDATE','146   +2/d'],['MANPOWER','2.4M / 5.1M'],['INDUSTRY','68 / 91 / 23'],['FUEL','620k · 39d'],['DOLLARS','$8,540   +96'],['XP · L/A/N','78 / 45 / 19'],['COMMAND','76 / 100']]
 const start=small?158:207,d=(W-start-(small?218:265))/9
 stats.forEach(([k,v],i)=>{
   const x=start+i*d
   box(x,8,1,36,rule);txt(k,x+10,14,13,dim,600);txt(v,x+10,35,small?14:16,i<2?mint:white,600,'left',false,d-13)
 })
 num('DAY 167   06:00',W-(small?207:250),15,15,white)
 num('Ⅱ    1×   2×   5×   10×   24×',W-16,37,small?12:14,gold,'right')
 num('PAUSED',W-15,14,13,gold,'right')
 box(0,52,W,1,rule);box(0,83,W,1,rule)
 num('EARTH    /    '+(world?'WORLD':'WESTERN EUROPE'),18,68,14,blue)
 txt('Assault 3 of 10 in 16d     /     Adapted     /     6 cities held     /     3 fleets in orbit',small?276:402,68,small?14:15,dim)
 for(let i=0;i<4;i++){glyph([orders[4],icons[1],tools[0],icons[11]][i],W-228+i*59,68,17,i===0?pink:gold);num([3,1,2,4][i],W-210+i*59,68,13)}
 const foot=H-(small?105:136),rail=small?58:86,step=(foot-84)/screens.length
 box(0,84,rail,foot-84,panel,rule)
 screens.forEach((s,i)=>{
   const y=84+step*(i+.5)
   glyph(icons[i],rail/2-(small?7:0),y-(small?0:10),small?21:24,i===1?gold:dim)
   if(!small)mid(s,rail/2,y+14,13,dim)
   num(i===11?'D':'F'+(i+1),rail-4,y-(small?0:step*.31),small?11:10,blue,'right')
 })
 box(0,foot,W,H-foot,bg,rule)
 const minimap=small?176:238
 num('LAND    /    AIR    /    NAVAL',18,foot+18,13,blue)
 txt('European Theater    ›    Western Group     5 armies   ·   96 divisions',small?275:352,foot+18,small?14:16,white,600)
 num('＋  NEW ARMY',W-minimap-24,foot+18,14,dim,'right')
 const cw=(W-minimap-24)/5
 ;['I   ·   Renaud','II   ·   Okafor','III   ·   Scholz','IV   ·   Mehta','V   ·   Ward'].forEach((s,i)=>{
   const x=12+cw*i,y=foot+36,h=H-y-9,sz=small?43:64
   box(x,y,cw-8,h,!i&&!world?'#20394b':panel,!i&&!world?blue:rule)
   box(x,y,4,h,[blue,gold,mint,violet,'#a7b9cc'][i])
   portrait(x+9,y+6,sz,i)
   const a=x+sz+18
   txt(s,a,y+(small?13:19),small?14:18,white,650)
   num([22,16,20,14,24][i]+'/24',x+cw-20,y+(small?13:19),small?12:15,dim,'right')
   glyph(tools[[0,6,1,5,0][i]],a+9,y+(small?32:45),17,i===4?pink:blue)
   txt(['Defending','Reserve','Digging in','Garrison','Low supply'][i],a+24,y+(small?32:45),small?13:15,i===4?pink:dim)
   bar(a,y+h-16,cw-sz-43,[.72,.97,.65,.8,.51][i],mint,4);bar(a,y+h-9,cw-sz-43,.91,gold,4)
 })
 const x=W-minimap
 g.drawImage(relief,x,foot+7,minimap-10,H-foot-16)
 box(x+minimap*.47,foot+(H-foot)*.2,24,15,null,gold)
 const modeW=small?317:440
 box(W-modeW-14,foot-51,modeW,40,bg,rule)
 for(let i=0;i<10;i++){
    const a=W-modeW-14+(i+.5)*modeW/10
    if(!i)box(a-15,foot-46,30,30,'#305372')
    glyph([tools[0],'Mountain','Logistics',icons[3],icons[7],'Marines',tools[1],'Home guard','Reconnaissance','Signals'][i],a,foot-31,17,i?dim:blue)
 }
 badge('1  OPERATIONS',W-modeW/2-14,foot-68,blue,13)
}
function armyPanel(){
 const x=small?69:105,y=small?95:104,w=small?267:346,h=small?472:668
 box(x,y,w,h,panel,rule);box(x,y,w,4,blue)
 local(x,y,()=>{
   num('I ARMY    /    WESTERN GROUP',16,25,14,blue)
   portrait(16,48,small?52:74,0)
   const a=small?80:105
   txt('Aline Renaud',a,61,small?20:24,white,600)
   txt('General  ·  River specialist',a,89,small?13:15,dim)
   num('ATK 6   DEF 8   PLN 7   LOG 5',16,small?126:155,small?13:15,dim)
   const k=small?155:193
   txt('22 / 24 divisions',16,k,17,white,600);txt('Seasoned',w-16,k,14,gold,500,'right')
   for(let i=0;i<3;i++){
     let b=k+29+i*(small?21:25)
     txt(['Cohesion','Strength','Supply'][i],16,b,14,dim)
     bar(94,b-3,w-163,[.72,.91,.64][i],[mint,gold,blue][i],6)
     num(['72%','91%','64%'][i],w-16,b,14,white,'right')
   }
   const t=small?245:298
   box(0,t,w,1,rule)
   num('ORDERS    /    02',16,t+24,14,blue)
   glyph(tools[0],26,t+57,21,blue);txt('Somme front',47,t+57,16,white,600)
   txt('Active',w-15,t+57,14,mint,600,'right')
   txt('The eastern flank needs 2 divisions.',16,t+83,small?13:15,gold)
   glyph(tools[2],26,t+119,21,gold);txt('Seine line',47,t+119,16,white,600)
   txt('Waiting',w-15,t+119,14,dim,600,'right')
   txt('Fall back below 40% cohesion.',16,t+145,small?13:15,dim)
   if(!small){
     box(0,470,w,1,rule);num('DIVISIONS    /    22',16,493,14,blue);txt('Filter  ▾',w-18,493,14,dim,600,'right')
     for(let i=0;i<3;i++){
       const y=536+i*49
       counter(46,y,['Line','Tank','Mechanized'][i],false,0,0,i,2)
       txt(['14th Infantry','3rd Armored','8th Mechanized'][i],86,y,15)
       txt(['Beauvais','Soissons','Reims'][i],w-15,y,14,dim,600,'right')
     }
   }else{box(12,427,w-24,33,tile,rule);mid('View all 22 divisions   ›',w/2,443,14)}
 })
}
function toolbar(){
 const foot=H-(small?105:136),x=small?69:105,w=W-x-(small?350:482),y=foot-(small?84:103)
 box(x,y,w,foot-y-9,bg,rule)
 const step=(w-(small?190:255))/13
 const names=['Front','Line','Withdraw','Offense','Effort','Guard','Reserve','Landing','Air drop','Posture','Edit','Assign','Delete']
 tools.forEach((a,i)=>{
   const xx=x+step*i
   if([0,9].includes(i))box(xx+3,y+5,step-4,foot-y-19,i?tile:'#28475e',i?rule:blue)
   glyph(a,xx+step/2,y+(small?24:32),small?21:26,i===12?pink:white)
   mid(names[i],xx+step/2,y+(small?45:57),13,dim,600,step-3)
   num('FLWOMGRNBPEAX'[i],xx+step/2,y+(small?62:77),12,blue,'center')
 })
 const d=small?110:148,xx=x+13*step+5
 box(xx,y+7,d,foot-y-23,blue)
 circle(xx+23,y+(small?37:47),15,null,'#5f9bbd',4)
 const ring=new Path2D();ring.arc(xx+23,y+(small?37:47),15,-1.57,3.2);form(ring,null,ink,4)
 mid('76',xx+23,y+(small?37:47),12,ink)
 mid('Execute',xx+d*.66,y+(small?29:38),small?14:18,ink,700)
 mid('Enter',xx+d*.66,y+(small?48:59),13,ink)
 mid('Tempo  T',xx+d+(small?37:49),y+25,13,dim)
 mid('Steady ▾',xx+d+(small?37:49),y+51,14,white)
}


function city(name,x,y,core=false){
 circle(x,y,core?5:3.5,core?gold:white,ink,2)
 g.save();g.lineWidth=4;g.strokeStyle=ink;g.font='600 '+(core?20:16)+'px Segoe UI';g.textAlign='center';g.textBaseline='middle'
 g.strokeText(name,x,y+18);g.fillStyle=core?gold:white;g.fillText(name,x,y+18);g.restore()
}
function feed(){
 const x=W-306,y=106
 box(x,y,284,305,panel,rule);num('OPERATIONS   /   04',x+15,y+23,14,blue)
 for(let i=0;i<4;i++){
   const a=y+46+62*i
   box(x,a,284,1,rule)
   glyph([orders[4],tools[0],icons[1],tools[6]][i],x+26,a+30,21,[pink,gold,blue,mint][i])
   txt(['Low supply near Reims','Somme front under fire','Research slot idle','Reserve in position'][i],x+49,a+20,15,white,600)
   num(['05:58   /   Logistics','05:40   /   I Army','05:00   /   Science','04:30   /   II Army'][i],x+49,a+42,13,dim)
 }
}
function worldPlate(){
 box(0,0,W,H,'#081722')
 const project=(a,b)=>[W*.495+a*4.96,H*.49-b*4.6]
 g.drawImage(relief,...project(-180,90),360*4.96,180*4.6)
 box(0,0,W,H,'#0b192744')
 for(const f of atlas.features)if(f.properties.kind!=='sea')form(geographic(f.geometry,project),null,'#dcf1f887',1)
 for(const [i,[x,y]] of [[539,337],[712,635],[970,302],[982,522],[1316,413],[1603,426]].entries()){
   const pts=[
     [[-45,6],[-28,-4],[-15,-4],[5,-17],[22,-8],[54,-15]],
     [[-43,-13],[-31,6],[-9,11],[2,6],[22,14],[39,4]],
     [[-35,5],[-23,-8],[2,-9],[17,-17],[26,1],[43,9]],
     [[-55,14],[-25,-12],[-11,-6],[9,-11],[30,-2],[60,0]],
     [[-48,5],[-27,5],[4,-18],[24,-13],[47,1]],
     [[-70,-6],[-56,-2],[-45,-8],[-33,-3],[0,-16],[14,-9]]
   ][i].map(([a,b])=>[x+a,y+b])
   front(pts.map(([a,b])=>[a,b-10]),1,pink,true);front(pts)
   counter(x,y+39,['JM','SO','AR','KO','PM','YN'][i],false,2,[18,21,22,15,19,23][i],i%4,2)
   counter(x-(i===5?52:10),y-55,'Unknown',true,1,['6–9','3–5','7–9','4–6','5–8','3–6'][i],-1)
   if(i%2===0){circle(x+64,y,15,ink,gold,2);num(i+2,x+64,y,15,gold,'center')}
 }
 for(const [n,x,y] of [['NORTH ATLANTIC',758,393],['INDIAN OCEAN',1335,638],['SOUTH ATLANTIC',865,703],['NORTH PACIFIC',282,414]])num(n,x,y,15,'#a1c1d4','center')
 box(112,112,304,105,panel,rule);num('GLOBAL SITUATION',130,135,14,blue)
 txt('6 active fronts',130,172,26,white,600);txt('12 battles   ·   3 supply warnings',130,199,15,gold)
 feed();chrome(1)
}
function theaterPlate(){
 const s=H*(small?.165:.18),proj=region(0,0,W,H,2.06,small?49.35:49.28,s)
 const paths=id=>segments(map.borders.find(b=>b.id===id).geometry).map(l=>l.map(v=>proj(...v)))
 for(const f of map.features){
   const [x,y]=f.properties.center
   if(x>.85&&y>49.8&&f.properties.terrain!=='sea')form(geographic(f.geometry,proj),'#a93c533d')
 }
 for(const [id,t] of Object.entries({'0135':2,'0140':2,'0139':2,'0150':0,'0391':0,'0433':1,'0432':1,'0450':5,'0502':5,'0519':5,'0244':5,'0243':5})){
    for(let q of paths('b'+id)){
      if(q[0][0]>q.at(-1)[0])q.reverse()
      front(q.map(([x,y])=>[x,y-14]),1,pink,true);front(q,t)
    }
 }
 for(const id of ['0132','0381','0340','0341','0402','0401','0483','0487']){
   for(let q of paths('b'+id)){
     if(q[0][0]>q.at(-1)[0])q.reverse()
     defensive(q.map(([x,y])=>[x,y+12]),false,3,small?39:34)
   }
 }
 const xy=(a,b)=>proj(a,b)
 const tag=(n,a,b,col)=>badge(n,...xy(a,b),col,small?12:14)
 tag('DELAY',1.05,49.99,blue);tag('HOLD',2.15,50.10,blue);tag('DEFEND',3.38,49.91,blue);tag('SCREEN',4.57,50.05,blue)
 for(const [i,[x,y,n]] of [[.14,49.11,3],[1.94,49.42,5],[2.57,49.3,4],[3.97,49.32,3],[4.88,49.2,3]].entries()){
   counter(...xy(x,y),['Line','Line','Tank','Mechanized','Line'][i],false,small?0:1,n,i===1?1:3,2)
 }
 for(const [i,[x,y]] of [[1.27,50.43],[2.46,50.33],[3.91,50.61],[5.13,50.38]].entries())counter(...xy(x,y),i===2?'Unknown':['Walker','Warrior','','Skimmer'][i],true,1,i===2?'3–5':4,i===2?-1:1)
 const arrowPts=[xy(3.32,49.55),xy(3.32,49.05),xy(2.9,48.31)]
 arrow(arrowPts,gold,'withdraw');tag('Cohesion < 40%',3.39,48.92,gold)
 tag('02   SEINE',1.08,48.68,gold)
 tag('01   SOMME',2.95,51.09,blue)
 const [rx,ry]=proj(1.48,48.13)
 circle(rx,ry,small?34:44,'#15273277',mint,3,[2,7]);counter(rx,ry,'Mobile',false,small?0:1,4,0)
 if(!small)tag('RESERVE',1.43,47.73,mint)
 for(const [n,x,y] of [['LONDON',-.12,51.51],['Calais',1.78,51.04],['Lille',3.18,50.60],['PARIS',2.16,48.62],['Le Mans',.2,48],['Troyes',4.28,48.07],['Chartres',.7,48.39]])city(n,...xy(x,y),n===n.toUpperCase())
 num('ENGLISH   CHANNEL',...xy(-.34,50.34),small?13:16,'#aed4ef','center')
 chrome(2);armyPanel();toolbar()
 if(!small)feed()
 else badge('3 alerts   ›',W-79,112,gold)
}
function closePlate(){
 const project=region(0,0,W,H,-.16,51.43,1060)
 for(const b of map.borders.filter(l=>l.river==='Thames')){
   for(const seg of segments(b.geometry)){
     let pts=seg.map(v=>project(...v))
     if(pts[0][0]>pts.at(-1)[0])pts.reverse()
     defensive(pts.map(([x,y])=>[x,y+13]),true,4)
     front(pts.map(([x,y])=>[x,y-15]),1,pink,true)
   }
 }
 for(const [name,x,y] of [['Windsor',-.62,51.46],['Hounslow',-.37,51.47],['Kingston',-.29,51.36],['Greenwich',.015,51.43],['Gravesend',.41,51.44],['Basildon',.52,51.585],['Watford',-.41,51.67],['Crawley',-.14,51.11],['Reading',-.98,51.46]])city(name,...project(x,y))
 for(const [i,[x,y,k]] of [[-.59,51.61,2],[-.11,51.64,3],[.31,51.62,2],[.69,51.55,1],[-.71,51.29,2],[-.28,51.27,3],[.08,51.32,2],[.56,51.31,2]].entries()){
   const [u,v]=project(x,y)
   for(let j=0;j<k;j++)counter(u+93*(j-(k-1)/2),v,i<4?['Warrior','Walker','Sky'][j]:['Line','Tank','Mechanized'][j],i<4,2,0,(i+j)%7,j+1,-1,.52+j*.19,.9-j*.09)
 }
 arrow([project(.39,51.22),project(.24,51.27),project(.195,51.30)],blue)
 arrow([project(-.1,51.596),project(-.1,51.54)],pink)
 battle(...project(-.1,51.492),64,Math.PI/2)
 badge('THAMES  /  IV',...project(.29,51.39),gold)
 badge('LONDON   •   CORE  50',...project(-.1,51.72),gold)
 chrome(3)
 const x=109,y=111
 box(x,y,316,204,panel,rule)
 num('BATTLE   /   14 HOURS',x+18,y+25,14,blue)
 txt('London crossing',x+18,y+62,25,white,650)
 txt('Major river   ·   Bridge destroyed',x+18,y+98,16,gold)
 bar(x+18,y+125,280,.64,mint,8);box(x+18+179,y+125,101,8,pink)
 txt('64   Holding',x+18,y+155,16,mint,600)
 txt('6 divisions engaged    /    2 in reserve',x+18,y+182,15,dim)
}


const branches=[
 ['Command','Council charter','United Military Conference','Sovereign Commands','Integrated staff','Combined Arms Academy','Joint reserves'],
 ['Industry','Factory census','Arsenal of Earth','Precision Industry','Tooling program','War economy','Salvage economy'],
 ['Society','Civil defense','Total Mobilization','Free Press Charter','Refuge corridors','Shared sacrifice','Emergency powers'],
 ['Science','Research network','Catch Up','Leap Ahead','Orbital tracking','Orbital defense','Space program'],
 ['Intelligence','Listening posts','Observation','Infiltration','Signals bureau','Know your enemy','Covert action'],
 ['Strategy','Strategic review','Fortress Lines','Deep Battle','Hold Everything','Layered defense','Counterpunch']
]
function agendaPlate(){
 box(0,0,W,H,bg);box(0,0,W,82,panel,rule)
 glyph('Special',45,40,36,blue);txt('GOVERNMENT',80,39,21,white,650)
 for(const [i,t] of ['Agenda','Laws','Advisers','National traits'].entries())mid(t,354+i*150,41,17,i?dim:blue)
 box(304,78,100,4,blue)
 num('DAY  084    /    36 DAYS TO CONTACT',1340,42,14,gold)
 badge('Esc   Return to map',1800,40,dim)
 txt('The Council program',38,129,30,white,600)
 num('UNIFIED EARTH    /    6 BRANCHES',40,171,14,blue)
 box(812,114,290,45,panel,rule);glyph('Reconnaissance',839,136,21,dim);txt('Search agendas     /',861,137,16,dim)
 for(const [i,t] of ['−','100%','+','Plan ahead'].entries()){
   let x=[1118,1170,1248,1304][i],w=[44,70,44,145][i]
   box(x,114,w,45,i===3?'#20394b':panel,i===3?blue:rule);mid(t,x+w/2,136,16,i===3?blue:white)
 }
 const styles={done:[mint,'✓  Complete'],active:[blue,'◷  21d left'],open:[white,'Available'],locked:[dim,'Locked'],closed:[pink,'×  Closed'],hidden:['#92a5b8','Undisclosed']}
 const states=['done done closed open locked locked','open locked locked locked locked hidden','open locked locked locked locked locked','open locked locked locked locked hidden','open locked locked locked locked hidden','active locked locked locked locked locked']
 const why=['Staff','Census','Civil defense','Network','Listening posts','Review']
 const marks=['Garrison',icons[3],'Field hospital',icons[1],'Reconnaissance','Assault']
 for(let i=0;i<6;i++){
   const x=32+i*240
   box(x,208,224,710,i===5?'#142431':'#101922')
   box(x,208,224,58,tile);glyph(marks[i],x+27,237,24,i===5?gold:blue)
   txt(branches[i][0],x+51,237,19,white,600)
   line([[x+112,267],[x+112,905]],rule,2)
   const yy=[326,462,554,646,771,868]
   const count=i===5?3:2
   for(let j=1;j<=count;j++){
      line([[x+112,365],[x+112,385],[x+12,385],[x+12,yy[j]],[x+24,yy[j]]],rule,2)
      line([[x+201,yy[j]],[x+213,yy[j]],[x+213,709],[x+112,709],[x+112,721]],rule,2)
   }
   if(i!==5)yy[3]=664
   badge('CHOOSE '+(i===5?'1 OF 3':'1 OF 2'),x+112,393,gold,13)
   for(let j=0;j<6;j++){
     const st=states[i].split(' ')[j], [color,str]=styles[st],isChoice=j>=1&&j<=count
     const cy=yy[j],cx=x+112,w=isChoice?177:204,sel=i===5&&j===1
     box(cx-w/2,cy-39,w,78,st==='active'?'#1d384a':st==='done'?'#18312f':st==='closed'?'#2d2329':panel,sel?gold:st==='locked'?rule:color)
     if(sel)box(cx-w/2-3,cy-42,w+6,84,null,gold)
     if(st==='done'||st==='open'||st==='active')box(cx-w/2,cy-39,4,78,color)
     const name=st==='hidden'?'?   ?   ?':branches[i][j+1]
     const words=name.split(' '),split=name.length>18
     mid(split?words.slice(0,-1).join(' '):name,cx,cy-(split?21:11),16,st==='closed'?dim:white,600,w-12)
     if(split)mid(words.at(-1),cx,cy-3,16,white)
     mid(st==='locked'?'Needs '+(j>count?'prior step':why[i]):str,cx,cy+19,13,color,500,w-10)
     if(st==='active')bar(cx-w/2,cy+34,w,.4,blue)
     if(st==='closed')line([[cx-67,cy-10],[cx+67,cy-10]],pink,1.4)
   }
 }
 box(1494,82,426,998,panel,rule)
 local(1523,0,()=>{
   num('STRATEGY      /      02',0,137,15,blue)
   box(0,174,362,130,'#1b3143',rule)
   for(let j=0;j<10;j++)form(new Path2D('M0 '+(222+j*8)+' Q108 '+(146+j*8)+' 176 '+(224+j*7)+' T362 '+(182+j*8)),null,'#314d61',1)
   defensive([[36,273],[112,251],[205,252],[277,224],[327,230]],true,4)
   glyph('Garrison',180,208,47,white)
   txt('Fortress Lines',0,353,32,white,600)
   num('70 DAYS    /    EXCLUSIVE',0,396,15,gold)
   txt('Requires Strategic review',0,453,18,dim);txt('21 days remaining',0,483,16,blue)
   box(0,517,360,1,rule)
   num('EFFECTS',0,553,14,blue)
   for(const [i,t] of ['Faster fieldworks on prepared lines','Better cohesion during withdrawals','Unlocks Layered defense'].entries()){
     glyph('Mobile',11,594+i*32,14,mint);txt(t,33,594+i*32,17)
   }
   num('CLOSES THESE AGENDAS',0,718,14,pink)
   txt('Deep Battle    /    Hold Everything',0,754,18)
   box(0,801,362,54,blue);mid('Add to plan    +70d',181,828,18,ink)
   num('PLANNED PATH    /    21 DAYS',0,910,14,blue)
   txt('01    Strategic review',0,956,18);num('21d',360,956,16,white,'right')
   bar(0,982,360,.4,blue)
   txt('One agenda at a time',0,1020,15,dim)
 })
 box(32,946,1425,91,panel,rule)
 Object.values(styles).forEach(([c,t],i)=>{box(61+i*235,983,13,13,c);txt(t,87+i*235,990,16,c)})
}
const plates={
 '01-world':['World',worldPlate],'02-theater':['Theater',theaterPlate],'02-compact':['1366 × 768',theaterPlate],
 '03-close':['Close',closePlate],'09-agenda':['Agenda',agendaPlate],
 '18-counters':['Counters',()=>counterPlate()],'18-support':['Support',()=>counterPlate(true)],'19-lines':['Orders',stylePlate]
}
for(const [id,[title]] of Object.entries(plates)){
 const a=document.createElement('a');a.href='#'+id;a.innerText=title;nav.append(a)
}
function paint(){
 const id=location.hash.slice(1)||'02-theater'
 small=id==='02-compact';W=canvas.width=small?1366:1920;H=canvas.height=small?768:1080
 for(const a of nav.querySelectorAll('a'))a.setAttribute('aria-current',a.hash==='#'+id)
 plates[id][1]()
 canvas.dataset.done=id
}
window.onhashchange=paint
paint()
