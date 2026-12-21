import type {Division,Forces} from './divisions'
import type {ProvinceMap,Border} from './map'
import {balance} from '../data/ops/combat'

export type Posture='Normal'|'Hold'|'Delay'|'Probe'
export type Wing={line:number[],reserve:number[],tactic:string,posture:Posture,commit:boolean}
export type Battle={
  id:number,province:string,elvenAttack:boolean,attack:Wing,defense:Wing,
  hours:number,room:number,log:string[],outcome?:'Attack'|'Defense',disrupted:number[]
}
export type War={
  seed:number,capital:string,started:number,nextId:number,ai:boolean,adaptation:number,
  battles:Battle[],history:Battle[],reports:string[],losses:number,hostLosses:number,captured:number,
  landings:Record<string,number>,spires:string[],closedPorts:string[],airDrops:string[],
  works:Record<string,number>,bridges:Record<number,Border['crossing']>,
  capture:Record<string,number>,occupied:string[],fuel:number,capacity:number,
  trucks:Record<string,number>,stock:Record<string,number>,supply:Record<string,number>,
  demand:Record<string,number>,rail:Record<string,number>,pockets:string[],updated:number
}
export function initWar(f:Forces,capital:string):War{
  return f.war={seed:75319,capital,started:f.hour,nextId:1,ai:false,adaptation:0,
    battles:[],history:[],reports:[],losses:0,hostLosses:0,captured:0,landings:{},spires:[],
    closedPorts:[],airDrops:[],works:{...f.plans?.works},bridges:{},capture:{},occupied:[],fuel:balance.fuel,
    capacity:balance.capacity,trucks:{},stock:{},supply:{},demand:{},rail:{},pockets:[],updated:-1}
}
export const enemy=(d:Division)=>d.owner==='Elven'
export const active=(d:Division)=>d.strength>0&&!d.retreat
export function adjacent(map:ProvinceMap,id:string){
  return map.byId[id].neighbors.map(i=>map.borders[i])
    .filter(b=>b.type!=='sea'&&b.type!=='strait'&&b.type!=='coast')
    .map(b=>({id:b.a===id?b.b:b.a,b}))
}
export function report(f:Forces,text:string){
  f.war!.reports.unshift('H'+f.hour+' · '+text)
  f.war!.reports.length=Math.min(25,f.war!.reports.length)
}
export function random(w:War){
  w.seed=(Math.imul(w.seed,1664525)+1013904223)>>>0
  return w.seed/4294967296
}
export function shortage(percent:number){
  return {attack:percent<50?.65:percent<75?.85:1,defense:percent<50?.65:1,
    speed:percent<75?.7:1,recovery:percent<25?0:percent<100?.5:1,
    equipment:percent>=75,reinforce:percent>=50,attrition:percent<50,drain:percent<25}
}
