import {combat,defenseBonus,digBonus} from './engine';
import {inTransit} from './air';
import {NODES} from '../../src/data/map';
import {TERRAIN,FORT_DEFENSE_PER_LEVEL,MEGA_DEFENSE,MAX_DEFENSE} from '../../src/data/terrain';
import {getMods} from './society';
import {pledged,heldCity} from './resistance';
import type {GameState,Unit} from '../../src/game/types';

export function protection(s:GameState,node:string,group:Unit[]){
  const n=NODES[node],terrain=TERRAIN[n.terrain];
  const fort=s.nodes[node].fort*FORT_DEFENSE_PER_LEVEL*(pledged(s)&&heldCity(s,node)?1.5:1);
  const dig=Math.max(0,...group.filter(v=>v.faction===s.nodes[node].owner).map(digBonus));
  const doctrine=s.nodes[node].owner==='human'?getMods(s).defense:0;
  const bonus=n.kind==='mega'?MEGA_DEFENSE:0;
  return {total:Math.min(MAX_DEFENSE,defenseBonus(s,node)+dig),terrain:terrain.defense,fort,dig,doctrine,bonus};
}
const hp=(g:Unit[])=>g.reduce((a,b)=>a+Math.max(0,b.hp),0);
// Isolated engagement. Replay the actual combat rounds, freezing external events,
// economy and reinforcements. No live random draws or shared mutable records.
export function forecastBattle(s:GameState,node:string,force:Unit[]=[]){
  const ids=new Set(force.map(v=>v.id));
  const local=s.units.filter(v=>!ids.has(v.id)&&v.node===node&&!inTransit(v)&&!v.withdrawing);
  const units=force.map(v=>({...v,node:v.bombard?v.move?.path.at(-1)??v.node:node,move:undefined}));
  const sim:GameState=structuredClone({...s,units:[...local,...units],history:[],news:[],log:[],effects:[],engagements:{},
    activeBattles:s.activeBattles[node]?{[node]:s.activeBattles[node]}:{}});
  const side=(f:string)=>sim.units.filter(v=>v.faction===f&&!v.withdrawing);
  const h=hp(side('human')),e=hp(side('elven'));
  let hours=0,earth=h,enemy=e;
  while(hours<72&&earth>0&&enemy>0){
    sim.hour++;hours++;combat(sim);
    const a=hp(side('human')),b=hp(side('elven'));
    if(a===earth&&b===enemy)break;
    earth=a;enemy=b;
  }
  const margin=earth/(h||1)-enemy/(e||1);
  return {hours,human:h-earth,elven:e-enemy,outcome:margin>.65?'Decisive':margin>.15?'Favorable':margin<-.65?'Hopeless':margin<-.15?'Unfavorable':'Even'};
}
