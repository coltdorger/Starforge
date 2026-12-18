import {describe,expect,it} from 'vitest'
import {earthForces} from '../src/data/ops/earthForces'
import {templates} from '../src/data/ops/formations'
import data from '../src/data/ops/provinces.json'
import {loadMap,type ProvinceFile} from '../src/ops/map'
import {advance,controls,newArmy,order,reassign,sheets,stats,stop} from '../src/ops/divisions'
const map=loadMap(data as unknown as ProvinceFile)
describe('Operations forces',()=>{
  it('computes frontage, slowest battalion and equipment totals',()=>{
    expect(Object.values(sheets).map(s=>s.frontage)).toEqual([18,20,19,22,12,12,12])
    expect(sheets.armor.speed).toBe(10)
    expect(sheets.mobile.speed).toBe(6)
    expect(sheets.infantry.men).toBe(8550)
    expect(sheets.infantry.gear).toEqual({rifles:7200,weapons:360,stores:120,guns:12})
    expect(()=>stats({...templates.infantry,support:['guns','guns']})).toThrow()
    expect(()=>stats({...templates.infantry,line:Array(6).fill(['infantry'])})).toThrow()
  })
  for(const mode of ['president','unified'] as const)it('converts '+mode+' with unique assignments',()=>{
    const f=earthForces(map,mode)
    expect(f.divisions.length).toBe(mode==='president'?300:264)
    expect(f.divisions.filter(d=>controls(f,d))).toHaveLength(mode==='president'?76:264)
    expect(f.groups.every(g=>g.armies.length<=5)).toBe(true)
    expect(f.armies.every(a=>a.divisions.length<=24&&f.groups[a.group].armies.includes(a.id))).toBe(true)
    expect(f.divisions.every(d=>f.armies[d.army].divisions.includes(d.id)&&map.byId[d.province].terrain!=='sea')).toBe(true)
    expect(JSON.parse(JSON.stringify(f))).toEqual(earthForces(map,mode))
    expect(newArmy(f,[0,1],2)).toBeNull()
    expect(reassign(f,[0,1],0)).toBeNull()
    expect(f.armies.at(-1)?.divisions).toHaveLength(0)
    if(mode==='president')expect(order(f,map,[0,76],f.divisions[1].province)).toMatch(/allied/)
  })
  it('moves over rail, preserves orders on refusal and reduces cohesion only on arrival',()=>{
    const f=earthForces(map,'unified')
    const b=map.borders.find(b=>b.rail>0&&b.type==='land')!
    const d=f.divisions[0],initial=d.cohesion
    d.province=b.a
    expect(order(f,map,[0],b.b,true)).toBeNull()
    const arrival=d.move!.due.at(-1)!
    expect(order(f,map,[0],map.provinces.at(-1)!.id)).toMatch(/land/)
    while(f.hour<arrival-1)advance(f)
    expect(d.province).toBe(b.a)
    expect(d.cohesion).toBe(initial)
    advance(f)
    expect(d.province).toBe(b.b)
    expect(d.cohesion).toBe(initial-25)
    expect(d.move).toBeUndefined()
    f.hostile.push(b.a)
    expect(order(f,map,[0],b.a,true)).toMatch(/rail/)
  })
  it('advances at each tactical waypoint and supports hold and release',()=>{
    const f=earthForces(map,'unified')
    const d=f.divisions[0]
    d.province='eu_par_01'
    expect(order(f,map,[0],'eu_ber_01')).toBeNull()
    const march=structuredClone(d.move!)
    expect(march.path.length).toBeGreaterThan(1)
    while(f.hour<march.due[0])advance(f)
    expect(d.province).toBe(march.path[0])
    stop(f,[0],true)
    expect(d.pin).toBe(true)
    expect(d.move).toBeUndefined()
    stop(f,[0])
    expect(d.pin).toBe(false)
  })
})
