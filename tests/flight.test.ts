import { expect, it } from 'vitest';
import { distKm, NODES } from '../src/data/map';
import { UNITS } from '../src/data/units';
import { createUnifiedGame, destinations, findPath, groupInfo, moveFraction, orderMove, remainingHours, spawn, tick } from '../src/game/engine';
import { reach } from '../src/game/formations';

function setup(...types:string[]){
  const s=createUnifiedGame(42);
  s.units=[];
  s.policy='manual';
  const units=types.map(type=>spawn(s,type,'eu_ber'));
  return {s,units,ids:units.map(u=>u.id)};
}

it('flies directly from Berlin to unlinked Rome at each aircraft’s own speed',()=>{
  const {s,units,ids}=setup('fighter','helicopter');
  expect(NODES.eu_ber.neighbors).not.toContain('eu_rom');
  expect(orderMove(s,ids,'eu_rom')).toBeNull();
  const km=distKm('eu_ber','eu_rom');
  for(const u of units){
    expect(u.move?.path).toEqual(['eu_rom']);
    expect(remainingHours(s,u)).toBe(Math.ceil(km/UNITS[u.type].speed));
  }
  tick(s);
  for(const u of units)expect(1/moveFraction(u)).toBeCloseTo(km/UNITS[u.type].speed);
  for(let h=2;h<=Math.ceil(km/UNITS.helicopter.speed);h++){
    tick(s);
    for(const u of units)expect(u.node).toBe(h>=km/UNITS[u.type].speed?'eu_rom':'eu_ber');
  }
});

it('limits the entire order and overlay to the shortest range',()=>{
  const {s,units,ids}=setup('fighter','helicopter');
  s.nodes.eu_mad.owner='elven';
  expect(destinations([units[0]],s).has('eu_mad')).toBe(true);
  expect(reach(s,units).air).toEqual(destinations(units,s));
  expect(destinations(units,s).has('eu_mad')).toBe(false);
  const error=orderMove(s,ids,'eu_mad');
  expect(error).toContain(Math.ceil(distKm('eu_ber','eu_mad'))+' km');
  expect(error).toContain('1800 km');
  expect(units.every(u=>!u.move)).toBe(true);
});

it('keeps both roads and shipping lanes to Rome, including in mixed orders',()=>{
  for(const type of ['tank','destroyer']){
    const {s,units:[surface,jet],ids}=setup(type,'fighter');
    const path=findPath(surface.node,groupInfo([surface]),id=>id==='eu_rom');
    expect(path!.length).toBeGreaterThan(1);
    expect(orderMove(s,ids,'eu_rom')).toBeNull();
    expect(surface.move?.path).toEqual(path);
    expect(jet.move?.path).toEqual(['eu_rom']);
  }
});

it('crosses the Pacific seam from Tokyo to the North Pacific by the short route',()=>{
  const {s,units:[jet],ids}=setup('fighter');
  jet.home=jet.node='as_tok';
  expect(orderMove(s,ids,'sz_npac')).toBeNull();
  expect(jet.move?.path).toEqual(['sz_npac']);
  expect(remainingHours(s,jet)).toBe(Math.ceil(distKm('as_tok','sz_npac')/400));
  expect(remainingHours(s,jet)).toBe(13);
});

it('lets Elven flyers reach an unlinked human city independently of their ground force',()=>{
  const {s,units}=setup('wyvern','sun_weaver','warrior');
  s.nodes.eu_ber.owner='elven';
  for(let h=0;h<6;h++)tick(s);
  for(const u of units.slice(0,2))expect(u.move?.path).toEqual(['eu_lon']);
  expect(units[2].move?.path.length).toBeGreaterThan(1);
});
