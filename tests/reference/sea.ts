import water from '../../src/data/water.json';
import {NODES,distanceBetween} from '../../src/data/map';
import {UNITS} from '../../src/data/units';
import type {GameState,Unit,Point} from '../../src/game/types';

const zones:Record<string,number[][][][]>=water;
export const ENGAGE=420,SHORE=550;
export function inside(id:string,{lon:x,lat:y}:Point){
  return !!zones[id]?.some(poly=>{
    let hit=false;
    for(const ring of poly)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[i],[c,d]=ring[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
    }
    return hit;
  });
}
export const delta=(a:number,b:number)=>(b-a+540)%360-180;
export function interpolate(a:Point,b:Point,t:number){
  return {lon:(a.lon+t*delta(a.lon,b.lon)+540)%360-180,lat:a.lat+(b.lat-a.lat)*t};
}
export function surfaceLeg(u:Unit,at=u.node,next=u.move?.path[0],first=true,last=u.move?.path.length===1){
  const a=first&&u.position||NODES[at],b=last&&u.move?.aim||NODES[next!];
  return {a,b};
}
export function point(u:Unit):Point{
  if(u.mission?.order==='station')return u.mission.aim??NODES[u.node];
  if(!u.move?.path.length||u.mission)return u.position??NODES[u.node];
  const {a,b}=surfaceLeg(u);
  return interpolate(a,b,Math.min(1,u.move.progress/(distanceBetween(a,b)||1)));
}
export function contact(a:Unit,b:Unit){
  if(a.node!==b.node||NODES[a.node].kind!=='sea')return true;
  const range=a.type==='submarine'||b.type==='submarine'?ENGAGE*.6:ENGAGE;
  return distanceBetween(point(a),point(b))<=range;
}
export function coastReach(u:Unit,id:string){
  if(NODES[u.node].kind!=='sea'||UNITS[u.type].domain!=='sea')return true;
  return NODES[id].kind!=='sea'&&NODES[u.node].neighbors.includes(id)&&distanceBetween(point(u),NODES[id])<=SHORE;
}
export function sail(u:Unit,goal:Point,speed=UNITS[u.type].speed){
  const here=point(u);
  u.position={lon:here.lon,lat:here.lat};
  u.move={path:[u.node],aim:{lon:goal.lon,lat:goal.lat},progress:0,speed,rough:false};
}
function valid(id:string,a:Point,b:Point){
  for(let i=20;i>0;i--){
    const p=interpolate(a,b,i/20);
    if(inside(id,p))return p;
  }
  return a;
}
export function stations(s:GameState){
  for(const u of s.units){
    const job=u.station;
    if(!job||NODES[u.node].kind!=='sea'||u.move&&(!u.move.aim||s.hour%6))continue;
    const a=point(u),zone=NODES[u.node];
    const candidates=s.units.filter(v=>v.node===u.node&&v.faction!==u.faction&&!v.mission);
    const foe=candidates.sort((v,w)=>distanceBetween(a,point(v))-distanceBetween(a,point(w)))[0];
    const anchor=s.units.find(v=>v.id===job.target&&v.node===u.node);
    let goal:Point|undefined;
    if(job.kind==='patrol'){
      if(u.move)continue;
      const angle=(job.step??0)*Math.PI/2;
      job.step=((job.step??0)+1)%4;
      goal={lon:zone.lon+2*Math.cos(angle),lat:zone.lat+2*Math.sin(angle)};
    }else if(job.kind==='guard'||job.kind==='blockade'){
      if(job.coast)goal=NODES[job.coast];
    }else if(job.kind==='escort'||job.kind==='screen'){
      if(anchor)goal=job.kind==='screen'&&foe?interpolate(point(anchor),point(foe),.5):point(anchor);
    }else if(foe){
      const b=point(foe),km=distanceBetween(a,b)||1;
      if(job.kind==='avoid'&&km>ENGAGE*1.4)continue;
      goal=job.kind==='close'?b:interpolate(b,a,(job.kind==='avoid'?ENGAGE*1.5:ENGAGE*1.1)/km);
    }
    if(!goal)continue;
    const target=valid(u.node,a,goal);
    if(distanceBetween(a,target)>1)sail(u,target);
  }
}
export function blockaded(s:GameState,id:string){
  return s.units.some(u=>u.station?.kind==='blockade'&&u.station.coast===id&&coastReach(u,id));
}
