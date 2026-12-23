import {commander,finish,modifiers,roster,width} from '../ops/battle'
import {controls,type Forces,type Division} from '../ops/divisions'
import {campaignHour} from '../ops/campaign'
import {contact,forecast} from '../ops/war'
import {adjacent,enemy,type Battle,type Posture,type Wing} from '../ops/warState'
import type {Province,ProvinceMap} from '../ops/map'
import './opsBattle.css'

const $=(id:string)=>document.getElementById(id)!
const pct=(v:number)=>Math.round(v*100)+'%'
const side=(alien:boolean)=>alien?'Elven':'Earth'
const strength=(f:Forces,s:Wing)=>roster(s).reduce((n,i)=>n+f.divisions[i].cohesion*f.divisions[i].strength/100,0)
const progress=(f:Forces,b:Battle)=>{
  const a=strength(f,b.attack),d=strength(f,b.defense)
  return (b.elvenAttack?d:a)/Math.max(1,a+d)
}
const shades={cut:'863f66',poor:'b05442',low:'c69646',good:'378469',full:'39828f'}

export function battleUI(map:ProvinceMap,get:()=>Forces,focus:(p:Province)=>void,change:()=>void,
  pause:()=>void,select:(ids:number[])=>void,tell:(s:string)=>void,invalidate:()=>void){
  document.querySelector('header nav')!.insertAdjacentHTML('afterbegin',
    '<button id="contact">First contact</button><button id="supplyMode" hidden>Supply　S</button>')
  document.querySelector('main')!.insertAdjacentHTML('beforeend',
    '<section id="battlePanel" hidden></section><div id="warLedger" hidden></div><div id="supplyKey" hidden>Cut off　·　Critical　·　Low　·　Supplied　·　Full</div>')
  const panel=$('battlePanel')
  let open=false,supply=false,which=0,prediction='',version=''
  const markers:{x:number,y:number,id:number}[]=[]
  function layer(value:boolean){
    supply=value
    $('supplyKey').hidden=!supply
    $('supplyMode').setAttribute('aria-pressed',String(supply))
    if(value){
      $('key').hidden=true
      for(const id of ['atlasMode','terrainMode'])$(id).setAttribute('aria-pressed','false')
    }
    invalidate()
  }
  for(const id of ['atlasMode','terrainMode'])$(id).addEventListener('click',()=>{if(supply)layer(false)})
  $('supplyMode').onclick=()=>{
    if(supply)$('atlasMode').click()
    else layer(true)
  }
  function show(id:number,locate=true){
    const f=get(),w=f.war!
    const b=w.battles.find(b=>b.id===id)??w.battles[0]??w.history[0]
    open=true;prediction='';which=b?.id??0
    if(b&&locate)focus(map.byId[b.province])
    update()
  }
  $('contact').onclick=()=>{
    const f=get()
    pause()
    if(f.war){if(!open&&!f.war.battles.length&&!f.war.history.length){tell(f.war.reports[0]??'No battles yet');return}if(open){open=false;update()}else show(0);return}
    const capital=map.provinces.find(p=>p.name===(f.mode==='unified'?'Geneva':'Washington D.C.'))!
    const b=contact(f,map,capital.id,f.mode==='unified'?'eu_par_04':'na_ny_01')
    if(!b){tell('No open crossing next to a garrison');return}
    if(f.campaign){f.campaign.stage='Invasion';f.campaign.brief='First contact · stop the landing';f.war!.fuel=f.industry!.fuel}
    select(b.defense.line.filter(i=>controls(f,f.divisions[i])))
    show(b.id)
    change()
  }
  function columns(f:Forces,b:Battle,s:Wing){
    const all=roster(s).map(i=>f.divisions[i])
    const details=new Set<string>()
    for(const d of all){
      const m=modifiers(f,map,b,d)
      for(const [label,items] of [['Fire',m.offensive],['Cover',m.protection]] as const){
        for(const [name,val] of Object.entries(items))if(val)details.add(label+' · '+name+' '+(val>0?'+':'')+pct(val))
      }
    }
    const card=(i:number)=>{
      const d=f.divisions[i]
      return `<button data-troop="${i}" title="${d.name} · ${map.byId[d.province].name}">
        ${d.name}<small>${Math.round(d.cohesion)}% coh · ${Math.round(d.strength)}% str</small>
        <span class="meters"><span style="width:${d.cohesion}%"></span><span style="width:${d.strength}%"></span></span></button>`
    }
    return `<div class="force-column"><strong class="${s===b.attack?b.elvenAttack?'':'earth':b.elvenAttack?'earth':''}">${side(s===b.attack?b.elvenAttack:!b.elvenAttack)} · ${s===b.attack?'Attack':'Defense'}</strong>
      <small>${[...new Set(all.map(d=>commander(f,d)))].join(', ')}</small>
      <b>${width(f,s)} / ${b.room} width</b><small>${s.tactic}</small>
      ${s.line.map(card).join('')}<small>Reserve · ${s.reserve.length}</small>${s.reserve.map(card).join('')}
      <div class="effects">${[...details].map(t=>`<div>${t}</div>`).join('')}</div></div>`
  }
  function update(){
    const f=get(),w=f.war
    if(!w){if(version){version='';invalidate()}open=false;which=0;prediction='';if(supply)layer(false)}
    panel.hidden=!open
    document.body.classList.toggle('battle-open',open)
    $('contact').textContent=w?'Battles · '+w.battles.length:'First contact'
    $('supplyMode').hidden=!w
    $('warLedger').hidden=!w
    if(!w)return
    const state=(supply?w.updated:0)+'-'+f.hostile.join()
    if(version!==state){version=state;if(supply||!$('terrainMode').matches('[aria-pressed=true]'))invalidate()}
    $('warLedger').textContent=`Earth losses ${w.losses.toLocaleString()}　·　Fuel ${Math.round(w.fuel).toLocaleString()}　·　${f.hostile.length} occupied provinces`
    if(!open)return
    const scroll=panel.scrollTop
    const b=w.battles.find(x=>x.id===which)??w.history.find(x=>x.id===which)??w.battles[0]??w.history[0]
    if(!b)return
    which=b.id
    const p=map.byId[b.province],home=b.elvenAttack?b.defense:b.attack
    const rivers=adjacent(map,b.province).filter(edge=>roster(b.attack).some(i=>f.divisions[i].province===edge.id)).flatMap(e=>e.b.rivers)
    const can=roster(home).some(i=>controls(f,f.divisions[i]))
    const list=[...w.battles,...w.history]
    panel.innerHTML=`<div class="command-row"><select id="battleList" aria-label="Choose a battle">${list.map(x=>`<option value="${x.id}" ${x===b?'selected':''}>${x.outcome?'Final':'Live'} · ${map.byId[x.province].name} · H${x.hours}</option>`).join('')}</select>
      <button id="battleFocus">Locate</button><button id="battleClose" aria-label="Close battle">×</button></div>
      <h2>${p.name}</h2><small>${p.terrain.toUpperCase()}　·　${[...new Set(rivers)].join(', ')||'Land approach'}　·　Works ${w.works[p.id]??0}</small>
      ${b.outcome?`<p>${b.outcome==='Attack'?'Defenders displaced':'Attack repelled'} after ${b.hours} h</p>`:
      `<div class="balance"><div style="width:${pct(progress(f,b))}"></div></div>
      <small>Earth ${pct(progress(f,b))}　·　Effective strength　·　Elven ${pct(1-progress(f,b))}</small>
      <div class="command-row"><button id="forecast">Replay forecast</button>${can?`<select id="posture" aria-label="Posture">${(b.elvenAttack?['Normal','Hold','Delay']:['Normal','Probe']).map(t=>`<option ${t===home.posture?'selected':''}>${t}</option>`).join('')}</select>`:''}</div>
      <div id="prediction">${prediction}</div>
      ${can?`<div class="command-row"><button id="commit" ${home.reserve.length?'':'disabled'}>${home.commit?'Reserves called':'Commit reserves'}</button>${!b.elvenAttack?'<button id="callOff">Call off</button>':''}</div>`:''}
      <div class="forces">${columns(f,b,b.attack)}${columns(f,b,b.defense)}</div>`}
      <h3>Hourly cohesion loss · attack / defense</h3>${b.log.map(s=>`<small>${s}</small>`).join('')}
      <h3>Theater reports</h3>${w.reports.map(s=>`<small>${s}</small>`).join('')}`
    panel.scrollTop=scroll
    $('battleClose').onclick=()=>{open=false;update()}
    $('battleFocus').onclick=()=>focus(p)
    const picker=$('battleList') as HTMLSelectElement
    picker.onchange=()=>show(+picker.value)
    if(b.outcome)return
    $('forecast').onclick=()=>{
      pause()
      const r=forecast(f,map,b.id,72,campaignHour)!
      prediction=`${r.outcome? r.outcome+' wins in '+r.elapsed+' h':'Still fighting after 72 h'} · ${r.losses.toLocaleString()} projected Earth losses worldwide`
      update()
    }
    if(can){
      const posture=$('posture') as HTMLSelectElement
      posture.onchange=()=>{home.posture=posture.value as Posture;prediction='';change()}
      $('commit').onclick=()=>{home.commit=true;prediction='';change()}
      if(!b.elvenAttack)$('callOff').onclick=()=>{finish(f,map,b,false);change()}
    }
    panel.querySelectorAll<HTMLButtonElement>('[data-troop]').forEach(btn=>btn.onclick=()=>{
      const d=f.divisions[Number(btn.dataset.troop)]
      if(enemy(d))tell(d.name+' · '+Math.round(d.supply)+'% supply')
      else select([d.id])
    })
  }
  function color(p:Province){
    const f=get(),w=f.war
    if(!w||p.terrain==='sea')return
    if(!supply)return f.hostile.includes(p.id)?'ae558f':undefined
    if(w.pockets.includes(p.id))return shades.cut
    const ratio=(w.supply[p.id]??0)/Math.max(1,w.demand[p.id]||100)
    return ratio<.5?shades.poor:ratio<.75?shades.low:ratio<1?shades.good:shades.full
  }
  function inspect(p:Province){
    const f=get(),w=f.war
    if(!w||p.terrain==='sea')return ''
    const pocket=w.pockets.includes(p.id)
    const left=120-Math.max(0,...f.divisions.filter(d=>d.province===p.id&&d.strength).map(d=>d.isolated??0))
    const base=w.spires.includes(p.id)?'Spire':w.landings[p.id]!=null?'Landing ground':p.id===w.capital?'Capital depot':''
    return `<p>${side(f.hostile.includes(p.id))}　${base} ${w.capture[p.id]?'· Capture '+w.capture[p.id]+' h':''}
      <br>Supply ${Math.round(w.supply[p.id]??0)} · Demand ${Math.round(w.demand[p.id]??0)}
      ${p.depot||f.industry?.assets[p.id]?.Depot?'<br>Stock '+Math.round(w.stock[p.id]??0)+' · Rail link '+(w.rail[p.id]??0):''}
      ${pocket?'<br>Pocket · '+(left/24).toFixed(1)+' days left':''}</p>`
  }
  function draw(g:CanvasRenderingContext2D,position:(x:number,y:number)=>number[]){
    markers.length=0
    const f=get(),w=f.war
    if(!w)return
    g.save();g.textAlign='center';g.textBaseline='middle';g.font='bold 14px Segoe UI'
    for(const id of w.spires){
      const [x,y]=position(...map.byId[id].center)
      g.fillStyle='#e8baff';g.strokeStyle='#160f21';g.lineWidth=4
      g.strokeText('▲ SPIRE',x,y+30);g.fillText('▲ SPIRE',x,y+30)
    }
    for(const b of w.battles){
      const [x,y]=position(...map.byId[b.province].center)
      markers.push({x,y,id:b.id})
      g.beginPath();g.arc(x,y,18,0,Math.PI*2);g.fillStyle='#091721';g.fill()
      g.strokeStyle='#f48f81';g.lineWidth=4;g.stroke()
      g.beginPath();g.arc(x,y,18,-Math.PI/2,Math.PI*(progress(f,b)*2-.5));g.strokeStyle='#78eacf';g.stroke()
      g.fillStyle='#fff';g.fillText(String(Math.round(progress(f,b)*100)),x,y)
    }
    g.restore()
  }
  return {update,draw,color,inspect,layer,hour:()=>get().hour,
    contested:(id:string)=>get().war?.battles.some(b=>b.province===id),
    atWar:()=>!!get().war,supplying:()=>supply,
    tick(){prediction='';update()},
    click(x:number,y:number){
      const b=markers.find(m=>Math.hypot(m.x-x,m.y-y)<21)
      if(b){pause();show(b.id,false)}
      return !!b
    }}
}
