import { contactStage,worldResponse } from '../game/contact';
import { firstWaveSize } from '../game/engine';
import { blocs, commandsUnit, entitled, influencePerDay, offers, US } from '../game/presidency';
import { commandRegions } from '../data/forces';
import { NODES, NODE_LIST, MEGA_CITIES } from '../data/map';
import { UNITS } from '../data/units';
import { forceGoal, autoReserve, regionalWarning, visibleLandings } from '../game/engine';
import type { GameState, Policy } from '../game/types';

const policies:Record<Policy,string>={manual:'Manual',balanced:'Balanced',ground:'Land',air:'Air',naval:'Sea'};
const theaters=[...commandRegions,{name:'Oceans', nodes:NODE_LIST.filter(n=>n.kind==='sea').map(n=>n.id)}];

export function diplomacyHtml(s:GameState){
  const p=s.presidency!;
  const members=blocs.filter(b=>entitled(s,b.name)).length;
  return `<div class="summit">
    <div class="row"><strong class="human">WHITE HOUSE　/　FOREIGN AFFAIRS</strong><button data-a="close">Return to map</button></div>
    <h1>Coalition summit</h1>
    <p>Win 100% support to bring each delegation’s forces and industry under US leadership. Independent forces defend their own positions. Each agreement adds 3 unity.</p>
    <div class="row"><b>${members} of ${blocs.length} members</b><strong class="human">${p.influence} influence · +${influencePerDay(s)}/day</strong><span>${Math.floor(s.resources.credits)} credits</span></div>
    <p>Each offer starts 48 hours of consultations unless the delegation joins. Influence grows with unity and caps at 100.</p>
    <div class="delegates">${blocs.slice(1).map(b=>{
      const name=b.name, joined=entitled(s,name), wait=(p.cooldown[name]??0)-s.hour;
      const count=s.units.filter(u=>u.command===name).length;
      return `<section><div class="row"><b>${name}</b><strong class="${joined?'good':'human'}">${joined?'Allied':p.support[name]+'%'}</strong></div>
        <meter min="0" max="100" value="${p.support[name]}" aria-label="${name} support"></meter>
        <p>${worldResponse(name,s.hour)}</p><small>${count} standing formations · ${joined?'US command':wait>0?'Consulting for '+wait+'h':'Independent'}</small>
        ${joined||wait>0?'':Object.entries(offers).map(([key,o])=>`<button data-a="offer" data-v="${key}|${name}" ${p.influence<o.cost||s.resources.credits<o.credits?'disabled':''}>
        <span>${o.name}</span><span>${o.cost} inf${o.credits?' + '+o.credits+'c':''} · +${o.gain}%</span></button>`).join('')}</section>`;
    }).join('')}</div>
    <button data-a="close">Return to map</button></div>`;
}

