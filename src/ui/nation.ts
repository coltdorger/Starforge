import {agendaById,agendasFor,branchesFor,capstone,type Agenda} from '../data/ops/agendas'
import {projects,projectById,tabs as fields,tierDays} from '../data/ops/research'
import {advisers,crises,decisions,doctrine,laws,masteryNeed,stepCost} from '../data/ops/policy'
import {fleetMissions,weapons,wingKinds,type AirMission,type WingKind} from '../data/ops/airsea'
import {lords,stages} from '../data/ops/lords'
import {hosts} from '../data/ops/combat'
import {controls,type Forces} from '../ops/divisions'
import type {ProvinceMap} from '../ops/map'
import {describe} from '../ops/nationState'
import {agendaBlock,buyStep,chooseDoctrine,decide,decisionBlock,enact,grantText,hire,lawBlock,projectBlock,projectDays,resolve,seats,startAgenda,startResearch,stepBlock,type Service} from '../ops/nation'
import {afloat,assistAirSea,assignWing,atlas,level,raiseWing,reach,rebase,regionName,sealift} from '../ops/airsea'
import {known,sighted} from '../ops/intel'
import {enemy} from '../ops/warState'
import {ended,fleets,interval} from '../ops/campaign'
import {teams} from '../ops/occupation'
import {prefs,savePrefs} from './prefs'
import './nation.css'

export const nationTabs=['Government','Research','Doctrine','Decisions','Air','Naval','Intel','Dispatch','Settings'] as const
const fmt=(n=0)=>Math.round(n).toLocaleString('en-US')
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const btn=(k:string,label:string,why='',on=false)=>`<button data-act="${k}" ${why?`disabled title="${esc(why)}"`:''} ${on?'aria-pressed="true"':''}>${label}</button>`
const pick=(k:string,items:readonly (string|number)[],value:string|number,labels?:string[])=>`<select aria-label="${k}" data-option="${k}">${items.map((x,i)=>`<option value="${x}" ${x===value?'selected':''}>${esc(labels?.[i]??String(x))}</option>`).join('')}</select>`
const bar=(v:number,max=1)=>`<progress max="${max}" value="${Math.max(0,v)}"></progress>`
const day=(h:number)=>'Day '+(Math.floor(h/24)+1)

