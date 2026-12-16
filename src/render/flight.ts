import * as THREE from 'three';
import { distKm, NODES } from '../data/map';
import type { Unit } from '../game/types';

export type Pose = (hour:number, seconds:number)=>void;

const shadowGeometry=new THREE.CircleGeometry(1,24).rotateX(-Math.PI/2);
const shadowMaterial=new THREE.MeshBasicMaterial({color:0x020915,transparent:true,opacity:.48,depthWrite:false});
const trailGeometry=new THREE.ConeGeometry(.11,2.5,8).rotateX(-Math.PI/2);
const trailMaterial=new THREE.MeshBasicMaterial({color:0xa2e6ff,transparent:true,opacity:.25,depthWrite:false});

export function longitudeDelta(from:number,to:number){
  const dx=to-from;
  return Math.abs(dx)>180 ? dx-Math.sign(dx)*360 : dx;
}

// Sample absolute clip time so rebuilding a formation never restarts its cycle.
export function clipPose(model:THREE.Object3D, name:'idle'|'move'):Pose|undefined{
  const clip=THREE.AnimationClip.findByName(model.animations,name);
  if(!clip)return;
  const mixer=new THREE.AnimationMixer(model);
  mixer.clipAction(clip).play();
  return (_,seconds)=>mixer.setTime(seconds%clip.duration);
}

export function flightPose(layer:THREE.Group, model:THREE.Object3D, near:THREE.Object3D,
  far:THREE.Object3D, unit:Unit, hour:number, departure=hour):Pose {
  const {node,type}=unit;
  const {path,progress,speed}=unit.move!;
  const from=NODES[node], to=NODES[path[0]];
  const distance=distKm(node,to.id);
  const dx=longitudeDelta(from.lon,to.lon), dz=from.lat-to.lat;
  const heading=Math.atan2(dx,dz), parked=unit.faction==='human'?2.36:-2.36;
  const turn=Math.atan2(Math.sin(heading-parked),Math.cos(heading-parked));
  const shadow=new THREE.Mesh(shadowGeometry,shadowMaterial);
  shadow.scale.set(.78,1,1.18);
  layer.add(shadow);
  const jet=type==='fighter'||type==='stealth_fighter';
  const trail=jet?new THREE.Mesh(trailGeometry,trailMaterial):null;
  if(trail){
    trail.position.set(0,.85,-2);
    model.add(trail);
  }
  const clip=clipPose(model,'move');
  const smooth=THREE.MathUtils.smoothstep;
  return (clock,seconds)=>{
    // Interpolate to the next engine tick even for a partial first hour.
    const start=Math.max(hour,departure);
    const elapsed=Math.max(0,clock-start)/Math.max(.001,hour+1-start);
    const f=Math.min(1,(progress+speed*elapsed)/distance);
    const rise=smooth(f,0,.2), lift=rise*smooth(1-f,0,.2);
    const roll=-.48*Math.sin(Math.PI*rise)*Math.tanh(turn);
    const yaw=parked+turn*rise;
    model.rotation.set(type==='helicopter' ? .22*lift : 0,yaw,roll,'YXZ');
    const x=(from.lon+dx*f+540)%360-180, z=-from.lat+dz*f;
    model.position.set(x,.32+lift*3.4,z);
    shadow.position.set(x,.24,z);
    shadow.rotation.y=yaw;
    // Keep counters clear of the exhaust and rotor disc in either direction.
    near.position.set(x+3,model.position.y+1,z);
    far.position.set(x,model.position.y+1,z-3.6);
    if(trail)trail.scale.setScalar(lift);
    clip?.(clock,seconds);
  };
}
