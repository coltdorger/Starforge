import {adjust} from './ledger';
import { commandRegions } from '../../src/data/forces';
import { NODES } from '../../src/data/map';
import { UNITS } from '../../src/data/units';
import { addLog } from './core';
import type { GameState,Unit } from '../../src/game/types';

// Fictional coalition blocs and scenario weights. All locations are game abstractions.
export const US='United States';
const bloc=(name:string,nodes:string[],strength:number,support:number)=>({name,nodes,strength,support});
import { additions } from '../../src/data/atlas';
const extraIds=new Set(additions.map(a=>a.id));
const region=(i:number)=>commandRegions[i].nodes.filter(id=>!extraIds.has(id));
export const blocs=[
  bloc(US,region(0).filter(n=>n!=='na_can'),76,100),
  bloc('Russia',['eu_mos','eu_vol','as_sib','as_fe','as_ura','as_yak','as_kam','as_amur'],54,10),
  bloc('China',['as_bei','as_sha','as_chq','as_gob','as_yan','as_tar'],46,15),
  bloc('Europe',region(2).filter(n=>n.startsWith('eu_')&&!['eu_mos','eu_vol','eu_kau'].includes(n)),38,65),
  bloc('Pacific partners',region(6).filter(n=>!['as_bei','as_sha','as_chq','as_gob','as_yan','as_tar'].includes(n)),24,60),
  bloc('South & Central Asia',[...region(5),'as_ala','eu_kau'],20,40),
  bloc('Middle East & North Africa',region(3),16,35),
  bloc('Americas',[...region(1),'na_can'],14,55),
  bloc('Sub-Saharan Africa',region(4),12,50),
];
for(const a of additions) {
  if(a.parent!=='-')blocs.find(b=>b.nodes.includes(a.parent))!.nodes.push(a.id);
}
export const commandOf:Record<string,string>=Object.fromEntries(blocs.flatMap(b=>b.nodes.map(n=>[n,b.name])));
export const entitled=(s:GameState,name?:string)=>!s.presidency||!name||(s.presidency.support[name]??0)>=100;
export const governs=(s:GameState,id:string)=>entitled(s,commandOf[id]);
export const commandsUnit=(s:GameState,u:Unit)=>u.faction==='human'&&entitled(s,u.command);
export const startingTech=['industrial_surge','fortifications_1','early_warning','research_network','civil_mobilization',
  'mil_infantry','mil_armored','mil_artillery','mil_aa','mil_fighter','mil_naval','mil_special_forces',
  'mil_tank','mil_rocket_artillery','mil_helicopter','mil_cruiser'];

const core='infantry tank fighter mechanized destroyer artillery tank helicopter infantry fighter marines marines fighter armored_vehicle supply_truck submarine'.split(' ');
const advanced='tank stealth_fighter carrier awacs heavy_bomber nuclear_missile fighter cruiser rocket_artillery airborne tank theater_defense special_forces fighter submarine cruise_missile'.split(' ');
export function inaugurate(s:GameState,spawn:(s:GameState,t:string,n:string)=>Unit){
  s.presidency={influence:45,support:Object.fromEntries(blocs.map(b=>[b.name,b.support])),cooldown:{}};
  for(const id of startingTech)s.techs[id]=true;
  for(const b of blocs){
    const ports=b.nodes.filter(n=>NODES[n].coastal);
    const bases=b.nodes.filter(n=>NODES[n].kind!=='region');
    const deck=b.strength>=34?[...core,...advanced]:core;
    let sea=0,ground=0;
    for(let i=0;i<b.strength;i++){
      const type=deck[i%deck.length];
      const node=UNITS[type].domain==='sea'?ports[sea++%ports.length]:bases[ground++%bases.length];
      const u=spawn(s,type,node);
      u.command=b.name;
      u.standing=true;
    }
  }
}
export const offers={
  talks:{name:'Bilateral talks',cost:12,credits:0,gain:20},
  aid:{name:'Relief package',cost:15,credits:240,gain:35},
  summit:{name:'Security summit',cost:26,credits:0,gain:50},
};
export type Offer=keyof typeof offers;
export function negotiate(s:GameState,name:string,key:Offer){
  const p=s.presidency,offer=offers[key];
  if(!p||!Object.hasOwn(p.support,name)||!Object.hasOwn(offers,key)||entitled(s,name))return 'No pending negotiations.';
  if(s.phase==='won'||s.phase==='lost')return 'Campaign ended.';
  if((p.cooldown[name]??0)>s.hour)return 'Delegation in consultation.';
  if(p.influence<offer.cost||s.resources.credits<offer.credits)return 'Insufficient influence or dollars.';
  p.influence-=offer.cost;
  s.resources.credits-=offer.credits;
  p.cooldown[name]=s.hour+48;
  p.support[name]=Math.min(100,p.support[name]+offer.gain);
  if(entitled(s,name)){
    adjust(s,'unity',3,'Diplomacy');
    addLog(s,name+' has accepted US command. Forces and industry are available.','good');
  }else addLog(s,name+' support for US leadership reached '+p.support[name]+'%.','info');
  return null;
}
export function influencePerDay(s:GameState){return 1+Number(s.unity>=50)}
