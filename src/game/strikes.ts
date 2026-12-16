import { NODES } from '../data/map';
import { UNITS } from '../data/units';
import { airBlock, inTransit, launch, missile } from './air';
import { addLog, rand } from './core';
import { commandsUnit, US } from './presidency';
import { changeUnity, publish } from './society';
import type { GameState, Target, Unit } from './types';

export const FALLOUT_HOURS=72, FORT_HP=100, ESCALATION_DAYS=10;
export function nuclearCost(s:GameState,id:string){
  const kind=NODES[id].kind;
  if(kind==='mega')return {morale:40,unity:30,support:25,label:'mega city'};
  if(kind==='city')return s.nodes[id].owner==='human'
    ? {morale:32,unity:24,support:20,label:'Earth-held city'}
    : {morale:24,unity:16,support:15,label:'occupied city'};
  return {morale:15,unity:10,support:10,label:kind==='sea'?'sea zone':'open ground'};
}

export const present=(s:GameState,id:string)=>s.units.filter(u=>u.node===id&&u.hp>0&&!inTransit(u)&&u.mission?.order!=='strike');
export const nuclearCapable=(s:GameState,u:Unit)=>u.type==='nuclear_missile'||
  (u.type==='heavy_bomber'&&!!s.techs.mil_orbital_battery);

export function canTarget(s:GameState,force:Unit[],id:string,nuclear=false){
  if(!force.length||force.some(u=>airBlock(s,u,id,'strike')))return false;
  if(nuclear)return force.length===1&&nuclearCapable(s,force[0]);
  return (s.nodes[id].owner==='elven'&&s.nodes[id].fort>0)||present(s,id).some(u=>u.faction==='elven');
}

export function strikeDamage(u:Unit,target:Unit|'fort'){
  if(missile(u))return 180;
  const d=UNITS[u.type];
  if(target==='fort')return d.attack.structure;
  const enemy=UNITS[target.type];
  const protection=target.type==='spire'&&u.type!=='heavy_bomber' ? .5 : 1;
  return d.attack[enemy.class]*(1-enemy.armor)*protection;
}

export function targets(s:GameState,id:string,force:Unit[]){
  const result:{target:Target;name:string;count:number;hp:number;damage:number}[]=[];
  const enemies=present(s,id).filter(u=>u.faction==='elven');
  for(const type of new Set(enemies.map(u=>u.type))){
    const group=enemies.filter(u=>u.type===type).sort((a,b)=>a.hp-b.hp||a.id-b.id);
    result.push({target:group[0].id,name:UNITS[type].name,count:group.length,hp:group[0].hp,
      damage:force.reduce((n,u)=>n+strikeDamage(u,group[0]),0)});
  }
  const ns=s.nodes[id];
  if(ns.owner==='elven'&&ns.fort)result.push({target:'fort',name:'Fortification',count:ns.fort,
    hp:FORT_HP*ns.fort-(ns.fortDamage??0),damage:force.reduce((n,u)=>n+strikeDamage(u,'fort'),0)});
  return result;
}

export function orderStrike(s:GameState,ids:number[],id:string,target:Target){
  const force=s.units.filter(u=>ids.includes(u.id));
  if(!force.length||force.length!==ids.length||force.some(u=>!commandsUnit(s,u)||u.node!==force[0].node||!u.home&&!missile(u)))return 'Select a strike force at one base.';
  for(const u of force){
    const error=airBlock(s,u,id,'strike');
    if(error)return error;
  }
  if(target==='nuclear'){
    if(force.length!==1||!nuclearCapable(s,force[0]))return 'Select one nuclear missile or a qualified bomber.';
    const cost=nuclearCost(s,id);
    const pending=s.units.reduce((n,u)=>n+(u.mission?.cost?.morale??0),0);
    if(s.morale<=cost.morale+pending)return 'Insufficient morale. Requires more than '+(cost.morale+pending)+'.';
    launch(force[0],id,'strike',target);
    force[0].mission!.cost=cost;
  }else{
    if(force.some(u=>u.type==='nuclear_missile'))return 'Nuclear orders require territory confirmation.';
    const row=targets(s,id,force).find(r=>r.target===target);
    if(!row?.damage)return 'No valid target for this force.';
    for(const u of force)launch(u,id,'strike',target);
  }
  return null;
}

