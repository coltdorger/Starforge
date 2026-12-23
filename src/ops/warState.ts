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
  demand:Record<string,number>,rail:Record<string,number>,pockets:string[],updated:number,
  bands:import('./elven').Warband[],raising:Record<string,number>
}
export function initWar(f:Forces,capital:string):War{
  return f.war={seed:75319,capital,started:f.hour,nextId:1,ai:false,adaptation:0,
    battles:[],history:[],reports:[],losses:0,hostLosses:0,captured:0,landings:{},spires:[],
    closedPorts:[],airDrops:[],works:{...f.plans?.works},bridges:{},capture:{},occupied:[],fuel:balance.fuel,
    capacity:balance.capacity,trucks:{},stock:{},supply:{},demand:{},rail:{},pockets:[],updated:-1,bands:[],raising:{}}
}
export const enemy=(d:Division)=>d.owner==='Elven'
export const active=(d:Division)=>d.strength>0&&!d.retreat
const links=new WeakMap<Border[],Map<string,{id:string,b:Border}[]>>()
/** Land neighbours. Borders never change during play, so each list is built once per map. */
export function adjacent(map:ProvinceMap,id:string){
  let cache=links.get(map.borders)
  if(!cache)links.set(map.borders,cache=new Map())
  let list=cache.get(id)
  if(!list)cache.set(id,list=map.byId[id].neighbors.map(i=>map.borders[i])
    .filter(b=>b.type!=='sea'&&b.type!=='strait'&&b.type!=='coast')
    .map(b=>({id:b.a===id?b.b:b.a,b})))
  return list
}
const sets=new WeakMap<string[],{size:number,set:Set<string>}>()
/** Occupied ground as a set. The list only grows by push or is replaced, so length is a safe key. */
export function held(f:Forces){
  const old=sets.get(f.hostile)
  if(old?.size===f.hostile.length)return old.set
  const set=new Set(f.hostile)
  sets.set(f.hostile,{size:f.hostile.length,set})
  return set
}
export function report(f:Forces,text:string){
  f.war!.reports.unshift('H'+f.hour+' · '+text)
  f.war!.reports.length=Math.min(25,f.war!.reports.length)
}
export function random(w:{seed:number}){
  w.seed=(Math.imul(w.seed,1664525)+1013904223)>>>0
  return w.seed/4294967296
}
export function shortage(percent:number){
  return {attack:percent<50?.65:percent<75?.85:1,defense:percent<50?.65:1,
    speed:percent<75?.7:1,recovery:percent<25?0:percent<100?.5:1,
    equipment:percent>=75,reinforce:percent>=50,attrition:percent<50,drain:percent<25}
}
