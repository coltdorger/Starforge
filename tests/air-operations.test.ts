import { reach } from '../src/game/formations';
import { expect, it } from 'vitest';
import { NODES,distKm } from '../src/data/map';
import { UNITS } from '../src/data/units';
import { combatRadius, recall, SERVICE, RESERVE } from '../src/game/air';
import { incomePerDay, autoReserve, buildBlock, buildFort, createGame, createUnifiedGame, fortCost, fortStatus, manageForts, orderMove, remainingHours, spawn, tick } from '../src/game/engine';
import { FALLOUT_HOURS, interception, nuclearCost, orderStrike, targets } from '../src/game/strikes';
import type { GameState } from '../src/game/types';

function game(){
  const s=createUnifiedGame(1);
  s.units=[];
  s.policy='manual';
  s.nextEventHour=1000;
  return s;
}
function run(s:GameState,hours:number){
  for(let i=0;i<hours;i++)tick(s);
}
const home='eu_ber',away='eu_rom';

it('patrols an unlinked region, burns distance and loiter fuel, returns and services',()=>{
  const s=game(),u=spawn(s,'fighter',home);
  s.nodes[away].owner='elven';
  const full=u.fuel!,km=distKm(home,away),hours=Math.ceil(km/UNITS.fighter.speed);
  expect(NODES[home].neighbors).not.toContain(away);
  expect(orderMove(s,[u.id],away)).toBeNull();
  expect(remainingHours(s,u)).toBe(hours);
  run(s,hours);
  expect(u.mission?.order).toBe('station');
  expect(u.fuel).toBeCloseTo(full-km);
  tick(s);
  expect(u.fuel).toBeCloseTo(full-km-100);
  for(let i=0;i<120&&u.mission;i++)tick(s);
  expect(u.node).toBe(home);
  expect(u.fuel).toBeCloseTo(RESERVE);
  expect(u.mission).toBeUndefined();
  run(s,SERVICE);
  expect(u.fuel).toBeCloseTo(full);
});

it('distinguishes patrol and rebase limits and explains when refuelling helps',()=>{
  const s=game(),u=spawn(s,'helicopter',home),enemy=spawn(s,'walker','eu_mad');
  s.nodes.eu_mad.owner='elven';
  expect(distKm(home,'eu_mad')).toBeGreaterThan(combatRadius(u.fuel!));
  expect(orderMove(s,[u.id],'eu_mad')).toMatch(/1800 km.*will not help/);
  expect(orderStrike(s,[u.id],'eu_mad',enemy.id)).toMatch(/1800 km/);
  expect(orderMove(s,[u.id],'as_tok')).toMatch(/3800 km/);
  u.fuel=600;
  expect(orderMove(s,[u.id],away)).toMatch(/Refuelling will put/);
  expect(u.mission).toBeUndefined();
});

it('services parked aircraft only, at half speed during a strike',()=>{
  const s=game(),u=spawn(s,'fighter',home);
  u.fuel=u.ordnance=0;
  s.nodes[home].strike=6;
  run(s,6);
  expect(u.fuel).toBeCloseTo(5100);
  expect(u.ordnance).toBeCloseTo(1);
  run(s,3);
  expect(u.ordnance).toBeCloseTo(2);
  expect(u.fuel).toBeCloseTo(10200);
});

it('rebases to a carrier and diverts when home falls, losing parked aircraft',()=>{
  const s=game(),u=spawn(s,'fighter',home);
  spawn(s,'carrier','sz_nsea');
  orderMove(s,[u.id],'sz_nsea');
  run(s,remainingHours(s,u));
  expect(u.home).toBe('sz_nsea');
  const parked=spawn(s,'helicopter',home),patrol=spawn(s,'fighter',home);
  s.nodes[away].owner='elven';
  orderMove(s,[patrol.id],away);
  run(s,remainingHours(s,patrol));
  s.nodes[home].owner='elven';
  tick(s);
  expect(s.units).not.toContain(parked);
  expect(patrol.home).toBe('eu_par');
  expect(patrol.move?.path).toEqual(['eu_par']);
});

