import {floor} from './resistance';
import type {GameState} from '../../src/game/types';
import {clamp} from './core';

export type Meter='morale'|'unity';
export function adjust(s:GameState,key:Meter,delta:number,reason:string){
  const before=s[key];
  s[key]=clamp(before+delta,key==='morale'?floor(s):0,100);
  const actual=s[key]-before;
  if(actual)s.ledger.push({hour:s.hour,key,reason,actual});
  return actual;
}
export function changes(s:GameState,key:Meter,hours:number){
  const sums:Record<string,number>={};
  for(const e of s.ledger)if(e.key===key&&e.hour>s.hour-hours)sums[e.reason]=(sums[e.reason]??0)+e.actual;
  return sums;
}
