import {it,expect} from 'vitest'
import input from '../src/data/ops/provinces.json'
import {earthForces} from '../src/data/ops/earthForces'
import {loadMap,type ProvinceFile} from '../src/ops/map'
import {begin,campaignHour,preparation,ended,interval} from '../src/ops/campaign'
import {capacity,produce,switchLine,industryDay,recruit,saveDesign,reinforce,queueBuild,deploy,line} from '../src/ops/industry'
import {profile,controls} from '../src/ops/divisions'
import {initWar} from '../src/ops/warState'
import {loss} from '../src/ops/supply'

const map=loadMap(input as unknown as ProvinceFile)
const fresh=(mode:'president'|'unified'='unified')=>begin(earthForces(map,mode),map,
  map.provinces.find(p=>p.name===(mode==='unified'?'Geneva':'Washington D.C.'))!.id,'eu_par_04')
it('ramps factories, retains related efficiency and isolates rare shortages',()=>{
  const f=fresh(),e=f.industry!
  e.policy='Off'
  const a=line('rifles'),b=line('tanks')
  e.lines=[a,b];a.count=b.count=4
  for(const s of Object.values(e.sites))s.rare=0
  for(let i=0;i<45;i++)produce(f)
  expect(a.eff).toBe(1);expect(a.out).toBe(480)
  expect(b.short).toBe('Rare materials');expect(b.out).toBe(0)
  expect(switchLine(a,'rifles',1)).toBe(.75)
  expect(switchLine(a,'guns',0)).toBe(.2)
  e.imports=4;produce(f);expect(b.short).toBe('')
})
it('handles occupied capacity, factory queues and manual reservations',()=>{
  const f=fresh('president'),e=f.industry!,c=f.campaign!,id=map.byId[c.capital].state
  const initial=capacity(f)
  queueBuild(f,map,c.capital,'Arsenal')
  const l=e.lines[0]
  l.manual=true;l.count=3
  for(let i=0;i<200;i++)industryDay(f,map)
  expect(capacity(f).Arsenal).toBe(initial.Arsenal+1)
  expect(l.count).toBe(3)
  initWar(f,c.capital).occupied.push(id)
  expect(capacity(f).Arsenal).toBeLessThan(initial.Arsenal)
  expect(()=>queueBuild(f,map,c.capital,'Depot')).toThrow()
  expect(()=>recruit(f,'armor',f.armies.find(a=>!controls(f,a))!.id,1)).toThrow()
})
it('requires personnel and half the gear, permits Green deployment and replaces losses',()=>{
  const f=fresh(),e=f.industry!
  e.lines=[];e.stock={rifles:3600,weapons:180,stores:60,guns:6};e.men=0
  for(const site of Object.values(e.sites))site.slots=0
  recruit(f,'infantry',0,1)
  const q=e.courses[0]
  industryDay(f,map);expect(q.days).toBe(0)
  e.men=20000;e.stock.rifles=3599;industryDay(f,map);expect(q.days).toBe(0)
  e.stock.rifles=1;industryDay(f,map);expect(q.days).toBe(1)
  expect(deploy(f,map,q)).toBe(true)
  const d=f.divisions.at(-1)!
  expect(d.strength).toBe(50);expect(d.xp).toBe(0)
  const target=f.armies[0].divisions.filter(i=>f.divisions[i].template==='infantry').length
  recruit(f,'infantry',0,target,true);initWar(f,f.campaign!.capital);loss(f,d,100,'Destroyed')
  industryDay(f,map);industryDay(f,map)
  expect(e.courses).toHaveLength(1)
})
it('serves Elite formations before reserves and skips isolated forces',()=>{
  const f=fresh(),e=f.industry!,ds=f.divisions.slice(0,3)
  const id=saveDesign(e,'infantry',{...e.designs.infantry.t,priority:'Elite'},true)
  for(const d of ds){d.template='infantry';d.strength=96}
  ds[1].design=ds[2].design=id;ds[1].supply=0
  e.stock.rifles=288
  reinforce(f)
  expect(ds.map(d=>d.strength)).toEqual([96,96,100])
})
it('refits gradually and keeps template versions per save',()=>{
  const f=fresh(),e=f.industry!,t=structuredClone(e.designs.infantry.t)
  t.line[1].push('artillery')
  saveDesign(e,'infantry',t)
  expect(e.xp).toBe(75)
  const ds=f.divisions.filter(d=>d.template==='infantry')
  const width=profile(ds[0]).frontage
  reinforce(f)
  expect(ds.filter(d=>profile(d).frontage>width)).toHaveLength(1)
  expect(fresh().industry!.designs.infantry.t.line.flat()).toHaveLength(9)
})
it('runs 120 days of preparation, deploys, survives reload and resolves defeat',()=>{
  const f=fresh()
  recruit(f,'infantry',0,1)
  for(let i=0;i<preparation;i++)campaignHour(f,map)
  expect(f.campaign!.stage).toBe('Invasion')
  expect(f.armies[0].divisions).toHaveLength(23)
  const g=JSON.parse(JSON.stringify(f))
  for(let i=0;i<48;i++){campaignHour(f,map);campaignHour(g,map)}
  expect(JSON.stringify(g)).toBe(JSON.stringify(f))
  for(const d of f.divisions)if(controls(f,d))d.strength=0
  for(let i=0;i<24;i++)campaignHour(f,map)
  expect(f.campaign!.stage).toBe('Defeat')
  const hour=f.hour;campaignHour(f,map);expect(f.hour).toBe(hour)
},15000)
it('blocks the last fleet until the last Spire falls, then recovers the drive',()=>{
  const f=fresh(),c=f.campaign!,w=initWar(f,c.capital)
  c.stage='Invasion'
  for(const wave of [3,7,10]){
    c.wave=wave;f.hour=wave*interval+23;c.charge=210
    if(wave===10)w.spires.push(c.first)
    campaignHour(f,map)
  }
  expect(c.wrecks).toHaveLength(2);expect(ended(f)).toBe(false)
  w.spires=[]
  for(let i=0;i<24;i++)campaignHour(f,map)
  expect(c.stage).toBe('Victory');expect(c.brief).toContain('Interstellar drive')
})
