import {planning} from './planning'
import {atlantic} from '../data/ops/atlantic'
import first from '../../design/ui/redesign/generals.png'
import rest from '../render/officers.png'
import {officers,ranks} from '../data/ops/formations'
import {earthForces} from '../data/ops/earthForces'
import {battleUI} from './opsBattle'
import {begin,campaignHour,ended,saveVersion,upgrade} from '../ops/campaign'
import {abilities,ability} from '../ops/nation'
import {assaultLanding} from '../ops/divisions'
import {strike,strikeCheck} from '../ops/airsea'
import {weapons} from '../data/ops/airsea'
import {orders,type Kind} from '../data/ops/occupation'
import {give,orderBlock} from '../ops/occupation'
import {coach} from './coach'
import {cue,prefs,savePrefs} from './prefs'
import {economy} from './economy'
import {enemy} from '../ops/warState'
import {profile,pattern,commandFactor,controls,newArmy,moveGroup,order,reassign,stop,type Forces,type Division} from '../ops/divisions'
import type {ProvinceMap,Province} from '../ops/map'
import {average,glyph,paintForces,type Hit} from '../render/counters'
import './army.css'

const $=(id:string)=>document.getElementById(id)!
function portrait(id:number){
  const columns=id<6?3:4,rows=id<6?2:3,i=id<6?id:id-6
  return `<span class="officer" style="background-image:url('${id<6?first:rest}');background-size:${columns*100}% ${rows*100}%;background-position:${i%columns*100/(columns-1)}% ${Math.floor(i/columns)*100/(rows-1)}%"></span>`
}
const clock=(n:number)=>`Day ${1+Math.floor(n/24)}　${String(n%24).padStart(2,'0')}:00`
const bars=(ds:Division[])=>`<span class="meters"><span style="width:${average(ds,'cohesion')}%"></span><span style="width:${average(ds,'strength')}%"></span></span>`

