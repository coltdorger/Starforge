import {it,expect} from 'vitest';
import {EVENTS} from '../src/data/events';
import {LAND_NODES,MEGA_CITIES} from '../src/data/map';
import {DOCTRINES} from '../src/data/doctrines';
import {createUnifiedGame,tick,reinforcement,spawn,defenseBonus,queueBuild,cancelBuild} from '../src/game/engine';
import {adoptDoctrine,changeMorale,optionBlock,societyTick} from '../src/game/society';
import {floor,pledgeName} from '../src/game/resistance';
import {price} from '../src/game/ministry';

const id='never_surrender';
function game(){
  const s=createUnifiedGame(7);
  s.phase='invasion';s.nextEventHour=1e6;s.units=[];s.policy='manual';
  s.landings=[];s.nextWaveHour=1e5;
  return s;
}
function ready(total=false){
  const s=game();
  for(const key of ['world_summit','home_guard','mobile_warfare',total?'total_mobilization':'free_press_charter'])s.doctrines[key]=true;
  return s;
}

it('requires the summit, command endpoint, warfare, society and world conditions',()=>{
  for(const key of Object.keys(ready().doctrines)){
    const s=ready();delete s.doctrines[key];
    expect(adoptDoctrine(s,id)).toBeTruthy();
  }
  const s=ready();
  s.phase='prep';expect(adoptDoctrine(s,id)).toBeTruthy();
  s.phase='invasion';s.morale=25;expect(adoptDoctrine(s,id)).toBeTruthy();
  s.morale=26;
  for(const m of MEGA_CITIES)s.nodes[m.id].owner='elven';
  expect(adoptDoctrine(s,id)).toBeTruthy();
});

it('finishes and announces all twelve exclusive paths',()=>{
  for(const end of ['home_guard','combined_arms_academy'])
    for(const war of ['mobile_warfare','massed_firepower','defense_in_depth'])
      for(const society of ['free_press_charter','total_mobilization']){
        const s=game();
        const adopt=(d:string)=>{
          for(const k of DOCTRINES[d].requires)if(!s.doctrines[k])adopt(k);
          expect(adoptDoctrine(s,d)).toBeNull();
          for(let i=0;i<DOCTRINES[d].days*24;i++){s.hour++;societyTick(s,0)}
          expect(s.doctrines[d]).toBe(true);
        };
        [end,war,society,id].forEach(adopt);
        expect(s.news.some(n=>n.headline===pledgeName(s).toUpperCase())).toBe(true);
        expect(adoptDoctrine(s,id)).toBeTruthy();
      }
});

it('enforces floors and permits temporary exile but loses at expiry or without cities',()=>{
  const s=ready();s.doctrines[id]=true;s.morale=0;tick(s);
  changeMorale(s,-200);
  expect(s.morale).toBe(20);
  expect(s.phase).toBe('invasion');
  for(const m of MEGA_CITIES)s.nodes[m.id].owner='elven';
  tick(s);expect(s.exileUntil).toBe(s.hour+240);
  const expired=structuredClone(s),last=structuredClone(s);
  s.nodes.eu_lon.owner='human';tick(s);
  expect(s.exileUntil).toBeUndefined();
  expect(s.phase).toBe('invasion');
  expired.hour=expired.exileUntil!-1;tick(expired);
  expect(expired.phase).toBe('lost');
  for(const n of LAND_NODES)last.nodes[n.id].owner='elven';
  tick(last);expect(last.phase).toBe('lost');
});

it('closes terms, expands beacon waves, strengthens forts, preserves refunds and differentiates variants',()=>{
  const a=ready(),b=ready(true);
  const talks=EVENTS.elven_broadcast.options[1];
  expect(optionBlock(a,talks)).toBeNull();
  a.nodes.eu_ber.fort=1;
  const cover=defenseBonus(a,'eu_ber'),people=a.resources.manpower;
  a.techs.mil_infantry=true;
  expect(queueBuild(a,'eu_ber','infantry')).toBeNull();
  a.doctrines[id]=b.doctrines[id]=true;
  cancelBuild(a,'eu_ber',0);
  expect(a.resources.manpower).toBe(people);
  expect(defenseBonus(a,'eu_ber')).toBeGreaterThan(cover);
  expect(optionBlock(a,talks)).toBeTruthy();
  expect(floor(a)).toBeGreaterThan(floor(b));
  expect(price(b,'recruit')).toBeLessThan(price(a,'recruit'));
  const count=reinforcement(a,1).length;
  for(const s of [a,b]){
    spawn(s,'spire','eu_ber');s.nodes.eu_ber.owner='elven';
    expect(reinforcement(s,1).length).toBeGreaterThan(count);
    s.hour=23;tick(s);
  }
  expect(b.units[0].hp).toBeLessThan(a.units[0].hp);
});