it('recalls from partway through a leg without teleporting and reports fuel losses',()=>{
  const s=game(),u=spawn(s,'fighter',home);
  orderMove(s,[u.id],'sz_natl');
  tick(s);
  expect(recall(s,[u.id])).toBeNull();
  expect(u.mission!.distance).toBeGreaterThan(300);
  u.fuel=1;
  tick(s);
  expect(s.units).not.toContain(u);
  expect(s.log.at(-1)?.msg).toMatch(/fuel/);
  expect(s.news.at(-1)?.headline).toBe('AIRCRAFT LOST');
});

it('focuses one attack on one unit, wastes excess and returns under defensive fire',()=>{
  const s=game(),jet=spawn(s,'fighter',home),one=spawn(s,'warrior',away),two=spawn(s,'warrior',away);
  spawn(s,'spire',away);
  one.hp=1;
  expect(targets(s,away,[jet])[0].count).toBe(2);
  expect(orderStrike(s,[jet.id],away,one.id)).toBeNull();
  run(s,remainingHours(s,jet));
  expect(s.units).not.toContain(one);
  expect(two.hp).toBe(UNITS.warrior.hp);
  expect(jet.hp).toBeLessThan(UNITS.fighter.hp);
  expect(jet.mission?.order).toBe('return');
  expect(jet.ordnance).toBe(1);
});

it('launches a separate cruise round and reloads the battery even on interception',()=>{
  for(const defended of [false,true]){
    const s=game(),m=spawn(s,'cruise_missile',home),victim=spawn(s,'walker',away);
    if(defended)for(let i=0;i<20;i++)spawn(s,'spire',away);
    expect(interception(s,away,0)).toBe(defended ? .75 : 0);
    expect(orderMove(s,[m.id],away)).toMatch(/Attack/);
    expect(orderStrike(s,[m.id],away,victim.id)).toBeNull();
    const shot=s.units.find(u=>u.projectile)!;
    run(s,remainingHours(s,shot));
    expect(s.units).not.toContain(shot);
    expect(s.units).toContain(m);
    expect(m.reloadUntil).toBe(24);
    expect(victim.hp).toBe(UNITS.walker.hp-(defended?0:180));
    expect(s.effects?.[0].kind).toBe(defended?'intercept':'impact');
  }
});

it('charges a larger price for a mega city, destroys infrastructure and expires fallout',()=>{
  const s=game(),m=spawn(s,'nuclear_missile',home),ns=s.nodes[home];
  const ally=spawn(s,'carrier',home),enemy=spawn(s,'walker',home);
  ns.fort=2;ns.facilities=['lab'];ns.queue=[{type:'tank',remaining:50}];
  expect(nuclearCost(s,'eu_lon').morale).toBeGreaterThan(nuclearCost(s,home).morale);
  s.morale=60;
  expect(orderStrike(s,[m.id],home,'nuclear')).toBeNull();
  tick(s);
  expect(s.morale).toBeCloseTo(28,0);
  expect(s.unity).toBeCloseTo(26,0);
  expect(ns.fort).toBe(0);
  expect(ns.facilities).toEqual([]);
  expect(ns.queue).toEqual([]);
  expect(ally.hp).toBeLessThan(150);
  expect(enemy.hp).toBeLessThan(160);
  expect(ns.fallout).toBe(FALLOUT_HOURS);
  expect(buildBlock(s,home,'infantry')).toMatch(/fallout/);
  expect(s.escalation).toBe(10);
  expect(s.deaths.civilian).toBeGreaterThanOrEqual(500000);
  expect(s.deaths.military).toBe(0);
  run(s,FALLOUT_HOURS-1);
  expect(ns.fallout).toBe(1);
  tick(s);
  expect(ns.fallout).toBe(0);
});

it('allows a researched bomber one nuclear payload and reuses the return rules',()=>{
  const s=game(),b=spawn(s,'heavy_bomber',home);
  expect(orderStrike(s,[b.id],away,'nuclear')).toBeTruthy();
  s.techs.mil_orbital_battery=true;
  expect(orderStrike(s,[b.id],away,'nuclear')).toBeNull();
  run(s,remainingHours(s,b));
  expect(b.ordnance).toBe(0);
  expect(b.mission?.order).toBe('return');
  expect(s.effects?.[0].kind).toBe('nuclear');
});

