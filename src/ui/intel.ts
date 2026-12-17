import { contactStage,worldResponse } from '../game/contact';
import { firstWaveSize } from '../game/engine';
import { blocs, commandsUnit, entitled, influencePerDay, offers, US } from '../game/presidency';
import { commandRegions } from '../data/forces';
import { NODES, NODE_LIST, MEGA_CITIES } from '../data/map';
import { UNITS } from '../data/units';
import { ASSAULTS, ASSAULT_INTERVAL, assaultStart, readyToFinish, fleets, chargeRate, requiredCharge } from '../game/orbit';
import { dailyContracts, productionGoal, autoReserve, regionalWarning, visibleLandings } from '../game/engine';
import type { GameState, Policy } from '../game/types';

const policies:Record<Policy,string>={manual:'Manual',quantity:'Quantity',balanced:'Balanced',quality:'Quality'};
const descriptions={
  quantity:'Infantry, tanks and fighter jets. A larger force with 40 extra slots.',
  balanced:'Combined arms and support. The commander also orders cruise batteries.',
  quality:'Special forces, stealth fighters, heavy weapons, up to 4 carriers and 3 nuclear missiles. Only you authorize nuclear strikes.',
};

export function toll(s:GameState){
  const {military,civilian,since}=s.deaths;
  const number=(v:number)=>v.toLocaleString('en-US');
  return `<h3>Human deaths · est. <strong>${number(military+civilian)}</strong></h3>
    <p>${number(military)} military · ${number(civilian)} civilian</p>
    <small>Worldwide${since?' since day '+(Math.floor(since/24)+1):''} · ${number(s.week.militaryDeaths+s.week.civilianDeaths)} this week</small>`;
}

function orbitHtml(s:GameState){
  if(s.phase==='prep')return '';
  const {wrecks,charge}=s.orbit;
  const target=fleets[wrecks.length];
  const done=Math.max(0,Math.floor((s.hour-assaultStart(s))/ASSAULT_INTERVAL));
  const next=assaultStart(s)+(done+1)*ASSAULT_INTERVAL;
  return `<h3>Orbital defense <small>${wrecks.length}/${fleets.length} fleets down</small></h3>
    ${target?`<p>${done<ASSAULTS?'Assault '+(done+1)+'/'+ASSAULTS+' in '+Math.ceil((next-s.hour)/24)+'d':readyToFinish(s)?'Secure all land and clear enemy forces.':'Fleet reserves in '+Math.ceil((next-s.hour)/24)+'d unless defenses are ready.'}</p>
      <b>${target.name} · ${charge}/${requiredCharge}</b>
      <progress style="width:100%" max="${requiredCharge}" value="${charge}"></progress>
      <small>+${chargeRate(s)}/day · Fires automatically after assault ${target.after}${target.after===ASSAULTS?' and ground victory':''}. Tracking, salvage research and orbital defenses speed charging.</small>`:''}
    ${wrecks.map((w,i)=>`<p><button data-a="focus" data-v="${w.node}">${NODES[w.node].name} · ${w.tech}</button><br><small>${fleets[i].benefit}</small></p>`).join('')}`;
}

const theaters=[...commandRegions,{name:'Oceans', nodes:NODE_LIST.filter(n=>n.kind==='sea').map(n=>n.id)}];

export function diplomacyHtml(s:GameState){
  const p=s.presidency!;
  const members=blocs.filter(b=>entitled(s,b.name)).length;
  return `<div class="summit">
    <div class="row"><strong class="human">WHITE HOUSE　/　FOREIGN AFFAIRS</strong><button data-a="close">Return to map</button></div>
    <h1>Coalition summit</h1>
    <p>Win 100% support to bring each delegation’s forces and industry under US leadership. Independent forces defend their own positions. Each agreement adds 3 unity.</p>
    <div class="row"><b>${members} of ${blocs.length} members</b><strong class="human">${p.influence} influence · +${influencePerDay(s)}/day</strong><span>${Math.floor(s.resources.credits)} dollars</span></div>
    <p>Each offer starts 48 hours of consultations unless the delegation joins. Influence grows with unity and caps at 100.</p>
    <div class="delegates">${blocs.slice(1).map(b=>{
      const name=b.name, joined=entitled(s,name), wait=(p.cooldown[name]??0)-s.hour;
      const count=s.units.filter(u=>u.command===name).length;
      return `<section><div class="row"><b>${name}</b><strong class="${joined?'good':'human'}">${joined?'Allied':p.support[name]+'%'}</strong></div>
        <meter min="0" max="100" value="${p.support[name]}" aria-label="${name} support"></meter>
        <p>${worldResponse(name,s.hour)}</p><small>${count} standing formations · ${joined?'US command':wait>0?'Consulting for '+wait+'h':'Independent'}</small>
        ${joined||wait>0?'':Object.entries(offers).map(([key,o])=>`<button data-a="offer" data-v="${key}|${name}" ${p.influence<o.cost||s.resources.credits<o.credits?'disabled':''}>
        <span>${o.name}</span><span>${o.cost} inf${o.credits?' + $'+o.credits:''} · +${o.gain}%</span></button>`).join('')}</section>`;
    }).join('')}</div>
    <button data-a="close">Return to map</button></div>`;
}

