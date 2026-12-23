import {expect,it} from 'vitest';
import {combat,createUnifiedGame,spawn,remainingHours,tick} from './reference/engine';
import {plan,commit} from './reference/orders';
import {inside,coastReach,contact} from './reference/sea';
import {airPosition} from './reference/air';

const sea='sz_sicily',near={lon:12,lat:39},far={lon:10,lat:35};
function setup(){
  const s=createUnifiedGame(4);s.units=[];s.policy='manual';s.autoFortify=false;s.nextEventHour=1e5;
  return s;
}
it('sails to a water point and only then reaches the near coast',()=>{
  const s=setup(),u=spawn(s,'cruiser',sea),v=spawn(s,'walker','eu_rom'),hp=v.hp;
  expect(inside(sea,near)).toBe(true);
  expect(plan(s,[u.id],sea,{point:{lon:0,lat:70}}).error).toBeTruthy();
  expect(coastReach(u,'eu_rom')).toBe(false);combat(s);expect(v.hp).toBe(hp);
  const before=plan(s,[u.id],'eu_rom').hours;
  const p=plan(s,[u.id],sea,{point:near});
  expect(p.hours).toBeGreaterThan(0);
  commit(s,p);for(let i=0;i<p.hours;i++)tick(s);
  expect(u.position).toEqual(near);
  expect(coastReach(u,'eu_rom')).toBe(true);
  expect(v.hp).toBeLessThan(hp);
  expect(plan(s,[u.id],'eu_rom').hours).toBeLessThan(before);
});
it('separates fleets by engagement distance and reduces detection of distant submarines',()=>{
  const s=setup(),u=spawn(s,'destroyer',sea),v=spawn(s,'destroyer',sea);
  v.faction='elven';v.position=near;u.position=far;
  combat(s);expect(s.battles).toHaveLength(0);
  v.position={lon:14,lat:35};
  expect(contact(u,v)).toBe(true);
  v.type='submarine';expect(contact(u,v)).toBe(false);
  v.position=far;combat(s);expect(s.battles).toContain(sea);
});
it('uses the selected sea point as the actual orbit and debits its distance',()=>{
  const s=setup(),u=spawn(s,'fighter','eu_rom'),fuel=u.fuel!;
  commit(s,plan(s,[u.id],sea,{point:near}));
  const km=u.mission!.distance;
  for(let i=remainingHours(s,u);i>0;i--)tick(s);
  expect(airPosition(u)).toEqual(near);expect(u.fuel).toBeCloseTo(fuel-km);
});
