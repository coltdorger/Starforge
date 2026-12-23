import {describe,expect,it} from 'vitest'
import {loadMap,type ProvinceFile} from '../src/ops/map'
import input from '../src/data/ops/provinces.json'
import {atlantic} from '../src/data/ops/atlantic'
import {earthForces} from '../src/data/ops/earthForces'
import {book,chain,command,drawLine,execute,guardTargets,queueAttack,trace} from '../src/ops/plans'
import {fallBack,follow,staffHour,triggered} from '../src/ops/staff'
import {order,type Forces} from '../src/ops/divisions'
import {land,warHour} from '../src/ops/war'
import {initWar} from '../src/ops/warState'
import {updateSupply} from '../src/ops/supply'

const map=loadMap(input as unknown as ProvinceFile)
const nantes='eu_bri_03',tours='eu_par_06',orleans='eu_par_05',paris='eu_par_01',poitiers='eu_bri_04'
const run=(f:Forces,h:number)=>{for(let i=0;i<h;i++)warHour(f,map)}
function quiet(){
  const f=earthForces(map,'unified')
  for(const i of f.armies[0].divisions)f.divisions[i].province=tours
  return f
}
describe('Operational staff',()=>{
  it('snaps to rivers, allows freehand and builds on empty fallback positions',()=>{
    const f=quiet()
    expect(trace(f,map,'Line',[orleans]).edges.map(i=>map.borders[i].rivers)).toEqual([['Loire']])
    expect(trace(f,map,'Line',[orleans],true).edges).toEqual([])
    drawLine(f,map,0,'Line',[orleans],{occupy:false})
    run(f,192)
    expect(book(f).works[orleans]).toBe(2)
    expect(command(f,0).primary).toBe('Idle')
    initWar(f,paris)
    expect(f.war!.works[orleans]).toBe(2)
  })
  it('keeps 30 quiet days of assignments and respects pins and direct moves',()=>{
    const f=quiet(),c=command(f,0)
    drawLine(f,map,0,'Line',[tours,orleans])
    const [pinned,direct]=f.armies[0].divisions.map(i=>f.divisions[i])
    pinned.pin=true
    expect(order(f,map,[direct.id],paris)).toBeNull()
    const march=structuredClone(direct.move)
    staffHour(f,map)
    expect(direct.move).toEqual(march)
    run(f,120)
    const slots={...c.slots}
    for(let i=0;i<30;i++){run(f,24);expect(c.slots).toEqual(slots)}
    expect(pinned.province).toBe(tours)
    expect(pinned.move).toBeUndefined()
    expect(book(f).log.some(e=>e.text.includes('Cover'))).toBe(true)
  })
  it('follows a split contact, re-joins and rejects overlapping armies',()=>{
    const f=quiet()
    f.hostile=[nantes]
    const l=drawLine(f,map,0,'Front',[nantes])
    expect(()=>drawLine(f,map,1,'Front',[nantes])).toThrow('Overlap')
    const before=[...l.edges].sort()
    f.hostile.push(orleans)
    follow(f,map,l)
    expect(l.edges.length).toBeGreaterThan(before.length)
    f.hostile.pop();follow(f,map,l)
    expect([...l.edges].sort()).toEqual(before)
  })
  it('evaluates time, strength, cohesion, odds, breach and flank independently',()=>{
    const f=quiet()
    drawLine(f,map,0,'Line',[tours])
    drawLine(f,map,1,'Line',[orleans])
    f.hour=48
    expect(triggered(f,map,0,{kind:'Days',value:2})).toBe(true)
    for(const kind of ['Order','Never','Flank','Broken'] as const)expect(triggered(f,map,0,{kind,value:1})).toBe(false)
    for(const i of f.armies[0].divisions)f.divisions[i].strength=f.divisions[i].cohesion=10
    for(const kind of ['Strength','Cohesion','Odds'] as const)expect(triggered(f,map,0,{kind,value:20})).toBe(true)
    f.hostile=[tours,orleans]
    for(const kind of ['Flank','Broken'] as const)expect(triggered(f,map,0,{kind,value:1})).toBe(true)
  })
  it('holds a rear guard and recovers while marching to prepared sectors',()=>{
    const f=quiet(),c=command(f,0)
    const first=drawLine(f,map,0,'Line',[tours]),second=drawLine(f,map,0,'Line',[orleans])
    chain(f,0,[first.id,second.id]);book(f).works[orleans]=5
    const before=f.divisions.map(d=>d.cohesion)
    fallBack(f,map,0)
    expect(c.rear!.ids.length).toBe(5)
    run(f,12)
    expect(c.rear!.ids.every(i=>f.divisions[i].province===tours)).toBe(true)
    run(f,23)
    for(const i of f.armies[0].divisions){
      const d=f.divisions[i]
      expect(d.cohesion).toBeGreaterThanOrEqual(before[i])
      expect(d.province).toBe(orleans)
      expect(d.entrench).toBeGreaterThan(10)
    }
    expect(second.posture).toBe('Hold')
  })
  it('dispatches reserves only when authorized and filters garrison sites',()=>{
    const f=quiet(),c=command(f,0)
    drawLine(f,map,1,'Line',[poitiers])
    f.hostile=[nantes];c.rally=tours;c.primary='Reserve'
    staffHour(f,map)
    expect(Object.values(c.slots)).not.toContain(poitiers)
    c.response='Plug gaps';staffHour(f,map)
    expect(Object.values(c.slots)).toContain(poitiers)
    c.guards=[map.byId[tours].state];c.flags=['Ports']
    expect(guardTargets(map,c).every(id=>map.byId[id].port)).toBe(true)
  })
  it('prepares only in position, waits for release, regroups and culminates',()=>{
    const f=quiet(),c=command(f,0)
    f.hostile=[nantes,poitiers];c.rally=tours;c.primary='Reserve'
    const p=queueAttack(f,0,[nantes]);p.phases=[[poitiers]]
    run(f,720)
    expect(p.prep).toBe(.3)
    expect(f.armies[0].divisions.every(i=>!f.divisions[i].move)).toBe(true)
    execute(f,0);f.hostile=[nantes];run(f,1)
    expect(p.prep).toBeLessThan(.3)
    expect(p.state).toBe('Regroup')
    run(f,12)
    expect(p.state).toBe('Executing')
    for(const i of f.armies[0].divisions)f.divisions[i].cohesion=10
    run(f,1);expect(p.state).toBe('Halted')
    const prep=p.prep;p.state='Cancelled';run(f,24)
    expect(p.prep).toBeCloseTo(prep-.03)
  })
  it('recognizes converging axes and starves the cut-off host',()=>{
    const f=atlantic(map)
    delete f.plans
    for(const d of f.divisions){
      if(d.army===0)d.province=d.id%2?orleans:poitiers
      else if([nantes,tours,paris].includes(d.province))d.province=orleans
    }
    land(f,nantes,1)
    const host=f.divisions.at(-1)!
    delete f.war!.landings[nantes]
    land(f,paris,0,true)
    f.hostile.push(tours)
    updateSupply(f,map)
    expect(host.supply).toBeGreaterThan(0)
    const p=queueAttack(f,0,[tours])
    p.axes=[{path:[orleans,tours],ids:[1]},{path:[poitiers,tours],ids:[0]}]
    execute(f,0)
    for(let i=0;i<96&&p.state!=='Complete';i++)warHour(f,map)
    expect(p.state).toBe('Complete')
    expect(p.pocket).toContain(nantes)
    expect(host.supply).toBe(0)
    f.armies[0].divisions.forEach(i=>f.divisions[i].pin=true)
    run(f,121)
    expect(host.strength).toBe(0)
    expect(host.reason).toBe('Surrendered')
  })
})

