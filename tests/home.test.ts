import {it,expect} from 'vitest';
import {createUnifiedGame,spawn,tick} from '../src/game/engine';
import {changes} from '../src/game/ledger';
import {finishBattles} from '../src/game/battles';
import {onCapture,societyTick,onLosses} from '../src/game/society';
import {startCampaign,power,report,ministryTick} from '../src/game/ministry';

function game(){
  const s=createUnifiedGame(7);
  s.nextEventHour=1e9;s.resources.credits=5000;s.units=[];
  return s;
}
it('recovers faster below target, reaches 55 in one to two weeks and reconciles both ledgers',()=>{
  const a=game(),b=game();
  a.morale=35;b.morale=85;
  for(let i=1;i<=24;i++){a.hour=b.hour=i;societyTick(a,0);societyTick(b,0)}
  expect(a.morale-35).toBeGreaterThan(85-b.morale);
  onLosses(a,100,5);
  onLosses(a,100,0);
  expect(changes(a,'morale',24)['Unit losses']).toBe(-3);
  for(const key of ['morale','unity'] as const)
    expect(Object.values(changes(a,key,24)).reduce((x,y)=>x+y,0)).toBeCloseTo(a[key]-(key==='morale'?35:50));
  while(a.hour<336&&a.morale<55){a.hour++;societyTick(a,0)}
  expect(a.morale).toBeGreaterThanOrEqual(55);
  expect(a.hour).toBeGreaterThan(168);
});

it('records local combat exactly once, including both losses and a marker timestamp',()=>{
  const s=game();
  for(let i=0;i<10;i++)spawn(s,'tank','eu_ber');
  for(let i=0;i<2;i++)spawn(s,'warrior','eu_ber').hp=1;
  for(let i=0;i<6;i++)tick(s);
  expect(s.history).toHaveLength(1);
  expect(s.history[0]).toMatchObject({winner:'human',elven:2,human:0,start:1});
  expect(s.log.filter(l=>l.msg.includes('Victory at'))).toHaveLength(1);
});

it('ignores minor fights and rewards a streak within a rolling limit, then resets on defeat',()=>{
  const s=game(),node='eu_ber',tank=spawn(s,'tank',node),enemy=spawn(s,'warrior',node);
  function fight(win:boolean,size=3){
    const before=s.morale;
    s.activeBattles[node]={node,start:0,human:win?0:size,elven:win?size:0,landing:false,spire:false,odds:false};
    finishBattles(s,new Map([[node,{human:win?[tank]:[],elven:win?[]:[enemy]}]]));
    return s.morale-before;
  }
  expect(fight(true,1)).toBe(0);
  const first=fight(true);
  expect(first).toBeGreaterThan(0);
  expect(fight(true)).toBeGreaterThan(first);
  for(let i=0;i<8;i++)fight(true);
  expect(changes(s,'morale',24).Victory).toBeCloseTo(10);
  const defeat=fight(false);
  expect(defeat).toBeLessThan(0);
  expect(-defeat).toBeLessThan(first);
  expect(s.streak).toBe(0);
});

it('pays in advance, expires on time and loses effectiveness with fatigue and low trust',()=>{
  const s=game();
  expect(startCampaign(s,'recruit')).toBeNull();
  expect(s.resources.credits).toBe(4972);
  const people=s.resources.manpower;
  expect(power(s,'recruit')).toBe(.8);
  s.press.cred=40;
  expect(power(s,'recruit')).toBe(.4);
  for(let i=1;i<=168;i++){s.hour=i;ministryTick(s)}
  expect(s.resources.manpower).toBeGreaterThan(people);
  expect(s.resources.credits).toBe(5000-28*7);
  expect(s.press.active).toHaveLength(0);
  expect(s.press.cred).toBe(47);
  startCampaign(s,'recruit');
  expect(power(s,'recruit')).toBeLessThan(.4);
});

it('suppresses a report now and loses more than honest reporting after a seeded leak',()=>{
  const s=game();
  onCapture(s,'eu_ber','elven');
  const truth=s.morale;
  report(s,true);
  expect(s.morale).toBeGreaterThan(truth);
  expect(s.press.cred).toBe(68);
  s.rng=7;s.hour=24;ministryTick(s);
  expect(s.press.hidden[0].leaked).toBe(24);
  expect(s.morale).toBeLessThan(truth);
  expect(s.press.cred).toBeLessThan(68);
});