it('uses the production reserve, priority, exclusions, research cap and global off switch',()=>{
  const s=game();
  s.techs.fortifications_1=true;
  s.landings=[{hour:1,node:away,units:[]}];
  s.nodes.eu_lon.excludeFort=true;
  const cost=fortCost(s);
  s.resources.credits=autoReserve.credits+cost.credits;
  s.resources.materials=autoReserve.materials+cost.materials;
  manageForts(s);
  expect(s.nodes[away].fortHours).toBe(cost.hours);
  expect(s.resources.credits).toBe(autoReserve.credits);
  expect(s.resources.materials).toBe(autoReserve.materials);
  s.autoFortify=false;
  run(s,24);
  expect(s.nodes[away].fort).toBe(0);
  s.autoFortify=true;s.landings=[];
  s.nodes[home].fort=2;
  run(s,24);
  expect(s.nodes[away].fort).toBe(1);
  expect(s.nodes[home].fortHours).toBe(0);
  expect(s.nodes.eu_lon.fortHours).toBe(0);
  expect(Object.values(s.nodes).filter(n=>n.fortHours).length).toBeLessThanOrEqual(2);
});

it('keeps passengers attached across a JSON round trip and midflight recall',()=>{
  const s=game(),plane=spawn(s,'airlift',home),tank=spawn(s,'tank',home);
  expect(orderMove(s,[plane.id,tank.id],away)).toBeNull();
  run(s,2);
  const loaded:GameState=JSON.parse(JSON.stringify(s));
  for(const state of [s,loaded]){
    expect(recall(state,[plane.id])).toBeNull();
    run(state,4);
    expect(state.units.every(u=>u.node===home&&!u.carriedBy&&!u.move)).toBe(true);
  }
  expect(JSON.stringify(loaded)).toBe(JSON.stringify(s));
});

it('keeps empty tanks off the road network and prevents premature relaunch',()=>{
  const s=game(),u=spawn(s,'fighter',home);
  u.fuel=0;
  expect(orderMove(s,[u.id],away)).toMatch(/0 km.*Refuelling/);
  expect(u.move).toBeUndefined();
});

it('does not charge a second time when manual work takes over a paused automatic fort',()=>{
  const s=game();
  s.techs.fortifications_1=true;
  s.landings=[{node:away,units:[],hour:5}];
  manageForts(s);
  s.autoFortify=false;
  const before={...s.resources};
  expect(buildFort(s,away)).toBeNull();
  expect(s.resources).toEqual(before);
  run(s,24);
  expect(s.nodes[away].fort).toBe(1);
});

it('applies the larger mega-city costs to coalition support and limits forts to controlled territory',()=>{
  const s=createGame(12);
  s.units=[];s.policy='manual';
  s.landings=[{node:away,units:[],hour:10}];
  manageForts(s);
  expect(s.nodes[away].fortHours).toBe(0);
  const u=spawn(s,'nuclear_missile','na_ny');
  tick(s); // first-contact diplomacy resolves before measuring the cost
  const support=s.presidency!.support.Europe;
  expect(orderStrike(s,[u.id],'eu_lon','nuclear')).toBeNull();
  run(s,remainingHours(s,u));
  expect(s.presidency!.support.Europe).toBe(support-25);
  expect(s.news.map(n=>n.headline).join()).toMatch(/MEGA CITY/);
});

it('anchors shrinking fuel circles at home and combat support at the patrol',()=>{
  const s=game(),jet=spawn(s,'fighter',home);
  s.nodes[away].owner='elven';
  orderMove(s,[jet.id],away);
  run(s,remainingHours(s,jet));
  const overlay=reach(s,[jet]);
  expect(overlay.node).toBe(home);
  expect(overlay.inner).toBeLessThan(5000);
  expect(overlay.support).toEqual(new Set([away]));
  expect(overlay.air.size).toBe(0);
});

it('does not retarget a strike after the selected defender leaves',()=>{
  const s=game(),jet=spawn(s,'fighter',home);
  const picked=spawn(s,'walker',away),other=spawn(s,'walker',away);
  expect(orderStrike(s,[jet.id],away,picked.id)).toBeNull();
  picked.node='na_chi';
  run(s,remainingHours(s,jet));
  expect(other.hp).toBe(UNITS.walker.hp);
  expect(picked.hp).toBe(UNITS.walker.hp);
  expect(jet.mission?.order).toBe('return');
});

