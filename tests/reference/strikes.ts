import { civilianLoss, removeDestroyed } from './casualties';
import {casualtyAward,rewardVictory} from './battles';
import { NODES } from '../../src/data/map';
import { UNITS } from '../../src/data/units';
import { airBlock, inTransit, launch, missile, launcher, reloadHours } from './air';
import { addLog, rand } from './core';
import { commandOf, commandsUnit, US } from './presidency';
import { changeMorale, changeUnity, onLosses, publish } from './society';
import type { GameState, Target, Unit } from '../../src/game/types';

export const CRUISE_DAMAGE=180;
export const FALLOUT_HOURS=72, FORT_HP=100, ESCALATION_DAYS=10;
export function nuclearCost(s:GameState,id:string){
  const kind=NODES[id].kind;
  if(kind==='mega')return {morale:40,unity:30,support:25,label:'mega city'};
  if(kind==='city')return s.nodes[id].owner==='human'
    ? {morale:32,unity:24,support:20,label:'Earth-held city'}
    : {morale:24,unity:16,support:15,label:'occupied city'};
  return {morale:0,unity:0,support:0,label:kind==='sea'?'sea zone':'open ground'};
}

export const present=(s:GameState,id:string)=>s.units.filter(u=>u.node===id&&u.hp>0&&!inTransit(u)&&u.mission?.order!=='strike');
export const nuclearCapable=(s:GameState,u:Unit)=>u.type==='nuclear_missile'||
  (u.type==='heavy_bomber'&&!!s.techs.mil_orbital_battery);

export function canTarget(s:GameState,force:Unit[],id:string,nuclear=false){
  if(!force.length||force.some(u=>airBlock(s,u,id,'strike')))return false;
  if(nuclear)return force.length===1&&nuclearCapable(s,force[0]);
  return targets(s,id,force).some(row=>row.damage>0);
}

