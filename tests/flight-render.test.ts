import { expect, it } from 'vitest';
import { Group } from 'three';
import { distKm } from '../src/data/map';
import { UNITS } from '../src/data/units';
import { flightPose } from '../src/render/flight';

function flight(type:string,node:string,dest:string,departure=0){
  const speed=UNITS[type].speed;
  const unit={id:1,type,node,hp:100,faction:'human' as const,move:{path:[dest],progress:0,speed,rough:false}};
  const layer=new Group(), model=new Group();
  const pose=flightPose(layer,model,new Group(),new Group(),unit,0,departure);
  const duration=distKm(node,dest)/speed;
  return {model,pose,duration,shadow:layer.children[0],unit};
}

it('keeps a mid-hour departure parked until the order and interpolates to the next tick',()=>{
  const {model,pose,duration,unit}=flight('helicopter','eu_ber','eu_rom',.75);
  const before=JSON.stringify(unit);
  pose(.75,0);
  expect(model.position.toArray()).toEqual([13,.32,-53]);
  pose(.875,.1);
  expect(model.position.z).toBeCloseTo(-53+5.5/duration);
  expect(model.rotation.z).not.toBe(0);
  expect(model.position.y).toBeGreaterThan(.32);
  pose(1,.25);
  expect(model.position.z).toBeCloseTo(-53+11/duration);
  expect(JSON.stringify(unit)).toBe(before);
});

it('flies east across the date line, levels out and descends with a ground shadow',()=>{
  const {model,pose,duration,shadow}=flight('fighter','as_tok','sz_npac');
  pose(duration*.5,1);
  expect(model.position.x).toBeCloseTo(167.5);
  expect(model.rotation.z).toBeCloseTo(0);
  expect(model.rotation.y).toBeCloseTo(Math.atan2(55,-2));
  expect(shadow.position.x).toBe(model.position.x);
  const cruise=model.position.y;
  pose(duration*.9,2);
  expect(model.position.x).toBeCloseTo(-170.5);
  expect(model.position.y).toBeLessThan(cruise);
  expect(model.position.y).toBeGreaterThan(.32);
  pose(duration,3);
  expect(model.position.toArray()).toEqual([-165,.32,-38]);
});
