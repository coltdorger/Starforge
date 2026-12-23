import raw from '../src/data/ops/provinces.json'
import {beforeAll,describe,expect,it} from 'vitest'
import {loadMap,type ProvinceMap,type ProvinceFile} from '../src/ops/map'
import {earthForces} from '../src/data/ops/earthForces'
import {begin,campaignHour,ended,startWar,upgrade} from '../src/ops/campaign'
import {assistOccupation,callRising,give,launch,launchBlock,neighbors,occupy,orderBlock,outcome,risingBlock,teams} from '../src/ops/occupation'
import {controls,type Forces} from '../src/ops/divisions'
import {enemy} from '../src/ops/warState'
import type {Cause} from '../src/data/ops/occupation'

let map:ProvinceMap
beforeAll(()=>{map=loadMap(raw as unknown as ProvinceFile)})
const lost=(cause:Cause,mode:Forces['mode']='unified',seed=5)=>{
  const f=begin(earthForces(map,mode),map,map.provinces.find(p=>p.name===(mode==='unified'?'Geneva':'Washington D.C.'))!.id,mode==='unified'?'eu_par_04':'na_ny_01',seed)
  startWar(f,map);f.campaign!.stage='Defeat';f.campaign!.fall=cause
  return f
}
const fallen=(cause:Cause='Morale',mode:Forces['mode']='unified',seed=5)=>{const f=lost(cause,mode,seed);occupy(f,map);return f}
const days=(f:Forces,n:number)=>{for(let i=0;i<n*24;i++)campaignHour(f,map)}
const mine=(f:Forces)=>Object.entries(f.occupation!.cells).filter(([,x])=>x.net>0&&!x.free).map(([s])=>s)
/** Three bordering states ready to rise. */
function primed(f:Forces){
  const o=f.occupation!,s=mine(f)[0],group=[s,...neighbors(map,s).filter(x=>!o.cells[x].free).slice(0,3)]
  o.stage='Organize'
  for(const x of group)Object.assign(o.cells[x],{net:80,ready:4,garrison:1,heat:0})
  return group
}

describe('losing Chapter 1',()=>{
  it('records the cause and a serializable outcome when the war is really lost',()=>{
    const f=lost('Morale');f.campaign!.stage='Invasion';delete f.campaign!.fall
    for(const d of f.divisions)if(!enemy(d))d.strength=0
    days(f,1)
    expect(f.campaign!.stage).toBe('Defeat');expect(f.campaign!.fall).toBe('Army')
    expect(f.campaign!.record).toMatchObject({result:'Defeat',cause:'Army',mode:'unified'})
    expect(JSON.parse(JSON.stringify(f.campaign!.record))).toEqual(f.campaign!.record)
  })
  it('opens a valid occupied Earth from every cause in both modes, and survives a reload',()=>{
    for(const mode of ['unified','president'] as const)for(const cause of ['Morale','Cities','Army'] as const){
      const f=fallen(cause,mode),o=f.occupation!
      expect(mine(f).length).toBeGreaterThanOrEqual(3)
      expect(Object.values(o.cells).filter(x=>x.free).length).toBe(cause==='Cities'?3:0)
      expect(f.war!.spires).toContain(o.drive.site)
      expect(f.hostile.every(id=>!o.cells[map.byId[id].state].free)).toBe(true)
      expect(f.divisions).toEqual([]);expect(f.armies.every(a=>controls(f,a))).toBe(true)
      const copy=upgrade(JSON.parse(JSON.stringify(f)),map)
      days(f,3);days(copy,3)
      expect(copy).toEqual(f)
    }
  })
  it('refuses to occupy a war that was not lost',()=>{
    const f=lost('Morale');f.campaign!.stage='Invasion'
    expect(()=>occupy(f,map)).toThrow('lost war')
  })
  it('keeps the first record unchanged through the second campaign',()=>{
    const f=lost('Army'),before=outcome(f,map)
    occupy(f,map);days(f,5)
    expect(f.campaign!.record).toEqual(before)
  })
})

describe('the quiet war',()=>{
  it('spends supplies and a team, then grows the network with some attention',()=>{
    const f=fallen(),o=f.occupation!,s=mine(f)[0],{net,heat}=o.cells[s],supplies=o.supplies
    give(f,map,'network',s)
    expect(o.supplies).toBe(supplies-4);expect(o.tasks).toHaveLength(1)
    expect(orderBlock(f,map,'network',s)).toMatch(/under way/)
    days(f,7)
    expect(o.tasks).toHaveLength(0);expect(o.cells[s].net).toBeGreaterThan(net+12)
    expect(heat).toBeGreaterThan(0)
  })
  it('explains why an order is closed',()=>{
    const f=fallen(),o=f.occupation!,s=mine(f)[0]
    o.cells[s].net=60
    expect(orderBlock(f,map,'raid',s)).toMatch(/three states/)
    const remote=Object.keys(o.cells).find(k=>!o.cells[k].net&&/No contact/.test(orderBlock(f,map,'network',k)))
    expect(remote).toBeTruthy()
    o.supplies=0;expect(orderBlock(f,map,'network',s)).toMatch(/supplies/)
    o.supplies=100;for(let i=0;i<teams(o);i++)o.tasks.push({id:90+i,kind:'aid',state:'x',started:0,due:1e9})
    expect(orderBlock(f,map,'network',s)).toMatch(/busy/)
  })
  it('hurts far less when a state goes to ground before the sweep',()=>{
    const run=(hide:boolean)=>{
      const f=fallen(),o=f.occupation!,s=mine(f)[0]
      Object.assign(o.cells[s],{net:80,heat:60,shops:3})
      if(hide)give(f,map,'ground',s)
      o.sweeps.push({state:s,due:f.hour+48})
      days(f,3)
      return o.cells[s]
    }
    const hidden=run(true),open=run(false)
    expect(hidden.net).toBeGreaterThan(open.net+20)
    expect(hidden.shops).toBe(3);expect(open.shops).toBe(1)
  })
  it('punishes only hiding and only raiding',()=>{
    for(const style of ['hide','raid'] as const){
      const f=fallen('Morale','unified',9)
      for(let d=0;d<700&&!ended(f);d++){days(f,1);if(!ended(f))assistOccupation(f,map,style)}
      expect(f.campaign!.stage,style).toBe('Silence')
      expect(f.occupation!.record!.result).toBe('Silence')
    }
  })
})