export function strikeDamage(u:Unit,target:Unit|'fort'){
  if(missile(u)||launcher(u))return CRUISE_DAMAGE;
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
  if(!force.length||force.length!==ids.length||force.some(u=>!commandsUnit(s,u)||u.node!==force[0].node||!u.home&&!missile(u)&&!launcher(u)))return 'Select a strike force at one base.';
  for(const u of force){
    const error=airBlock(s,u,id,'strike');
    if(error)return error;
  }
  if(target==='nuclear'){
    if(force.length!==1||!nuclearCapable(s,force[0]))return 'Select one nuclear missile or a qualified bomber.';
    launch(force[0],id,'strike',target);

  }else{
    if(force.some(u=>u.type==='nuclear_missile'))return 'Nuclear orders require territory confirmation.';
    const row=targets(s,id,force).find(r=>r.target===target);
    if(!row?.damage)return 'No valid target for this force.';
    for(const u of force){
      if(!launcher(u)){launch(u,id,'strike',target);continue}
      const shot:Unit={type:'cruise_missile',projectile:true,id:s.nextUnitId++,faction:u.faction,
        node:u.node,position:u.position,hp:1,command:u.command};
      launch(shot,id,'strike',target);
      s.units.push(shot);
      u.reloadUntil=s.hour+reloadHours(u);
    }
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

function announce(s:GameState,title:string,text:string,good=false){
  publish(s,'extra',title,text,[]);
  addLog(s,text,good?'good':'bad');
}

function strikeReward(s:GameState,id:string,victims:Unit[],stage:number){
  const killed=victims.filter(v=>v.hp<=blast(v));
  const foes=killed.filter(v=>v.faction==='elven'), spires=foes.filter(v=>v.type==='spire').length;
  const reward=foes.length?(s.successes?2:6):0;
  const risk=Math.min(.95,.25+.18*(s.nuclearUses??0)+(spires?.25:0)+.08*stage);
  // Existing battles will award their own victory when combat resolves.
  const points=s.activeBattles[id]?0:casualtyAward(foes.length);
  return {reward,risk,points,spires,enemy:foes.length,own:killed.length-foes.length};
}

export function forecast(s:GameState,id:string,stage:number,victims=present(s,id)){
  const {reward,risk,points,spires,enemy,own}=strikeReward(s,id,victims,stage);
  const preview={...s,week:{...s.week},ledger:[...s.ledger]};
  changeMorale(preview,reward);
  rewardVictory(preview,id,points);
  changeMorale(preview,-nuclearCost(s,id).morale);
  changeMorale(preview,4*spires);
  onLosses(preview,own,enemy);
  return {risk,net:preview.morale-s.morale};
}
const blast=(u:Unit)=>UNITS[u.type].class==='structure'?1000:350;

function devastate(s:GameState,id:string){
  const ns=s.nodes[id];
  ns.fort=ns.fortHours=ns.fortDamage=0;
  ns.facilities=[];ns.queue=[];delete ns.project;delete ns.autoFort;
}

function detonate(s:GameState,u:Unit,damage:Damage,stage:number,warning:number){
  const id=u.node,cost=nuclearCost(s,id),name=NODES[id].name;
  const victims=present(s,id).filter(v=>v.hp>(damage.get(v.id)??0));
  const {reward,risk,points}=strikeReward(s,id,victims,stage);
  for(const v of victims)hit(damage,v,blast(v));
  const deaths=civilianLoss(s,id,'nuclear');
  devastate(s,id);
  s.nodes[id].fallout=FALLOUT_HOURS;
  changeMorale(s,reward,'Strike victory');
  rewardVictory(s,id,points);
  changeMorale(s,-cost.morale,'Civilian damage');
  changeUnity(s,-cost.unity,'Civilian damage');
  if(s.presidency){
    const support=s.presidency.support;
    const near=[id,...NODES[id].neighbors].filter(k=>['city','mega'].includes(NODES[k].kind)).map(k=>commandOf[k]);
    for(const bloc of Object.keys(support))if(bloc!==US){
      const delta=near.includes(bloc)?-(cost.support||10):reward&&!cost.morale?3:0;
      support[bloc]=Math.min(100,Math.max(0,support[bloc]+delta));
    }
  }
  s.escalation=(s.escalation??0)+ESCALATION_DAYS;
  s.nuclearUses=(s.nuclearUses??0)+1;
  if(reward)s.successes=(s.successes??0)+1;
  const headline=cost.label==='mega city'?'A MEGA CITY GOES DARK':cost.label==='occupied city'?
    'OCCUPIED CITY DEVASTATED':cost.label==='Earth-held city'?'EARTH STRIKES ITS OWN CITY':'NUCLEAR STRIKE ON THE FRONT';
  announce(s,headline,name+' · '+cost.label+' · '+deaths.toLocaleString('en-US')+' estimated civilian deaths · Fallout for 72 hours. Strike bonus +'+reward+', civic losses −'+cost.morale+' morale, −'+cost.unity+' unity.',!!reward&&!cost.morale);
  if(rand(s)>=risk)return;
  const pool=Object.values(NODES).filter(n=>['mega','city'].includes(n.kind)&&s.nodes[n.id].owner==='human'&&!s.nodes[n.id].capture&&!s.units.some(v=>v.node===n.id&&v.faction==='elven'&&!inTransit(v)&&v.hp>(damage.get(v.id)??0)));
  const weight=(k:string)=>k===(u.home??u.mission!.originId)?100:NODES[k].kind==='mega'?12:
    1+Math.min(9,(s.nodes[k].facilities?.length??0)*2+s.nodes[k].queue.length);
  let roll=rand(s)*pool.reduce((a,n)=>a+weight(n.id),0);
  const target=pool.find(n=>(roll-=weight(n.id))<=0);
  if(!target)return;
  (s.asteroids??=[]).push({node:target.id,hour:s.hour+warning});
  announce(s,'ASTEROID DETECTED',target.name+' threatened by Elven retaliation in '+warning+' hours.');
}

function impacts(s:GameState,damage:Damage){
  for(const {node:id,hour} of s.asteroids??[]){
    if(hour>s.hour)continue;
    const n=NODES[id],ns=s.nodes[id];
    const broken=s.units.some(u=>u.faction==='human'&&!u.move&&(u.node===id||n.neighbors.includes(u.node))&&
      (u.type==='orbital_battery'||u.type==='theater_defense')&&rand(s)<(u.type==='orbital_battery'?.45:.25));
    if(broken)announce(s,'BATTERIES BREAK THE ASTEROID',n.name+' spared the worst by local defenders.',true);
    for(const v of present(s,id))hit(damage,v,blast(v)*(broken?.2:1));
    const deaths=civilianLoss(s,id,broken?'fragments':'asteroid');
    if(!broken)devastate(s,id);
    ns.recovery=Math.max(ns.recovery??0,broken?96:240);
    changeMorale(s,broken?-3:n.kind==='mega'?-36:-24,'Asteroid');
    if(s.presidency&&commandOf[id]!==US)changeUnity(s,broken?-1:-6,'Asteroid');
    (s.effects??=[]).push({node:id,hour,kind:broken?'fragments':'asteroid',from:{lon:n.lon,lat:n.lat}});
    s.impacts=(s.impacts??0)+1;
    announce(s,broken?'FRAGMENTS FALL':'ASTEROID IMPACT',n.name+' hit. '+deaths.toLocaleString('en-US')+' estimated civilian deaths. Half output for '+ns.recovery+' hours. No radiation.');
  }
  if(s.asteroids)s.asteroids=s.asteroids.filter(a=>a.hour>s.hour);
}

export function falloutTick(s:GameState,damage:Damage){
  for(const [id,ns] of Object.entries(s.nodes)){
    if(ns.recovery)ns.recovery--;
    if(!ns.fallout)continue;
    for(const u of present(s,id))hit(damage,u,2);
    ns.fallout--;
  }
}

export function resolveStrikes(s:GameState,arrivals:Unit[],stage:number,damage:Damage,warning:number){
  impacts(s,damage);
  const raids=new Map<string,Unit[]>();
  for(const u of arrivals){
    const id=u.node,m=u.mission!,ns=s.nodes[id];
    const intercepted=missile(u)&&rand(s)<interception(s,id,stage);
    (s.effects??=[]).push({hour:s.hour,node:id,from:m.origin,
      kind:intercepted?'intercept':m.target==='nuclear'?'nuclear':'impact'});
    if(intercepted)addLog(s,'Missile intercepted near '+NODES[id].name+'.','bad');
    else if(m.target==='nuclear')detonate(s,u,damage,stage,warning);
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
  removeDestroyed(s);
  return raids;
}
