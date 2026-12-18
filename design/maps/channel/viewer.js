const $=s=>document.querySelector(s)
const canvas=$('canvas'), c=canvas.getContext('2d'),info=$('#info')
const colors={plains:'#768962',forest:'#395f4e',hills:'#978961',mountains:'#a49185',urban:'#af7862',marsh:'#508989',sea:'#15384e'}
const front={plains:80,forest:60,hills:70,mountains:40,urban:60,marsh:50}
for(const [key,col] of Object.entries(colors)){
  $('section').insertAdjacentHTML('beforeend','<div class="row"><span style="--col:'+col+'"></span>'+key[0].toUpperCase()+key.slice(1)+'</div>')
}
function image(src){const i=new Image();i.src=src;return i.decode().then(()=>i)}
const json=src=>fetch(src).then(r=>r.json())
const [data,source,shade,earth]=await Promise.all([json('provinces.geojson'),json('source.json'),image('shade.webp'),image('../../../public/earth/relief.webp')])
function path(g){
  const p=new Path2D()
  function trace(a){
    if(typeof a[0][0]!=='number'){a.forEach(trace);return}
    a.forEach(([x,y],j)=>j?p.lineTo(x,-y):p.moveTo(x,-y))
    if(g.type.includes('Polygon'))p.closePath()
  }
  trace(g.coordinates)
  return p
}
const provinces=data.features.map(f=>({...f.properties,path:path(f.geometry)}))
const byId=new Map(provinces.map(p=>[p.id,p]))
const lines={},rivers={}
for(const b of data.borders){
  if(b.type==='strait')continue
  const p=path(b.geometry)
  const kind=b.type==='land'&&byId.get(b.a).state!==byId.get(b.b).state?'state':b.type
  ;(lines[kind]??=new Path2D()).addPath(p)
  if(b.river){
    const a=b.geometry.type==='LineString'?[b.geometry.coordinates]:b.geometry.coordinates
    ;(rivers[b.river]??=[]).push(...a)
    if(byId.get(b.a).state!==byId.get(b.b).state)lines.state.addPath(p)
  }
}
const countries=Object.values(source.countries).map(path)
const presets=[[0,8,180],[2.25,48,14.7],[1.05,50.32,5.05],[-.28,51.52,1.55]]
const buttons=[...document.querySelectorAll('nav button')]
let w,h,x,y,z,sx,sy,mode=1,drag,hover,requested
function choose(i){
  mode=i;[x,y,z]=presets[i];hover=null;info.hidden=true
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
  draw()
}
buttons.forEach((b,i)=>b.onclick=()=>choose(i))
function project(lon,lat){return [w/2+(lon-x)*sx,h/2+(y-lat)*sy]}
function unproject(a,b){return [x+(a-w/2)/sx,y-(b-h/2)/sy]}
function schedule(){
  if(!requested)requested=requestAnimationFrame(()=>{requested=0;draw()})
}
// Retain terrain and hydrography around the viewport. Only labels and
// selection need repainting during a short drag.
const base=document.createElement('canvas')
let cache
function draw(){
  const d=devicePixelRatio
  w=canvas.clientWidth;h=canvas.clientHeight
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  sy=Math.min(h/z,w/(z*(z>30?2:1.12)));sx=sy*(z>30?1:.68)
  c.setTransform(d,0,0,d,0,0)
  const pad=160
  const key=[w,h,d,sx,sy].join('/')
  if(!cache||key!==cache.key||Math.abs((x-cache.x)*sx)>pad-1||Math.abs((y-cache.y)*sy)>pad-1){
    cache={x,y,key}
    base.width=Math.ceil((w+pad*2)*d)
    base.height=Math.ceil((h+pad*2)*d)
    const c=base.getContext('2d')
    c.setTransform(d,0,0,d,pad*d,pad*d)
    c.fillStyle='#0c2233';c.fillRect(-pad,-pad,w+2*pad,h+2*pad)
    c.save();c.translate(w/2-x*sx,h/2+y*sy);c.scale(sx,sy)
    if(z>30){
      c.drawImage(earth,-180,-90,360,180)
      c.fillStyle='#08132065';c.fillRect(-180,-90,360,180)
    }else{
      c.globalAlpha=.27
      c.drawImage(earth,-180,-90,360,180)
      c.globalAlpha=1
      c.fillStyle='#293a4070'
      for(const p of countries)c.fill(p,'evenodd')
    }
    c.lineJoin='round';c.lineCap='round'
    for(const p of provinces){
      c.fillStyle=colors[p.terrain];c.fill(p.path,'evenodd')
    }
    if(z<=30){
      c.save()
      const clip=new Path2D()
      for(const p of provinces)clip.addPath(p.path)
      c.clip(clip,'evenodd')
      c.globalCompositeOperation='overlay';c.globalAlpha=.85
      c.drawImage(shade,-6,-55,17,14)
      c.restore()
    }
    function stroke(p,color,width){
      c.lineWidth=width/Math.sqrt(sx*sy);c.strokeStyle=color;c.stroke(p)
    }
    if(z<30){
      const grid=new Path2D(),step=z<4?.5:z<10?1:2
      for(let i=-20;i<21;i+=step){grid.moveTo(i,-65);grid.lineTo(i,-30)}
      for(let i=30;i<65;i+=step){grid.moveTo(-20,-i);grid.lineTo(20,-i)}
      stroke(grid,'#c0deee18',.85)
      stroke(lines.sea,'#a6d8f744',1)
      stroke(lines.land,'#0c1c2380',z<6?2:1.1)
      stroke(lines.land,'#dce4cf65',z<6?.85:.5)
      stroke(lines.coast,'#9ad2dc',1.5)
      stroke(lines.state,'#2b251cbb',3.5)
      stroke(lines.state,'#f2d7a1',1.65)
      for(const k of ['river_minor','river_major']){
        const width=(k==='river_major'?3.1:1.45)*Math.max(.7,Math.min(1.55,8/z))
        stroke(lines[k],'#163f56',width+1.8);stroke(lines[k],k==='river_major'?'#6cd3ff':'#87cee9',width)
      }
    }else stroke(lines.state,'#f2d7a1',1)
    c.restore()
  }
  c.drawImage(base,Math.round((pad+(x-cache.x)*sx)*d),Math.round((pad+(cache.y-y)*sy)*d),canvas.width,canvas.height,0,0,w,h)
  c.save();c.translate(w/2-x*sx,h/2+y*sy);c.scale(sx,sy)
  function stroke(p,color,width){
    c.lineWidth=width/Math.sqrt(sx*sy);c.strokeStyle=color;c.stroke(p)
  }
  if(hover){c.fillStyle='#ffdf8738';c.fill(hover.path,'evenodd');stroke(hover.path,'#fff2bb',2.7)}
  c.restore()
  const occupied=[]
  function label(text,a,b,size,color,style='600',dot=false,angle=0){
    c.font=style+' '+size+'px Segoe UI, sans-serif'
    const l=c.measureText(text).width/2+6,r=size*.72+Math.abs(angle)*l
    if(a-l<3||b-r<3||a+l>w-4||b+r>h-4||w>950&&a-l<232&&b+r>h-392)return
    if(occupied.some(([x,y,u,v])=>Math.abs(x-a)<u+l&&Math.abs(y-b)<v+r))return
    occupied.push([a,b,l,r])
    c.save();c.translate(a,b);c.rotate(angle)
    c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#091721dc';c.fillStyle=color
    c.textBaseline='middle';c.textAlign='center'
    c.strokeText(text,0,0);c.fillText(text,0,0)
    if(dot){c.beginPath();c.arc(0,-size,4,0,Math.PI*2);c.stroke();c.fill()}
    c.restore()
  }
  if(z>30){
    const [a,b]=project(2,48);c.strokeStyle='#ffcf75';c.lineWidth=2;c.strokeRect(a-10,b-10,20,20)
    label('WESTERN EUROPE',a+105,b-2,15,'#ffe1a2')
    return
  }
  if(z>=9){
    for(const [n,a,b] of [['BRITTANY',-2.6,48],['LOW COUNTRIES',5.45,51.45],['UPPER RHINE',7.55,49.55],['PYRENEES',1,43.15]]){
      label(n,...project(a,b),13,'#f2d7a1')
    }
  }
  const places=Object.fromEntries(source.places.map(([n,a,b])=>[n,[a,b]]))
  const main=['London','Paris','Amsterdam','Brussels','Frankfurt','Lyon','Marseille','Bordeaux','Hamburg','Nantes','Cologne','Strasbourg','Rouen','Calais','Lille','Luxembourg','Brest','Tours','Orléans','Dijon','Clermont-Ferrand','Nice','Stuttgart','Le Havre','Bremen','Rotterdam','Oxford','Birmingham','Luton','Dover','Brighton','Reading','Amiens','Reims','Angers','Caen','Rennes','Troyes','Trier','Metz','Münster']
  for(const n of main){
    const p=provinces.find(q=>q.name===n)
    if(!p)continue
    const [a,b]=project(...(places[n]??p.center)),big=['London','Paris'].includes(n)
    const size=big?21:z<6?17:14
    label(big?n.toUpperCase():n,a,b+size,size,big?'#ffe2a0':'#f7f7ed','650',true)
  }
  for(const n of ['Thames','Rhine','Loire','Seine',...Object.keys(rivers).filter(n=>z<7)]){
    let best=0,pos
    for(const l of rivers[n])for(let i=0;i<l.length-1;i++){
      const [a,b]=project(...l[i]),[u,v]=project(...l[i+1])
      const len=Math.hypot(a-u,b-v)
      if(len>best&&a>65&&a<w-65&&b>28&&b<h-28){
        pos=[(a+u)/2,(b+v)/2-13,Math.atan((v-b)/(u-a))];best=len
      }
    }
    if(pos)label(n,pos[0],pos[1],16,'#bbecff','italic 600',false,pos[2])
  }
  for(const [n,a,b] of [['ENGLISH   CHANNEL',-1.35,50.02],['NORTH   SEA',3.1,53.4],['BAY   OF   BISCAY',-3.72,45.91],['MEDITERRANEAN',5.77,42.04]]){
    label(n,...project(a,b),14,'#92bed7')
  }
  for(const p of provinces)if(p.terrain!=='sea'&&!main.includes(p.name)&&(z<7||p.objective>=10)){
    label(p.name,...project(...p.center),z<3?15:13,'#e5edf0','500')
  }
  const km=z<3?20:z<7?50:100
  const bar=km*sy/111
  c.fillStyle='#0d1319e6';c.fillRect(w-bar-58,h-57,bar+40,40)
  c.fillStyle='#eef3f6';c.font='13px Segoe UI';c.textAlign='center'
  c.fillText(km+' km',w-bar/2-38,h-39);c.fillRect(w-bar-38,h-31,bar,2)
}
function clear(){hover=null;info.hidden=true;schedule()}
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,x,y];canvas.setPointerCapture(e.pointerId);clear()}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
canvas.onpointerleave=clear
canvas.onpointermove=e=>{
  if(drag){x=drag[2]-(e.clientX-drag[0])/sx;y=drag[3]+(e.clientY-drag[1])/sy;schedule();return}
  const [lon,lat]=unproject(e.offsetX,e.offsetY)
  c.save();c.resetTransform()
  const p=provinces.find(q=>c.isPointInPath(q.path,lon,-lat,'evenodd'))
  c.restore()
  if(p===hover)return
  if(!p)return clear()
  hover=p;info.hidden=false
  const along=data.borders.filter(b=>p.neighbors.includes(b.id)&&b.river)
  info.innerHTML='<small>'+p.id+'</small><h2>'+p.name+'</h2><div>'+data.states[p.state]+' · '+p.terrain+'</div><p>'+p.neighbors.length+' borders'+(front[p.terrain]?' · '+front[p.terrain]+' frontage':'')+'</p>'+along.map(b=>'<div>'+b.river+' · '+b.widthKm.toFixed(1)+' km</div>').join('')
  schedule()
}
canvas.onwheel=e=>{
  e.preventDefault()
  const [a,b]=unproject(e.offsetX,e.offsetY)
  z=Math.max(.38,Math.min(180,z*Math.exp(Math.sign(e.deltaY)*.19)))
  const next=Math.min(h/z,w/(z*(z>30?2:1.12)))
  x=a-(e.offsetX-w/2)/(next*(z>30?1:.68));y=b+(e.offsetY-h/2)/next
  buttons.forEach(b=>b.setAttribute('aria-pressed','false'));clear()
}
window.addEventListener('resize',schedule)
const preset=Number(location.hash.slice(1))
choose(location.hash && presets[preset]?preset:1)

