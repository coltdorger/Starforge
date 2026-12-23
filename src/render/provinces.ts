import file from '../data/ops/provinces.json'
import {loadMap,terrain,type ProvinceFile,type Province,type Terrain} from '../ops/map'
import {EarthMesh} from './provinceMesh'
import './provinces.css'
import type {armyUI} from '../ui/army'
import type {Hit} from './counters'

const colors:Record<Terrain,string>={
  forest:'476e55', plains:'969661', hills:'ad8559', jungle:'206a53', desert:'d2ad73',
  mountains:'958a88', marsh:'488886', urban:'bc7861', tundra:'aec3c8', sea:'1c4360'
}
const map=loadMap(file as unknown as ProvinceFile)
const cities=map.provinces.filter(p=>p.objective===50)
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const title=(s:string)=>s[0].toUpperCase()+s.slice(1)
function palette(tinted:boolean,overlay?:(p:Province)=>string|undefined){
  const result=new Uint32Array(map.provinces.length+1)
  for(const [i,p] of map.provinces.entries()){
    const color=overlay?.(p)??(tinted?colors[p.terrain]:p.terrain==='sea'?'224e68':'9ba686')
    const k=(i*7%17)-8
    const rgb=[0,2,4].map(j=>parseInt(color.slice(j,j+2),16)+k)
    result[i+1]=rgb[0]+256*rgb[1]+65536*rgb[2]+0xff000000
  }
  return result
}
const wrap=(x:number)=>x-360*Math.floor((x+180)/360)
export async function start(){
  document.title='Starforge · Province Map'
  const relief=new Image()
  relief.src='/earth/relief.webp'
  const response=await fetch('/map/provinces.bin')
  if(!response.ok)throw Error('Missing map geometry')
  const mesh=new EarthMesh(await response.arrayBuffer(),map.provinces.length)
  await relief.decode()
  document.body.className='province-view'
  document.body.innerHTML=`<header><a href="./" title="Return to the title screen">‹　STARFORGE</a>
    <strong>Province map</strong><nav><button id="atlasMode">Atlas</button><button id="terrainMode">Terrain　T</button></nav>
    <button id="home">World</button><select aria-label="Jump to a province" id="jumpTo"><option value="">Find a province…</option></select>
    <button id="minus" aria-label="Zoom out">−</button><button id="plus" aria-label="Zoom in">+</button></header>
    <main><canvas id="surface" aria-label="Interactive province map"></canvas>
    <section id="readout"></section><div id="key"></div></main>
    <footer><b id="level"></b><span>Drag or arrows to pan　·　Scroll to zoom　·　Click to pin　·　Esc to clear</span><span>2,400 LAND　 /　350 SEA</span></footer>`
  $('key').innerHTML=Object.entries(colors).filter(([id])=>id!=='sea').map(([id,c])=>`<span><i style="background:#${c}"></i>${title(id)}</span>`).join('')
  const jump=$<HTMLSelectElement>('jumpTo')
  const choice=(p:Province)=>new Option(p.name+'　·　'+map.regions[p.state].name,p.id)
  for(const p of [...cities,...map.provinces.filter(p=>p.objective<50).sort((a,b)=>a.name.localeCompare(b.name))])jump.add(choice(p))
  const canvas=$<HTMLCanvasElement>('surface'),g=canvas.getContext('2d',{alpha:false})!
  let ops:ReturnType<typeof armyUI>|undefined
  let dragged:Hit|undefined
  const command=new URLSearchParams(location.search).get('command')
  let w=0,h=0,lon=0,lat=13,z=1,scale=1,tinted=true
  let current:Province|undefined,pinned:Province|undefined
  let cache:ReturnType<EarthMesh['bake']>|undefined
  let world:typeof cache
  let pointer:[number,number]|undefined,drag:number[]|undefined,moved=false
  let raf=0,timer=0
  const keys=new Set<string>()
  function refresh(){
    if(!raf)raf=requestAnimationFrame(draw)
  }
  function detail(){return z>=4?2:z>=1.65?1:0}
  function updateCache(){
    const level=detail()
    if(!world)world=mesh.bake(-180,90,4096/360,4096,2048,palette(tinted,ops?.combat.color),0)
    if(!level)cache=world
    else {
      const k=scale*1.25,bw=Math.ceil(w*1.75),bh=Math.ceil(h*1.75)
      cache=mesh.bake(lon-bw/k/2,lat+bh/k/2,k,bw,bh,palette(tinted,ops?.combat.color),level)
    }
  }
  function schedule(){
    clearTimeout(timer)
    timer=window.setTimeout(()=>{updateCache();refresh()},95)
  }
  function position(x:number,y:number){
    return [w/2+wrap(x-lon)*scale,h/2+(lat-y)*scale]
  }
  function inspect(p?:Province){
    if(current===p&&$('readout').dataset.lock===String(!!pinned)&&$('readout').dataset.revision===String(ops?.combat.hour()))return
    $('readout').dataset.revision=String(ops?.combat.hour())
    current=p
    const info=$('readout')
    info.dataset.lock=String(!!pinned)
    info.hidden=!p
    if(!p)return
    const borders=p.neighbors.map(i=>map.borders[i])
    const rivers=[...new Set(borders.flatMap(b=>b.rivers))]
    const features=[p.pass&&'Mountain pass',p.depot&&'Depot '+p.depot,p.port&&'Port '+p.port,p.airfield&&'Airfield '+p.airfield,p.objective&&'Objective '+p.objective].filter(Boolean)
    const [cost,width]=terrain[p.terrain]
    const rail=Math.max(...borders.map(b=>b.rail))
    const road=Math.max(...borders.map(b=>b.road))
    if(rail)features.push('Rail '+rail)
    if(road)features.push('Road '+road)
    const avoid=pointer&&pointer[0]>w-345&&!pinned&&!ops
    info.style.left=avoid?'16px':''
    info.style.right=avoid?'auto':''
    info.innerHTML=`<small>${pinned?'PINNED':'PROVINCE'}　 /　${p.id}</small><h2></h2><div></div>
      <p><i style="background:#${colors[p.terrain]}"></i>${title(p.terrain)}　·　${p.neighbors.length} borders</p>
      ${width?'<div>Movement ×'+cost+'　·　Frontage '+width+'</div>':''}
      ${features.length?'<p class="facilities">'+features.map(s=>'<span>'+s+'</span>').join('')+'</p>':''}
      ${rivers.length?'<p>Rivers　'+rivers.join(', ')+'</p>':''}`
    if(ops)info.insertAdjacentHTML('beforeend',ops.combat.inspect(p))
    if(pinned&&ops?.canBuild(p.id)){
      const build=document.createElement('button')
      build.textContent='Build here';build.onclick=()=>ops?.desk?.buildAt(p.id)
      info.append(build)
    }
    if(pinned&&ops){
      const box=document.createElement('div')
      box.className='readActions'
      for(const a of ops.actions(p)){
        const b=document.createElement('button')
        b.textContent=a.label;b.onclick=()=>{a.run();current=undefined;refresh()};box.append(b)
      }
      if(box.childElementCount)info.append(box)
    }
    info.querySelector('h2')!.textContent=p.name
    info.querySelector('div')!.textContent=map.regions[p.state].name
  }
  function pick(){
    if(pinned){inspect(pinned);return}
    if(!pointer||!cache){inspect();return}
    const {left,top,scale:k,w:bw,h:bh,ids}=cache
    const x=Math.floor(wrap(lon+(pointer[0]-w/2)/scale-left-bw/k/2)*k+bw/2)
    const y=Math.floor((top-lat+(pointer[1]-h/2)/scale)*k)
    inspect(x>=0&&x<bw&&y>=0&&y<bh?map.provinces[ids[y*bw+x]-1]:undefined)
  }
  const order=[...map.provinces].sort((a,b)=>b.objective-a.objective)
  function marker(x:number,y:number,p:Province){
    if(p.pass){
      g.beginPath();g.moveTo(x-7,y+2);g.lineTo(x-3,y-5);g.lineTo(x,y);g.lineTo(x+3,y-5);g.lineTo(x+7,y+2)
      g.stroke();g.strokeStyle='#ffd17e';g.lineWidth=2;g.stroke()
    }else if(p.objective>=10){
      g.beginPath();g.arc(x,y,p.objective===50?4:2.5,0,Math.PI*2);g.stroke();g.fill()
    }
    if(z<15)return
    if(ops?.overlaps(x,y-16,24))return
    const icons=[p.port&&'⚓',p.airfield&&'✈',p.depot&&'▣'].filter(Boolean)
    if(!icons.length)return
    g.fillStyle='#10202dd9';g.fillRect(x-icons.length*9,y-25,icons.length*18,17)
    g.font='14px "Segoe UI Symbol"';g.fillStyle='#b9e3ff'
    icons.forEach((symbol,i)=>g.fillText(String(symbol),x+(i-(icons.length-1)/2)*18,y-17))
  }
  function labels(){
    const used:number[][]=[]
    g.lineJoin='round';g.textBaseline='middle';g.textAlign='center'
    const level=detail()
    for(const p of order){
      const core=p.objective===50,city=p.objective>=10
      const state=map.regions[p.state]
      if(!level&&state.provinces[0]!==p.id)continue
      if(level===1&&!city&&p.objective<3)continue
      if(p.terrain==='sea'&&z<3)continue
      const [x,y]=position(...p.center)
      if(x<0||x>w||y<10||y>h-15)continue
      const label=!level?state.name:p.name
      const size=core?16:city?14:13
      const width=label.length*size*.29+7
      const cy=y+(city||p.pass?14:0)
      if((tinted||ops?.combat.supplying())&&cy>h-57)continue
      if(ops?.combat.contested(p.id))continue
      if(ops?.overlaps(x,cy,width))continue
      if(x-width<0||x+width>w||used.some(([a,b,r])=>Math.abs(a-x)<r+width&&Math.abs(b-cy)<23))continue
      used.push([x,cy,width])
      g.font=(city?'700 ':'600 ')+size+'px "Segoe UI",sans-serif'
      g.lineWidth=3.5;g.strokeStyle='#091827'
      g.fillStyle=core?'#ffda89':city?'#fff':p.terrain==='sea'?'#b5dbf3':'#e1e9ef'
      g.save();marker(x,y,p);g.restore()
      g.strokeText(label,x,cy);g.fillText(label,x,cy)
    }
    if(current){
      const [x,y]=position(...current.center)
      g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.strokeStyle='#091827';g.lineWidth=4;g.stroke()
      g.strokeStyle='#ffdb80';g.lineWidth=2;g.stroke()
    }
  }
  function draw(){
    raf=0
    if(keys.size){
      const d=9/scale
      lon+=d*(+keys.has('ArrowRight')-+keys.has('ArrowLeft'))
      lat+=d*(+keys.has('ArrowUp')-+keys.has('ArrowDown'))
      refresh()
    }
    lon=wrap(lon)
    const half=h/scale/2
    lat=half>=72.5?12.5:Math.min(85-half,Math.max(half-60,lat))
    if(!cache||!world)updateCache()
    const local=cache!,global=world!
    const dx=wrap(local.left+local.w/local.scale/2-lon)
    const dy=lat-local.top+local.h/local.scale/2
    const fits=local===global||((Math.abs(dx)+w/scale/2)*local.scale<local.w/2&&(Math.abs(dy)+h/scale/2)*local.scale<local.h/2)
    const layer=fits&&detail()?local:global
    if(layer!==local)cache=layer
    if(layer.detail!==detail()||layer!==global&&(scale>layer.scale*1.35||scale<layer.scale*.55))schedule()
    else if(layer!==global && (Math.abs(dx)*scale>w*.13||Math.abs(dy)*scale>h*.13)){
      // Recenter inside overscan while the camera is still moving.
      updateCache()
    }
    const span=360*scale
    const left=w/2+(-180-lon)*scale,top=h/2+(lat-90)*scale
    g.fillStyle='#112939';g.fillRect(0,0,w,h)
    for(let k=-1;k<=1;k++){
      const x=left+k*span
      if(x>w||x+span<0)continue
      g.drawImage(relief,x,top,span,span/2)
      if(layer===global){
        g.globalAlpha=ops?.combat.supplying()?.75:tinted?.52:ops?.combat.atWar()?.45:.13
        g.drawImage(layer.canvas,x,top,span,span/2)
        g.globalAlpha=1
      }
    }
    if(layer!==global){
      const sw=layer.w*scale/layer.scale,sh=layer.h*scale/layer.scale
      g.globalAlpha=ops?.combat.supplying()?.76:tinted?.62:.48
      g.drawImage(layer.canvas,w/2+dx*scale-sw/2,h/2+dy*scale-sh/2,sw,sh)
      g.globalAlpha=1
    }
    pick()
    ops?.draw(g,position,z)
    labels()
    ops?.combat.draw(g,position)
    if(dragged&&pointer&&moved){
      const [x,y]=pointer
      g.save()
      g.strokeStyle='#ffdb80';g.lineWidth=2;g.setLineDash([7,5])
      g.beginPath();g.moveTo(dragged.x,dragged.y);g.lineTo(x,y);g.stroke()
      g.setLineDash([]);g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.stroke()
      g.restore()
    }
    const label=['WORLD','THEATER','PROVINCES'][detail()]+'　 /　'+z.toFixed(1)+'×'
    if($('level').textContent!==label)$('level').textContent=label
  }
  function zoom(factor:number,x=w/2,y=h/2){
    const next=Math.max(1,Math.min(96,z*factor))
    const diff=(1-z/next)/scale
    lon+=(x-w/2)*diff;lat-=(y-h/2)*diff
    scale*=next/z;z=next
    schedule();refresh()
  }
  function resize(){
    w=canvas.width=canvas.clientWidth;h=canvas.height=canvas.clientHeight
    scale=z*Math.max(w/360,h/180)
    schedule();refresh()
  }
  function mode(value:boolean){
    tinted=value
    $('key').hidden=!value
    $('terrainMode').setAttribute('aria-pressed',String(value))
    $('atlasMode').setAttribute('aria-pressed',String(!value))
    cache=world=undefined;refresh()
  }
  $('terrainMode').onclick=()=>mode(true)
  $('atlasMode').onclick=()=>mode(false)
  $('home').onclick=()=>{lon=0;lat=12;pinned=undefined;pointer=undefined;jump.value='';zoom(1/z)}
  $('plus').onclick=()=>zoom(1.6)
  $('minus').onclick=()=>zoom(1/1.6)
  jump.onchange=()=>{
    pinned=map.byId[jump.value]
    if(!pinned){refresh();return}
    ;[lon,lat]=pinned.center
    zoom((pinned.objective===50?40:10)/z)
    jump.blur()
  }
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.2),e.offsetX,e.offsetY)}
  function destination(e:MouseEvent){
    const hit=ops?.hit(e.offsetX,e.offsetY)
    pinned=undefined;pointer=[e.offsetX,e.offsetY];pick()
    if(hit&&ops)return ops.province(hit)
    return current
  }
  canvas.oncontextmenu=e=>{
    if(!ops)return
    e.preventDefault();if(ops.plans.cancel())return;ops.move(destination(e))
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    if(ops?.plans.active()){
      canvas.setPointerCapture(e.pointerId);pinned=undefined;pointer=[e.offsetX,e.offsetY];pick()
      ops.plans.start(e,current?.id,position);return
    }
    dragged=ops?.hit(e.offsetX,e.offsetY)
    if(dragged)pinned=undefined
    canvas.setPointerCapture(e.pointerId)
    drag=[e.clientX,e.clientY,lon,lat];moved=false
  }
  canvas.onpointermove=e=>{
    pointer=[e.offsetX,e.offsetY]
    if(ops?.plans.drawing()){pick();ops.plans.sample(e,current?.id,position);return}
    if(drag){
      const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
      if(Math.hypot(dx,dy)>3)moved=true
      if(!dragged){lon=drag[2]-dx/scale;lat=drag[3]+dy/scale}
      else if(moved)canvas.style.cursor='grabbing'
    }
    refresh()
  }
  canvas.onpointerup=e=>{
    if(e.button!==0)return
    if(ops?.plans.drawing()){ops.plans.end(e);return}
    if(!moved&&ops?.combat.click(e.offsetX,e.offsetY)){
      dragged=undefined;drag=undefined;return
    }
    if(dragged&&ops){
      pinned=undefined
      if(moved){
        if(ops.prepareDrag(dragged))ops.move(destination(e))
      }else{
        ops.select(dragged.ids,e.shiftKey)

      }
      dragged=undefined;drag=undefined;canvas.style.cursor='';refresh();return
    }
    if(drag&&!moved){
      const old=pinned
      pinned=undefined;pointer=[e.offsetX,e.offsetY];pick()
      if(old!==current)pinned=current
    }
    drag=undefined;refresh()
  }
  canvas.onpointercancel=()=>{ops?.plans.cancel();drag=undefined;dragged=undefined;canvas.style.cursor=''}
  canvas.ondblclick=e=>{
    const hit=ops?.hit(e.offsetX,e.offsetY)
    if(hit)ops?.center(hit.ids)
  }
  canvas.onpointerleave=()=>{pointer=undefined;refresh()}
  window.onkeydown=e=>{
    if(ops?.desk?.active())return
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.ctrlKey||e.metaKey)return
    ops?.key(e)
    if(e.key.startsWith('Arrow')){e.preventDefault();keys.add(e.key);refresh()}
    if(e.key==='Escape'){pinned=undefined;refresh()}
    if(e.key.toLowerCase()==='t'&&!e.repeat)$(tinted?'atlasMode':'terrainMode').click()
    if(e.key==='='||e.key==='+')zoom(1.3)
    if(e.key==='-')zoom(1/1.3)
  }
  window.onkeyup=e=>{keys.delete(e.key)}
  window.onblur=()=>{keys.clear();drag=undefined;dragged=undefined;canvas.style.cursor=''}
  window.onresize=resize
  if(command==='unified'||command==='president'){
    const {armyUI}=await import('../ui/army')
    ops=armyUI(map,command,p=>{
      pinned=undefined;pointer=undefined
      ;[lon,lat]=p.center
      zoom(18/z)
    },refresh,()=>{world=cache=undefined;current=undefined;refresh()},mesh.edges,
      new Uint16Array(await (await fetch('/map/edges.bin')).arrayBuffer()))
    document.title='Starforge · Theater Command'
  }else{
    const header=document.querySelector('header')!
    header.querySelector('strong')!.insertAdjacentHTML('afterend','<button id="openCommand">Theater Command</button>')
    $('openCommand').onclick=()=>location.assign('?map=provinces&command=unified')
  }
  resize();mode(!ops)
}
