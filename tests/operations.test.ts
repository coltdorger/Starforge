import {expect,it,vi} from 'vitest';
import {createUnifiedGame,createGame,spawn,orderMove,remainingHours,tick,incomePerDay,printDollars,buildBlock,manageProduction} from './reference/engine';
import {HUMAN_UNITS,UNITS} from '../src/data/units';
import {distKm} from '../src/data/map';
import {orderStrike} from './reference/strikes';
import {efficiency,flightRange,stacks} from './reference/formations';
import {planDrag} from './reference/orders';
import {loadGame} from './reference/save';
import {badNews} from './reference/ministry';
import {onCapture} from './reference/society';

function empty(){
  const s=createUnifiedGame(7);
  s.units=[];s.policy='manual';s.autoFortify=false;s.nextEventHour=1e5;
  return s;
}

it('drags a mixed port stack along a valid route without sending its ship overland',()=>{
  const s=createUnifiedGame();
  const group=s.units.filter(u=>u.node==='eu_lon');
  const p=planDrag(s,group.map(u=>u.id),'eu_par');
  expect(p.error).toBeUndefined();
  expect(p.units.map(u=>u.type)).toEqual(['infantry','armored_vehicle','fighter']);
  expect(group.every(u=>!u.move)).toBe(true);
});

it('separates missiles from aircraft limits, fuel and command stacks',()=>{
  const s=empty();
  const fighters=Array.from({length:5},()=>spawn(s,'fighter','eu_lon'));
  const weapons=['nuclear_missile','cruise_missile'].map(t=>spawn(s,t,'eu_lon'));
  expect(weapons.every(w=>UNITS[w.type].domain==='missile')).toBe(true);
  expect(efficiency(s.units)).toBe(1);
  expect(flightRange(s.units)).toBe(fighters[0].fuel);
  expect(stacks(s)).toHaveLength(3);
});
it.each([['destroyer',36],['cruise_missile',24]] as const)('reloads %s and keeps its launcher in place', (type,hours)=>{
  const s=empty(),u=spawn(s,type,'eu_lon'),foe=spawn(s,'spire','eu_par');
  expect(orderStrike(s,[u.id],foe.node,'nuclear')).toBeTruthy();
  expect(orderStrike(s,[u.id],foe.node,foe.id)).toBeNull();
  expect(u.move).toBeUndefined();
  expect(u.node).toBe('eu_lon');
  expect(s.units.find(t=>t.projectile)?.move?.path).toEqual(['eu_par']);
  for(let i=1;i<hours;i++)tick(s);
  expect(orderStrike(s,[u.id],foe.node,foe.id)).toMatch(/Reloading/);
  tick(s);
  expect(orderStrike(s,[u.id],foe.node,foe.id)).toBeNull();
});
it('unlocks automatic lifts without producing transport units',()=>{
  for(const tech of ['airlift','sealift']){
    const s=empty(),u=spawn(s,'tank','na_ny');
    expect(orderMove(s,[u.id],'eu_lon')).toMatch(/Research/);
    s.techs[tech]=true;
    expect(orderMove(s,[u.id],'eu_lon')).toBeNull();
    const eta=remainingHours(s,u);
    if(tech==='airlift'){
      expect(u.move?.path).toEqual(['eu_lon']);
      expect(eta).toBe(Math.ceil(distKm('na_ny','eu_lon')/210));
    }else expect(u.move?.path).toContain('sz_natl');
    for(let i=0;i<eta;i++)tick(s);
    expect(u.node).toBe('eu_lon');
    expect(s.units).toHaveLength(1);
  }
  for(const t of ['transport','airlift']){
    expect(HUMAN_UNITS.some(u=>u.id===t)).toBe(false);
    expect(buildBlock(empty(),'na_ny',t)).toMatch(/research/i);
  }
});
it('tracks purchasing power and preserves the monetary record in JSON',()=>{
  const s=createGame(),cash=s.resources.credits,net=incomePerDay(s);
  printDollars(s);printDollars(s);
  expect(s.resources.credits).toBe(cash+2000);
  expect(JSON.parse(JSON.stringify(s)).treasury).toEqual({printed:2000,inflation:8,peak:8});
  expect(incomePerDay(s).credits).toBeLessThan(net.credits);
  expect(incomePerDay(s).materials).toBe(net.materials);
});
it('moves past a blocked production choice while protecting reserves',()=>{
  const s=empty();s.policy='quantity';s.techs.mil_tank=true;
  s.resources.credits=380;
  manageProduction(s);
  expect(s.autoCount).toBe(1);
  expect(s.resources.credits).toBeGreaterThanOrEqual(320);
});
it('publishes ordinary reports automatically and tracks a mega-city change',()=>{
  const s=empty();
  badNews(s,'An ordinary loss',1);
  tick(s);
  expect(s.press.pending).toEqual([]);
  expect(s.week.stories.some(v=>v.text==='An ordinary loss')).toBe(true);
  onCapture(s,'eu_lon','elven');
  expect(s.briefing?.node).toBe('eu_lon');
});
it('migrates an existing atlas save and grants retired transport capabilities',()=>{
  const old=empty();old.version=10;
  spawn(old,'airlift','eu_ber');spawn(old,'transport','na_ny');
  vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(old)});
  try{
    const s=loadGame()!;
    expect(s.version).toBe(12);
    expect(s.units).toHaveLength(0);
    expect(s.techs).toMatchObject({airlift:true,sealift:true});
  }finally{vi.unstubAllGlobals()}
});
it('delegates preparation and leaves locked units and nuclear missiles alone',()=>{
  const s=createGame(5);s.commander='offense';
  const nuke=spawn(s,'nuclear_missile','na_ny');
  const tank=spawn(s,'tank','na_ny');tank.lock=1;
  spawn(s,'spire','na_chi');
  for(let i=0;i<24;i++)tick(s);
  expect(s.presidency?.release).toBe('joint');
  expect(s.research.technology).toBeTruthy();
  expect(s.research.military).toBeTruthy();
  expect(s.doctrine).toBeTruthy();
  expect(nuke.move).toBeUndefined();
  expect(tank.move).toBeUndefined();
});