describe('the rising',()=>{
  it('needs bordering states, networks and hidden divisions',()=>{
    const f=fallen('Army'),o=f.occupation!,group=primed(f)
    expect(risingBlock(f,map,group)).toBe('')
    expect(risingBlock(f,map,group.slice(0,2))).toMatch(/3 states/)
    const far=Object.keys(o.cells).find(s=>!group.includes(s)&&!group.some(g=>neighbors(map,g).includes(s)))!
    Object.assign(o.cells[far],{net:80,ready:4})
    expect(risingBlock(f,map,[group[0],group[1],far])).toMatch(/border/)
    o.cells[group[0]].net=10
    expect(risingBlock(f,map,group)).toMatch(/network/)
  })
  it('turns hidden strength into divisions beside real garrisons, then runs on the war rules',()=>{
    const f=fallen('Army'),o=f.occupation!,group=primed(f),veteran=o.veterans[0].name.replace(/^\d+ · /,'')
    callRising(f,map,group);days(f,5)
    expect(o.stage).toBe('Rise');expect(f.war!.ai).toBe(true)
    const ours=f.divisions.filter(d=>!enemy(d)),hosts=f.divisions.filter(enemy)
    expect(ours.length).toBeGreaterThanOrEqual(16);expect(ours.some(d=>d.name.includes(veteran))).toBe(true)
    expect(hosts.length).toBeGreaterThan(60)
    expect(f.divisions.every((d,i)=>d.id===i)).toBe(true)
    expect(ours.every(d=>!f.hostile.includes(d.province))).toBe(true)
    expect(hosts.every(d=>f.hostile.includes(d.province))).toBe(true)
    for(const b of f.war!.bands)expect(new Set(hosts.filter(d=>d.band===b.id).map(d=>map.landmass![d.province])).size).toBeLessThanOrEqual(1)
    const copy=JSON.parse(JSON.stringify(f)) as Forces
    days(f,8);days(copy,8)
    expect(copy).toEqual(f)
    expect(f.industry!.men).toBeGreaterThan(0)
  })
  it('sends a crushed rising back underground instead of ending the war',()=>{
    const f=fallen('Army'),o=f.occupation!
    callRising(f,map,primed(f));days(f,5)
    for(const d of f.divisions)if(!enemy(d))d.strength=0
    days(f,1)
    expect(o.stage).toBe('Organize');expect(ended(f)).toBe(false)
    expect(f.divisions).toEqual([])
    days(f,2)
  })
})

describe('endings',()=>{
  const risen=()=>{const f=fallen('Army');callRising(f,map,primed(f));days(f,5);return f}
  it('escapes only with the drive and a site held for ten days',()=>{
    const f=risen(),o=f.occupation!,site=o.sites[0].id
    expect(launchBlock(f,site)).toMatch(/drive/)
    o.drive.taken=true
    expect(launchBlock(f,site)).toMatch(/Free the launch site/)
    f.hostile=f.hostile.filter(id=>map.byId[id].state!==map.byId[site].state)
    for(const d of f.divisions)if(enemy(d))d.strength=0
    launch(f,map,site);days(f,9)
    expect(ended(f)).toBe(false)
    days(f,2)
    expect(f.campaign!.stage).toBe('Escape');expect(o.record!.result).toBe('Escape')
  })
  it('liberates Earth with the drive, three mega cities and no Spires',()=>{
    const f=risen(),o=f.occupation!
    for(const d of f.divisions)if(enemy(d))d.strength=0
    f.war!.spires=[]
    f.hostile=f.hostile.filter(id=>map.byId[id].objective<50&&id!==o.drive.site)
    days(f,1)
    expect(o.drive.taken).toBe(true)
    expect(f.campaign!.stage).toBe('Liberation')
  })
  it('ends in silence when the Anchor closes',()=>{
    const f=fallen();f.occupation!.anchor=99.99;days(f,1)
    expect(f.campaign!.stage).toBe('Silence')
    const hour=f.hour;days(f,2);expect(f.hour).toBe(hour)
  })
})