export function interception(s:GameState,id:string,stage:number){
  const chance=present(s,id).reduce((sum,u)=>{
    if(u.faction!=='elven'||u.type==='theater_defense'&&u.move)return sum;
    const d=UNITS[u.type];
    return sum+(d.landingDefense??Math.max(d.attack.air,stage>=2?d.adaptAir??0:0)/100);
  },0);
  return Math.min(.75,chance);
}

type Damage=Map<number,number>;
function hit(damage:Damage,u:Unit,amount:number){
  damage.set(u.id,(damage.get(u.id)??0)+amount);
}

function detonate(s:GameState,u:Unit,damage:Damage){
  const id=u.node,ns=s.nodes[id],cost=u.mission!.cost!,name=NODES[id].name;
  for(const victim of present(s,id))hit(damage,victim,UNITS[victim.type].class==='structure'?1000:350);
  ns.fort=ns.fortHours=ns.fortDamage=0;
  ns.facilities=[];ns.queue=[];delete ns.project;delete ns.autoFort;
  ns.fallout=FALLOUT_HOURS;
  s.morale=Math.max(0,s.morale-cost.morale);
  changeUnity(s,-cost.unity);
  if(s.presidency){
    const support=s.presidency.support;
    for(const bloc of Object.keys(support))if(bloc!==US)support[bloc]=Math.max(0,support[bloc]-cost.support);
  }
  s.escalation=(s.escalation??0)+ESCALATION_DAYS;
  const headline=cost.label==='mega city'?'A MEGA CITY GOES DARK':cost.label==='occupied city'?
    'OCCUPIED CITY DEVASTATED':cost.label==='Earth-held city'?'EARTH STRIKES ITS OWN CITY':'NUCLEAR STRIKE ON THE FRONT';
  const text=name+' · '+cost.label+' · Fallout for 72 hours. Morale −'+cost.morale+', unity −'+cost.unity+'.';
  addLog(s,text,'bad');
  publish(s,'extra',headline,text,[{title:'Aftermath',text:'Production has stopped. Survivors are exposed to radiation. Elven adaptation advances ten days.'}]);
}

export function falloutTick(s:GameState,damage:Damage){
  for(const [id,ns] of Object.entries(s.nodes)){
    if(!ns.fallout)continue;
    for(const u of present(s,id))hit(damage,u,2);
    ns.fallout--;
  }
}

export function resolveStrikes(s:GameState,arrivals:Unit[],stage:number,damage:Damage){
  const raids=new Map<string,Unit[]>();
  for(const u of arrivals){
    const id=u.node,m=u.mission!,ns=s.nodes[id];
    const intercepted=missile(u)&&rand(s)<interception(s,id,stage);
    (s.effects??=[]).push({hour:s.hour,node:id,from:m.origin,
      kind:intercepted?'intercept':m.target==='nuclear'?'nuclear':'impact'});
    if(intercepted)addLog(s,'Missile intercepted near '+NODES[id].name+'.','bad');
    else if(m.target==='nuclear')detonate(s,u,damage);
    else if(m.target==='fort'&&ns.owner==='elven'&&ns.fort){
      const hp=Math.max(0,ns.fort*FORT_HP-(ns.fortDamage??0)-strikeDamage(u,'fort'));
      ns.fort=Math.ceil(hp/FORT_HP);
      ns.fortDamage=ns.fort*FORT_HP-hp;
    }else{
      const victim=present(s,id).find(t=>t.id===m.target&&t.faction==='elven');
      if(victim)hit(damage,victim,strikeDamage(u,victim));
      else addLog(s,'Strike at '+NODES[id].name+' found no remaining target.','info');
    }
    if(missile(u))u.hp=0;
    else{
      if(!raids.has(id))raids.set(id,[]);
      raids.get(id)!.push(u);
      launch(u,u.home!,'return');
    }
  }
  s.units=s.units.filter(u=>u.hp>0);
  return raids;
}
