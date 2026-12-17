import {NODES} from '../data/map';
import {TERRAIN} from '../data/terrain';
import {UNITS} from '../data/units';
import {forecastBattle,protection} from '../game/forecast';
import {describe} from '../game/orders';
import {remainingHours} from '../game/engine';
import type {GameState,Unit} from '../game/types';

const percent=(x:number)=>Math.round(x*100)+'%';
export function terrainText(s:GameState,node:string,units:Unit[]){
  const p=protection(s,node,units),t=TERRAIN[NODES[node].terrain];
  return t.name+' · Defense '+percent(p.total)+' (terrain '+percent(p.terrain)+', fort '+percent(p.fort)+', city '+percent(p.bonus)+', dig '+percent(p.dig)+', doctrine '+percent(p.doctrine)+')\n'+
    Object.entries(t.attack).map(([k,x])=>k+' ×'+x).join(' · ');
}
export function forecastText(s:GameState,node:string,units:Unit[]){
  const r=forecastBattle(s,node,units);
  return r.outcome+' · '+r.hours+'h'+(r.hours===72?'+':'')+' · HP at risk '+Math.round(r.human)+' Earth / '+Math.round(r.elven)+' Elven';
}
export function battleHtml(s:GameState,node:string){
  const g=s.units.filter(v=>v.node===node&&!v.withdrawing);
  const stats=(f:string)=>{
    const side=g.filter(v=>v.faction===f);
    return [...new Set(side.map(v=>v.type))].map(t=>{
      const a=side.filter(v=>v.type===t);
      return describe(a)+' · '+Math.ceil(a.reduce((n,u)=>n+u.hp,0))+'/'+UNITS[t].hp*a.length+' HP';
    }).join('<br>');
  };
  const inbound=s.units.filter(v=>v.move?.path.at(-1)===node&&v.faction==='human');
  const report=s.engagements?.[node];
  return `<section id="battle"><h3>Battle · ${NODES[node].name}</h3>
    <p class="human">${stats('human')}</p><p class="elven">${stats('elven')}</p>
    <p>Last hour · Earth dealt ${Math.round(report?.lastElven??0)} HP · Elven dealt ${Math.round(report?.lastHuman??0)} HP</p>
    <p>${terrainText(s,node,g)}</p><strong>${forecastText(s,node,[])}</strong>
    <p>${inbound.map(v=>UNITS[v.type].name+' +'+remainingHours(s,v)+'h').join(', ')||'No reinforcements en route'}</p>
    <div class="row">${['Stance','Priority','Retreat','Reinforce'].map(k=>'<button data-battle="'+k+'">'+k+'</button>').join('')}</div></section>`;
}
