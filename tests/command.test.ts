import {expect,it} from 'vitest';
import {createUnifiedGame,spawn,orderMove,tick,remainingHours} from '../src/game/engine';
import {stacks} from '../src/game/formations';
import {commit,detach,merge,plan} from '../src/game/orders';
export function setup(){
  const s=createUnifiedGame(11);s.units=[];s.policy='manual';s.autoFortify=false;s.nextEventHour=10000;
  return s;
}
it('detaches counts and types, preserving orders, locks and explicit merges',()=>{
  const s=setup(),g=['tank','tank','infantry'].map(t=>spawn(s,t,'eu_ber'));
  orderMove(s,g.map(u=>u.id),'eu_rom');
  const before=structuredClone(g[0].move);
  expect(detach(s,g,'tank',1)).toEqual([g[0]]);
  expect(g[0].move).toEqual(before);
  expect(stacks(s).map(a=>a.length)).toEqual([1,2]);
  detach(s,g,'tank');
  for(let i=remainingHours(s,g[0]);i>0;i--)tick(s);
  expect(stacks(s).map(a=>a.length)).toEqual([2,1]);
  expect(merge(s,g)).toBe(true);expect(stacks(s)).toHaveLength(1);
});
it('queues waypoints, keeps partial progress and releases the faster element',()=>{
  const s=setup(),g=['tank','infantry'].map(t=>spawn(s,t,'eu_ber')),ids=g.map(u=>u.id);
  commit(s,plan(s,ids,'eu_rom'));
  const path=[...g[0].move!.path];
  commit(s,plan(s,ids,'eu_par',{queue:true}));
  expect(g[0].move!.path.slice(0,path.length)).toEqual(path);
  expect(g[0].move!.path.at(-1)).toBe('eu_par');
  tick(s);const m=structuredClone(g[0].move!);
  commit(s,plan(s,ids,'eu_mad',{fast:true}));
  expect(g[0].move!.progress).toBe(m.progress);
  expect(g[0].move!.path[0]).toBe(m.path[0]);
  expect(g[0].move!.path.at(-1)).toBe('eu_mad');
  expect(g[0].move!.speed).not.toBe(g[1].move!.speed);
});
