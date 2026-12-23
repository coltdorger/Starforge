import * as THREE from 'three';
import { distKm, NODES } from '../../src/data/map';
import { longitudeDelta, missile } from './air';
import type { GameState,Unit } from '../../src/game/types';

export type Pose = (hour:number, seconds:number)=>void;

const shadowGeometry=new THREE.CircleGeometry(1,24).rotateX(-Math.PI/2);
const shadowMaterial=new THREE.MeshBasicMaterial({color:0x020915,transparent:true,opacity:.48,depthWrite:false});
const trailGeometry=new THREE.ConeGeometry(.11,2.5,8).rotateX(-Math.PI/2);
const trailMaterial=new THREE.MeshBasicMaterial({color:0xa2e6ff,transparent:true,opacity:.25,depthWrite:false});

// Sample absolute clip time so rebuilding a formation never restarts its cycle.
export function clipPose(model:THREE.Object3D, name:'idle'|'move'|'attack'):Pose|undefined{
  const clip=THREE.AnimationClip.findByName(model.animations,name);
  if(!clip)return;
  const mixer=new THREE.AnimationMixer(model);
  mixer.clipAction(clip).play();
  return (_,seconds)=>mixer.setTime(seconds%clip.duration);
}

export function flightPose(layer:THREE.Group, model:THREE.Object3D, near:THREE.Object3D,
  far:THREE.Object3D, unit:Unit, hour:number, departure=hour):Pose {
  const {node,type}=unit;
  const mission=unit.mission;
  const {path,progress,speed}=unit.move??{path:[node],progress:0,speed:0};
  const from=mission?.origin??NODES[node],to=mission?.aim??NODES[path[0]];
  const distance=mission?.distance??distKm(node,path[0]);
  const dx=longitudeDelta(from.lon,to.lon),dz=from.lat-to.lat;
  const station=mission?.order==='station',rocket=!!missile(unit);
  const heading=Math.atan2(dx,dz), parked=mission?.airborneStart?heading+Math.PI:unit.faction==='human'?2.36:-2.36;
  const turn=Math.atan2(Math.sin(heading-parked),Math.cos(heading-parked));
  const shadow=new THREE.Mesh(shadowGeometry,shadowMaterial);
  shadow.scale.set(.78,1,1.18);
  layer.add(shadow);
  const jet=type==='fighter'||type==='stealth_fighter';
  const trail=jet||rocket?new THREE.Mesh(trailGeometry,trailMaterial):null;
  if(trail){
    trail.position.set(0,.85,-2);
    model.add(trail);
  }
  const clip=clipPose(model,'move');
  const attack=mission?.order==='strike'&&!rocket?clipPose(model,'attack'):undefined;
  const spark=new THREE.Mesh(sparkGeometry,sparkMaterial);
  if(attack||rocket)layer.add(spark);
  const smooth=THREE.MathUtils.smoothstep;
  return (clock,seconds)=>{
    // Interpolate to the next engine tick even for a partial first hour.
    const start=Math.max(hour,departure);
    const elapsed=Math.max(0,clock-start)/Math.max(.001,hour+1-start);
    const f=distance?Math.min(1,(progress+speed*elapsed)/distance):Math.min(1,elapsed);
    const rise=smooth(f,0,.2);
    const landing=!mission||mission.order==='rebase'||mission.order==='return';
    const run=smooth(f,.68,1);
    const lift=(station||mission?.airborneStart?1:rise)*(landing?smooth(1-f,0,.2):1);
    let roll=-.48*Math.sin(Math.PI*rise)*Math.tanh(turn);
    let yaw=parked+turn*rise;
    let x=(from.lon+dx*f+540)%360-180, z=-from.lat+dz*f;
    if(station){
      const t=seconds*.58+unit.id;
      const hovering=type==='helicopter',r=hovering ? .55 : 3;
      x=to.lon+r*Math.cos(t);
      z=-to.lat+r*Math.sin(t);
      yaw=hovering?heading+.16*Math.cos(t):-t;
      roll=hovering?0:.35;
    }
    model.rotation.set(type==='helicopter'&&!station ? .22*lift : 0,yaw,roll,'YXZ');
    const dive=attack?Math.sin(Math.PI*run)*1.7:0;
    model.position.set(x,.32+lift*3.4-dive,z);
    if(attack){
      attack(clock,run);
      spark.visible=run>.5&&run<1;
      spark.position.set(x,(1-run)*5,z);
      spark.scale.setScalar(.22);
    }
    if(rocket){
      spark.visible=f<.22;
      spark.position.set(from.lon,.8,-from.lat);
      spark.scale.setScalar(1.5*(1-smooth(f,0,.22)));
    }
    shadow.position.set(x,.24,z);
    shadow.rotation.y=yaw;
    // Keep counters clear of the exhaust and rotor disc in either direction.
    near.position.set(x+3,model.position.y+1,z);
    far.position.set(x,model.position.y+1,z-3.6);
    if(trail)trail.scale.setScalar(lift*(rocket?1.7:1));
    clip?.(clock,seconds);
  };
}

const sparkGeometry=new THREE.SphereGeometry(1,16,12);
const sparkMaterial=new THREE.MeshBasicMaterial({color:0xffdd85});
const shardGeometry=new THREE.OctahedronGeometry(1);
const ringGeometry=new THREE.RingGeometry(.95,1,96).rotateX(-Math.PI/2);

