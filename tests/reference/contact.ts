import {adjust} from './ledger';
import { addLog } from './core';
import type { GameState } from '../../src/game/types';
import { publish } from './society';

export const releases={
  open:{title:'Publish the images',body:'We have seen unusual lights beyond the outer planets. We are releasing the raw images for independent review.',impact:'+12 influence · −4 morale',influence:12,morale:-4,unity:0},
  joint:{title:'Invite international observers',body:'We have asked foreign observatories to join us. Our next statement will include their independent findings.',impact:'+6 unity · +5 support worldwide',influence:0,morale:0,unity:6},
  cautious:{title:'Request a second reading',body:'There is no confirmed threat. Our science team will brief the public as soon as a second survey is complete.',impact:'+6 morale · −5 influence',influence:-5,morale:6,unity:0},
};
export type Release=keyof typeof releases;
export const milestones=[
  {day:0,title:'Suspected sightings',text:'Observatories report moving lights. A second reading is needed.'},
  {day:15,title:'Independent sightings',text:'Three observatories agree on the trajectory. Shared imagery gives every delegation five more points of support.'},
  {day:30,title:'Fleet confirmed',text:'Spectral imaging identifies artificial hulls. The Elven fleet is bound for Earth. Satellite data adds 20 research per day.'},
  {day:60,title:'Orbital tracking',text:'The new satellite network resolves individual ships. Orbital Tracking is available and the first wave is estimated at 150–200 formations.'},
  {day:90,title:'Descent telemetry',text:'Closer scans extend landing warnings by 24 hours. Intel now shows a live estimate of the first wave.'},
  {day:110,title:'Final approach',text:'The last satellite pass identifies likely landing zones. Check Operations for contacts and redeploy before arrival.'},
] as const;
export function contactStage(s:GameState){
  return milestones.filter(m=>s.hour>=24*m.day).at(-1)!;
}
export const responses:Record<string,[string,string,string]>={
  Russia:['Requests raw images','Runs an independent survey','Releases orbital observations'],
  China:['Commissions a second reading','Convenes science ministers','Funds emergency logistics'],
  Europe:['Hosts a public inquiry','Confirms the images','Opens joint relief centers'],
  'Pacific partners':['Tracks ocean sightings','Shares satellite time','Opens evacuation corridors'],
  'South & Central Asia':['Checks mountain observatories','Confirms the trajectory','Distributes relief supplies'],
  'Middle East & North Africa':['Studies the signals','Convenes an emergency council','Adds emergency power reserves'],
  Americas:['Invites civilian astronomers','Publishes a shared forecast','Coordinates food reserves'],
  'Sub-Saharan Africa':['Reviews telescope records','Confirms the observations','Organizes regional clinics'],
};
export function worldResponse(name:string,hour:number){
  return responses[name]?.[hour<720?0:hour<2160?1:2]??'Coordinating the coalition';
}

function rally(s:GameState,gain:number){
  const p=s.presidency!;
  for(const name in p.support)if(p.support[name]<100)p.support[name]=Math.min(99,p.support[name]+gain);
}
export function issueRelease(s:GameState,key:Release){
  const p=s.presidency;
  if(!p||p.release||!Object.hasOwn(releases,key)||s.phase!=='prep')return;
  const r=releases[key];
  p.release=key;
  p.influence+=r.influence;adjust(s,'morale',r.morale,'First contact');adjust(s,'unity',r.unity,'First contact');
  if(key==='joint')rally(s,5);
  publish(s,'extra','THE PRESIDENT SPEAKS','White House press office · Initial statement',[
    {title:r.title,text:r.body},
    ...Object.keys(responses).map(title=>({title,text:worldResponse(title,0)})),
  ]);
  addLog(s,'Press release issued · '+r.title,'info');
}
export function contactTick(s:GameState){
  const p=s.presidency;
  if(!p||s.phase!=='prep')return;
  if(!p.release)issueRelease(s,'joint');
  const step=milestones.find(m=>m.day*24===s.hour);
  if(!step)return;
  if(step.day===15)rally(s,5);
  if(step.day===60)s.techs.orbital_tracking=true;
  const stories:{title:string;text:string}[]=[{title:'Satellite desk',text:step.text}];
  if(step.day===30||step.day===90){
    for(const title in responses){
      const allied=p.support[title]===100;
      if(!allied)p.support[title]=Math.min(99,p.support[title]+(step.day===30?8:4));
      else if(step.day===90){
        const resource=title==='Middle East & North Africa'?'energy':title==='South & Central Asia'?'manpower':'materials';
        s.resources[resource]+=75;
      }
      stories.push({title,text:worldResponse(title,s.hour)+(allied?' · Coalition member':' · Support '+p.support[title]+'%')});
    }
  }
  publish(s,'extra',step.title.toUpperCase(),step.text,stories);
  addLog(s,step.title+' · '+step.text,'good');
}
