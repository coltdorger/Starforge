import { describe, expect, it, vi } from 'vitest';
import { commandRegions, openingCount } from '../src/data/forces';
import { LAND_NODES, NODES, NODE_LIST } from '../src/data/map';
import { UNITS } from '../src/data/units';
import { autoReserve, cancelBuild, createUnifiedGame as createGame, incomePerDay, manageProduction, orderMove, previewMove, queueBuild, tick } from '../src/game/engine';
import { loadGame } from '../src/game/save';

describe('command and maneuver',()=>{
  it('allocates the standing forces by regional share with sustainable starting upkeep',()=>{
    const s=createGame();
    expect(s.units).toHaveLength(137);
    expect(openingCount).toBe(137);
    expect(commandRegions.flatMap(c=>c.nodes).sort()).toEqual(LAND_NODES.map(n=>n.id).sort());
    for(const c of commandRegions)expect(s.units.filter(u=>c.nodes.includes(u.node))).toHaveLength(c.strength);
    for(const u of s.units){
      expect(u.standing).toBe(true);
      if(UNITS[u.type].domain==='sea')expect(NODES[u.node].coastal).toBe(true);
    }
    expect(incomePerDay(s).credits).toBeGreaterThan(0);
    expect(incomePerDay(s).energy).toBeGreaterThan(0);
  });
  it('uses intermediate regions and previews the same route and travel time as the engine',()=>{
    expect(NODE_LIST).toHaveLength(120);
    const s=createGame();
    const ids=[s.units.find(u=>u.node==='eu_ber'&&u.type==='tank')!.id];
    const preview=previewMove(s,ids,'eu_rom');
    expect(preview.path).toEqual(['eu_alp','eu_rom']);
    expect(s.units.some(u=>u.move)).toBe(false);
    expect(orderMove(s,ids,'eu_rom')).toBeNull();
    const tank=s.units.find(u=>u.id===ids[0])!;
    expect(tank.move?.path).toEqual(preview.path);
    while(tank.move&&s.hour<100)tick(s);
    expect(s.hour).toBe(preview.hours);
    expect(tank.node).toBe('eu_rom');
  });
  it('restores an old map without changing existing armies or enabling automation',()=>{
    const old=createGame();
    delete old.nodes.eu_alp;
    delete old.policy;
    old.units=old.units.slice(0,4);
    vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(old)});
    try {
      const s=loadGame()!;
      expect(s.nodes.eu_alp.owner).toBe('human');
      expect(s.units).toEqual(old.units);
      for(let i=0;i<24;i++)tick(s);
      expect(s.autoCount).toBeUndefined();
    }finally{vi.unstubAllGlobals()}
  });
});

describe('automatic production',()=>{
  it('prioritizes the chosen region without replacing manual work or using closed factories',()=>{
    const s=createGame();
    s.productionFocus='Europe & Central Asia';
    queueBuild(s,'eu_lon','infantry');
    s.nodes.eu_par.strike=50;
    s.nodes.eu_ber.owner='elven';
    s.battles=['eu_mos'];
    manageProduction(s);
    expect(s.autoCount).toBe(4);
    const orders=LAND_NODES.filter(n=>s.nodes[n.id].queue.some(q=>q.auto));
    expect(orders).toHaveLength(4);
    for(const n of orders){
      expect(commandRegions[2].nodes).toContain(n.id);
      expect(['eu_lon','eu_par','eu_ber','eu_mos']).not.toContain(n.id);
    }
    expect(s.nodes.eu_lon.queue).toHaveLength(1);
    expect(s.nodes.eu_lon.queue[0].auto).toBeUndefined();
  });
  it('waits for research, reserves and positive upkeep, and never queues strategic weapons',()=>{
    const s=createGame();
    s.policy='air';
    manageProduction(s);
    expect(s.productionNote).toMatch(/Air Wings/);
    s.techs.mil_fighter=true;
    s.resources={...autoReserve,research:0};
    manageProduction(s);
    expect(s.autoCount).toBeUndefined();
    s.resources.credits=10000;s.resources.materials=10000;s.resources.energy=10000;s.resources.manpower=10000;
    s.shortage=true;
    manageProduction(s);
    expect(s.autoCount).toBeUndefined();
    s.shortage=false;
    manageProduction(s);
    expect(s.autoCount).toBeGreaterThan(0);
    for(const n of LAND_NODES)for(const q of s.nodes[n.id].queue)expect(UNITS[q.type].domain).toBe('air');
  });
  it('uses coastal cities for naval orders and respects manual mode and cancellation',()=>{
    const s=createGame();
    s.policy='naval';
    s.techs.mil_naval=true;
    const credits=s.resources.credits;
    manageProduction(s);
    expect(s.autoCount).toBeGreaterThan(0);
    s.policy='manual';
    for(const n of LAND_NODES)if(s.nodes[n.id].queue.length){
      expect(n.coastal).toBe(true);
      cancelBuild(s,n.id,0);
    }
    manageProduction(s);
    expect(s.resources.credits).toBe(credits);
    expect(Object.values(s.nodes).every(n=>!n.queue.length)).toBe(true);
  });
});
