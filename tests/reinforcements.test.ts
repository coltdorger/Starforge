import { orderStrike } from '../src/game/strikes';
import { describe, expect, it } from 'vitest';
import { NODES, NODE_LIST } from '../src/data/map';
import { TECHS } from '../src/data/tech';
import { HUMAN_UNITS, UNITS } from '../src/data/units';
import { buildBlock, createUnifiedGame as createGame, landingDefense, orderMove, regionalWarning, spawn, tick, visibleLandings } from '../src/game/engine';

const port = 'na_ny';
const adjacent = NODES[port].neighbors.find(id => NODES[id].kind !== 'sea')!;
const sea = NODE_LIST.find(n => n.kind === 'sea')!.id;
function empty() {
  const s = createGame(4);
  s.policy = 'manual';
  s.units = [];
  return s;
}

describe('Earth reinforcements', () => {
  it('all 28 human units can be produced at a coastal mega city after research', () => {
    const s = empty();
    expect(HUMAN_UNITS).toHaveLength(28);
    for (const d of HUMAN_UNITS) {
      expect(TECHS[d.requires!]).toBeDefined();
      s.techs[d.requires!] = true;
      s.resources.energy = 500;
      s.resources.materials = 500;
      expect(buildBlock(s, port, d.id), d.id).toBeNull();
    }
    expect(buildBlock(s, 'eu_lon', 'submarine')).toBeNull();
  });

  it('uses only the strongest regional bonus and reveals a landing at the inclusive boundary', () => {
    const s = empty();
    s.landings = [{ node: port, hour: 42, units: ['walker'] }];
    spawn(s, 'mobile_radar', adjacent);
    expect(regionalWarning(s, port)).toBe(6);
    spawn(s, 'mobile_radar', port);
    expect(regionalWarning(s, port)).toBe(24);
    spawn(s, 'awacs', adjacent);
    expect(regionalWarning(s, port)).toBe(30);
    expect(visibleLandings(s)).toHaveLength(0);
    const radar = spawn(s, 'radar_station', adjacent);
    expect(visibleLandings(s)).toHaveLength(1);
    expect(orderMove(s, [radar.id], port)).toMatch(/cannot move/);
  });

  it('shares theater coverage only while stopped and honors the existing cap', () => {
    const s = empty();
    const shield = spawn(s, 'theater_defense', adjacent);
    expect(landingDefense(s, port)).toBeCloseTo(.08);
    expect(landingDefense(s, adjacent)).toBeCloseTo(.18);
    expect(orderMove(s, [shield.id], port)).toBeNull();
    expect(landingDefense(s, port)).toBe(0);
    for (let i = 0; i < 5; i++) spawn(s, 'theater_defense', port);
    expect(landingDefense(s, port)).toBe(.75);
  });

  it('moves a full airlift across the ocean at aircraft speed', () => {
    const s = empty();
    const ids = ['airlift','marines','mechanized','infantry'].map(t => spawn(s, t, port).id);
    const extra = spawn(s, 'infantry', port);
    expect(orderMove(s, [...ids, extra.id], sea)).toMatch(/transport/);
    expect(orderMove(s, ids, 'eu_lon')).toBeNull();
    expect(s.units[1].move?.speed).toBe(UNITS.airlift.speed);
    for (let i = 0; i < 60; i++) tick(s);
    expect(s.units.filter(u => u.node === 'eu_lon')).toHaveLength(4);
  });

  it('airborne squads cross oceans without a transport but cannot be sent to sea', () => {
    const s = empty();
    const u = spawn(s, 'airborne', port);
    expect(orderMove(s, [u.id], sea)).toMatch(/land/);
    expect(orderMove(s, [u.id], 'eu_lon')).toBeNull();
    for (let i = 0; i < 90; i++) tick(s);
    expect(s.units).toContain(u);
    expect(u.node).toBe('eu_lon');
  });

  it('limits repairs by domain, capacity and combat state', () => {
    const s = empty();
    const tank = spawn(s, 'tank', port), jet = spawn(s, 'stealth_fighter', port);
    tank.hp = 60;
    jet.hp -= 3;
    spawn(s, 'supply_truck', port);
    spawn(s, 'supply_truck', port);
    tick(s);
    expect(tank.hp).toBe(63);
    expect(jet.hp).toBe(UNITS.stealth_fighter.hp - 3);
    spawn(s, 'carrier', port);
    tick(s);
    expect(jet.hp).toBe(UNITS.stealth_fighter.hp);
    spawn(s, 'walker', port);
    tick(s);
    expect(tank.hp).toBeLessThanOrEqual(66);
  });

  it('requires explicit single-use orders, applies morale cost and records the Spire once', () => {
    const s = empty();
    s.phase = 'invasion';
    const spire = spawn(s, 'spire', port);
    const cruise=spawn(s,'cruise_missile',port);
    const nuclear=spawn(s,'nuclear_missile',port);
    expect(orderStrike(s,[cruise.id],port,spire.id)).toBeNull();
    expect(orderStrike(s,[cruise.id],port,spire.id)).toBeTruthy();
    tick(s);
    expect(spire.hp).toBe(UNITS.spire.hp-180);
    s.morale=15;
    expect(orderStrike(s,[nuclear.id],port,'nuclear')).toBeTruthy();
    s.morale=60;
    expect(orderStrike(s,[nuclear.id],port,'nuclear')).toBeNull();
    tick(s);
    expect(s.units).toHaveLength(0);
    expect(s.morale).toBeCloseTo(24.04+1/24);
    expect(s.spiresDestroyed).toBe(1);
    expect(s.week.spires).toBe(1);
  });
});

