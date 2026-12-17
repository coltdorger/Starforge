import { expect,it } from 'vitest';
import { LAND_NODES, NODES } from '../src/data/map';
import { UNITS } from '../src/data/units';
import { blocs,commandOf,commandsUnit,negotiate } from '../src/game/presidency';
import { createGame,orderMove,queueBuild,tick,incomePerDay,firstWaveSize,occupationTime,occupationType,spawn,visibleLandings } from '../src/game/engine';
import { issueRelease } from '../src/game/contact';
import { efficiency,stacks,reach } from '../src/game/formations';
import { projectBlock } from '../src/game/city';

it('gives the President the first 76 of 300 formations and one coalition member',()=>{
  const s=createGame();
  expect(s.units).toHaveLength(300);
  expect(s.units.filter(u=>commandsUnit(s,u))).toHaveLength(76);
  expect(Object.keys(s.techs)).toHaveLength(16);
  expect(Object.keys(commandOf).sort()).toEqual(LAND_NODES.map(n=>n.id).sort());
  for(const b of blocs)expect(s.units.filter(u=>u.command===b.name)).toHaveLength(b.strength);
  for(const u of s.units)if(UNITS[u.type].domain==='sea')expect(NODES[u.node].coastal).toBe(true);
  expect(incomePerDay(s).credits).toBeGreaterThan(0);
  expect(incomePerDay(s).energy).toBeGreaterThan(0);
});

it('keeps independent units and budgets outside US command until an agreement',()=>{
  const s=createGame();
  const unit=s.units.find(u=>u.node==='eu_lon'&&UNITS[u.type].domain==='land')!;
  expect(orderMove(s,[unit.id],'eu_par')).toMatch(/Independent/);
  expect(queueBuild(s,'eu_lon','infantry')).toMatch(/coalition/);
  expect(projectBlock(s,'eu_lon','lab')).toMatch(/coalition/);
  expect(negotiate(s,'Russia','talks')).toBeNull();
  expect(negotiate(s,'Russia','talks')).toMatch(/consultation/);
  expect(negotiate(s,'Europe','aid')).toBeNull();
  expect(orderMove(s,[unit.id],'eu_par')).toBeNull();
  expect(queueBuild(s,'eu_lon','infantry')).toBeNull();
  expect(projectBlock(s,'eu_lon','lab')).toBeNull();
});

it('advances sightings through confirmation and satellite upgrades before the 120-day arrival',()=>{
  const s=createGame(17);
  issueRelease(s,'open');
  issueRelease(s,'joint');
  expect(s.presidency!.influence).toBe(57);
  expect(s.news.at(-1)!.headline).toMatch(/PRESIDENT/);
  expect(s.invasionHour).toBe(2880);
  const until=(day:number)=>{while(s.hour<day*24)tick(s)};
  until(15);
  expect(s.news.at(-1)!.headline).toBe('INDEPENDENT SIGHTINGS');
  until(30);
  expect(s.news.at(-1)!.headline).toBe('FLEET CONFIRMED');
  until(60);
  expect(s.techs.orbital_tracking).toBe(true);
  until(110);
  expect(visibleLandings(s)).toHaveLength(12);
  until(120);
  expect(s.phase).toBe('invasion');
  expect(s.presidency!.firstWave).toBeGreaterThanOrEqual(150);
  expect(s.presidency!.firstWave).toBeLessThanOrEqual(200);
  expect(s.units.filter(u=>u.faction==='elven'&&u.type!=='spire')).toHaveLength(s.presidency!.firstWave!);
});

it('bounds first-contact formations and ties occupation production to terrain',()=>{
  const s=createGame();
  s.units=[];
  expect(firstWaveSize(s)).toBe(200);
  for(let i=0;i<50;i++)spawn(s,'theater_defense','na_ny');
  expect(firstWaveSize(s)).toBe(150);
  s.phase='invasion';s.policy='manual';s.units=[];s.nextWaveHour=9999;s.invasionHour=0;
  const sites=['eu_alp','na_pla','af_sah'];
  for(const id of sites)s.nodes[id].owner='elven';
  for(let i=0;i<occupationTime;i++)tick(s);
  expect(new Set(s.units.map(u=>u.type))).toEqual(new Set(['shard_engine','thorn_guard','sun_weaver']));
  for(const id of sites)expect(s.units.some(u=>u.node===id&&u.type===occupationType(id))).toBe(true);
  s.nodes.eu_alp.owner='human';
  s.units=s.units.filter(u=>u.node!=='eu_alp');
  for(let i=0;i<occupationTime;i++)tick(s);
  expect(s.units.filter(u=>u.type==='shard_engine')).toHaveLength(0);
});

it('detaches one specific unit from a stack and merges it on arrival',()=>{
  const s=createGame();s.units=[];s.policy='manual';
  const first=spawn(s,'infantry','na_ny'),second=spawn(s,'infantry','na_ny');
  spawn(s,'tank','na_chi');
  expect(stacks(s)).toHaveLength(2);
  orderMove(s,[second.id],'na_chi');
  expect(stacks(s)).toHaveLength(3);
  expect(first.move).toBeUndefined();
  for(let i=0;i<50;i++)tick(s);
  expect(stacks(s)).toHaveLength(2);
  expect(second.node).toBe('na_chi');
});

it('distinguishes local combat, adjacent support and air travel',()=>{
  const s=createGame();
  const artillery=spawn(s,'artillery','na_ny');
  expect(reach(s,[artillery]).support.has('na_jersey')).toBe(true);
  const jet=spawn(s,'fighter','na_ny');
  expect(reach(s,[jet]).air.has('na_chi')).toBe(true);
  expect(reach(s,[jet]).support.has('na_chi')).toBe(false);
  expect(efficiency(Array(5).fill(jet))).toBe(1);
  expect(efficiency(Array(6).fill(jet))).toBeLessThan(1);
  const cruiser=spawn(s,'cruiser','na_ny');
  expect(reach(s,[cruiser]).support.has('sz_bight')).toBe(true);
});
