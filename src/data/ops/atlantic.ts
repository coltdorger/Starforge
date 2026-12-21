import {templates} from './formations'
import {earthForces} from './earthForces'
import {book,chain,command,drawLine} from '../../ops/plans'
import {initWar} from '../../ops/warState'
import {updateSupply} from '../../ops/supply'
import type {ProvinceMap} from '../../ops/map'

// Standalone rehearsal. The two western armies start in France instead of overseas.
export function atlantic(map:ProvinceMap){
  const f=earthForces(map,'unified')
  const coast=['eu_bri_02','eu_bri_01','eu_bri_04','eu_ibe_02']
  const loire=['eu_par_05','eu_par_06'],seine=['eu_par_02','eu_par_03','eu_par_01']
  const hints=(name:string)=>map.borders.filter(b=>b.rivers.includes(name)).map(b=>b.id)
  book(f).atlantic=240
  for(const a of [0,1])for(const [j,id] of f.armies[a].divisions.entries()){
    const d=f.divisions[id]
    d.province=a?loire[j%2]:coast[j%4]
    d.template=a?(['armor','mobile','infantry'] as const)[j%3]:j%5?'infantry':'fire'
    d.name=(id+1)+' · '+templates[d.template].name
  }
  const first=drawLine(f,map,0,'Front',coast)
  first.name='Brest – Bordeaux';first.posture='Delay'
  const second=drawLine(f,map,0,'Line',loire,{hints:hints('Loire')})
  const final=drawLine(f,map,0,'Line',seine,{hints:hints('Seine')})
  first.triggers=[{kind:'Broken',value:2},{kind:'Cohesion',value:40},{kind:'Days',value:10.25}]
  second.triggers=[{kind:'Broken',value:1},{kind:'Cohesion',value:40}]
  chain(f,0,[first.id,second.id,final.id])
  const reserve=command(f,1)
  reserve.primary='Reserve';reserve.rally=loire[0]
  const w=initWar(f,'eu_alp_02')
  w.trucks.eu_par_01=3;w.trucks.eu_par_06=3
  w.stock.eu_par_06=480
  updateSupply(f,map)
  return f
}