it('rewards open strikes even at low morale, most on the first success',()=>{
  const s=game(),id=Object.values(NODES).find(n=>n.kind==='sea')!.id;
  s.morale=3;
  const gains=[];
  for(let i=0;i<2;i++){
    const m=spawn(s,'nuclear_missile',id),before=s.morale,unity=s.unity;
    spawn(s,'warrior',id);
    expect(orderStrike(s,[m.id],id,'nuclear')).toBeNull();
    tick(s);
    expect(s.unity).toBeCloseTo(unity,0);
    gains.push(s.morale-before);
  }
  expect(gains[0]).toBeGreaterThan(gains[1]);
  expect(gains[1]).toBeGreaterThan(1);
});

it('warns before seeded retaliation, halves output, and allows battery interception',()=>{
  const s=game();
  run(s,8);
  expect(s.asteroids).toBeUndefined();
  const u=spawn(s,'nuclear_missile',home);
  s.rng=1;
  orderStrike(s,[u.id],home,'nuclear');
  tick(s);
  const a=s.asteroids![0];
  expect(s.nodes[a.node].owner).toBe('human');
  expect(['city','mega']).toContain(NODES[a.node].kind);
  expect(a.hour-s.hour).toBe(6);
  run(s,5);
  const alt=structuredClone(s);
  for(let i=0;i<12;i++)spawn(alt,'orbital_battery',a.node);
  tick(alt);
  expect(alt.effects![0].kind).toBe('fragments');
  const tank=spawn(s,'tank',a.node),before=s.morale;
  tick(s);
  expect(s.effects![0].kind).toBe('asteroid');
  expect(tank.hp).toBeLessThanOrEqual(0);
  expect(s.morale).toBeLessThan(before-10);
  const ns=s.nodes[a.node];
  expect(ns.recovery).toBe(240);
  ns.fallout=0;
  const reduced=incomePerDay(s);
  ns.recovery=0;
  expect(incomePerDay(s).credits).toBeGreaterThan(reduced.credits);
});

it('pauses recovering automatic sites without tying up construction slots',()=>{
  const s=game();
  s.techs.fortifications_1=true;
  s.landings=[{node:away,hour:3,units:[]}];
  s.resources.credits=s.resources.materials=5000;
  manageForts(s);
  const ns=s.nodes[away],hours=ns.fortHours;
  expect(hours).toBeGreaterThan(0);
  ns.recovery=6;
  s.nodes[home].recovery=6;
  manageForts(s);
  expect(fortStatus(s,away)).toContain('recovery');
  expect(Object.values(s.nodes).filter(n=>n.autoFort&&!n.recovery)).toHaveLength(2);
  tick(s);
  expect(ns.fortHours).toBe(hours);
  expect(s.nodes[home].autoFort).toBeFalsy();
});

it('excludes occupied cities and includes research and intelligence in retaliation warnings',()=>{
  const s=game();
  s.techs.orbital_tracking=true;
  s.doctrines.observation_network=true;
  for(const n of Object.values(NODES)){
    if(['mega','city'].includes(n.kind)&&n.id!==away)s.nodes[n.id].owner='elven';
  }
  const origin=Object.values(NODES).find(n=>n.kind==='region')!.id;
  const m=spawn(s,'nuclear_missile',origin);
  expect(orderStrike(s,[m.id],origin,'nuclear')).toBeNull();
  tick(s);
  expect(s.asteroids).toEqual([{node:away,hour:s.hour+96}]);
});

it('keeps an impact public and restores the city when recovery finishes',()=>{
  const s=game(),ns=s.nodes.eu_lon;
  s.asteroids=[{node:'eu_lon',hour:1}];
  ns.fort=2;ns.facilities=['station'];ns.queue=[{type:'infantry',remaining:24}];
  tick(s);
  expect(ns.owner).toBe('human');
  expect(ns.fallout).toBeFalsy();
  expect(ns.fort).toBe(0);
  expect(ns.facilities).toEqual([]);
  expect(ns.queue).toEqual([]);
  expect(s.press.pending).toHaveLength(0);
  expect(s.news.at(-1)?.headline).toBe('ASTEROID IMPACT');
  run(s,239);
  expect(ns.recovery).toBe(1);
  tick(s);
  expect(ns.recovery).toBe(0);
});
