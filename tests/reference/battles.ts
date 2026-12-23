import {NODES} from '../../src/data/map';
import {addLog} from './core';
import {changes} from './ledger';
import {changeMorale,publish} from './society';
import {badNews,power} from './ministry';
import type {GameState,Unit} from '../../src/game/types';

export function casualtyAward(size:number){
  return size<2?0:Math.min(5,size*.55);
}

export function rewardVictory(s:GameState,node:string,points:number){
  const amount=points*(1+.4*power(s,'news',node));
  const left=10-(changes(s,'morale',24).Victory??0);
  changeMorale(s,Math.max(0,Math.min(left,amount)),'Victory');
  return amount;
}

export function finishBattles(s:GameState,groups:Map<string,{human:Unit[];elven:Unit[]}>){
  for(const b of Object.values(s.activeBattles)){
    const g=groups.get(b.node),win=g?.human.some(u=>u.hp>0),lost=g?.elven.some(u=>u.hp>0);
    if(win&&lost)continue;
    delete s.activeBattles[b.node];
    const winner=win?'human':lost?'elven':'draw';
    s.history.push({...b,end:s.hour,winner});
    const n=NODES[b.node],size=b.human+b.elven;
    const text=(win?'Victory':lost?'Defeat':'Draw')+' at '+n.name+' · '+(s.hour-b.start+1)+'h · Earth lost '+b.human+', Elven lost '+b.elven+'.';
    addLog(s,text,win?'good':lost?'bad':'info');
    if(lost){s.streak=0;s.defeatUntil=s.hour+120}
    if(size<2||!win&&!lost)continue;
    const base=casualtyAward(size)+(n.kind==='mega'?2:0);
    if(win){
      const bonus=Math.min(2,s.streak++*.5)+(b.landing?2:0)+(b.spire?2:0)+(b.odds?1:0);
      const amount=rewardVictory(s,b.node,base+bonus);
      s.week.stories.push({title:'Victory',text});
      if(amount>=5)publish(s,'extra','VICTORY AT '+n.name.toUpperCase(),text,[]);
    }else{
      const hit=changeMorale(s,-base*.55,'Defeat');
      badNews(s,text,-hit);
    }
  }
  s.battles=Object.keys(s.activeBattles);
}
