import {occupation as cfg,openings,orders,type Kind} from '../data/ops/occupation'
import type {Forces} from '../ops/divisions'
import type {ProvinceMap} from '../ops/map'
import {callRising,chances,give,known,landStates,launch,launchBlock,neighbors,orderBlock,risingBlock,teams} from '../ops/occupation'
import {held} from '../ops/warState'
import './resistance.css'

const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const btn=(k:string,label:string,why='',on=false)=>`<button data-act="${k}" ${why?`disabled title="${esc(why)}"`:''} ${on?'aria-pressed="true"':''}>${label}</button>`
const kinds=Object.keys(orders) as Kind[]
const hosts=(n:number)=>n+(n===1?' host':' hosts')
const left=(f:Forces,due:number)=>Math.max(0,Math.ceil((due-f.hour)/24))
const tone=(heat:number)=>heat>=cfg.sweep.heat+18?'hot':heat>=cfg.sweep.heat?'warm':''
const gauge=(v:number,css='')=>`<span class="cellbar ${css}"><i style="width:${Math.round(v)}%"></i></span>${Math.round(v)}`

/** One sentence on what to do next. Reads the campaign, so it is never out of step. */
export function nextStep(f:Forces,map:ProvinceMap){
  const o=f.occupation!,cells=Object.values(o.cells),strong=cells.filter(x=>x.net>=cfg.rising.net&&!x.free),ready=cells.reduce((n,x)=>n+x.ready,0)
  if(o.sweeps.length)return 'A sweep is coming in '+map.regions[o.sweeps[0].state].name+'. Go to ground there before it lands.'
  if(o.rising)return 'The rising begins in '+left(f,o.rising.due)+' days. Keep those states quiet.'
  if(o.stage==='Survive')return 'Bring three states to network '+cfg.organize.net+'. Hide a workshop early, because every order costs supplies.'
  if(o.stage==='Organize')return strong.length<cfg.rising.states?'Grow three bordering states to network '+cfg.rising.net+' and muster divisions in them.':
    ready<cfg.rising.ready?'Muster '+(cfg.rising.ready-ready)+' more divisions, then call the rising.':'You can call a rising. Weak garrisons nearby make a better start.'
  if(!o.drive.taken)return known(o)?'Take the drive at '+map.byId[o.drive.site].name+'. Raise more states along the way.':'Hold what you freed and keep tracing the drive.'
  return f.war!.spires.length?'Bring down the last '+f.war!.spires.length+' Spires, or launch and leave.':'Free three mega cities to finish the war.'
}