it('Atlantic rehearsal · withdrawal and a prepared counterstroke remove the Spire without manual orders',()=>{
  const f=atlantic(map)
  run(f,240)
  expect(f.hostile).toContain(nantes)
  const hold=structuredClone(f)
  command(hold,0).chain=[];book(hold).lines[0].posture='Hold'
  run(f,7)
  expect(command(f,0).rear!.ids.length).toBe(5)
  expect(f.war!.bridges[1071]).toBeUndefined()
  run(f,3)
  const p=queueAttack(f,1,[nantes])
  p.axes=[{path:[tours,nantes],ids:f.armies[1].divisions.slice(0,12)}]
  run(f,30)
  expect(f.war!.bridges[1071]).toBe('destroyed')
  expect(command(f,0).line).toBe(2)
  run(f,320)
  expect(p.state).toBe('Waiting')
  expect(p.prep).toBeGreaterThan(.1)
  const wait=JSON.parse(JSON.stringify(f)) as Forces
  execute(f,1);run(f,140);run(wait,140);run(hold,500)
  expect(p.state).toBe('Complete')
  expect(f.war!.spires).toHaveLength(0)
  for(const alternate of [hold,wait]){
    expect(alternate.war!.spires).toContain(nantes)
    // A reckless first wave also breaks on the forward line. Only the counterstroke removes the Spire.
    expect(f.war!.hostLosses).toBeGreaterThanOrEqual(alternate.war!.hostLosses)
  }
  expect(book(f).log.some(q=>q.text.includes('Fall back'))).toBe(true)
},30000)