export function impact(scene:THREE.Scene,event:NonNullable<GameState['effects']>[number],now:number,overview:boolean){
  const broken=event.kind==='fragments',wreck=event.kind==='wreck',rock=broken||wreck||event.kind==='asteroid';
  const group=new THREE.Group(),n=NODES[event.node],large=rock||event.kind==='nuclear';
  const short=event.kind==='intercept' ? .1 : 0;
  group.position.set(n.lon+longitudeDelta(n.lon,event.from.lon)*short,short?4:.6,
    -n.lat+(n.lat-event.from.lat)*short);
  if(large&&overview)group.scale.setScalar(2.3);
  scene.add(group);
  function part(color:number,geo:THREE.BufferGeometry){
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,depthTest:false}));
    m.renderOrder=8;
    group.add(m);
    return m;
  }
  const flash=part(0xfff2b1,sparkGeometry),ring=part(0xffcf62,ringGeometry);
  const core=part(0xff792b,sparkGeometry);
  const cloud=Array.from({length:large?14:0},(_,i)=>part(i%2?0xb37655:0xffab57,sparkGeometry));
  const streak=Array.from({length:rock?16:0},(_,i)=>part(i?0xff9441:0xfff4bb,sparkGeometry));
  const bolts=Array.from({length:wreck?3:0},()=>part(0x99faff,sparkGeometry));
  const hulls=Array.from({length:wreck?5:0},(_,i)=>{
    const hull=new THREE.Group();
    group.add(hull);
    function blade(color:number,x:number,y:number,z:number,length:number,width:number,yaw:number,layer:number){
      const mesh=part(color,shardGeometry);
      mesh.renderOrder=layer;
      mesh.position.set(x,y,z);
      mesh.rotation.y=yaw;
      mesh.scale.set(length,width*.52,width);
      hull.add(mesh);
      return mesh;
    }
    const parts=[blade(0x302053,0,0,0,9,2.2,0,9),blade(0xdbc5ff,1,1,0,7,.6,0,11)];
    for(const side of [-1,1]){
      parts.push(blade(0x8b54d4,-1,0,side*2.5,6,1.8,side*.47,10),
        blade(0x55f8ff,-2,.8,side*3,4,.28,side*.47,11),
        blade(0xffda87,-5,0,side*4.4,2,.65,0,11));
    }
    hull.scale.setScalar(i?.44:1);
    return {hull,parts};
  });
  const shadow=part(0x170e0b,sparkGeometry);
  return (time:number)=>{
    const elapsed=(time-now)/(large?3200:800);
    const fall=Math.max(0,Math.min(1,wreck?(elapsed-.18)*2.7:elapsed*3));
    bolts.forEach((bolt,i)=>{
      const t=Math.min(1,elapsed/.18);
      const source=new THREE.Vector3((i-1)*13,0,(1-i)*7);
      const target=new THREE.Vector3(-44,36,22);
      bolt.visible=t<1;
      bolt.position.lerpVectors(source,target,t);
      bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),target.sub(source).normalize());
      bolt.scale.set(.55,7,.55);
    });
    hulls.forEach(({hull:p},i)=>{
      const t=1-fall,side=i%2?1:-1;
      p.visible=fall<1;
      p.position.set(-44*t+i*side*t*2.6,36*t+i*t,22*t+side*(5+i)*t);
      p.rotation.set(fall*(i+1),.5,-.25+side*fall*(i+.5));
    });
    shadow.visible=rock&&fall<1;
    shadow.scale.set(12*fall,.1,8*fall);shadow.material.opacity=.6;
    streak.forEach((p,i)=>{
      const t=1-fall+i*.016,split=broken?Math.max(0,fall-.48)*3:0;
      p.visible=fall<1&&(!wreck||fall>0);
      p.position.set(-44*t+split*10*Math.sin(i),36*t,22*t+split*8*Math.cos(i));
      p.scale.setScalar(3-i*.15);
    });
    const f=Math.min(1,wreck?(elapsed-.55)/.45:rock?(elapsed*3-1)/2:elapsed);
    for(const p of [flash,core,ring,...cloud])p.visible=f>=0;
    if(f<0)return true;
    const radius=broken?13:rock?39:large?29:4;
    flash.scale.setScalar(radius*(.2+.55*Math.sin(Math.PI*f)));
    flash.material.opacity=Math.max(0,1-f*2);
    core.scale.setScalar(radius*(.22+.35*Math.sin(Math.PI*f)));
    core.material.opacity=.72*(1-f);
    ring.scale.setScalar(radius*Math.sqrt(f));
    ring.material.opacity=1-f*f;
    cloud.forEach((p,i)=>{
      const r=i<4?0:radius*.23*f,angle=i*2.4;
      p.position.set(r*Math.cos(angle),f*(i<4?i*4:18),r*Math.sin(angle));
      p.scale.setScalar((i<4?3:6)*Math.sqrt(f));
      p.material.opacity=.92*(1-f*f);
    });
    if(f<1)return true;
    scene.remove(group);
    for(const mesh of [flash,core,ring,...cloud,...streak,...hulls.flatMap(h=>h.parts),...bolts,shadow])mesh.material.dispose();
    return false;
  };
}