export function intelHtml(s:GameState,expanded:string){
  const human=s.units.filter(u=>u.faction==='human');
  const enemy=s.units.length-human.length;
  const queues=NODE_LIST.flatMap(n=>s.nodes[n.id].queue.map(q=>({...q,id:n.id})));
  const policy=s.policy??'manual';
  const warnings=visibleLandings(s);
  const gaps=MEGA_CITIES.filter(n=>!human.some(u=>u.node===n.id&&!u.move&&UNITS[u.type].domain==='land'));
  const movement=human.filter(u=>u.move).length;
  const damaged=human.filter(u=>u.hp<UNITS[u.type].hp*.5).length;
  const next=24-s.hour%24;
  const members=blocs.filter(b=>entitled(s,b.name)).length;
  const controlled=human.filter(u=>commandsUnit(s,u));
  const council=s.presidency ? `<section class="executive"><small>PRESIDENT　/　${US.toUpperCase()}</small>
    <p><b>${controlled.length} under command</b> · ${members}/${blocs.length} members</p>
    <button data-a="summit">Coalition summit　·　${s.presidency.influence} influence</button>
    </section>
    ${s.phase==='prep'?`<p class="human">Satellite desk · ${contactStage(s).title}</p>
    <p>${s.hour>=2160?'Estimated landing strength · '+firstWaveSize(s)+' formations':contactStage(s).text}</p>`:`<p>First landing · ${s.presidency.firstWave??'—'} formations</p>`}
    `:'';
  let html=`<div class="intel">${council}<h3>Force overview <small>${human.length} Earth · ${enemy} Elven</small></h3>
    <div class="strength">${(['land','air','sea','static'] as const).map(d=>`<div><b>${human.filter(u=>UNITS[u.type].domain===d).length}</b>${d==='static'?'Sites':d}</div>`).join('')}</div>
    <p>${movement} moving · ${damaged} below half strength</p>
    ${gaps.length?'<p class="warn">Mega cities without resting ground forces</p>'+gaps.map(n=>`<button data-a="focus" data-v="${n.id}">${n.name}</button>`).join(' '):''}
    ${Object.values(s.research).includes(null)?'<button class="link" data-a="tab" data-v="research">Research slot available →</button>':''}
    <h3>Auto production <small>${queues.length} queued</small></h3>
    <div class="policies">${(Object.keys(policies) as Policy[]).map(p=>`<button data-a="policy" data-v="${p}" aria-pressed="${policy===p}" class="${policy===p?'on':''}">${policies[p]}</button>`).join('')}</div>
    <button data-a="auto-fort" aria-pressed="${s.autoFortify}">Automatic fortification · ${s.autoFortify?'On':'Off'}</button>
    ${policy==='manual'?'<p>No new automatic orders. Queued work continues.</p>':`
      <p class="human">${s.productionFocus||'Worldwide'} · Review in ${next}h</p>
      <p>${s.productionNote??'Up to four orders daily at idle cities. Open a region below to prioritize it.'}</p>
      <details><summary>Budget and orders · ${s.autoCount??0} issued</summary>
      <p>${s.presidency?'Replenish the coalition’s starting strength plus 45 reinforcements':'Target '+forceGoal+' formations'} including queues. Keep ${autoReserve.credits} credits, ${autoReserve.manpower} manpower, ${autoReserve.materials} materials and ${autoReserve.energy} energy in reserve. Manual orders remain available.</p>
      ${queues.filter(q=>q.auto).map(q=>`<button data-a="focus" data-v="${q.id}">${NODES[q.id].name} · ${UNITS[q.type].name}</button>`).join(' ')}
      </details>`}
    <h3>Regional commands <small>Earth / Elven</small></h3>`;
  for(const {name,nodes} of s.presidency?[...blocs,theaters[theaters.length-1]]:theaters){
    const local=human.filter(u=>nodes.includes(u.node));
    const foes=s.units.filter(u=>u.faction==='elven'&&nodes.includes(u.node)).length;
    const incoming=warnings.filter(l=>nodes.includes(l.node)).length;
    const open=name===expanded;
    html+=`<button class="theater" data-a="theater" data-v="${name}" aria-expanded="${open}">
      <span>${open?'−':'+'}　${name}${s.productionFocus===name?' ★':''}</span>
      <b class="${foes||incoming?'warn':'human'}">${incoming?'! ':''}${local.length} / ${foes}</b></button>`;
    if(!open)continue;
    const focused=s.productionFocus===name;
    if(name!=='Oceans' && !entitled(s,name))html+='<button data-a="summit">Negotiate command</button>';
    else if(name!=='Oceans'&&policy!=='manual')html+=`<button data-a="priority" data-v="${focused?'':name}">${focused?'Restore worldwide production':'Prioritize this region'}</button>`;
    html+='<p class="dim">Stationed forces · Local warning</p>';
    for(const id of nodes){
      const stationed=local.filter(u=>u.node===id&&!u.move);
      const types=[...new Set(stationed.map(u=>u.type))].map(t=>UNITS[t].name);
      html+=`<button class="report" data-a="focus" data-v="${id}"><b>${NODES[id].name} · ${stationed.length} · ${regionalWarning(s,id)}h</b><br>${types.join(', ')||'No stationary forces'}</button>`;
    }
  }
  return html+'</div>';
}
