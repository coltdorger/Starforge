import {it,expect,describe} from 'vitest'
import {loadMap,type ProvinceFile} from '../src/ops/map'
import {order,type Division,type Forces} from '../src/ops/divisions'
import {adjacent,initWar,shortage} from '../src/ops/warState'
import {engage,fight,finish,modifiers,pursuit,retreat,width} from '../src/ops/battle'
import {contact,forecast,land,warHour} from '../src/ops/war'
import {updateSupply} from '../src/ops/supply'
import {earthForces} from '../src/data/ops/earthForces'
import input from '../src/data/ops/provinces.json'

function scenario(){
  // A--B--C--D--E. F provides a second approach to the mountain pass C.
  const map=loadMap({version:1,states:[{id:'region',name:'Valley',center:[0,0],kind:'region'}],
    provinces:['A','B','C','D','E','F'].map((id,i)=>[id,'region',id,id==='C'?'mountains':'plains',i*.1,0,
      id==='C'?10:0,id==='A'?3:id==='C'?1:0,0,0]),
    borders:[[0,1,'land',10,3,0],[1,2,'river_major',10,1,0,'bridge',['Test River']],
      [2,3,'land',10,0,0],[3,4,'land',10,0,0],[5,2,'land',10,0,0],[0,5,'land',10,0,0]],
    air:[['region']],passages:[]})
  const f:Forces={mode:'unified',hour:0,divisions:[],groups:[],hostile:[],
    armies:[{id:0,name:'Test',owner:'Earth',group:0,commander:2,divisions:[]}]}
  const w=initWar(f,'A')
  function add(province:string,template:Division['template']='infantry'){
    const d:Division={id:f.divisions.length,name:'Rifles',owner:'Earth',army:0,template,province,
      strength:100,cohesion:100,xp:1,entrench:0,pin:false,supply:100}
    f.divisions.push(d);f.armies[0].divisions.push(d.id)
    return d
  }
  return {map,f,w,add}
}

describe('Province battles',()=>{
  it('turns a manual crossing into a battle, admits reserves and lets the attacker call off',()=>{
    const {f,map,w,add}=scenario()
    const troops=Array.from({length:4},()=>add('B'))
    land(f,'C',2,true)
    expect(order(f,map,troops.map(d=>d.id),'C')).toBeNull()
    warHour(f,map)
    const b=w.battles[0]
    expect(b.province).toBe('C')
    expect(b.elvenAttack).toBe(false)
    expect(b.attack.line).toHaveLength(2)
    expect(b.attack.reserve).toHaveLength(2)
    expect(troops.every(d=>d.province==='B'&&d.battle===b.id)).toBe(true)
    troops[0].cohesion=0
    warHour(f,map)
    expect(troops[0].retreat?.to).toBe('A')
    b.attack.commit=true
    warHour(f,map)
    expect(b.attack.line).toHaveLength(2)
    expect(b.attack.reserve).toHaveLength(1)
    finish(f,map,b,false)
    expect(f.hostile).toContain('C')
    expect(troops.every(d=>!d.battle&&!d.move)).toBe(true)
  })
  it('limits a mountain crossing, penalizes overflow and opens a second direction',()=>{
    const {f,map,add}=scenario()
    const troops=[add('B','armor'),add('B','fire'),add('B','armor')]
    land(f,'C',2)
    const b=engage(f,map,'C',troops)!
    expect(b.room).toBe(40)
    expect(width(f,b.attack)).toBe(42)
    expect(b.attack.reserve).toEqual([2])
    expect(modifiers(f,map,b,troops[0]).offensive.Overcrowding).toBeCloseTo(-.1)
    engage(f,map,'C',[add('F')])
    expect(b.room).toBe(60)
    expect(b.attack.reserve).toHaveLength(1)
  })
  it('applies one bridge or engineer reduction and blocks unsupported armored assaults',()=>{
    const {f,map,w,add}=scenario()
    const support=add('B','fire'),engineers=add('B'),armor=add('B','armor')
    land(f,'C',1)
    const b=engage(f,map,'C',[support,engineers])!
    const river=(d:Division)=>Object.entries(modifiers(f,map,b,d).offensive).find(([k])=>k.includes('River'))![1]
    expect(river(support)).toBe(-.25)
    expect(river(engineers)).toBe(-.25)
    w.bridges[1]='destroyed'
    expect(river(support)).toBe(-.5)
    expect(river(engineers)).toBe(-.25)
    expect(order(f,map,[armor.id],'C')).toBeNull()
    expect(armor.move!.path).toEqual(['A','F','C'])
    finish(f,map,b,false)
    expect(support.battle).toBeUndefined()
  })
  it('blunts strength damage against armor that outclasses piercing',()=>{
    const duel=(armored:boolean)=>{
      const {f,map,add}=scenario()
      const d=add('B','infantry')
      land(f,'C',1)
      const target=f.divisions[1]
      target.template=armored?'armor':'guard'
      const b=engage(f,map,'C',[d])!
      fight(f,map,b)
      return 100-target.strength
    }
    expect(duel(true)).toBeLessThan(duel(false))
  })
  it('switches an interrupted attack to defense without double commitment',()=>{
    const {f,map,add}=scenario()
    const d=add('B')
    land(f,'C',1);land(f,'A',1)
    const old=engage(f,map,'C',[d])!
    const current=engage(f,map,'B',[f.divisions[2]])!
    expect(old.attack.line).toHaveLength(0)
    expect(d.battle).toBe(current.id)
    expect(modifiers(f,map,current,d).protection['Interrupted attack']).toBe(-.2)
  })
  it('routes broken defenders, overruns stragglers once and destroys weak units',()=>{
    const {f,map,add}=scenario()
    const d=add('C'),weak=add('C')
    land(f,'D',1)
    weak.strength=29;weak.cohesion=d.cohesion=0
    const b=engage(f,map,'C',[f.divisions[2]])!
    fight(f,map,b)
    expect(d.retreat).toBeDefined()
    expect(b.outcome).toBe('Attack')
    pursuit(f,'C',true)
    expect(weak.strength).toBe(0)
    const surviving=d.strength
    pursuit(f,'C',true)
    expect(d.strength).toBe(surviving)
    expect(surviving).toBeLessThan(70)
    expect(f.armies[0].divisions).not.toContain(weak.id)
  })
  it('takes empty ground after the occupation delay and destroys captured Spires',()=>{
    const {f,map,add,w}=scenario()
    const d=add('D')
    land(f,'C',0,true)
    order(f,map,[d.id],'C')
    while(d.move)warHour(f,map)
    expect(f.hostile).toContain('C')
    for(let i=0;i<3;i++)warHour(f,map)
    expect(f.hostile).not.toContain('C')
    expect(w.spires).toHaveLength(0)
  })
})