/** Place a branch by depth, keeping children near the average of their parents. */
function layout(list:Agenda[]){
  const ids=new Set(list.map(x=>x.id)),depth=new Map<string,number>()
  const level=(x:Agenda):number=>{
    const old=depth.get(x.id)
    if(old!==undefined)return old
    const parents=[...x.all,...x.any].filter(k=>ids.has(k)).map(k=>agendaById[k])
    const v=parents.length?1+Math.max(...parents.map(level)):0
    depth.set(x.id,v);return v
  }
  list.forEach(level)
  const pos=new Map<string,{x:number,y:number}>()
  let width=1
  const rows=Math.max(...depth.values())+1
  for(let y=0;y<rows;y++)width=Math.max(width,list.filter(x=>depth.get(x.id)===y).length)
  for(let y=0;y<rows;y++){
    const row=list.filter(x=>depth.get(x.id)===y).map(x=>{
      const up=[...x.all,...x.any].map(k=>pos.get(k)?.x).filter(v=>v!==undefined) as number[]
      return {x,want:up.length?up.reduce((a,b)=>a+b,0)/up.length:(width-1)/2}
    }).sort((a,b)=>a.want-b.want)
    let last=-1
    row.forEach((r,i)=>{
      const v=Math.min(width-row.length+i,Math.max(last+1,r.want))
      pos.set(r.x.id,{x:v,y});last=v
    })
  }
  return {pos,width,rows}
}
const W=200,H=122
export function nationPages(map:ProvinceMap,get:()=>Forces,go:(id:string)=>void,layer:(mode:string)=>void,io:{save:()=>void,load:()=>void}){
  let field=fields[0],region=-1,story=0,wingKind:WingKind='fighter'
  const own=(id:string)=>{const f=get();return !f.hostile.includes(id)&&(!f.homeland||f.homeland.includes(map.byId[id].state))}
  function government(){
    const f=get(),n=f.nation!,list=agendasFor(f.mode)
    const node=(x:Agenda,p:{x:number,y:number})=>{
      const why=agendaBlock(f,x.id),done=n.agendas.includes(x.id),now=n.agenda?.id===x.id,queued=n.queue.indexOf(x.id)
      const state=done?'done':now?'now':why.startsWith('Closed')?'closed':why?'locked':'open'
      const rivals=x.not.map(k=>agendaById[k].name)
      const text=[describe(x.mods),grantText(x.grant)].filter(Boolean).join(' · ')
      return `<button class="agenda ${state}" data-act="agenda:${x.id}" style="left:${p.x*W}px;top:${p.y*H}px" title="${esc(x.name+'\n'+text+(x.flavor?'\n“'+x.flavor+'”':'')+(rivals.length?'\nCloses: '+rivals.join(', '):'')+(why&&!done?'\n'+why:''))}">
        <b>${x.name}</b><small>${done?'Complete':now?`${x.days-n.agenda!.days} days left`:queued>=0?'Planned · '+(queued+1):x.days+' days'}${rivals.length?' · ◆':''}</small><em>${text}</em></button>`
    }
    const branches=branchesFor(f.mode).map(name=>{
      const xs=list.filter(x=>x.branch===name),{pos,width,rows}=layout(xs)
      const lines=xs.flatMap(x=>[...x.all,...x.any].filter(k=>pos.has(k)).map(k=>{
        const a=pos.get(k)!,b=pos.get(x.id)!,x1=a.x*W+91,y1=a.y*H+102,x2=b.x*W+91,y2=b.y*H,m=(y1+y2)/2
        return `<path class="${n.agendas.includes(k)?'lit':''}" ${x.any.length?'stroke-dasharray="5 4"':''} d="M${x1} ${y1}V${m}H${x2}V${y2}"/>`
      }))
      return `<section class="branch" id="branch-${name}"><h3>${name}</h3><div class="tree" style="width:${width*W-18}px;height:${rows*H-20}px"><svg width="${width*W}" height="${rows*H}">${lines.join('')}</svg>${xs.map(x=>node(x,pos.get(x.id)!)).join('')}</div></section>`
    }).join('')
    const s=seats(f)
    return `<div class="strip"><b>${n.agenda?agendaById[n.agenda.id].name:'No active agenda'}</b> ${n.agenda?bar(n.agenda.days,agendaById[n.agenda.id].days)+' '+(agendaById[n.agenda.id].days-n.agenda.days)+' days':'Choose a highlighted agenda'}
      <span>${n.queue.length?'Planned '+n.queue.map(k=>agendaById[k].name).join(' → ')+' '+btn('clearQueue','Clear plan'):'Click a locked agenda to plan ahead'}</span></div>
      <div class="jumps">${branchesFor(f.mode).map(b=>btn('branch:'+b,b)).join('')}<small>◆ closes rival agendas　Dashed line · any one parent is enough</small></div>
      <div class="agendas">${branches}</div>
      <div class="split"><section><h3>Laws</h3>${Object.entries(laws).map(([k,l])=>`<article><b>${l.name}</b><div class="choices">${l.options.map((o,i)=>{
        const why=lawBlock(f,k,i),on=n.laws[k]===i
        return `<button data-act="law:${k}:${i}" ${on?'aria-pressed="true"':why?'disabled':''} title="${esc((describe(o.mods)||'No effect')+(why&&!on?'\n'+why:''))}">${o.name}${on?'':`<small>${why&&!why.includes('mandate')?why:o.cost+' mandate'}</small>`}</button>`
      }).join('')}</div><p>${describe(l.options[n.laws[k]].mods)||'No effect'}</p></article>`).join('')}</section>
      <section><h3>Advisers　${n.advisers.filter(k=>!advisers[k].chief).length}/${s.cabinet} cabinet · ${n.advisers.filter(k=>advisers[k].chief).length}/${s.chiefs} chiefs</h3>
      ${Object.entries(advisers).map(([k,x])=>`<p>${btn('hire:'+k,n.advisers.includes(k)?'Dismiss':x.cost+' mandate','',n.advisers.includes(k))} <b>${x.name}</b> · ${x.role}<br><small>${describe(x.mods)}</small></p>`).join('')}
      <h3>In effect</h3><p>${describe(n.mods)||'Nothing yet'}</p>${n.effects.map(e=>`<p>${e.name} · ${Math.ceil((e.until-f.hour)/24)} days · ${describe(e.mods)}</p>`).join('')}
      <h3>Morale ledger</h3>${n.ledger.slice(0,10).map(e=>`<p class="${e.value<0?'loss':'gain'}">${e.value>0?'+':'−'}${Math.abs(e.value).toFixed(1)}　${e.text}</p>`).join('')||'<p>No changes recorded</p>'}</section></div>`
  }
  function research(){
    const f=get(),n=f.nation!
    const slots=n.slots.map((s,i)=>{
      const p=s&&projectById[s.id]
      return `<div class="slot ${p?'':'idle'}"><b>${p?p.name:'Idle slot'}</b>${p?bar(s!.days,projectDays(f,p))+`<small>${Math.max(1,Math.ceil((projectDays(f,p)-s!.days)/(1+(n.mods.research??0))))} days left</small>`:'<small>Pick a project below</small>'}${p?btn('drop:'+i,'Stop'):''}</div>`
    }).join('')
    const lanes=[...new Set(projects.filter(p=>p.tab===field).map(p=>p.lane))]
    return `<div class="slots-row">${slots}</div><div class="jumps">${fields.map(t=>btn('field:'+t,t,'',t===field)).join('')}</div>
      <div class="lanes"><div class="lane head"><b></b>${tierDays.map((d,i)=>`<span>Tier ${i+1} · ${d?'intended from day '+(d+1):'open now'}</span>`).join('')}</div>
      ${lanes.map(l=>`<div class="lane"><b>${l}</b>${projects.filter(p=>p.tab===field&&p.lane===l).map(p=>{
        const why=projectBlock(f,p.id),d=projectDays(f,p),early=d>projectDays({...f,hour:1e6} as Forces,p)
        return `<button class="project ${why==='Complete'?'done':why==='In progress'?'now':why?'locked':'open'}" data-act="study:${p.id}" title="${esc(why)}"><b>${p.name}</b><small>${why||d+' days'+(early?' · ahead of its time':'')}</small><em>${describe(p.mods)}${p.unlock?' · Unlocks '+p.unlock:''}</em></button>`
      }).join('')}</div>`).join('')}</div>`
  }
  function doctrines(){
    const f=get(),n=f.nation!
    return `<div class="strip"><span>Army ${fmt(f.industry!.xp)} · Air ${fmt(n.xp.air)} · Fleet ${fmt(n.xp.sea)} experience</span><span>Steps also need mastery, earned by fighting that way</span></div>
      <div class="trio">${(['land','air','sea'] as Service[]).map(s=>{
        const t=doctrine[s],d=n.doctrine[s]
        return `<section><h2>${t.name}</h2><div class="choices">${Object.entries(t.choices).map(([k,c])=>`<button data-act="doctrine:${s}:${k}" ${d.choice===k?'aria-pressed="true"':d.switched?'disabled':''} title="${esc(c.text)}"><b>${c.name}</b><small>${describe(c.mods)}</small></button>`).join('')}</div>
        ${d.choice?`<p><small>${d.switched?'Doctrine is settled for this war':'One change allowed · 150 mandate · resets all tracks'}</small></p>`:''}
        ${t.tracks.map((x,i)=>{
          const k=d.steps[i],why=stepBlock(f,s,i)
          return `<article><b>${x.name}</b> <small>${x.mastery} · ${fmt(d.mastery[i])}${k<5&&masteryNeed[k]?' / '+masteryNeed[k]:''} mastery</small><div class="steps">${x.steps.map((q,j)=>`<span class="${j<k?'done':j===k?'open':''}" title="${esc(describe(q[1]))}">${q[0]}</span>`).join('')}</div>
          ${k<5?btn('step:'+s+':'+i,x.steps[k][0]+' · '+stepCost[k]+' XP',why)+`<small> ${why||describe(x.steps[k][1])}</small>`:'<small>Mastered</small>'}</article>`
        }).join('')}</section>`
      }).join('')}</div>`
  }
  function decisionsPage(){
    const f=get(),n=f.nation!,c=crises.find(x=>x.id===n.crisis?.id)
    const groups=[...new Set(decisions.map(d=>d.group))]
    return `<div class="strip"><span>${fmt(n.mandate)} mandate · $${fmt(n.dollars)} (${n.income>=0?'+':'−'}${fmt(Math.abs(n.income))} a day) · ${n.inflation.toFixed(1)}% inflation</span></div>
      ${c?`<section class="crisis"><h2>${c.name}　·　${Math.ceil((n.crisis!.due-f.hour)/24)} days to decide</h2><p>${c.text}</p>${c.options.map((o,i)=>`<button data-act="crisis:${i}" ${n.mandate<(o.mandate??0)?'disabled':''}><b>${o.name}</b><small>${[o.mandate?'−'+o.mandate+' mandate':'',grantText(o.grant),o.mods?describe(o.mods)+' for '+(o.days??30)+' days':''].filter(Boolean).join(' · ')||'No cost'}</small></button>`).join('')}</section>`:''}
      <div class="cards">${groups.map(g=>{
        const ds=decisions.filter(d=>d.group===g&&(!d.mode||d.mode===f.mode))
        return ds.length?`<section><h3>${g}</h3>${ds.map(d=>{
          const why=decisionBlock(f,d)
          return `<article><b>${d.name}</b> <small>${[d.mandate&&d.mandate+' mandate',d.dollars&&'$'+d.dollars].filter(Boolean).join(' · ')}</small><p>${d.text}<br><small>${[grantText(d.grant),d.mods&&describe(d.mods)+' for '+d.days+' days'].filter(Boolean).join(' · ')}</small></p>${btn('decide:'+d.id,why||'Enact',why)}</article>`
        }).join('')}</section>`:''
      }).join('')}</div>`
  }
  function regions(f:Forces){
    const hot=new Set<number>()
    for(const d of f.divisions)if(enemy(d)&&d.strength&&known(f,d.id))hot.add(atlas(map).region[map.byId[d.province].state]??-1)
    for(const w of f.air!.wings)hot.add(w.region)
    return [...hot].filter(r=>r>=0).sort((a,b)=>(f.air!.foe[b]??0)-(f.air!.foe[a]??0))
  }
  function air(){
    const f=get(),a=f.air!,list=regions(f),all=map.air.map((_,i)=>i)
    const bases=map.provinces.filter(p=>p.airfield&&own(p.id)).sort((x,y)=>y.objective-x.objective||x.name.localeCompare(y.name))
    if(!list.includes(region)&&region<0)region=list[0]??0
    return `<div class="strip">${btn('airMap','Show air map')} ${btn('airAuto','Deploy to the fighting')} <span>${fmt(f.industry!.stock.aircraft)} aircraft in stock</span>
      ${pick('wingKind',Object.keys(wingKinds),wingKind,Object.values(wingKinds).map(k=>k.name))} ${btn('raiseWing','Raise wing · 20 aircraft')}</div>
      <div class="split"><section><h3>Air regions in play</h3><table><thead><tr><th>Region</th><th>Superiority</th><th>Ground support</th><th>Supply cut</th></tr></thead><tbody>
      ${list.map(r=>{const s=a.sup[r]??0;return `<tr><td>${btn('region:'+r,regionName(map,r).replace(' air region',''),'',r===region)}</td><td><span class="gauge"><i style="left:${50+Math.min(0,s)*50}%;width:${Math.abs(s)*50}%;background:${s<0?'#ce719f':'#69c5e8'}"></i></span> ${s>0?'+':''}${Math.round(s*100)}%</td><td>+${Math.round((a.support[r]??0)*100)}%</td><td>${Math.round((a.cut[map.air[r][0]]??0)*100)}%</td></tr>`}).join('')}</tbody></table>
      <h3>Selected target region</h3>${pick('region',all,region,all.map(i=>regionName(map,i)))}<p>Choose a mission for a wing to send it to this region. Superiority helps every battle there. Interdiction cuts Elven supply. Strategic strikes wear down Spires.</p>
      <h3>Strategic weapons</h3><p>${fmt(f.industry!.stock.missiles)} missiles in stock. Pin a hostile province on the map to strike it.</p>${Object.values(weapons).map(w=>`<p>${w.name} · ${w.missiles} missiles · ${fmt(w.range)} km</p>`).join('')}</section>
      <section><h3>Wings</h3>${a.wings.map(w=>{
        const missions:AirMission[]=['Reserve',...wingKinds[w.kind].missions],eff=reach(map,w)
        return `<article class="wing"><b>${w.name}</b> <small>${w.planes}/${w.max} aircraft · ${w.lost} lost${w.mission==='Reserve'?'':' · '+regionName(map,w.region)+' · '+Math.round(eff*100)+'% effective'}</small>
        ${pick('mission'+w.id,missions,w.mission)} ${pick('base'+w.id,[...new Set([w.base,...bases.map(p=>p.id)])],w.base,[...new Set([w.base,...bases.map(p=>p.id)])].map(i=>map.byId[i].name))}</article>`
      }).join('')}</section></div>`
  }
  function naval(){
    const f=get(),a=f.air!,x=atlas(map),names=[...x.seas].sort((p,q)=>(a.supremacy[p]??2)-(a.supremacy[q]??2)||map.regions[p].name.localeCompare(map.regions[q].name))
    return `<div class="strip">${btn('seaMap','Show sea map')} <span>${afloat(f)} / ${sealift(f)} sealift berths in use</span><span>Order divisions to another continent and they board at the nearest open port</span></div>
      <div class="split"><section><h3>Fleets</h3>${a.fleets.map(s=>`<article><b>${s.name}</b> <small>${s.carriers} carriers · ${s.capitals} capital ships · ${s.escorts} escorts · ${s.transports} transports · home port ${map.byId[s.port].name}</small>
        <p>Condition ${bar(s.strength,100)} ${Math.round(s.strength)}%</p>${pick('fleet'+s.id,fleetMissions,s.mission)} ${pick('sea'+s.id,x.seas,s.sea,x.seas.map(k=>map.regions[k].name))}</article>`).join('')||'<p>No fleets remain</p>'}
        <p>Shore support and carrier operations help battles in coastal provinces beside that sea. Patrol and Escort contest storms and raiders from occupied coasts.</p></section>
      <section><h3>Sea control</h3>${names.filter(s=>a.supremacy[s]!==undefined).map(s=>{const v=a.supremacy[s];return `<p>${map.regions[s].name}　${Math.round(v*100)}% · ${v<-.35?'Closed to shipping':v<.1?'Contested':'Open'}</p>`}).join('')||'<p>All lanes are open</p>'}
        <h3>Landings</h3><p>Select divisions standing in a port, pin a hostile coastal province on the map, then choose Land here. Marines suffer half the penalty. Airborne brigades at an airfield can drop within 2,500 km when a transport wing flies the Airborne mission.</p></section></div>`
  }
  function intel(){
    const f=get(),w=f.war,c=f.campaign!
    const charge=f.occupation?`<section><h3>The occupation</h3><p>${w!.spires.length} Spires stand. ${f.occupation.drive.taken?'The drive is in our hands.':'The drive is still guarded.'}</p>${btn('Resistance','Open Resistance')}</section>`:`<section><h3>Orbit</h3>${fleets.map((n,i)=>`<p>${c.wrecks[i]?'✓ '+n+' · wreck near '+map.byId[c.wrecks[i]].name:'● '+n+' · shields open after assault '+[3,7,10][i]}</p>`).join('')}<p>Orbital defense ${bar(c.charge,210)} ${Math.round(c.charge/2.1)}%</p><p>${c.warning?'Landing expected near '+map.byId[c.warning].name+', '+map.regions[map.byId[c.warning].state].name:'No landing warning'}</p>
      ${w&&c.wave<10?`<p>Next assault in about ${Math.ceil((interval-(f.hour-w.started)%interval)/24)} days</p>`:''}${f.air?.asteroid?`<p class="loss">Asteroid inbound · ${map.byId[f.air.asteroid.province].name} · ${f.air.asteroid.due-f.hour} hours</p>`:''}</section>`
    if(!w)return `<div class="split">${charge}<section><h3>Elven warbands</h3><p>No contact yet.</p></section></div>`
    const log=f.plans?.log.slice(0,60)??[]
    return `<div class="split">${charge}<section><h3>Elven learning · ${stages[w.adaptation]}</h3><p>${['They attack head-on. A prepared line on good ground will break them.','They look for the weakest sector before striking.','They bring siege hosts against fieldworks. Trenches alone will not hold.','They mass on one axis and protect their supply.','They aim to surround. Keep mobile reserves behind the line.'][w.adaptation]}</p>
      <h3>Warbands</h3>${w.bands.map(b=>{
        const all=f.divisions.filter(d=>d.band===b.id&&d.strength&&known(f,d.id)),lord=lords[b.lord],place=all[0]&&map.byId[f.intel?.seen[all[0].id]?.p??all[0].province]
        const kinds=hosts.map((h,i)=>[h.name,all.filter(d=>d.host===i).length] as const).filter(x=>x[1])
        return all.length?`<article><b>${lord.name}</b> <small>${lord.style}</small><p>${all.length} known hosts · ${kinds.map(([k,n])=>n+' '+k.toLowerCase()).join(', ')} · ${map.regions[place.state].name}<br><small>${all.filter(d=>sighted(f,d.id)).length} in sight now${(f.nation!.mods.intel??0)>=2&&b.objective?' · Marching on '+map.byId[b.objective].name:''}</small></p>${btn('go:'+place.id,'Locate')}</article>`:''
      }).join('')||'<p>No known hosts</p>'}
      <h3>Spires</h3>${w.spires.map(s=>`<p>${btn('go:'+s,map.byId[s].name)} ${f.air?.spire[s]?Math.round(f.air.spire[s])+'% damaged':''}</p>`).join('')||'<p>None standing</p>'}
      <h3>Staff log</h3>${log.map(q=>`<p><small>${day(q.hour)} · ${f.armies[q.army]?.name}</small>　${esc(q.text)}</p>`).join('')||'<p>No staff actions yet</p>'}</section></div>`
  }
  function dispatch(){
    const f=get(),n=f.nation!,c=f.campaign!,lead=n.news[story]??n.news[0]
    if(!lead)return `<div class="paper"><h1>The Earth Dispatch</h1><p class="dateline">${day(f.hour)}</p><h2>A quiet morning</h2><p>Telescopes report nothing new. Factories report otherwise.</p></div>`
    const rest=n.news.filter(s=>s!==lead).slice(0,14)
    return `<div class="paper"><h1>The Earth Dispatch</h1><p class="dateline">${day(lead.hour)}　·　${lead.kind}　·　Price: one ration coupon</p>
      <div class="lead"><h2>${esc(lead.title)}</h2><p>${esc(lead.text)}</p></div>
      <div class="figures"><span>Military losses<b>${fmt(f.war?.losses)}</b><small>killed, missing, wounded and captured</small></span><span>Civilians killed<b>${fmt(n.civilians)}</b><small>confirmed</small></span><span>Ground held<b>${(100-100*f.hostile.length/map.provinces.filter(p=>p.terrain!=='sea').length).toFixed(1)}%</b><small>of the land surface</small></span><span>Morale<b>${Math.round(c.morale)}</b><small>${c.morale>70?'defiant':c.morale>45?'steady':c.morale>25?'shaken':'desperate'}</small></span></div>
      <div class="columns">${rest.map(s=>`<article data-act="story:${n.news.indexOf(s)}"><small>${day(s.hour)} · ${s.kind}</small><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></article>`).join('')}</div></div>`
  }
  function settings(){
    const n=get().nation!
    const check=(k:string,label:string,on:boolean,help='')=>`<label class="check"><input type="checkbox" data-option="${k}" ${on?'checked':''}> ${label}${help?`<small>${help}</small>`:''}</label>`
    return `<div class="split"><section><h3>Command</h3><p>Staff autonomy ${pick('autonomy',['Standard','Full'],n.autonomy==='Advisory'?'Standard':n.autonomy)}</p><p><small>Standard carries out the plans you draw. Full also sends idle armies to threatened fronts and launches counterattacks. Armies you give orders to stay yours.</small></p>
      ${check('assist','National assistant',n.assist,'Fills empty agendas and research slots, passes laws, builds, recruits and deploys air and naval forces')}
      <p>Elven strength ${pick('difficulty',['Assisted','Standard','Severe'],n.difficulty)}</p><h3>Pause the clock for</h3>
      ${check('pause.landing','Landings and fleets shot down',prefs.pause.landing)}${check('pause.battle','Finished battles',prefs.pause.battle)}${check('pause.agenda','Completed agendas and idle slots',prefs.pause.agenda)}${check('pause.crisis','Crises',prefs.pause.crisis)}</section>
      <section><h3>Display and sound</h3>${check('large','Larger text',prefs.large)}${check('calm','Reduce motion',prefs.calm)}${check('sound','Sound cues',prefs.sound)}${check('coach','Opening guide',prefs.coach)}
      <h3>Campaign file　<small>Seed ${get().campaign!.seed}</small></h3><p>${btn('export','Export save')} ${btn('import','Import save')}</p><p><small>The game also saves in this browser after every step.</small></p>
      <h3>Keys</h3><p>Space run or pause · 1–9 and 0 screens · S supply · A air · V sea · T terrain · F L W O M I G R P E order tools · Enter execute · N new army · Esc clear</p></section></div>`
  }
  return {
    render(page:string){return page==='Government'?government():page==='Research'?research():page==='Doctrine'?doctrines():page==='Decisions'?decisionsPage():page==='Air'?air():page==='Naval'?naval():page==='Intel'?intel():page==='Dispatch'?dispatch():page==='Settings'?settings():undefined},
    /** Returns false when the action belongs to another screen. */
    act(k:string){
      const f=get(),n=f.nation!,[a,x,y]=k.split(':')
      if(ended(f)&&!['field','region','story','go','branch','airMap','seaMap','export','import'].includes(a))throw Error('Campaign ended')
      if(a==='agenda'){
        const why=agendaBlock(f,x)
        if(n.agendas.includes(x)||n.agenda?.id===x)return true
        if(why.startsWith('Closed'))throw Error(why)
        if(!why&&!n.agenda){
          const closes=agendaById[x].not.filter(q=>!agendaBlock(f,q)).map(q=>agendaById[q].name)
          if(closes.length&&!confirm('Starting '+agendaById[x].name+' closes '+closes.join(' and ')+' for the rest of the war.'))return true
          startAgenda(f,x);return true
        }
        if(n.queue.includes(x))n.queue=n.queue.filter(q=>q!==x)
        else{
          // Plan the whole path, earliest requirement first.
          const add=(id:string)=>{
            const q=agendaById[id]
            if(n.agendas.includes(id)||n.queue.includes(id)||n.agenda?.id===id)return
            q.all.forEach(add)
            if(q.any.length&&!q.any.some(z=>n.agendas.includes(z)||n.queue.includes(z)||n.agenda?.id===z))add(q.any.find(z=>!agendaBlock(f,z).startsWith('Closed'))??q.any[0])
            if(agendaBlock(f,id).startsWith('Closed')||[...n.queue,...n.agenda?[n.agenda.id]:[]].some(z=>agendaById[z].not.includes(id)||q.not.includes(z)))throw Error(q.name+' conflicts with the plan')
            n.queue.push(id)
          }
          const old=[...n.queue]
          try{add(x)}catch(e){n.queue=old;throw e}
        }
        return true
      }
      if(a==='clearQueue'){n.queue=[];return true}
      if(a==='branch'){document.getElementById('branch-'+x)?.scrollIntoView({inline:'start',block:'nearest',behavior:prefs.calm?'auto':'smooth'});return 'stay'}
      if(a==='law'){enact(f,x,+y);return true}
      if(a==='hire'){hire(f,x);return true}
      if(a==='field'){field=x;return true}
      if(a==='study'){const why=projectBlock(f,x);if(why)throw Error(why);startResearch(f,x);return true}
      if(a==='drop'){if(confirm('Stop this project? Its progress is lost.'))n.slots[+x]=null;return true}
      if(a==='doctrine'){
        if(n.doctrine[x as Service].choice&&!confirm('Changing doctrine costs 150 mandate, resets every track and can happen only once.'))return true
        chooseDoctrine(f,x as Service,y);return true
      }
      if(a==='step'){buyStep(f,x as Service,+y);return true}
      if(a==='decide'){decide(f,x);return true}
      if(a==='crisis'){resolve(f,+x);return true}
      if(a==='region'){region=+x;return true}
      if(a==='airAuto'){if(!f.war)throw Error('Wings deploy after first contact');assistAirSea(f,map);return true}
      if(a==='raiseWing'){
        const at=map.provinces.filter(p=>own(p.id)&&level(f,map,p.id,'Airfield')&&f.air!.wings.filter(w=>w.base===p.id).length<level(f,map,p.id,'Airfield')*3).sort((p,q)=>q.objective-p.objective)[0]
        if(!at)throw Error('No airfield has room')
        raiseWing(f,map,wingKind,at.id);return true
      }
      if(a==='airMap'||a==='seaMap'){layer(a==='airMap'?'air':'sea');return 'close'}
      if(a==='go'){go(x);return 'close'}
      if(a==='story'){story=+x;return true}
      if(a==='export'){io.save();return 'stay'}
      if(a==='import'){io.load();return 'stay'}
      return false
    },
    option(k:string,el:HTMLInputElement){
      const f=get(),n=f.nation!,v=el.value,i=Number(k.match(/\d+$/)?.[0]),a=f.air!
      if(k==='wingKind')wingKind=v as WingKind
      else if(k==='region')region=+v
      else if(k.startsWith('mission'))assignWing(f,map,i,v==='Reserve'?a.wings[i].region:region,v as AirMission)
      else if(k.startsWith('base'))rebase(f,map,i,v)
      else if(k.startsWith('fleet'))a.fleets[i].mission=v as typeof a.fleets[number]['mission']
      else if(k.startsWith('sea'))a.fleets[i].sea=v
      else if(k==='autonomy')n.autonomy=v as typeof n.autonomy
      else if(k==='difficulty')n.difficulty=v as typeof n.difficulty
      else if(k==='assist')n.assist=el.checked
      else if(k.startsWith('pause.')){prefs.pause[k.slice(6) as keyof typeof prefs.pause]=el.checked;savePrefs()}
      else if(k==='large'||k==='calm'||k==='sound'||k==='coach'){prefs[k]=el.checked;savePrefs()}
      else return false
      return true
    },
    latest(){story=0}
  }
}
export type Alert={text:string,page:string,urgent?:boolean,go?:string}
export function alerts(f:Forces,map:ProvinceMap):Alert[]{
  const n=f.nation!,c=f.campaign!,w=f.war,out:Alert[]=[]
  if(ended(f))return out
  const o=f.occupation
  if(o){
    for(const q of o.sweeps.slice(0,2))out.push({text:'Sweep · '+map.regions[q.state].name+' · '+Math.max(0,Math.ceil((q.due-f.hour)/24))+' d',page:'Resistance',urgent:true,go:map.regions[q.state].provinces[0]})
    if(o.rising)out.push({text:'Rising in '+Math.ceil((o.rising.due-f.hour)/24)+' days',page:'Resistance'})
    if(c.morale<20)out.push({text:'Trust is failing',page:'Resistance',urgent:true})
    if(o.anchor>=75)out.push({text:'Anchor '+Math.floor(o.anchor)+'%',page:'Resistance',urgent:true})
    const spare=teams(o)-o.tasks.length
    if(spare>0&&o.supplies>=8)out.push({text:spare+' idle teams',page:'Resistance'})
    if(o.stage!=='Rise'){const idle=n.slots.filter(s=>!s).length;if(idle)out.push({text:idle+' idle research',page:'Research'});return out}
  }
  if(f.air?.asteroid)out.push({text:'Asteroid · '+map.byId[f.air.asteroid.province].name,page:'Intel',urgent:true})
  if(n.crisis)out.push({text:'Crisis waiting',page:'Decisions',urgent:true})
  if(c.warning)out.push({text:'Landing expected · '+map.regions[map.byId[c.warning].state].name,page:'Intel',urgent:true,go:c.warning})
  if(!n.agenda&&agendasFor(f.mode).some(x=>x.id!==capstone&&!agendaBlock(f,x.id)))out.push({text:'No agenda',page:'Government'})
  const idle=n.slots.filter(s=>!s).length
  if(idle)out.push({text:idle+' idle research',page:'Research'})
  if((['land','air','sea'] as Service[]).some(s=>!n.doctrine[s].choice))out.push({text:'Choose doctrine',page:'Doctrine'})
  if(n.dollars<0)out.push({text:'Treasury empty',page:'Decisions',urgent:true})
  if(w){
    if(w.fuel<1500)out.push({text:'Fuel low',page:'Industry',urgent:true})
    const hungry=f.divisions.filter(d=>d.strength&&controls(f,d)&&d.supply<50)
    if(hungry.length>3)out.push({text:hungry.length+' divisions short of supply',page:'Logistics',go:hungry[0].province})
    const idleArmies=n.autonomy==='Full'?0:f.armies.filter(a=>controls(f,a)&&a.divisions.length&&(f.plans?.armies[a.id]?.primary??'Idle')==='Idle').length
    if(idleArmies)out.push({text:idleArmies+(idleArmies===1?' army':' armies')+' without orders',page:'Intel'})
    if(f.air&&f.air.wings.every(x=>x.mission==='Reserve'))out.push({text:'Air wings idle',page:'Air'})
  }
  return out.slice(0,6)
}