export function armyUI(map:ProvinceMap,mode:Forces['mode'],focus:(p:Province)=>void,refresh:()=>void,invalidate:()=>void,edges:Float32Array,index:Uint16Array){
  const demo=mode==='unified'&&new URLSearchParams(location.search).get('scenario')==='atlantic'
  const key='starforge.ops.'+saveVersion+'.'+mode+(demo?'.atlantic':'')
  const fresh=()=>demo?atlantic(map):begin(earthForces(map,mode),map,
    map.provinces.find(p=>p.name===(mode==='unified'?'Geneva':'Washington D.C.'))!.id,mode==='unified'?'eu_par_04':'na_ny_01',1+Math.floor(Math.random()*999999))
  let f=fresh()
  try{
    // A campaign from the previous save format is brought forward, and the old copy is left in place.
    const saved=localStorage.getItem(key)??(demo?null:localStorage.getItem('starforge.ops.5.'+mode))
    if(saved){
      const candidate:Forces=JSON.parse(saved)
      if(candidate.mode===mode&&(demo||[5,saveVersion].includes(candidate.campaign?.version??0)&&candidate.industry)&&
          candidate.divisions.every(d=>map.byId[d.province]&&(enemy(d)||candidate.armies[d.army])))f=demo?candidate:upgrade(candidate,map)
    }
  }catch{ /* Private browsing may disable storage. */ }
  const selected=new Set<number>(),faces:Hit[]=[]
  let group=mode==='unified'?0:1,rail=false,speed=0,filter='',sort='id',dragArmy=-1
  const members=()=>[...selected].map(i=>f.divisions[i])
  const can=()=>members().every(d=>controls(f,d))
  document.body.classList.add('command-view')
  document.querySelector('header strong')!.outerHTML=`<div id="opsClock"><b id="date"></b><button id="pause">▶ Run</button><button id="step" title="Advance one hour">+1 h</button><button id="rate">1×</button></div>`
  document.querySelector('main')!.insertAdjacentHTML('beforeend','<div id="armyPanel" hidden></div><output id="notice" hidden></output>')
  document.querySelector('footer')!.insertAdjacentHTML('beforebegin',`<div id="armyBar"><div class="command-row"><b>${mode==='unified'?'UNIFIED EARTH':'US PRESIDENT'}</b><span id="activeCount"></span><div id="groups"></div><button id="createArmy">+ Army</button><button id="restart">New game</button></div><div id="tiles"></div></div>`)
  document.querySelector('footer span')!.textContent='Select counters · Shift adds · Right-click or drag to move · Space pauses · Esc clears'
  document.querySelector('footer span:last-child')!.textContent='LAND COMMAND'
  let timeout=0
  function tell(msg:string){
    $('notice').textContent=msg;$('notice').hidden=false
    clearTimeout(timeout);timeout=window.setTimeout(()=>$('notice').hidden=true,4400)
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(f))}catch{tell('Storage unavailable. Progress is temporary.')}
  }
  function select(ids:number[],add=false){
    if(ids.some(i=>enemy(f.divisions[i]))){
      const d=f.divisions[ids[0]]
      tell(d.name+' · '+Math.round(d.strength)+'% strength · '+Math.round(d.supply)+'% supply')
      return
    }
    const remove=add&&ids.every(i=>selected.has(i))
    if(!add){selected.clear();filter=''}
    for(const id of ids)if(remove)selected.delete(id);else selected.add(id)
    const last=f.divisions[ids[ids.length-1]]
    if(last)group=f.armies[last.army].group
    render()
  }
  function center(ids:number[]){
    if(ids.length)focus(map.byId[f.divisions[ids[Math.floor(ids.length/2)]].province])
  }
  function status(d:Division){
    if(d.battle)return 'In battle'
    if(d.retreat)return 'Retreat → '+map.byId[d.retreat.to].name
    if(d.isolated)return 'Cut off · '+(120-d.isolated)+' h left'
    const m=d.move
    if(m)return `${m.strategic?'Rail':'March'} → ${map.byId[m.path.at(-1)!].name} · ${m.due.at(-1)!-f.hour} h`
    return d.pin?'Holding position':d.entrench?'Digging in':'Ready'
  }
  function roster(){
    const ds=members()
    const ids=new Set(ds.map(d=>d.army))
    const list=ids.size===1?f.armies[ds[0].army].divisions.map(i=>f.divisions[i]):ds
    const shown=list.filter(d=>(d.name+' '+map.byId[d.province].name).toLowerCase().includes(filter.toLowerCase()))
    if(sort==='province')shown.sort((a,b)=>map.byId[a.province].name.localeCompare(map.byId[b.province].name))
    if(sort==='cohesion')shown.sort((a,b)=>a.cohesion-b.cohesion)
    const el=$('roster'),scroll=el.scrollTop
    el.innerHTML=shown.map(d=>`<button data-division="${d.id}" aria-pressed="${selected.has(d.id)}" title="${d.reason&&(!d.move||d.move.staff)?d.reason.replaceAll('&','&amp;').replaceAll('\"','&quot;').replaceAll('<','&lt;'):d.move?'Direct order · arrives '+clock(d.move.due.at(-1)!):d.pin?'Pinned by player':'Standing by for orders'}">
      <span>${glyph(d)}　${d.name}</span><small>${map.byId[d.province].name}　·　${status(d)}</small>${bars([d])}</button>`).join('')||'<p>No matching divisions</p>'
    el.scrollTop=scroll
  }
  function panel(){
    const el=$('armyPanel'),ds=members()
    el.hidden=!ds.length
    document.body.classList.toggle('army-selected',!!ds.length)
    if(!ds.length)return
    const d=ds[0],army=f.armies[d.army],general=officers[army.commander],sheet=profile(d)
    const single=ds.length===1,own=can(),one=ds.every(u=>u.army===army.id)
    const scroll=$('roster')?.scrollTop??0
    const counts=new Map<string,number>()
    for(const u of ds){
      const n=pattern(u).name
      counts.set(n,(counts.get(n)??0)+1)
    }
    el.innerHTML=`<div class="command-row"><b>${one?army.name:'Joint selection'}　/　${ds.length} selected</b><button id="dismiss" aria-label="Clear selection">×</button></div>
      <div class="officer-row">${portrait(general.id)}<div><strong>${general.name}</strong><small>${army.owner} · ${general.trait}</small>
      <small title="Attack, defense, planning, logistics">ATK ${general.attack}　DEF ${general.defense}　PLN ${general.planning}　LOG ${general.logistics}</small></div></div>
      <div class="summary">Cohesion ${average(ds,'cohesion')}%　 Strength ${average(ds,'strength')}%${bars(ds)}
      <small>${ranks[average(ds,'xp')]} · Supply ${average(ds,'supply')}% · Staff ${general.staff}/10</small></div>
      <details><summary>${single?d.name:'Composition · '+counts.size+' templates'}</summary>
      ${[...counts].map(([n,c])=>`<small>${c} × ${n}</small>`).join('')}
      ${single?`<small>${sheet.men.toLocaleString()} personnel · Width ${sheet.frontage} · ${sheet.speed} km/h</small>
      <small>Soft ${sheet.soft}　Hard ${sheet.hard}　Air ${sheet.air}</small><small>Defense ${sheet.defense}　Breakthrough ${sheet.breakthrough}</small>
      <small>Armor ${sheet.armor.toFixed(1)}　Piercing ${sheet.piercing}　Hardness ${Math.round(sheet.hardness)}%</small>
      <small>Supply ${sheet.supply.toFixed(1)}/day · Fuel ${sheet.fuel}/day</small>`:''}
      <small>Command efficiency ${Math.round(commandFactor(army)*100)}%</small></details>
      <div class="command-row"><button id="locate">Locate</button>${own?`<button id="hold">Hold</button><button id="release">Stop / release</button>`:''}</div>
      ${own?`<div class="command-row"><button id="march" aria-pressed="${!rail}">Tactical</button><button id="rail" aria-pressed="${rail}">Rail</button>
      <select id="assign" aria-label="Reassign divisions"><option value="">Assign…</option>${f.armies.filter(a=>controls(f,a)).map(a=>`<option value="${a.id}">${a.name}</option>`).join('')}</select></div>`:''}
      ${own&&one&&f.nation?`<div class="command-row">${Object.entries(abilities).map(([k,x])=>`<button data-ability="${k}" title="${x.text}" ${f.nation!.command<x.cost?'disabled':''}>${x.name} ${x.cost}</button>`).join('')}</div>`:''}
      <div id="orders"></div>
      <div class="command-row"><input id="filter" placeholder="Find division or place" aria-label="Filter divisions"><select id="sort" aria-label="Sort divisions"><option value="id">Number</option><option value="province">Location</option><option value="cohesion">Cohesion</option></select></div>
      <div id="roster"></div>`
    const input=$('filter') as HTMLInputElement
    input.value=filter;input.oninput=()=>{filter=input.value;roster()}
    const by=$('sort') as HTMLSelectElement
    by.value=sort;by.onchange=()=>{sort=by.value;roster()}
    $('dismiss').onclick=()=>select([])
    $('locate').onclick=()=>center([...selected])
    if(own){
      $('march').onclick=()=>{rail=false;panel()}
      $('rail').onclick=()=>{rail=true;panel()}
      $('hold').onclick=()=>{stop(f,[...selected],true);changed()}
      $('release').onclick=()=>{stop(f,[...selected]);changed()}
      const assign=$('assign') as HTMLSelectElement
      assign.onchange=()=>{
        if(!assign.value)return
        const err=reassign(f,[...selected],+assign.value)
        if(err)tell(err)
        else group=f.armies[+assign.value].group
        changed()
      }
    }
    updateOrders()
    roster();$('roster').scrollTop=scroll
    if(single)$('roster').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
  }
  function updateOrders(){
    if(!selected.size)return
    const ds=members(),moving=ds.filter(d=>d.move)
    $('orders').textContent=ds.some(d=>d.battle)?'In combat · open Battles for orders':!can()?'Allied forces · view only':moving.length?
      moving.length+' moving · last arrival '+clock(Math.max(...moving.map(d=>d.move!.due.at(-1)!))):
      (ds.every(d=>d.pin)?'Holding · ':'')+(ds.length===1&&ds[0].reason?ds[0].reason:rail?'Right-click a connected rail destination':'Right-click a land province to march')
  }
  function bar(){
    $('groups').innerHTML=f.groups.map((g,i)=>`<button data-group="${i}" title="${g.theater} · Marshal ${g.marshal}" aria-pressed="${i===group}">${g.name}　${g.armies.length}</button>`).join('')
    $('tiles').innerHTML=f.groups[group].armies.map(i=>{
      const a=f.armies[i],general=officers[a.commander],ds=a.divisions.map(j=>f.divisions[j])
      const moving=ds.filter(d=>d.move).length
      return `<button draggable="true" data-army="${i}" aria-pressed="${a.divisions.some(n=>selected.has(n))}" title="${a.owner} · Double-click to locate">
        ${portrait(general.id)}<span><b>${a.name} · ${general.name.split(' ').at(-1)}</b>
        <small>${ds.length}/24　${!controls(f,a)?'Allied':ds.some(d=>d.battle)?'In combat':ds.some(d=>d.supply<50)?'Low supply':moving?moving+' moving':ds.some(d=>d.pin)?'Holding':'Ready'}</small>${bars(ds)}</span></button>`
    }).join('')
    const g=f.groups[group]
    if(g.armies.length<5){
      const ids=g.armies.flatMap(i=>f.armies[i].divisions)
      const moves=ids.filter(i=>f.divisions[i].move).length
      $('tiles').insertAdjacentHTML('beforeend',`<div class="group-info-ops"><b>${g.theater}</b>
        <small>Marshal ${g.marshal} · ${ids.length} divisions · ${moves} moving</small>
        <small>Double-click a tile to locate</small></div>`)
    }
    $('activeCount').textContent=f.divisions.filter(d=>d.strength&&controls(f,d)).length+' divisions'
    $('date').textContent=clock(f.hour)
  }
  const combat=battleUI(map,()=>f,focus,changed,pause,select,tell,invalidate)
  const plans=planning(map,edges,index,()=>f,state=>{f=state},selected,()=>{save();render()},refresh,tell,pause,()=>!speed)
  savePrefs()
  function exportSave(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(f)],{type:'application/json'}))
    a.download='starforge-'+mode+'-day'+Math.floor(f.hour/24)+'.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),4000)
  }
  function importSave(){
    const input=document.createElement('input')
    input.type='file';input.accept='.json,application/json'
    input.onchange=async()=>{
      try{
        const next:Forces=JSON.parse(await input.files![0].text())
        if(next.mode!==mode||!next.industry||!next.campaign||!next.divisions.every(d=>map.byId[d.province]))throw Error()
        f=upgrade(next,map);selected.clear();changed();tell('Campaign imported')
      }catch{tell('That file is not a '+(mode==='unified'?'Unified Earth':'US President')+' campaign')}
    }
    input.click()
  }
  const desk=demo?undefined:economy(map,()=>f,selected,pause,changed,k=>combat.overlay(k),{save:exportSave,load:importSave})
  const guide=demo?undefined:coach(map,()=>f,k=>desk!.open(k))
  function render(){panel();bar();combat.update();plans.update();desk?.update();guide?.update();refresh()}
  function changed(){plans.invalidateUndo();save();render()}
  function target(e:Event,attr:string){return (e.target as HTMLElement).closest<HTMLElement>('[data-'+attr+']')}
  $('armyBar').onclick=e=>{
    const g=target(e,'group'),a=target(e,'army')
    if(g){group=Number(g.dataset.group);bar()}
    if(a){
      const ids=f.armies[Number(a.dataset.army)].divisions
      if(!ids.length){tell('Assign divisions from another army using Assign');return}
      filter='';select(ids,e.shiftKey)
    }
  }
  $('armyBar').ondragstart=e=>{
    const a=target(e,'army')
    if(!a)return
    dragArmy=Number(a.dataset.army)
    e.dataTransfer?.setData('text/plain',String(dragArmy))
  }
  $('armyBar').ondragover=e=>e.preventDefault()
  $('armyBar').ondrop=e=>{
    e.preventDefault()
    const g=target(e,'group'),a=target(e,'army')
    const next=g?Number(g.dataset.group):group
    const err=moveGroup(f,dragArmy,next,a?Number(a.dataset.army):undefined)
    if(err)tell(err)
    else group=next
    dragArmy=-1;changed()
  }
  $('armyPanel').onclick=e=>{
    const row=target(e,'division'),skill=target(e,'ability')
    if(skill){
      try{ability(f,members()[0].army,skill.dataset.ability as keyof typeof abilities);changed()}catch(err){tell((err as Error).message)}
      return
    }
    if(row)select([Number(row.dataset.division)],e.shiftKey)
  }
  // Tiles are rebuilt after selection, so browser dblclick targets can disappear.
  let last='',lastAt=0
  document.addEventListener('click',e=>{
    const a=target(e,'army'),row=target(e,'division')
    const tag=a?'a'+a.dataset.army:row?'d'+row.dataset.division:''
    if(tag&&tag===last&&performance.now()-lastAt<450)center([...selected])
    last=tag;lastAt=performance.now()
  },true)
  function create(){
    const err=newArmy(f,[...selected],group)
    if(err)tell(err)
    else changed()
  }
  $('createArmy').onclick=create
  $('restart').onclick=()=>{
    if(confirm('Replace this Theater Command session and return to deployment?')){
      f=fresh();selected.clear();group=mode==='unified'?0:1;pause();changed()
    }
  }
  let rate=1
  function pause(){
    speed=0;$('pause').textContent='▶ Run'
  }
  function toggle(){
    if(ended(f)){desk?.open("Campaign");return}
    if(speed)pause()
    else {speed=rate;$('pause').textContent='Ⅱ Pause'}
  }
  function tick(n:number){
    for(let i=0;i<n;i++){
      const before=f.war?.history[0]?.id
      const stage=f.campaign?.stage,wave=f.campaign?.wave,wrecks=f.campaign?.wrecks.length
      const under=f.occupation?.stage,swept=f.occupation?.sweeps.length??0
      const news=f.nation?.news[0],agenda=f.nation?.agendas.length,crisis=f.nation?.crisis?.id,free=f.nation?.slots.filter(s=>!s).length
      campaignHour(f,map)
      if(f.campaign&&(stage!==f.campaign.stage||wave!==f.campaign.wave||wrecks!==f.campaign.wrecks.length)){
        cue(wrecks!==f.campaign.wrecks.length?'good':'alert');tell(f.campaign.brief)
        if(prefs.pause.landing||ended(f)){pause();break}
      }
      if(f.occupation){
        // A rising or its collapse rebuilds the order of battle, so old selections mean nothing.
        if(under!==f.occupation.stage){selected.clear();cue('alert');tell(f.campaign!.brief);save();render();pause();break}
        if(f.occupation.sweeps.length>swept&&prefs.pause.crisis&&!f.nation!.assist){cue('alert');tell(f.war!.reports.find(r=>r.includes('Sweep forming'))??'Sweep forming');pause();break}
      }
      if(f.nation){
        const n=f.nation
        if(n.news[0]!==news&&n.news[0]){tell(n.news[0].title);cue('page')}
        if(prefs.pause.crisis&&n.crisis&&n.crisis.id!==crisis){pause();cue('alert');break}
        if(prefs.pause.agenda&&(n.agendas.length!==agenda||n.slots.filter(s=>!s).length>free!)){pause();break}
      }
      if(demo&&f.hour===240){pause();tell(f.war!.reports[0]+' · Select the second army and mark an offensive with O');break}
      if(!demo&&prefs.pause.battle&&f.war?.history[0]?.id!==before){pause();break}
    }
    for(const i of selected)if(!f.divisions[i]?.strength)selected.delete(i)
    if(!selected.size)panel()
    combat.tick();plans.update();desk?.update();guide?.update()
    save();bar();refresh()
    if(selected.size){
      updateOrders()
      roster()
      const ds=members()
      $('armyPanel').querySelector('.summary')!.innerHTML=`Cohesion ${average(ds,'cohesion')}%　 Strength ${average(ds,'strength')}%${bars(ds)}<small>${ranks[average(ds,'xp')]} · Supply ${average(ds,'supply')}% · Staff ${officers[f.armies[ds[0].army].commander].staff}/10</small>`
    }
  }
  $('pause').onclick=toggle
  $('step').onclick=()=>{pause();tick(1)}
  $('rate').onclick=()=>{
    rate=rate===1?6:rate===6?24:rate===24&&!demo?168:1
    if(speed)speed=rate
    $('rate').textContent=rate+'×'
  }
  window.setInterval(()=>{if(speed&&!document.hidden)tick(speed)},1000)
  function move(p?:Province){
    if(ended(f))return
    if(!p){tell('Choose a land province');return}
    const error=order(f,map,[...selected],p.id,rail)
    if(error){tell(error);return}
    const eta=Math.max(f.hour,...members().map(d=>d.move?.due.at(-1)??f.hour))
    tell(eta===f.hour?'At destination':`${rail?'Rail':'March'} to ${p.name} · ${eta-f.hour} h${speed?'':' · Press Space to run'}`)
    changed()
  }
  if(f.occupation&&f.occupation.stage!=='Rise'&&!ended(f))combat.overlay('cells')
  render()
  if(demo){
    select(f.armies[0].divisions)
    requestAnimationFrame(()=>focus(map.byId.eu_par_06))
    if(f.hour<240)tell('Atlantic · Landing on day 11. Open Orders to review the withdrawal.')
  }
  return {
    /** Orders available on a pinned province, depending on what is selected and stocked. */
    actions(p:Province){
      const list:{label:string,run:()=>void}[]=[]
      const o=f.occupation
      if(o&&!ended(f)&&o.cells[p.state]&&!o.cells[p.state].free){
        for(const kind of Object.keys(orders) as Kind[])if(!orderBlock(f,map,kind,p.state))
          list.push({label:orders[kind].name,run:()=>{
            try{give(f,map,kind,p.state);tell(orders[kind].name+' · '+map.regions[p.state].name+' · '+orders[kind].days+' days');changed()}catch(err){tell((err as Error).message)}
          }})
        list.push({label:'Open in Resistance',run:()=>desk?.resist(p.state)})
      }
      if(!f.war||!f.air||ended(f)||o&&o.stage!=='Rise'||!f.hostile.includes(p.id))return list
      for(const kind of ['cruise','nuclear'] as const){
        if(kind==='nuclear'&&!f.nation?.research.includes('nuclear_release'))continue
        list.push({label:kind==='cruise'?'Cruise strike':'Nuclear strike',run:()=>{
          pause()
          const err=strikeCheck(f,map,kind,p.id)
          if(err){tell(err);return}
          if(!confirm(weapons[kind].name+' at '+p.name+'?'+(kind==='nuclear'?' Fallout will cover the province and its neighbours for 60 days, and the fleet may answer with an asteroid.':' Uses '+weapons[kind].missiles+' missiles.')))return
          strike(f,map,kind,p.id);cue('strike');tell(f.war!.reports[0]);changed()
        }})
      }
      if(selected.size&&can())for(const by of ['sea','air'] as const){
        if(by==='sea'&&!p.coastal||by==='air'&&!members().every(d=>d.template==='airborne'))continue
        list.push({label:by==='sea'?'Land here':'Drop here',run:()=>{
          const err=assaultLanding(f,map,[...selected],p.id,by)
          tell(err??(by==='sea'?'Embarking for ':'Dropping on ')+p.name);if(!err)changed()
        }})
      }
      return list
    },
    combat,plans,desk,canBuild:(id:string)=>(!f.occupation||f.occupation.stage==='Rise')&&!!f.industry?.sites[map.byId[id].state],
    draw(ctx:CanvasRenderingContext2D,position:(x:number,y:number)=>number[],z:number){
      plans.draw(ctx,position,z)
      paintForces(ctx,f,map,position,z,selected,faces)

    },
    overlaps:(x:number,y:number,w:number)=>faces.some(b=>Math.abs(x-b.x)<b.w/2+w&&Math.abs(y-b.y)<b.h/2+11),
    hit:(x:number,y:number)=>faces.find(b=>Math.abs(x-b.x)<=b.w/2+2&&Math.abs(y-b.y)<=b.h/2+2),
    province:(hit:Hit)=>map.byId[f.divisions[hit.ids[Math.floor(hit.ids.length/2)]].province],
    prepareDrag(hit:Hit){
      if(enemy(f.divisions[hit.ids[0]]))return false
      if(!hit.ids.some(id=>selected.has(id)))select(hit.ids)
      return true
    },
    select,move,center,
    key(e:KeyboardEvent){
      if(desk?.active()||plans.key(e))return
      if(e.key==='Escape')select([])
      if(desk&&/^[0-9]$/.test(e.key)&&!e.repeat){const tab=desk.tabs()[e.key==='0'?9:+e.key-1];if(tab)desk.open(tab);return}
      if(e.key.toLowerCase()==='c'&&f.occupation)combat.overlay('cells')
      if(e.key.toLowerCase()==='a'&&f.air)combat.overlay('air')
      if(e.key.toLowerCase()==='v'&&f.air)combat.overlay('sea')
      if(e.key.toLowerCase()==='s'&&f.war)$('supplyMode').click()
      if(e.code==='Space'&&!e.repeat){e.preventDefault();toggle()}
      if(e.key.toLowerCase()==='n'&&!e.repeat)create()
    }
  }
}
