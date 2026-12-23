import raw from '../src/data/ops/provinces.json'
import {beforeAll,describe,expect,it} from 'vitest'
import {loadMap,type ProvinceMap,type ProvinceFile} from '../src/ops/map'
import {earthForces} from '../src/data/ops/earthForces'
import {begin,campaignHour,startWar,upgrade} from '../src/ops/campaign'
import {agendaBlock,chooseDoctrine,enact,buyStep,decide,nationDay,projectDays,startAgenda,startResearch} from '../src/ops/nation'
import {agendaById,agendas,agendasFor} from '../src/data/ops/agendas'
import {projectById,projects} from '../src/data/ops/research'
import {crises,decisions} from '../src/data/ops/policy'
import {modNames,mod,morale} from '../src/ops/nationState'
import {voyage,airSeaDay,assignWing,regionOf,strike,strikeCheck} from '../src/ops/airsea'
import {assaultLanding,controls,order,type Forces} from '../src/ops/divisions'
import {known,scout} from '../src/ops/intel'
import {odds} from '../src/ops/staff'
import {uprising,warHour} from '../src/ops/war'

type Mode=Forces['mode']
let map:ProvinceMap
beforeAll(()=>{map=loadMap(raw as unknown as ProvinceFile)})
const capital=(mode:Mode)=>map.provinces.find(p=>p.name===(mode==='unified'?'Geneva':'Washington D.C.'))!.id
const fresh=(mode:Mode='unified',seed=7)=>begin(earthForces(map,mode),map,capital(mode),mode==='unified'?'eu_par_04':'na_ny_01',seed)
const days=(f:Forces,n:number)=>{for(let i=0;i<n*24;i++)campaignHour(f,map)}

