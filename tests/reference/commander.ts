import {distKm,MEGA_CITIES,NODES,LAND_NODES} from '../../src/data/map';
import {TECH_LIST,TECHS} from '../../src/data/tech';
import {UNITS} from '../../src/data/units';
import {commandsUnit,blocs,negotiate,entitled} from './presidency';
import {issueRelease} from './contact';
import {adoptDoctrine,resolveEvent} from './society';
import {orderMove,researchBlock,startResearch,visibleLandings} from './engine';
import {launcher,airBlock,inTransit} from './air';
import {orderStrike} from './strikes';
import type {GameState,Unit} from '../../src/game/types';

const techOrder=['research_network','industrial_surge','grid_hardening','early_warning','orbital_tracking',
  'fortifications_1','fortifications_2','mil_artillery','mil_rocket_artillery','mil_fighter','airlift','mil_naval','sealift','mil_tank'];
const doctrineOrder=['world_summit','united_conference','joint_strike','combined_arms_academy',
  'observation_network','know_your_enemy','mobile_warfare','deep_strike','free_press_charter','war_bonds'];

function prepare(s:GameState){
  if(s.presidency){
    if(!s.presidency.release)issueRelease(s,'joint');
    const allies=blocs.filter(b=>!entitled(s,b.name)).sort((a,b)=>b.strength-a.strength);
    for(const b of allies){
      const gap=100-s.presidency.support[b.name];
      if(!negotiate(s,b.name,gap<=20?'talks':gap<=35?'aid':'summit'))break;
    }
  }
  const priorities=s.policy==='quality'?['mil_fighter','mil_helicopter','mil_artillery','mil_rocket_artillery','mil_special_forces','mil_naval','mil_cruiser','mil_aa','mil_orbital_battery']:
    s.policy==='quantity'?['mil_tank','mil_fighter']:[];
  for(const id of [...priorities,...techOrder,...TECH_LIST.map(t=>t.id)]){
    const tech=TECHS[id];
    if(!s.research[tech.tree]&&!researchBlock(s,id))startResearch(s,id);
  }
  if(!s.doctrine)for(const id of doctrineOrder)if(!adoptDoctrine(s,id))break;
}

export function commandTurn(s:GameState){
  if(!s.commander)return;
  if(s.briefing&&s.hour-s.briefing.hour>=24)delete s.briefing;
  if(s.event&&resolveEvent(s,0)&&resolveEvent(s,1))resolveEvent(s,-1);
  if(s.hour%24===1)prepare(s);
  if(s.hour%6!==0)return;
  const warnings=visibleLandings(s);
  if(s.phase==='prep'&&!warnings.length&&!s.priorityCity&&s.commander!=='defense')return;
  const enemies=s.units.filter(u=>u.faction==='elven'&&!inTransit(u));
  const own=s.units.filter(u=>commandsUnit(s,u)&&!u.projectile);
  const isGround=(u:Unit)=>UNITS[u.type].domain==='land';
  const available=own.filter(u=>!u.move&&!u.mission&&!u.lock&&!u.carriedBy&&u.march!=='hold');
  const defenders=available.filter(isGround);
  const reserve=s.commander==='defense'?4:1;
  const used=new Set<number>();
  const threatened=new Set(enemies.map(u=>u.node));
  const incoming=new Map<string,number>();
  for(const u of own.filter(isGround)){
    const dest=u.move?.path.at(-1)??u.node;
    incoming.set(dest,(incoming.get(dest)??0)+1);
  }
  const objectives=new Set([...threatened,...warnings.map(l=>l.node),
    ...LAND_NODES.filter(n=>s.nodes[n.id].owner==='elven').map(n=>n.id)]);
  function defend(id:string,goal:number){
    const candidates=defenders.filter(u=>!used.has(u.id)&&!threatened.has(u.node)&&!objectives.has(u.node)&&u.node!==id);
    candidates.sort((a,b)=>distKm(a.node,id)-distKm(b.node,id));
    for(const u of candidates){
      if((incoming.get(id)??0)>=goal)break;
      if(NODES[u.node].kind==='mega'&&(incoming.get(u.node)??0)<=(s.priorityCity===u.node?8:reserve))continue;
      if(orderMove(s,[u.id],id))continue;
      used.add(u.id);
      incoming.set(u.node,(incoming.get(u.node)??1)-1);
      incoming.set(id,(incoming.get(id)??0)+1);
    }
  }
  const priority=MEGA_CITIES.find(c=>c.id===s.priorityCity);
  if(priority)defend(priority.id,8);
  if(s.commander==='defense')for(const city of MEGA_CITIES)defend(city.id,4);
  if(priority&&objectives.has(priority.id))defend(priority.id,14);
  for(const id of objectives){
    const foes=enemies.filter(u=>u.node===id);
    const warning=warnings.find(w=>w.node===id);
    const limit=s.hour>s.invasionHour?34:12;
    defend(id,warning?Math.min(limit,warning.units.length*(s.hour>s.invasionHour?2:1)+3):foes.length?Math.min(limit,foes.length+4):2);
    for(const u of defenders)if(u.node===id&&!u.move){
      u.dig??=0;
      u.priority='spire';
    }
  }
  const hits=new Map<number,number>();
  const rank=(u:Unit)=>u.node===s.priorityCity?-1:u.type==='spire'?0:NODES[u.node].kind==='mega'?1:2;
  enemies.sort((a,b)=>rank(a)-rank(b)||b.hp-a.hp);
  for(const u of available){
    if(launcher(u)){
      if((u.reloadUntil??0)>s.hour)continue;
      const target=enemies.find(v=>(hits.get(v.id)??0)<v.hp&&!airBlock(s,u,v.node,'strike'));
      if(target&&!orderStrike(s,[u.id],target.node,target.id))hits.set(target.id,(hits.get(target.id)??0)+180);
    }else if(u.home&&UNITS[u.type].sorties&&u.fuel!>UNITS[u.type].flightRangeKm!*.7){
      const target=enemies.filter(v=>UNITS[u.type].attack[UNITS[v.type].class]&&!airBlock(s,u,v.node,'patrol'))
        .sort((a,b)=>distKm(u.node,a.node)-distKm(u.node,b.node))[0];
      if(target&&target.node!==u.node&&s.nodes[target.node].owner==='elven')orderMove(s,[u.id],target.node);
    }
  }
}
