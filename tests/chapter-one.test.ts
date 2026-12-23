import { describe, expect, it } from 'vitest';
import { NODES, NODE_LIST, MEGA_CITIES } from '../src/data/map';
import { UNITS } from '../src/data/units';
import { profiles } from '../src/data/cities';
import { monument } from '../src/data/architecture';
import { commission, factoryRate, projectBlock } from './reference/city';
import { destinations, createUnifiedGame as createGame, incomePerDay, spawn, tick, orderMove, queueBuild, CAPTURE_HOURS, landingDefense } from './reference/engine';

function arena(){
  const s=createGame(20);
  s.phase='invasion';
  s.invasionHour=0;
  s.nextWaveHour=9999;
  s.policy = 'manual';
  s.units = [];
  return s;
}
const port='eu_ber', city='eu_par';
describe('combat and recovery',()=>{
  it('combines infantry and armor without compounding per unit',()=>{
    function damage(...types:string[]){
      const s=arena();
      for(const t of types)spawn(s,t,port);
      const w=spawn(s,'walker',port);
      tick(s);
      return UNITS.walker.hp-w.hp;
    }
    const foot=damage('mechanized'), armor=damage('tank');
    expect(damage('mechanized','tank','tank')).toBeCloseTo((foot+armor*2)*1.15);
    expect(damage('mechanized','mobile_radar')).toBeCloseTo(foot);
  });
  it('gives marines the escort bonus only alongside a ship',()=>{
    function hit(escort:boolean){
      const s=arena();
      spawn(s,'marines',port);
      if(escort)spawn(s,'transport',port);
      const defender=spawn(s,'walker',port);
      tick(s);
      return UNITS.walker.hp-defender.hp;
    }
    expect(hit(true)).toBeCloseTo(hit(false)*1.2);
  });
  it('can support a smaller battle when the largest group has no eligible targets',()=>{
    const s=arena();
    spawn(s,'heavy_bomber',city);
    spawn(s,'wyvern','eu_mad');spawn(s,'wyvern','eu_mad');
    const walker=spawn(s,'walker',port);
    tick(s);
    expect(walker.hp).toBeLessThan(UNITS.walker.hp);
    expect(s.engagements?.[port].elven).toBeCloseTo(UNITS.walker.hp-walker.hp);
  });
  it('counts only HP actually lost and records simultaneous losses once',()=>{
    const s=arena();
    spawn(s,'warrior',port).hp=1;
    spawn(s,'marines',port).hp=1;
    tick(s);
    expect(s.engagements?.[port]).toMatchObject({human:1,elven:1,humanLoss:1,elvenLoss:1});
    tick(s);
    expect(s.battles).toEqual([]);
    expect(s.week.humanLosses).toBe(1);
    expect(s.week.elvenLosses).toBe(1);
  });
  it('reduces damage to healthy stealth fighters but loses that advantage at half health',()=>{
    function hit(hp:number){
      const s=arena();s.invasionHour=-30*24;
      const jet=spawn(s,'stealth_fighter',port);jet.hp=hp;
      spawn(s,'walker',port);
      tick(s);
      return hp-jet.hp;
    }
    expect(hit(60)).toBeGreaterThan(0);
    expect(hit(125)).toBeCloseTo(.7*hit(60));
  });
  it('does not repair a unit while it is being shelled from a neighbor',()=>{
    const s=arena();s.nodes[port].facilities=['hospital'];
    const t=spawn(s,'tank',port);t.hp=90;
    spawn(s,'siege_caster',city);
    tick(s);
    expect(t.hp).toBeCloseTo(90-s.engagements![port].human);
  });
  it('requires ground troops for capture and cancels unfinished production on occupation',()=>{
    const s=arena();
    expect(commission(s,port,'lab')).toBeNull();
    expect(queueBuild(s,port,'mechanized')).toBeNull();
    spawn(s,'wyvern',port);
    for(let i=0;i<CAPTURE_HOURS;i++)tick(s);
    expect(s.nodes[port].capture).toBe(0);
    spawn(s,'warrior',port);
    for(let i=0;i<CAPTURE_HOURS;i++)tick(s);
    expect(s.nodes[port].owner).toBe('elven');
    expect(s.nodes[port].project).toBeUndefined();
    expect(s.nodes[port].queue).toEqual([]);
    s.units=[];spawn(s,'airborne',port);
    for(let i=0;i<CAPTURE_HOURS;i++)tick(s);
    expect(s.nodes[port].owner).toBe('human');
  });
  it('keeps distant landings uncommitted, but honors the final 72 hours',()=>{
    for(const hour of [74,73]){
      const s=arena();s.waveScheduled=true;s.wavesSent=1;s.nextWaveHour=hour;
      s.landings=[{hour,node:city,units:['walker']}];
      tick(s);
      expect(s.landings.length).toBe(hour===74?0:1);
    }
  });
  it('can redeploy reserves from occupied territory at the force cap',()=>{
    const s=arena();s.wavesSent=1;s.waveScheduled=true;s.nextWaveHour=1;
    s.nodes[city].owner='elven';
    spawn(s,'spire',city);
    for(let i=0;i<149;i++)spawn(s,'warrior',city);
    s.landings=[{hour:1,node:port,units:['walker']}];
    tick(s);
    expect(s.units.length).toBeLessThanOrEqual(150);
    expect(s.units.some(u=>u.node===port&&u.type==='walker')).toBe(true);
    expect(s.units.some(u=>u.node===city&&u.type==='spire')).toBe(true);
  });
  it('never grants a moving theater battery its stationary benefit',()=>{
    const s=arena();const u=spawn(s,'theater_defense',port);
    expect(landingDefense(s,city)).toBeCloseTo(.08);
    expect(orderMove(s,[u.id],city)).toBeNull();
    expect(landingDefense(s,city)).toBe(0);
    for(let i=0;i<60;i++)tick(s);
    expect(landingDefense(s,city)).toBeCloseTo(.18);
  });
});

