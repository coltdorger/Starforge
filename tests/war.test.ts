import { expect, it } from 'vitest';
import { createUnifiedGame, combat, spawn, tick, manageProduction, landingDefense, WAVE_INTERVAL } from '../src/game/engine';
import { ASSAULT_INTERVAL, assaultNumber, finalAssault, requiredCharge } from '../src/game/orbit';
import { forecastBattle } from '../src/game/forecast';
import { removeDestroyed } from '../src/game/casualties';
import { NODES } from '../src/data/map';

function setup(){
  const s=createUnifiedGame(7);
  s.units=[];s.phase='invasion';s.hour=s.invasionHour;s.wavesSent=1;
  s.policy='manual';s.autoFortify=false;s.nextEventHour=1e6;
  s.nextWaveHour=s.invasionHour+WAVE_INTERVAL;
  s.resources={credits:10000,manpower:10000,materials:10000,energy:10000,research:0};
  return s;
}
it('counts personnel once, ignores spent weapons and keeps live totals out of forecasts',()=>{
  const s=setup();
  const u=spawn(s,'infantry','eu_lon');u.hp=.01;
  spawn(s,'walker','eu_lon');
  forecastBattle(s,u.node);
  expect(s.deaths.military+s.deaths.civilian).toBe(0);
  combat(s);
  expect(s.deaths).toMatchObject({military:1000,civilian:100});
  const shot=spawn(s,'cruise_missile','eu_lon');shot.projectile=true;shot.hp=0;
  removeDestroyed(s);
  expect(s.week.militaryDeaths).toBe(1000);
  expect(s.week.civilianDeaths).toBe(100);
  expect(JSON.parse(JSON.stringify(s)).deaths).toEqual(s.deaths);
});
it('records the civilian toll of a captured mega city once',()=>{
  const s=setup();spawn(s,'warrior','eu_lon');
  s.nodes.eu_lon.capture=5;
  tick(s);tick(s);
  expect(s.deaths.civilian).toBe(25000);
});
it('offers six basic contracts or two advanced contracts without automatic nuclear launches',()=>{
  const s=setup();
  Object.assign(s.techs,{mil_tank:true,mil_fighter:true,mil_cruiser:true,mil_helicopter:true,mil_orbital_battery:true});
  s.policy='quantity';
  manageProduction(s);
  const queued=()=>Object.values(s.nodes).flatMap(n=>n.queue.map(q=>q.type));
  expect(queued().sort()).toEqual(['fighter','infantry','infantry','infantry','tank','tank']);
  for(const n of Object.values(s.nodes))n.queue=[];
  s.policy='quality';s.autoCount=0;
  manageProduction(s);
  expect(queued().sort()).toEqual(['carrier','stealth_fighter']);
  for(let i=0;i<15;i++)manageProduction(s);
  expect(queued().filter(v=>v==='nuclear_missile')).toHaveLength(3);
  expect(queued().filter(v=>v==='carrier')).toHaveLength(4);
});
it('brings fleet assaults even without Spires and keeps delays aligned',()=>{
  const s=setup();s.orbit.delay=72;
  s.nextWaveHour=s.invasionHour+ASSAULT_INTERVAL+72;
  s.hour=s.nextWaveHour-120;
  tick(s);tick(s);
  expect(s.landings).toHaveLength(3);
  expect(s.landings.every(l=>l.units.length>=11)).toBe(true);
  expect(assaultNumber(s,finalAssault(s))).toBe(10);
  expect(assaultNumber(s,finalAssault(s)+ASSAULT_INTERVAL)).toBe(11);
});
it('brings down three distinct fleets and only finishes on the command ship crash',()=>{
  const s=setup();
  for(const i of [3,7,10]){
    s.hour=s.invasionHour+i*ASSAULT_INTERVAL-1;
    s.nextWaveHour=s.hour+WAVE_INTERVAL+1;
    s.orbit.charge=requiredCharge;
    if(i===10){
      s.nodes.eu_ber.owner='elven';
      tick(s);
      expect(s.phase).toBe('invasion');
      expect(s.orbit.wrecks).toHaveLength(2);
      s.nodes.eu_ber.owner='human';
    }
    tick(s);
    expect(s.effects?.[0].kind).toBe('wreck');
    expect(s.phase).toBe(i===10?'won':'invasion');
    expect(landingDefense(s,'eu_ber')).toBeCloseTo(i===3?.15:.25);
  }
  expect(new Set(s.orbit.wrecks.map(w=>w.node)).size).toBe(3);
  expect(s.orbit.wrecks.every(w=>NODES[w.node].kind==='region')).toBe(true);
  expect(s.orbit.wrecks[2].tech).toBe('Interstellar drive');
  expect(s.hour-s.invasionHour).toBeGreaterThan(200*24);
});
