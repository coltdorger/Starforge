import opening from './opening.json'
import {commandRegions} from '../forces'
import {templates,type Design} from './formations'
import type {ProvinceMap} from '../../ops/map'
import type {Forces} from '../../ops/divisions'

const conversion:Record<string,Design>={
  infantry:'infantry',tank:'armor',mechanized:'mobile',armored_vehicle:'mobile',
  rocket_artillery:'fire',artillery:'fire',marines:'marine',airborne:'airborne',
  special_forces:'airborne',supply_truck:'guard',theater_defense:'guard',mobile_radar:'guard'
}
type Sector=[number|string,number,number[],number]
const unified:Sector[]=[
  [2,44,[0,2],0],[0,22,[4],1],[1,22,[8],1],[3,44,[9,6],2],
  [4,22,[1],2],[5,44,[3,16],3],[6,66,[5,7,14],3]
]
const president:Sector[]=[
  ['United States',76,[4,10,11,8],1],['Russia',54,[12,13,2],0],['Europe',38,[0,6],0],
  ['China',46,[5,14],3],['Pacific partners',24,[7],3],['South & Central Asia',20,[3],3],
  ['Middle East & North Africa',16,[9],2],['Americas',14,[15],1],['Sub-Saharan Africa',12,[1],2]
]
/** States whose industry, ports and airfields answer to Washington. */
const american=['ny','chi','la','sea','rock','tex','mia','alk','bas','pla','app','oz','hudson','neweng','jersey','ches','penn','erie','dakota','cascade','cal','delta','fla'].map(s=>'na_'+s)
export function earthForces(map:ProvinceMap,mode:Forces['mode']):Forces{
  const groups=[
    ['West','Europe','S. Moreau'],['Atlantic','Americas','L. Davis'],
    ['South','Africa & Middle East','N. Diallo'],['East','Asia & Pacific','Y. Park']
  ].map(([name,theater,marshal])=>({name,theater,marshal,armies:[] as number[]}))
  const state:Forces={mode,hour:0,armies:[],divisions:[],groups,hostile:[]}
  if(mode==='president')state.homeland=american.filter(id=>map.regions[id])
  // Do not deploy garrisons on isolated islands that have no port or supply route.
  const supplied=new Set(map.provinces.filter(p=>p.port||p.depot===3).map(p=>p.id))
  for(const id of supplied)for(const index of map.byId[id].neighbors){
    const edge=map.borders[index]
    if(edge.type==='land'||edge.type.startsWith('river')){
      supplied.add(edge.a);supplied.add(edge.b)
    }
  }
  const deployed:Record<string,number>={}
  for(const [key,total,generals,group] of mode==='unified'?unified:president){
    const seeds=opening[mode].filter(u=>typeof key==='string'?u.owner===key:commandRegions[key].nodes.includes(u.state))
    // Expand each opening land formation in place, then split geographically contiguous rosters.
    const units=Array.from({length:total},(_,i)=>seeds[i%seeds.length])
      .sort((a,b)=>map.regions[a.state].center[0]-map.regions[b.state].center[0])
    generals.forEach((commander,j)=>{
      const id=state.armies.length
      const owner=typeof key==='string'?key:'Earth'
      const army={id,owner,commander,group,name:'Army '+(id+1),divisions:[] as number[]}
      state.armies.push(army)
      groups[group].armies.push(id)
      for(const u of units.slice(Math.floor(j*total/generals.length),Math.floor((j+1)*total/generals.length))){
        const available=map.regions[u.state].provinces
        const reachable=available.filter(id=>supplied.has(id))
        const cells=reachable.length?reachable:available
        const index=deployed[u.state]??0
        deployed[u.state]=index+1
        const province=cells[index%cells.length]
        const template=conversion[u.type]
        if(!template)throw Error('No template for '+u.type)
        const n=state.divisions.length
        army.divisions.push(n)
        state.divisions.push({id:n,owner,army:id,template,province,name:(n+1)+' · '+templates[template].name,
          strength:100,cohesion:80+n%21,xp:1+n%3,entrench:0,pin:false,supply:100})
      }
    })
  }
  return state
}
