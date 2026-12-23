import {campaigns,funding} from '../../src/data/campaigns';
import {addLog,rand} from './core';
import {adjust} from './ledger';
import {commandOf,US,governs} from './presidency';
import {publish} from './society';
import type {GameState,Story} from '../../src/game/types';

export const ceiling=(s:GameState)=>s.doctrines.total_mobilization?80:100;
export const leakRisk=(s:GameState)=>s.doctrines.total_mobilization?.08:s.doctrines.free_press_charter?.32:.2;
export const price=(s:GameState,id:string)=>Math.ceil(campaigns[id].cost*(s.doctrines.total_mobilization?(s.doctrines.never_surrender?.55:.75):1));
export function power(s:GameState,id:string,node?:string){
  const partner=s.presidency&&node&&commandOf[node]!==US;
  return (s.press.active.find(a=>a.id===id)?.power??0)*s.press.cred/100*(partner?.35:1);
}

export function startCampaign(s:GameState,id:string){
  const p=s.press;
  if(!Object.hasOwn(campaigns,id)||id==='allies'&&!s.presidency)return 'Campaign unavailable.';
  if(p.active.length>=2||p.active.some(a=>a.id===id))return 'Two slots, one per campaign.';
  if(s.resources.credits<price(s,id))return 'Insufficient dollars.';
  s.resources.credits-=price(s,id);
  const repeat=p.fatigue[id];
  const extended=Object.entries(s.nodes).some(([k,n])=>n.owner==='human'&&governs(s,k)&&n.facilities?.includes('station'));
  p.active.push({id,end:s.hour+(extended?9:7)*24,power:repeat&&repeat.until>s.hour?repeat.power*.65:1});
  return null;
}
export function stopCampaign(s:GameState,id:string){
  const p=s.press,a=p.active.find(a=>a.id===id);
  if(!a)return;
  p.fatigue[id]={until:s.hour+72,power:a.power};
  p.active=p.active.filter(x=>x!==a);
}

export function badNews(s:GameState,text:string,loss:number,node?:string){
  if(loss>0)s.press.pending.push({text,loss,node,hour:s.hour});
}
export function report(s:GameState,hide:boolean){
  const p=s.press,story=p.pending.shift();
  if(!story)return;
  if(hide){
    adjust(s,'morale',story.loss*.75*p.cred/100,'Suppression');
    p.lastHidden=s.hour;
    p.cred=Math.max(0,p.cred-12);
    p.hidden.push(story);
    publish(s,'extra','COUNCIL REPORTS REGROUPING','Officials describe a planned redeployment and decline to release casualty figures.',[]);
  }else if(story.node)s.week.lost.push(story.node);
  else s.week.stories.push({title:'Defeat',text:story.text});
}
export function leak(s:GameState,story:Story){
  story.leaked=s.hour;
  s.press.cred=Math.max(0,s.press.cred-15);
  adjust(s,'morale',-story.loss*1.5,'Leaked story');
  publish(s,'extra','THE REPORT THEY BURIED',story.text,[]);
}
export function ministryTick(s:GameState){
  const p=s.press,r=s.resources;
  while(p.pending.length&&p.pending[0].hour<s.hour)report(s,false);
  p.cred=Math.min(ceiling(s),p.cred);
  if(s.hour%24===0){
    for(const story of p.hidden)if(story.leaked===undefined&&rand(s)<leakRisk(s))leak(s,story);
    if(s.hour-p.lastHidden>=24)p.cred=Math.min(ceiling(s),p.cred+(s.doctrines.free_press_charter?2:1));
    const [,cost,bonus]=funding[p.funding];
    if(r.credits>=cost){
      r.credits-=cost;
      adjust(s,'morale',bonus*p.cred/100,'Ministry funding');
    }else p.funding=0;
  }
  for(const a of [...p.active]){
    const {id,end}=a,k=power(s,id)/24;
    if(id==='recruit')r.manpower+=12*k;
    if(id==='bonds')r.credits+=70*k*s.morale/100;
    if(id==='recruit'||id==='unity')adjust(s,'morale',.2*k,campaigns[id].name);
    if(id==='unity')adjust(s,'unity',.7*k*(s.presidency?.35:1),campaigns[id].name);
    if(id==='allies'&&s.presidency){
      const sup=s.presidency.support;
      for(const b of Object.keys(sup))if(b!==US)sup[b]=Math.min(100,sup[b]+1.5*k);
    }
    if(s.hour>=end)stopCampaign(s,id);
    else if((end-s.hour)%24===0){
      if(r.credits>=price(s,id))r.credits-=price(s,id);
      else {stopCampaign(s,id);addLog(s,campaigns[id].name+' stopped for lack of funds.','bad')}
    }
  }
}
