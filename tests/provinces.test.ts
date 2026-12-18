import {describe,it,expect} from 'vitest'
import {NODE_LIST} from '../src/data/map'
import input from '../src/data/ops/provinces.json'
import {distance,hours,loadMap,route,type ProvinceFile} from '../src/ops/map'

const file=input as unknown as ProvinceFile
const m=loadMap(file)
const {regions,provinces,byId,borders}=m
describe('Earth provinces',()=>{
  it('partitions the atlas and air regions without losing existing ids',()=>{
    expect(Object.keys(regions).sort()).toEqual(NODE_LIST.map(n=>n.id).sort())
    expect(m.air.flat().sort()).toEqual(Object.keys(regions).sort())
    expect(provinces.length).toBe(2750)
    expect(provinces.filter(p=>p.terrain==='sea')).toHaveLength(350)
    expect(new Set(provinces.map(p=>p.id)).size).toBe(2750)
    for(const s of Object.values(regions)){
      expect(s.provinces.length).toBeGreaterThan(0)
      expect(new Set(s.provinces.map(id=>byId[id].name)).size).toEqual(s.provinces.length)
      if(s.kind!=='sea')expect(s.provinces.some(id=>byId[id].objective>0)).toBe(true)
    }
    expect(provinces.filter(p=>p.pass)).toHaveLength(9)
    expect(provinces.every(p=>!p.pass||p.terrain==='mountains')).toBe(true)
    expect(provinces.filter(p=>p.port&&!p.coastal)).toHaveLength(0)
    expect(provinces.filter(p=>p.depot===3).map(p=>p.name).sort()).toEqual(['Geneva','Washington D.C.'])
  })
  it('has one mutual border per pair and reaches every cell including coasts',()=>{
    const reach=new Set([provinces[0].id])
    for(const id of reach){
      for(const i of byId[id].neighbors){
        const b=borders[i]
        if(b.a!==id&&b.b!==id)throw Error('Wrong border '+id)
        reach.add(b.a);reach.add(b.b)
      }
    }
    expect(reach.size).toBe(provinces.length)
    expect(borders.every(b=>byId[b.a].neighbors.includes(b.id)&&byId[b.b].neighbors.includes(b.id))).toBe(true)
    expect(()=>loadMap({...file,borders:[...file.borders,file.borders[0]]})).toThrow(/border/)
    expect(()=>loadMap({...file,provinces:[...file.provinces,file.provinces[0]]})).toThrow(/province/)
  })
  it('has two approach rivers per megacity within two land steps',()=>{
    const cities=Object.values(regions).filter(s=>s.kind==='mega')
    expect(cities).toHaveLength(6)
    for(const city of cities){
      expect(city.provinces.length).toBeGreaterThanOrEqual(18)
      const core=city.provinces.find(id=>byId[id].objective===50)!
      const reach=new Set([core]),rivers=new Set<string>()
      for(let d=0;d<2;d++)for(const id of [...reach]){
        for(const i of byId[id].neighbors){
          const b=borders[i]
          if(b.type==='coast'||b.type==='strait')continue
          for(const r of b.rivers)rivers.add(r)
          reach.add(b.a);reach.add(b.b)
        }
      }
      expect(rivers.size,city.name).toBeGreaterThanOrEqual(2)
    }
  })
  it('handles the date line, coastal barriers, controlled straits and canals',()=>{
    expect(distance([179,0],[-179,0])).toBeCloseTo(222.39,1)
    const {a,b}=borders.find(b=>b.type==='coast')!
    expect(route(m,a,b,{speed:10})).toBeNull()
    const seas=new Set([provinces.find(p=>p.terrain==='sea')!.id])
    for(const id of seas)for(const i of byId[id].neighbors){
      const edge=borders[i]
      if(edge.type==='sea'){seas.add(edge.a);seas.add(edge.b)}
    }
    expect(seas.size).toBe(350)
    expect(m.passages).toHaveLength(8)
    for(const passage of m.passages){
      if(['Suez','Panama'].includes(passage.name))continue
      const [left,right]=passage.banks
      const edge=borders.find(e=>[e.a,e.b].includes(left)&&[e.a,e.b].includes(right))
      expect(edge?.type,passage.name).toBe('strait')
      expect(edge?.sea).toBe(passage.sea)
    }
    const channel=m.passages.find(x=>x.name==='Channel')!
    const [u,v]=channel.banks
    expect(route(m,u,v,{speed:8})).toBeNull()
    expect(route(m,u,v,{speed:8,controls:id=>id===channel.sea})?.path).toEqual([u,v])
    for(const e of borders.filter(b=>b.canal)){
      expect(hours(byId[e.a],byId[e.b],e,{speed:20})).toBe(Infinity)
      expect(route(m,e.a,e.b,{speed:20,canalOpen:()=>true})?.path).toEqual([e.a,e.b])
    }
  })
})

it('routes around a river or mountains and uses a bridge or engineers once',()=>{
  const graph=loadMap({version:1,states:[{id:'z',name:'Z',kind:'region',center:[0,0]}],passages:[],air:[['z']],
    provinces:['a','b','c'].map((id,i)=>[id,'z',id,'plains',i===2?2:i,i===1?1:0,1,0,0,0]),
    borders:[[0,2,'river_major',50,0,0,'none',['River']],[0,1,'land',10,0,0],[1,2,'land',10,0,0]]})
  const opt={speed:8}
  expect(route(graph,'a','c',opt)?.path).toEqual(['a','b','c'])
  expect(route(graph,'a','c',{...opt,engineers:true})?.path).toEqual(['a','c'])
  graph.byId.b.terrain='mountains'
  expect(route(graph,'a','c',opt)?.path).toEqual(['a','c'])
  expect(route(graph,'a','c',{...opt,attacking:true,armor:true})?.path).toEqual(['a','b','c'])
  const both=route(graph,'a','c',{...opt,crossing:()=> 'bridge',engineers:true})!
  expect(both.hours).toBeCloseTo(distance([0,0],[2,0])/8+9)
})