export function resistancePage(map:ProvinceMap,get:()=>Forces,go:(id:string)=>void,layer:(mode:string)=>void){
  let state='',find=''
  const chosen=new Set<string>()
  const name=(s:string)=>map.regions[s].name
  function render(){
    const f=get(),o=f.occupation!,c=f.campaign!
    const mine=Object.entries(o.cells).filter(([,x])=>!x.free&&(x.net>0||x.ready>0)).sort((a,b)=>b[1].net-a[1].net||name(a[0]).localeCompare(name(b[0])))
    const free=Object.values(o.cells).filter(x=>x.free).length
    if(!state||!o.cells[state]||o.cells[state].free&&mine.length)state=mine[0]?.[0]??state??''
    for(const s of [...chosen])if(o.cells[s].free||!o.cells[s].net)chosen.delete(s)
    const work=(s:string)=>[...o.sweeps.filter(q=>q.state===s).map(q=>`<em class="loss">Sweep in ${left(f,q.due)} days</em>`),
      ...o.tasks.filter(t=>t.state===s).map(t=>orders[t.kind].name+' · '+left(f,t.due)+' d')].join('<br>')
    const rows=mine.map(([s,x])=>`<tr class="${s===state?'highlight':''}"><td>${o.stage==='Survive'?'':`<input type="checkbox" data-option="rise:${s}" aria-label="Include ${esc(name(s))} in the rising" ${chosen.has(s)?'checked':''}> `}${btn('state:'+s,name(s),'',s===state)}</td>
      <td>${gauge(x.net)}</td><td>${gauge(x.heat,tone(x.heat))}</td><td>${x.garrison}</td><td>${gauge(x.depot,'dull')}</td><td>${x.shops}</td><td>${x.ready}</td><td>${work(s)||'<small>Quiet</small>'}</td></tr>`).join('')
    // Land neighbors first. The rest are only reachable port to port.
    const beside=(s:string)=>Number(neighbors(map,s).some(k=>o.cells[k].free||o.cells[k].net>=25))
    const open=landStates(map).filter(s=>!o.cells[s].free&&!o.cells[s].net&&s!==state&&!/No contact/.test(orderBlock(f,map,'network',s))&&name(s).toLowerCase().includes(find.toLowerCase()))
      .sort((a,b)=>beside(b)-beside(a)||o.cells[a].garrison-o.cells[b].garrison||name(a).localeCompare(name(b)))
    const x=o.cells[state]
    const detail=x?`<h2>${name(state)}</h2><p>${x.free?'Free':`Network ${Math.round(x.net)} · Attention ${Math.round(x.heat)} · ${hosts(x.garrison)} · Depot ${Math.round(x.depot)}%`}${x.shield>f.hour?' · Gone to ground':''} ${btn('go:'+map.regions[state].provinces[0],'Locate')}</p>
      ${x.free?'':kinds.map(k=>{
        const spec=orders[k],why=orderBlock(f,map,k,state)
        const odds=(k==='raid'||k==='rescue')&&x.net>=spec.net?` · ${Math.round(chances(o,state,k)*100)}% chance`:''
        return `<article class="cellorder">${btn('order:'+k,k==='network'&&!x.net?'Make contact':spec.name,why)}<p><small>${spec.days} days · ${spec.supplies} supplies · Attention ${spec.heat>0?'+':'−'}${Math.abs(spec.heat)}${odds}</small><br>${spec.text}${why?`<br><em>${why}</em>`:''}</p></article>`
      }).join('')}`:''
    const picks=[...chosen],why=risingBlock(f,map,picks),ready=picks.reduce((n,s)=>n+o.cells[s].ready,0),guard=picks.reduce((n,s)=>n+o.cells[s].garrison,0)
    const rising=o.rising?`<p>${o.rising.states.map(name).join(', ')} rise in ${left(f,o.rising.due)} days.</p>`:
      o.stage==='Survive'?'<p>Opens once three states are linked.</p>':
      `<p>${picks.length?picks.map(name).join(', ')+' · '+ready+' hidden divisions against '+hosts(guard):'Tick states in the list. '+(o.stage==='Rise'?'Any strong state can open another front.':'The first rising needs three that border one another.')}</p>
       ${btn('rise',o.stage==='Rise'?'Open another front':'Call the rising',why)} ${why&&picks.length?`<small>${why}</small>`:''}`
    const drive=`<p>${o.drive.taken?'In our hands':known(o)?'Guarded at '+map.byId[o.drive.site].name+' '+btn('go:'+o.drive.site,'Locate'):`Clues <progress max="100" value="${o.drive.clue}"></progress> ${Math.round(o.drive.clue)}% · Trace it from any state with network 35`}</p>
      ${o.launch?`<p>Launch from ${map.byId[o.launch.site].name} in ${left(f,o.launch.due)} days. Hold the site.</p>`:o.sites.map(q=>{
        const no=launchBlock(f,q.id)
        return `<p>${btn('go:'+q.id,q.name)} ${held(f).has(q.id)?'Occupied':'Free'} ${o.drive.taken?btn('launch:'+q.id,'Launch and leave Earth',no):''}</p>`
      }).join('')}`
    return `<div class="strip"><b>${{Survive:'Survive',Organize:'Organize',Rise:'The rising'}[o.stage]}</b><span>${nextStep(f,map)}</span><span>${btn('cellMap','Show on map')}</span></div>
      <div class="strip"><span>Trust ${Math.round(c.morale)}</span><span>Supplies ${Math.floor(o.supplies)}</span><span>Teams ${Math.max(0,teams(o)-o.tasks.length)} free of ${teams(o)}</span><span>Free states ${free} of ${Object.keys(o.cells).length}</span>
      <span title="When it closes, the war is lost. Raids set it back ${cfg.anchorRaid} points and each Spire ${cfg.anchorSpire}.">Anchor <progress max="100" value="${o.anchor}"></progress> ${Math.floor(o.anchor)}%</span></div>
      <div class="split wide"><section><h3>Your cells</h3>${mine.length?`<table class="cells"><thead><tr><th>State</th><th>Network</th><th>Attention</th><th>Hosts</th><th>Depot</th><th>Shops</th><th>Hidden</th><th>Under way</th></tr></thead><tbody>${rows}</tbody></table>`:'<p>No cells remain in occupied states.</p>'}
        <p><small>Above ${cfg.sweep.heat} attention, a sweep can come at any time. Networks and workshops can never be fully silent.</small></p>
        <h3>Within reach · ${open.length}</h3><input aria-label="Search states" placeholder="Search states" data-option="findCell" value="${esc(find)}">
        <div class="reach">${open.slice(0,24).map(s=>btn('state:'+s,`${name(s)}${beside(s)?'':' ⚓'} <small>${hosts(o.cells[s].garrison)}</small>`)).join('')}</div></section>
      <section>${detail}<h3>The rising</h3>${rising}<h3>The star drive</h3>${drive}
        <h3>How this ends</h3><p>Liberation · take the drive, free three mega cities and bring down every Spire (${f.war!.spires.length} left).<br>Escape · launch the drive from a free site after ${cfg.launch} days.<br>Silence · trust reaches zero, every network dies or the Anchor closes.</p></section></div>`
  }
  return {
    render,
    act(k:string){
      const f=get(),[a,v]=k.split(':')
      if(a==='state')state=v
      if(a==='go'){go(v);return 'close'}
      if(a==='cellMap'){layer('cells');return 'close'}
      if(a==='order')give(f,map,v as Kind,state)
      if(a==='rise'){
        const o=f.occupation!
        if(confirm('Set the rising for '+cfg.rising.notice+' days from now in '+[...chosen].map(name).join(', ')+'?'+(o.stage==='Rise'?'':' Open war begins and cannot be called off.'))){callRising(f,map,[...chosen]);chosen.clear()}
      }
      if(a==='launch'&&confirm('Leave Earth from here? If you hold the site for '+cfg.launch+' days, the campaign ends with Earth still occupied.'))launch(f,map,v)
    },
    option(k:string,el:HTMLInputElement){
      if(k==='findCell')find=el.value
      if(k.startsWith('rise:')){if(el.checked)chosen.add(k.slice(5));else chosen.delete(k.slice(5))}
    },
    pick(id:string){state=id}
  }
}
/** Colour for the resistance map. Green is reach, amber and red are attention. */
export function cellColor(f:Forces,state:string,occupied:boolean){
  const x=f.occupation!.cells[state]
  if(!x)return
  if(!occupied)return '3f9fc4'
  if(f.occupation!.sweeps.some(q=>q.state===state))return 'd8453f'
  if(!x.net)return x.garrison>3?'5b3560':x.garrison?'6d4a70':'7d6680'
  if(x.heat>=cfg.sweep.heat+18)return 'c8643f'
  if(x.heat>=cfg.sweep.heat)return 'c79b48'
  return x.net>=cfg.rising.net?'4fc08a':x.net>=25?'4a9474':'4d7466'
}
export function cellText(f:Forces,map:ProvinceMap,state:string){
  const o=f.occupation!,x=o.cells[state]
  if(!x)return ''
  const s=o.sweeps.find(q=>q.state===state)
  return x.free?'<p>Free Earth</p>':`<p>${x.net?'Network '+Math.round(x.net)+' · Attention '+Math.round(x.heat):neighbors(map,state).some(k=>o.cells[k].free||o.cells[k].net>=25)?'Within reach':'No contact'}
    <br>${hosts(x.garrison)} · Depot ${Math.round(x.depot)}%${x.ready?'<br>'+x.ready+' hidden divisions':''}${s?'<br><b class="loss">Sweep in '+left(f,s.due)+' days</b>':''}</p>`
}
export const introduction=(f:Forces)=>openings[f.occupation!.cause]
