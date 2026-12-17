import type {GameState} from '../game/types';
import {changes,type Meter} from '../game/ledger';
import {campaigns,funding} from '../data/campaigns';
import {ceiling,leakRisk,power,price} from '../game/ministry';

const signed=(x:number)=>(x>0?'+':'')+x.toFixed(2);
export function trend(s:GameState,key:Meter){
  const net=Object.values(changes(s,key,24)).reduce((x,y)=>x+y,0);
  return net>.005?' ↑':net<-.005?' ↓':' →';
}
export function breakdown(s:GameState,key:Meter){
  const day=changes(s,key,24),week=changes(s,key,168);
  const total=(x:Record<string,number>)=>Object.values(x).reduce((a,b)=>a+b,0);
  const row=(name:string,a:number,b:number)=>'<div class="row"><span class="grow">'+name+'</span><b>'+signed(a)+' / '+signed(b)+'</b></div>';
  return '<small>Applied change　24 hours / 7 days</small>'+Object.entries(week).map(([name,v])=>row(name,day[name]??0,v)).join('')+row('Total',total(day),total(week));
}

export function ministryHtml(s:GameState){
  const p=s.press;
  return `<h1>Ministry of Information</h1>
    <p>Credibility <meter min="0" max="100" value="${p.cred}"></meter> ${p.cred} / ${ceiling(s)} · ${s.resources.credits.toFixed()} credits</p>
    <p>Honesty restores ${s.doctrines.free_press_charter?2:1} daily. Each hidden report has a ${Math.round(leakRisk(s)*100)}% daily leak risk. Benefits scale with credibility.</p>
    <h3>Daily funding</h3><div class="actions">${funding.map(([level,cost,gain],i)=>`<button data-a="fund" data-v="${i}" ${p.funding===i?'disabled':''}>${level} · ${cost} cr · +${(gain*p.cred/100).toFixed(2)}</button>`).join('')}</div>
    <h3>Campaigns · ${p.active.length} of 2</h3>
    <p>7 days, 9 with a broadcast station. Pay daily in advance. Rest each campaign for 3 days to avoid a cumulative 35% reduction. ${s.presidency?'Partner effects at 35% except outreach.':''}</p>
    ${Object.entries(campaigns).filter(([id])=>s.presidency||id!=='allies').map(([id,c])=>{
      const a=p.active.find(x=>x.id===id),tired=p.fatigue[id]?.until>s.hour;
      return `<div class="row"><span class="grow"><b>${c.name}</b> · ${price(s,id)} cr/day<br><small>${c.effect}</small>
      ${a?'<br>'+ (a.end-s.hour)+'h left · '+Math.round(power(s,id)*100)+'% effective':tired?' · Fatigued':''}</span>
      <button data-a="${a?'stop-campaign':'campaign'}" data-v="${id}" ${!a&&p.active.length>=2?'disabled':''}>${a?'Stop':'Start'}</button></div>`;
    }).join('')}
    <h3>Suppressed reports</h3>
    ${p.hidden.map(x=>'<p>Hour '+x.hour+' · '+x.text+(x.leaked===undefined?' · Withheld':' · Leaked at hour '+x.leaked)+'</p>').join('')||'No suppressed reports.'}
    <div class="actions"><button data-a="home">Home front</button><button data-a="close">Close</button></div>`;
}
export function decisionHtml(s:GameState){
  const x=s.press.pending[0];
  return `<h1>Dispatch · Editorial decision</h1><p>${x.text}</p>
  <p>Reporting honestly keeps the ${x.loss.toFixed(2)} morale loss. Suppression restores ${(x.loss*.75*s.press.cred/100).toFixed(2)} now and costs 12 credibility.</p>
  <p>Daily leak risk ${Math.round(leakRisk(s)*100)}%. A leak costs another ${(x.loss*1.5).toFixed(2)} morale and 15 credibility.</p>
  <div class="actions"><button data-a="report">Publish truth</button><button data-a="suppress">Suppress</button></div>`;
}