describe('Supply and encirclement',()=>{
  it('caps a depot at the weakest rail link, severs a destroyed crossing and attenuates reach',()=>{
    const {f,map,w}=scenario()
    updateSupply(f,map)
    expect(w.rail.C).toBe(1)
    expect(w.supply.D).toBeGreaterThan(w.supply.E)
    w.bridges[1]='destroyed'
    updateSupply(f,map)
    expect(w.rail.C).toBeUndefined()
    expect(w.supply.B).toBeGreaterThan(w.supply.C)
  })
  it('cuts off an Earth pocket, restores it on relief and supports an isolated Spire',()=>{
    const {f,map,w,add}=scenario()
    const d=add('E')
    land(f,'D',1,true)
    updateSupply(f,map)
    expect(d.supply).toBe(0)
    expect(w.pockets).toContain('E')
    expect(f.divisions[1].supply).toBe(100)
    f.hostile=[];f.divisions[1].strength=0
    updateSupply(f,map)
    expect(d.supply).toBeGreaterThan(0)
  })
  it('surrenders after five days without supply, immediately if retreat is impossible',()=>{
    const {f,map,w,add}=scenario()
    const d=add('E'),other=add('E')
    land(f,'D',0,true)
    retreat(f,map,other)
    expect(other.strength).toBe(0)
    expect(w.captured).toBeGreaterThan(0)
    for(let i=0;i<119;i++)warHour(f,map)
    expect(d.strength).toBeGreaterThan(0)
    warHour(f,map)
    expect(d.reason).toBe('Surrendered')
  })
  it('distinguishes every shortage band and limits movement without fuel',()=>{
    expect(shortage(100).recovery).toBe(1)
    expect(shortage(99).recovery).toBeLessThan(1)
    expect(shortage(74)).toMatchObject({equipment:false,attack:.85,defense:1})
    expect(shortage(49)).toMatchObject({reinforce:false,attack:.65,defense:.65,attrition:true})
    expect(shortage(24).drain).toBe(true)
    const {f,map,w,add}=scenario()
    const d=add('A','armor')
    order(f,map,[0],'B')
    const fast=d.move!.due[0]
    w.fuel=0
    order(f,map,[0],'B')
    expect(d.move!.due[0]).toBeGreaterThan(fast)
  })
})

for(const mode of ['unified','president'] as const)it('replays the live '+mode+' river fight without mutating it',()=>{
  const map=loadMap(input as unknown as ProvinceFile),f=earthForces(map,mode)
  const b=contact(f,map,mode==='unified'?'eu_alp_02':'na_ches_02',mode==='unified'?'eu_par_04':'na_ny_01')!
  expect(adjacent(map,b.province).some(e=>e.b.rivers.length&&e.id===f.divisions[b.attack.line[0]].province)).toBe(true)
  expect(f.divisions.every(d=>d.supply>0)).toBe(true)
  const before=JSON.stringify(f),r=forecast(f,map,b.id)!
  expect(JSON.stringify(f)).toBe(before)
  expect(r.outcome).toBeDefined()
  for(let i=0;i<r.elapsed;i++)warHour(f,map)
  expect(b.outcome).toBe(r.outcome)
  expect(f.war!.losses).toBe(r.losses)
  expect(b.log).toHaveLength(r.elapsed)
})
