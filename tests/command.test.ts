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

import {combat,digBonus} from '../src/game/engine';
import {forecastBattle} from '../src/game/forecast';
import type {Stance,Unit} from '../src/game/types';
import {NODES} from '../src/data/map';

it('replays isolated combat without changing the live state or random stream',()=>{
  const s=setup(),node='eu_ber';
  const a=spawn(s,'tank',node),b=spawn(s,'walker',node);
  const before=structuredClone(s),r=forecastBattle(s,node);
  expect(s).toEqual(before);
  for(let i=0;i<r.hours;i++){s.hour++;combat(s)}
  expect(r.human).toBeCloseTo(before.units[0].hp-Math.max(0,a.hp));
  expect(r.elven).toBeCloseTo(before.units[1].hp-Math.max(0,b.hp));
});

it('changes fire and exposure by stance, digs in up to three levels and clears on movement',()=>{
  function exchange(stance:Stance,dig?:number){
    const s=setup(),node='eu_lon';
    const a=spawn(s,'tank',node),b=spawn(s,'walker',node);
    a.stance=stance;a.dig=dig;
    const ah=a.hp,bh=b.hp;combat(s);
    return {dealt:bh-b.hp,taken:ah-a.hp,a,s};
  }
  const normal=exchange('standard');
  expect(exchange('defend').dealt).toEqual(normal.dealt);
  for(const k of ['probe','delay'] as const){
    expect(exchange(k).dealt).toBeLessThan(normal.dealt);
    expect(exchange(k).taken).toBeLessThan(normal.taken);
  }
  expect(exchange('ambush').dealt).toBeGreaterThan(normal.dealt);
  expect(exchange('assault').dealt).toBeGreaterThan(normal.dealt);
  expect(exchange('assault').taken).toBeGreaterThan(normal.taken);
  const dug=exchange('defend',17);
  expect(digBonus(dug.a)).toBeCloseTo(.09);
  expect(dug.taken).toBeLessThan(normal.taken);
  const next=NODES.eu_lon.neighbors.find(k=>NODES[k].kind!=='sea');
  if(next){orderMove(dug.s,[dug.a.id],next);expect(dug.a.dig).toBeUndefined()}
});

it('withdraws by damage or numbers to a chosen fallback and respects Hold and Never',()=>{
  function fight(stance:Stance,retreat?:Unit['retreat']){
    const s=setup(),a=spawn(s,'tank','eu_ber');
    a.hp*=.6;a.stance=stance;a.retreat=retreat;a.fallback='eu_par';
    spawn(s,'warrior','eu_ber');spawn(s,'walker','eu_ber');combat(s);
    return a.move?.path;
  }
  for(const r of [30,'outnumbered'] as const)expect(fight('defend',r)).toEqual(['eu_par']);
  expect(fight('hold',30)).toBeUndefined();expect(fight('probe','never')).toBeUndefined();
  expect(fight('probe')).toEqual(['eu_par']);expect(fight('delay')).toEqual(['eu_par']);
});

it('focuses a named target, bombards from next door and times separate approaches',()=>{
  const s=setup(),a=spawn(s,'artillery','eu_ber'),b=spawn(s,'warrior','eu_par'),c=spawn(s,'warrior','eu_par');
  const hp=b.hp;a.stance='bombard';a.priority=c.id;
  commit(s,plan(s,[a.id],'eu_par'));combat(s);
  expect(a.move).toBeUndefined();expect(c.hp).toBeLessThan(hp);expect(b.hp).toBe(hp);
  s.units=[];
  const g=[spawn(s,'tank','eu_par'),spawn(s,'infantry','eu_ber')];
  commit(s,plan(s,g.map(v=>v.id),'eu_rom',{together:true}));
  const eta=remainingHours(s,g[0]);
  expect(remainingHours(s,g[1])).toBe(eta);
  for(let i=1;i<eta;i++)tick(s);
  expect(g.every(v=>v.move)).toBe(true);
  tick(s);expect(g.every(v=>v.node==='eu_rom')).toBe(true);
});