describe('strategy data',()=>{
  it('has unique ids, real parents and known effects',()=>{
    expect(new Set(agendas.map(x=>x.id)).size).toBe(agendas.length)
    expect(new Set(projects.map(x=>x.id)).size).toBe(projects.length)
    for(const x of agendas)for(const k of [...x.all,...x.any,...x.not])expect(agendaById[k],x.id+' → '+k).toBeTruthy()
    for(const p of projects)if(p.after)expect(projectById[p.after],p.id).toBeTruthy()
    for(const d of decisions)if(d.need)expect(projectById[d.need],d.id).toBeTruthy()
    for(const x of [...agendas,...projects])for(const k of Object.keys(x.mods))expect(modNames,x.id).toHaveProperty(k)
  })
  it('lets every agenda be reached by some path in its own mode',()=>{
    for(const mode of ['unified','president'] as Mode[]){
      const list=agendasFor(mode),open=new Set<string>()
      for(let grew=true;grew;){
        grew=false
        for(const x of list)if(!open.has(x.id)&&x.all.every(k=>open.has(k))&&(!x.any.length||x.any.some(k=>open.has(k)))){open.add(x.id);grew=true}
      }
      expect(list.filter(x=>!open.has(x.id)).map(x=>x.id)).toEqual([])
      // An agenda must not require something that its own ancestry closes.
      for(const x of list){
        const need=new Set<string>(),walk=(k:string)=>{for(const q of agendaById[k].all)if(!need.has(q)){need.add(q);walk(q)}}
        walk(x.id)
        for(const k of [...need,x.id])for(const r of agendaById[k].not)expect(need.has(r),x.id+' needs both '+k+' and '+r).toBe(false)
      }
    }
  })
})
describe('national government',()=>{
  it('finishes an agenda, applies it and closes its rival',()=>{
    const f=fresh(),first=agendasFor('unified').find(x=>!x.all.length&&!x.any.length&&x.branch==='Command')!
    const base={...f.nation!.mods}
    startAgenda(f,first.id)
    expect(()=>startAgenda(f,first.id)).toThrow()
    days(f,first.days)
    expect(f.nation!.agendas).toContain(first.id)
    for(const [k,v] of Object.entries(first.mods))expect(mod(f,k as never)-(base[k as never]??0)).toBeCloseTo(v!)
    const rival=agendasFor('unified').find(x=>x.not.length&&!agendaBlock(f,x.id))!
    startAgenda(f,rival.id);days(f,rival.days)
    expect(agendaBlock(f,rival.not[0])).toMatch(/^Closed by/)
  })
  it('charges extra time for research ahead of its intended date',()=>{
    const f=fresh(),p=projects.find(x=>x.tier===2)!,early=projectDays(f,p)
    f.hour=1000*24
    expect(early).toBeGreaterThan(projectDays(f,p))
    f.hour=0
    const start=projects.filter(x=>x.tier===0).slice(0,4)
    for(const x of start.slice(0,3))startResearch(f,x.id)
    expect(()=>startResearch(f,start[3].id)).toThrow('Every research slot is busy')
    days(f,60)
    expect(f.nation!.research).toEqual(expect.arrayContaining(start.slice(0,3).map(x=>x.id)))
  })
  it('gates doctrine steps by experience and mastery',()=>{
    const f=fresh()
    expect(()=>buyStep(f,'land',0)).toThrow()
    chooseDoctrine(f,'land','depth');f.industry!.xp=1000
    buyStep(f,'land',0)
    expect(()=>buyStep(f,'land',0)).toThrow('mastery')
  })
  it('spends mandate on laws and decisions and enforces their cooldowns',()=>{
    const f=fresh();f.nation!.mandate=400
    enact(f,'economy',1)
    expect(f.nation!.mandate).toBeLessThan(400)
    expect(()=>enact(f,'economy',0)).toThrow('30 days')
    const before=f.campaign!.morale
    decide(f,'address')
    expect(f.campaign!.morale).toBeGreaterThan(before)
    expect(()=>decide(f,'address')).toThrow('days until')
  })
  it('records every morale change in the ledger',()=>{
    const f=fresh();morale(f,-3,'Test shock')
    expect(f.nation!.ledger[0].text).toBe('Test shock')
    expect(f.campaign!.morale).toBeLessThan(65)
  })
  it('punishes an unanswered crisis',()=>{
    const f=fresh();startWar(f,map);f.hour=24
    f.nation!.crisis={id:crises[0].id,due:f.hour}
    const before=f.campaign!.morale
    nationDay(f,map)
    expect(f.nation!.crisis).toBeUndefined()
    expect(f.campaign!.morale).toBeLessThan(before)
  })
})
describe('saves',()=>{
  it('brings a previous save forward without losing its forces',()=>{
    const f=fresh();days(f,3)
    const old=JSON.parse(JSON.stringify(f)) as Forces
    delete old.nation;delete old.air;delete old.intel;old.campaign!.version=5;delete old.campaign!.quota
    const next=upgrade(old,map)
    expect(next.campaign!.version).toBe(6)
    expect(next.divisions).toEqual(f.divisions)
    expect(next.nation).toBeTruthy();expect(next.air!.wings.length).toBeGreaterThan(0)
    days(next,2)
  })
  it('replays identically from a save in the middle of a war',()=>{
    const f=fresh('president',11);f.nation!.assist=true;f.nation!.autonomy='Full'
    startWar(f,map);days(f,12)
    const g=JSON.parse(JSON.stringify(f)) as Forces
    days(f,12);days(g,12)
    expect(JSON.stringify(g)).toBe(JSON.stringify(f))
  },40000)
})
describe('air, sea and strategic weapons',()=>{
  it('wins the air over a region that has fighters and leaves the rest alone',()=>{
    const f=fresh();const site=startWar(f,map)!,r=regionOf(map,site)
    for(const w of f.air!.wings)w.mission='Reserve'
    airSeaDay(f,map);const before=f.air!.sup[r]??0
    for(const w of f.air!.wings.filter(w=>w.kind==='fighter')){w.base=map.provinces.find(p=>p.airfield&&regionOf(map,p.id)===r)?.id??w.base;assignWing(f,map,w.id,r,'Superiority')}
    airSeaDay(f,map)
    expect(f.air!.sup[r]).toBeGreaterThan(before)
  })
  it('needs research and authorization for a nuclear strike, which hurts hosts and never costs support',()=>{
    const f=fresh();const site=startWar(f,map)!
    f.industry!.stock.missiles=500
    expect(strikeCheck(f,map,'nuclear',site)).toBeTruthy()
    f.nation!.research.push('nuclear_release')
    expect(strikeCheck(f,map,'nuclear',site)).toBeTruthy()
    f.nation!.authorized=true
    expect(strikeCheck(f,map,'nuclear',site)).toBeFalsy()
    const hosts=f.divisions.filter(d=>d.owner==='Elven'&&d.province===site),strength=hosts.reduce((n,d)=>n+d.strength,0),support=f.campaign!.morale
    strike(f,map,'nuclear',site)
    expect(hosts.reduce((n,d)=>n+d.strength,0)).toBeLessThan(strength)
    expect(f.campaign!.morale).toBeGreaterThanOrEqual(support)
    expect(strikeCheck(f,map,'nuclear',site)).toBeTruthy()
  })
  it('carries a division across an ocean',()=>{
    const f=fresh();startWar(f,map)
    const d=f.divisions.find(d=>controls(f,d)&&d.province.startsWith('na_'))!,goal=map.provinces.find(p=>p.name==='London')!.id
    order(f,map,[d.id],goal)
    expect(d.move).toBeTruthy()
    for(let i=0;i<60*24&&d.move;i++)warHour(f,map)
    expect(d.province).toBe(goal)
  })
  it('takes a beach from the sea and keeps the force ashore',()=>{
    const f=fresh();startWar(f,map)
    f.divisions=f.divisions.filter(d=>d.owner!=='Elven');f.war!.spires=[];f.war!.ai=false;f.hostile=['eu_bri_03']
    const port=map.provinces.find(p=>p.port&&p.coastal&&p.id.startsWith('eu_')&&voyage(f,map,p.id,'eu_bri_03'))!.id
    const force=f.divisions.filter(d=>controls(f,d)).slice(0,3)
    for(const d of force){d.province=port;delete d.move}
    expect(assaultLanding(f,map,force.map(d=>d.id),'eu_bri_03','sea')).toBeNull()
    expect(force.every(d=>d.move?.sea)).toBe(true)
    for(let i=0;i<240&&f.hostile.length;i++)warHour(f,map)
    expect(f.hostile).toEqual([])
    expect(force.every(d=>d.province==='eu_bri_03'&&d.strength>0)).toBe(true)
  })
  it('lets abandoned ground free itself but not ground an Elven host still holds',()=>{
    const f=fresh();const site=startWar(f,map)!
    f.hostile.push('as_tok_01')
    uprising(f,map)
    expect(f.hostile).not.toContain('as_tok_01')
    expect(f.hostile).toContain(site)
  })
  it('refuses an amphibious landing from inland',()=>{
    const f=fresh();const site=startWar(f,map)!
    const d=f.divisions.find(d=>controls(f,d)&&!map.byId[d.province].coastal)!
    expect(assaultLanding(f,map,[d.id],site,'sea')).toBeTruthy()
  })
})
describe('command and knowledge',()=>{
  it('moves allied armies without giving their divisions to the President',()=>{
    const f=fresh('president');startWar(f,map)
    const allied=f.divisions.filter(d=>d.owner!=='Elven'&&!controls(f,d)),at=allied.map(d=>d.province)
    days(f,80)
    expect(allied.filter((d,i)=>d.province!==at[i]||!d.strength).length).toBeGreaterThan(20)
    expect(allied.some(d=>controls(f,d))).toBe(false)
  },30000)
  it('hides hosts beyond every observer',()=>{
    const f=fresh();const site=startWar(f,map)!
    const host=f.divisions.find(d=>d.owner==='Elven'&&d.province===site)!
    for(const w of f.air!.wings)w.mission='Reserve'
    f.air!.recon=[]
    f.divisions=f.divisions.filter(d=>d.owner==='Elven');f.intel=undefined
    f.nation!.mods={}
    scout(f,map)
    expect(known(f,host.id)).toBe(false)
  })
  it('estimates odds without touching the war or its dice',()=>{
    const f=fresh();startWar(f,map);f.nation!.autonomy='Full'
    for(let i=0;i<40*24&&!f.war!.battles.length;i++)campaignHour(f,map)
    const before=JSON.stringify(f),r=odds(f,map,f.war!.battles[0].id)!
    expect(r.attack+r.defense+r.open).toBeCloseTo(1)
    expect(JSON.stringify(f)).toBe(before)
  },30000)
})