describe('cities',()=>{
  it('provides distinct building profiles for every city',()=>{
    const cities=NODE_LIST.filter(n=>['city','mega'].includes(n.kind));
    expect(Object.keys(profiles).sort()).toEqual(cities.map(n=>n.id).sort());
    expect(new Set(Object.values(profiles).map(v=>JSON.stringify(v))).size).toBe(cities.length);
    for(const n of cities) expect(monument(profiles[n.id][0]).length).toBeGreaterThan(0);
  });
  it('handles strikes, old saves and finishing work across a reload',()=>{
    let s=createGame();
    expect(commission(s,port,'lab')).toBeNull();
    expect(commission(s,port,'dock')).toBeTruthy();
    s.nodes[port].strike=1;
    tick(s);expect(s.nodes[port].project?.left).toBe(72);
    s=JSON.parse(JSON.stringify(s));
    for(let i=0;i<72;i++)tick(s);
    expect(s.nodes[port].facilities).toEqual(['lab']);
    const research=incomePerDay(s).research;
    expect(projectBlock(s,port,'lab')).toBeTruthy();
    s.nodes[port].facilities=[];
    expect(research-incomePerDay(s).research).toBeGreaterThan(5);
  });
  it('limits building slots and gives the right local bonuses',()=>{
    const s=createGame();
    const inland=NODE_LIST.find(n=>!n.coastal&&n.kind==='city')!.id;
    expect(projectBlock(s,inland,'dock')).toMatch(/coastal/);
    s.nodes[inland].facilities=['lab','factory'];
    expect(projectBlock(s,inland,'hospital')).toMatch(/slots/);
    s.nodes[port].facilities=['factory','dock','hospital'];
    expect(factoryRate(s,port,'mechanized')).toBe(1.25);
    expect(factoryRate(s,port,'carrier')).toBe(1.35);
    expect(factoryRate(s,port,'awacs')).toBe(1);
    const t=spawn(s,'mechanized',port),ship=spawn(s,'carrier',port);
    t.hp=ship.hp=35;tick(s);
    expect(t.hp).toBe(40);expect(ship.hp).toBe(39);
    expect(NODES[port].coastal).toBe(true);
    expect(MEGA_CITIES.length).toBe(6);
  });
});

it('keeps the Spire damage reduction specific to regular aircraft',()=>{
  function hit(type:string){
    const s=arena();
    spawn(s,type,port);
    const spire=spawn(s,'spire',port);
    tick(s);
    return (UNITS.spire.hp-spire.hp)/UNITS[type].attack.structure;
  }
  // Bombers fire at half strength in close combat, ordinary aircraft are resisted.
  expect(hit('stealth_fighter')).toBeCloseTo(hit('heavy_bomber'));
  expect(hit('fighter')).toBeCloseTo(hit('heavy_bomber'));
  const s=arena();
  spawn(s,'heavy_bomber',city);
  const spire=spawn(s,'spire',port);
  tick(s);
  expect((UNITS.spire.hp-spire.hp)/UNITS.heavy_bomber.attack.structure).toBeCloseTo(hit('heavy_bomber')*2);
});

it('offers exactly the destinations accepted by movement orders', () => {
  for (const group of [['infantry'], ['airborne'], ['carrier'], ['radar_station'],
    ['airborne','carrier'], ['tank','transport'], ['mechanized','airlift'], ['fighter']]) {
    const s = arena();
    const units = group.map(type => spawn(s,type,port));
    const targets = destinations(units,s);
    expect(targets.has(port)).toBe(false);
    for (const n of NODE_LIST) {
      if (n.id === port) continue;
      const error = orderMove(structuredClone(s),units.map(u => u.id),n.id);
      expect(targets.has(n.id),group.join('+')+' to '+n.id).toBe(error === null);
    }
  }
});