export function intelHtml(s:GameState,expanded:string){
  const human=s.units.filter(u=>u.faction==='human'&&!u.projectile);
  const enemy=s.units.filter(u=>u.faction==='elven').length;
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
  const inflation=s.treasury?.inflation??0;
  let html=`<div class="intel"><h3>Auto commander <small>${s.commander?'Active':'Off'}</small></h3>
    <div class="policies">${[['manual','Off'],['defense','Guard cities'],['offense','Counterattack']].map(([key,label])=>
      '<button data-a="commander" data-v="'+key+'" aria-pressed="'+((s.commander??'manual')===key)+'">'+label+'</button>').join('')}</div>
    <p><small>${s.commander?'Handles research, doctrine, diplomacy, events and battles. Lock units for manual control.':'Delegate the war or command units yourself. Drag a counter to move. Drag the map to pan.'}</small></p>
    ${s.commander?`<div class="city-priority"><small>Protect · ${s.priorityCity?NODES[s.priorityCity].name:'All mega cities'} · Reserve 8 in one city</small><br>
      <button data-a="city-priority" data-v="">All cities</button>
      ${MEGA_CITIES.map(n=>'<button data-a="city-priority" data-v="'+n.id+'" aria-pressed="'+(s.priorityCity===n.id)+'">'+n.name+'</button>').join(' ')}</div>
      ${s.briefing?'<button data-a="focus" data-v="'+s.briefing.node+'">'+NODES[s.briefing.node].name+' · '+(s.briefing.kind==='lost'?'Fallen':'Liberated')+'</button>':''}`:''}
    <div class="row"><b class="grow">Inflation ${inflation}%</b><button data-a="print">Print $1,000 · +4 pts</button></div>
    <small>Printed $${s.treasury?.printed??0} · Revenue retained ${(10000/(100+inflation)).toFixed(1)}%</small>
    ${s.event&&!s.commander?'<button data-a="event">Review pending decision</button>':''}
    <h3>Auto production <small>${queues.length} queued</small></h3>
    <div class="policies">${(Object.keys(policies) as Policy[]).map(p=>`<button data-a="policy" data-v="${p}" aria-pressed="${policy===p}" class="${policy===p?'on':''}">${policies[p]}</button>`).join('')}</div>
    ${policy==='manual'?'':`<p>${descriptions[policy]} Up to ${dailyContracts(s)} orders per day.</p>`}
    <button data-a="auto-fort"  aria-pressed="${s.autoFortify}">Automatic fortification · ${s.autoFortify?'On':'Off'}</button>
    ${policy==='manual'?'<p>No new automatic orders. Queued work continues.</p>':`
      <p class="human">${s.productionFocus||'Worldwide'} · Review in ${next}h</p>
      <p>${s.productionNote??'Open a region below to prioritize it.'}</p>
      <details><summary>Budget and orders · ${s.autoCount??0} issued</summary>
      <p>Target ${productionGoal(s)} formations including queues. Keep ${autoReserve.credits} dollars, ${autoReserve.manpower} manpower, ${autoReserve.materials} materials and ${autoReserve.energy} energy in reserve. Manual orders remain available.</p>
      ${queues.filter(q=>q.auto).map(q=>`<button data-a="focus" data-v="${q.id}">${NODES[q.id].name} · ${UNITS[q.type].name}</button>`).join(' ')}
      </details>`}
    ${toll(s)}${orbitHtml(s)}${council}<h3>Force overview <small>${human.length} Earth · ${enemy} Elven</small></h3>
    <div class="strength">${(['land','air','sea','missile','static'] as const).map(d=>`<div><b>${human.filter(u=>UNITS[u.type].domain===d).length}</b>${d==='static'?'Sites':d==='missile'?'Missiles':d}</div>`).join('')}</div>
    <p>${movement} moving · ${damaged} below half strength</p>
    ${gaps.length?'<p class="warn">Mega cities without resting ground forces</p>'+gaps.map(n=>`<button data-a="focus" data-v="${n.id}">${n.name}</button>`).join(' '):''}
    ${Object.values(s.research).includes(null)?'<button class="link" data-a="tab" data-v="research">Research slot available →</button>':''}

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
