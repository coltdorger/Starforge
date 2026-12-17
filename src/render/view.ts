import {legSpeed} from '../game/engine';
import {mobileUnit} from '../game/formations';
// Top-down 3D view of the Earth map. Reads GameState and draws it; never changes it.

import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { LINK_LIST, NODES, NODE_LIST, type MapNode } from '../data/map';
import { commandsUnit,governs } from '../game/presidency';
import { stacks, type Reach } from '../game/formations';
import { Earth } from './earth';
import { district } from './district';
import { UNITS } from '../data/units';
import {surfaceLeg,inside} from '../game/sea';
import {prefs} from '../ui/workspace';
import {remainingHours} from '../game/engine';
import type {Unit as FormationUnit} from '../game/types';
import {captureHours} from '../game/resistance';
import { moveFraction, visibleLandings } from '../game/engine';
import type { GameState } from '../game/types';
import { clipPose, flightPose, impact, type Pose } from './flight';
import { getModel } from './models';

// Affiliation and function remain distinct in monochrome.
function symbol(type:string,foe:boolean){
  const d=UNITS[type];
  const frame=foe?'M16 1L31 12 16 23 1 12Z':'M2 4H30V20H2Z';
  const icon=d.range?'M13 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0':
    d.domain==='sea'?'M8 11H24L20 16H12ZM16 7V11':
    d.domain==='missile'?'M12 17L14 13L13 10L20 7L18 14L15 15ZM11 18L14 15':
    d.domain==='air'?'M8 14L16 8L24 14M16 8V17':
    d.class==='armor'?'M12 9H20A3 3 0 0 1 20 15H12A3 3 0 0 1 12 9':
    d.domain==='static'?'M10 15L16 8L22 15Z':'M9 8L23 16M9 16L23 8';
  return '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="'+frame+' '+icon+'"/></svg>';
}
const OWNER_COLOR = { human: 0x3fa7ff, elven: 0xc04cff, none: 0x335577 };
const NODE_R = 1.8;

function pos(n: MapNode): THREE.Vector3 {
  return new THREE.Vector3(n.lon, 0, -n.lat);
}

function label(text: string, cls: string): CSS2DObject {
  const el = document.createElement('div');
  el.className = cls;
  el.textContent = text;
  return new CSS2DObject(el);
}

export class MapView {
  private renderer: THREE.WebGLRenderer;
  private labels: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: MapControls;
  private pickables: THREE.Mesh[] = [];
  private rings = new Map<string, THREE.Mesh>();
  private alerts = new Map<string, THREE.Mesh>();
  private flightLayer = new THREE.Group();
  private unitLayer = new THREE.Group();
  private stacks = new THREE.Group();
  private routes = new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineDashedMaterial({
    color:0xffe18c, dashSize:.58, gapSize:.32, transparent:true, opacity:.96, depthTest:false
  }));
  private earth!: Earth;
  private names = new Map<string,CSS2DObject>();
  private cities = new Map<string,ReturnType<typeof district>>();
  private built = new Map<string,string>();
  private selected: string|null = null;
  private overview = document.querySelector<HTMLCanvasElement>('#overview canvas')!;
  private lastLayout = '';
  private occupied = new Set<string>();
  private selection: THREE.Mesh;
  private dirty = true;
  private animated = false;
  private poses:Pose[]=[];
  private flashUntil=0;
  private impacts:ReturnType<typeof impact>[]=[];
  showImpacts(s:GameState){
    const now=performance.now();
    for(const event of s.effects??[]){
      if(event.kind.match(/^(nuclear|asteroid|fragments|wreck)$/)){
        this.flashUntil=now+3200;
        const p=pos(NODES[event.node]).project(this.camera);
        if(event.kind==='wreck')this.focus(event.node,175);
        else if(Math.abs(p.x)>.87||Math.abs(p.y)>.87)this.focus(event.node,85);
      }
      this.impacts.push(impact(this.scene,event,now,this.isOverview()));
    }
    this.dirty=true;
  }
  private departures=new WeakMap<object,number>();
  private lastFrame = 0;
  private details=new THREE.Group();
  private reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private host: HTMLElement, private onPick: (node: string | null, button: number) => void) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    host.appendChild(this.renderer.domElement);
    this.labels = new CSS2DRenderer();
    this.labels.domElement.className = 'label-layer';
    host.appendChild(this.labels.domElement);

    this.scene.background = new THREE.Color(0x050b14);
    this.camera = new THREE.PerspectiveCamera(40, 1, 1, 2000);
    this.camera.position.set(10, 330, 110);
    this.controls = new MapControls(this.camera, this.renderer.domElement);
    this.controls.target.set(10, 0, -15);
    this.controls.addEventListener('change',()=>{this.dirty=true});
    this.controls.enableRotate = false;
    let edgeX=0,edgeY=0;
    window.addEventListener('pointermove',e=>{
      edgeX=e.clientX<10?-1:e.clientX>innerWidth-10?1:0;
      edgeY=e.clientY<10?-1:e.clientY>innerHeight-10?1:0;
    });
    window.addEventListener('blur',()=>{edgeX=edgeY=0});
    this.edge=()=>{
      if(!prefs.edge||!edgeX&&!edgeY||document.querySelector('#modal.show'))return;
      const delta=new THREE.Vector3(edgeX,0,edgeY).multiplyScalar(this.controls.getDistance()*.004);
      this.controls.target.add(delta);this.camera.position.add(delta);this.dirty=true;
    };
    this.controls.mouseButtons.MIDDLE=THREE.MOUSE.PAN;
    this.controls.mouseButtons.RIGHT=null;
    this.controls.minDistance = 25;
    this.controls.maxDistance = 420;
    this.controls.zoomToCursor = true;
    this.controls.update();

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x33485e, 2.6));
    const rim=new THREE.DirectionalLight(0xb4e0ff,1.04);
    rim.position.set(40,32,-65);
    this.scene.add(rim);
    const sun = new THREE.DirectionalLight(0xffebc9, 2.1);
    sun.position.set(-60, 120, 80);
    this.scene.add(sun);

    this.buildMap();
    this.routes.renderOrder=4;
    this.scene.add(this.details,this.unitLayer,this.flightLayer,this.stacks,this.routes);

    this.selection = new THREE.Mesh(
      new THREE.TorusGeometry(NODE_R + 0.9, 0.083, 8, 40).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe066 }),
    );
    this.selection.visible = false;
    this.scene.add(this.selection);

    // Click (not drag) picks a territory. Left = select, right = order.
    let down: { x: number; y: number } | null = null;
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    el.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      onPick(this.pick(e), e.button);
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());

    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
    this.europe();
    this.overview.onclick=e=>{
      const x=e.offsetX/this.overview.clientWidth*360-180,y=90-e.offsetY/this.overview.clientHeight*180;
      const nearest=NODE_LIST.reduce((best,n)=>Math.hypot(n.lon-x,n.lat-y)<Math.hypot(best.lon-x,best.lat-y)?n:best);
      this.onPick(nearest.id,0);this.focus(nearest.id);
    };
  }

  private buildMap(): void {
    this.earth = new Earth(this.scene,()=>{this.dirty=true});
    const discGeo = new THREE.CylinderGeometry(NODE_R, NODE_R, 0.3, 28);
    const seaGeo = new THREE.CylinderGeometry(2.6, 2.6, 0.1, 28);
    const ringGeo = new THREE.TorusGeometry(NODE_R + 0.3, 0.065, 8, 36).rotateX(Math.PI / 2);
    const megaRingGeo = new THREE.TorusGeometry(NODE_R + 0.9, 0.096, 8, 40).rotateX(Math.PI / 2);
    const alertGeo = new THREE.TorusGeometry(NODE_R + 1.6, 0.22, 8, 40).rotateX(Math.PI / 2);

    for (const n of NODE_LIST) {
      const p = pos(n);
      const sea = n.kind === 'sea';
      const disc = new THREE.Mesh(sea ? seaGeo : discGeo, new THREE.MeshStandardMaterial({
        color: sea?0x163c51:0x142434, roughness: 0.8, transparent: true, opacity: sea ? 0.35 : .62,
      }));
      disc.position.copy(p);
      disc.userData.node = n.id;
      if(sea||n.kind==='region')disc.scale.set(.34,1,.34);
      this.details.add(disc);
      this.pickables.push(disc);

      if(sea||n.kind==='region'){
        const icon=new THREE.Group();
        const mat=new THREE.MeshBasicMaterial({color:sea?0x9ed4ed:0xf4dfb1});
        if(sea){
          for(const z of [-.32,.32]){
            const pts=Array.from({length:16},(_,i)=>new THREE.Vector3(i*.15-1.125,0,z+Math.sin(i*.42)*.23));
            icon.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),16,.08,4),mat));
          }
        }else icon.add(new THREE.Mesh(new THREE.TorusGeometry(.81,.13,4,4).rotateX(Math.PI/2),mat));
        icon.scale.setScalar(.48);
        icon.position.set(p.x,.28,p.z);this.details.add(icon);
      }
      if (!sea) {
        const ring = new THREE.Mesh(n.kind === 'mega' ? megaRingGeo : ringGeo, new THREE.MeshBasicMaterial({ color: OWNER_COLOR.human }));
        ring.position.set(p.x, 0.2, p.z);
        if(n.kind==='region')ring.scale.set(.34,1,.34);
        this.details.add(ring);
        this.rings.set(n.id, ring);
      }


      const alert = new THREE.Mesh(alertGeo, new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
      alert.position.set(p.x, 0.3, p.z);
      alert.visible = false;
      this.scene.add(alert);
      this.alerts.set(n.id, alert);

      const text = label(n.name, `node-label ${n.kind}`);
      text.position.set(p.x,0,p.z);
      text.center.set(.5,0);
      text.element.dataset.node=n.id;
      text.element.innerHTML='<span>'+n.name+'</span>';
      text.element.addEventListener('click',()=>this.onPick(n.id,0));
      text.element.addEventListener('contextmenu',e=>{e.preventDefault();this.onPick(n.id,2)});
      this.names.set(n.id,text);
      this.scene.add(text);
    }

    const land: number[] = [], sea: number[] = [];
    for (const [a, b] of LINK_LIST) {
      const A = pos(NODES[a]), B = pos(NODES[b]);
      if (Math.abs(A.x - B.x) > 180) {
        const edge=A.x>0?180:-180;
        const z=A.z+(B.z-A.z)*(edge-A.x)/(B.x+2*edge-A.x);
        sea.push(A.x,.05,A.z,edge,.05,z,-edge,.05,z,B.x,.05,B.z);
        continue;
      }
      const list = NODES[a].kind === 'sea' || NODES[b].kind === 'sea' ? sea : land;
      list.push(A.x, 0.05, A.z, B.x, 0.05, B.z);
    }
    const line = (pts: number[], color: number, opacity: number) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const opts={ color, transparent:true, opacity };
      const routes=new THREE.LineSegments(geo,pts===sea?new THREE.LineDashedMaterial({...opts,dashSize:.44,gapSize:.4}):new THREE.LineBasicMaterial(opts));
      routes.computeLineDistances();
      this.scene.add(routes);
    };
    line(land, 0xf6e5b9, 0.66);
    line(sea, 0x91d4f9, 0.76);
  }

  europe(){
    this.controls.target.set(10,0,-45);
    this.camera.position.set(10,70,-20);
    this.controls.update();
  }

  focus(id: string|null, scale?:number) {
    const target=id?pos(NODES[id]):new THREE.Vector3(0,0,7);
    // The tilted camera brings the south edge closer. Fit its corners at
    // their own depth, with a small margin for the territory markers.
    const halfFov=Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2));
    const w=this.host.clientWidth,h=this.host.clientHeight;
    const margins=['left','right'].map(id=>document.body.classList.contains('fold-'+id)?28:document.getElementById(id)!.offsetWidth);
    const width=Math.max(340,w-margins[0]-margins[1]);
    const world=83*.33+Math.max(86*.944*h/Math.max(300,h-145),186*h/width)/halfFov;
    const distance=scale??(id?76:world);
    target.x+=(margins[1]-margins[0])*distance*halfFov/h;
    this.controls.maxDistance=Math.max(world,420);
    this.controls.target.copy(target);
    this.camera.position.copy(target).add(new THREE.Vector3(0,.944,.33).multiplyScalar(distance));
    this.controls.update();
  }

  choose(node:string|null){this.onPick(node,0)}
  private guide=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xb9efff,depthTest:false}));
  preview(units:FormationUnit[]){
    const coords:number[]=[],seen=new Set<string>();
    for(const u of units){
      let from=u.node;
      for(const id of u.move?.path??[]){
        const a=from===u.node&&u.position||NODES[from],b=id===u.move!.path.at(-1)&&(u.move?.aim??u.mission?.aim)||NODES[id],key=from+id;
        if(!seen.has(key)&&Math.abs(a.lon-b.lon)<180)coords.push(a.lon,1,-a.lat,b.lon,1,-b.lat);
        seen.add(key);from=id;
      }
    }
    if(!this.guide.parent)this.scene.add(this.guide);
    this.guide.geometry.dispose();this.guide.geometry=new THREE.BufferGeometry();
    this.guide.geometry.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    this.guide.visible=!!coords.length;this.dirty=true;
  }

  isOverview(){return this.controls.getDistance()>=190}

  panPixels(x:number,y:number,toX:number,toY:number){
    const ray=new THREE.Raycaster();
    const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
    const ground=(x:number,y:number)=>{
      ray.setFromCamera(new THREE.Vector2(2*x/this.host.clientWidth-1,1-2*y/this.host.clientHeight),this.camera);
      return ray.ray.intersectPlane(plane,new THREE.Vector3());
    };
    const a=ground(x,y),b=ground(toX,toY);
    if(!a||!b)return;
    const delta=a.sub(b);
    this.controls.target.add(delta);
    this.camera.position.add(delta);
    this.camera.updateMatrixWorld();
    this.dirty=true;
  }

  pan(x:number,z:number,fraction:number){
    const delta=new THREE.Vector3(x,0,z).normalize().multiplyScalar(this.controls.getDistance()*fraction);
    this.controls.target.add(delta);
    this.camera.position.add(delta);
    this.dirty=true;
  }

  zoom(factor:number){
    const at=this.controls.target;
    this.camera.position.sub(at).multiplyScalar(factor).add(at);
    this.controls.update();
  }

  private layout() {
    const w=this.host.clientWidth,h=this.host.clientHeight;
    const d=this.controls.getDistance();
    const signature=[w,h,d,this.controls.target.x,this.controls.target.z,this.selected].join('/');
    if(signature===this.lastLayout)return;
    this.lastLayout=signature;
    this.camera.updateMatrixWorld();
    const ctx=this.overview.getContext('2d')!;
    ctx.clearRect(0,0,440,220);
    for(const n of NODE_LIST){
      const hostile=this.names.get(n.id)?.element.classList.contains('hostile');
      const alarm=this.alerts.get(n.id)?.visible;
      const size=alarm?9:n.kind==='mega'?7:3;
      ctx.fillStyle=alarm?'#ff875e':hostile?'#e8acff':n.kind==='mega'?'#ffe4a3':'#ace0ff';
      ctx.fillRect((180+n.lon)*440/360-size/2,(90-n.lat)*220/180-size/2,size,size);
    }
    const ww=d*.73*w/h*440/360,hh=d*.77*220/180;
    ctx.strokeStyle='#fff';ctx.lineWidth=2;
    ctx.strokeRect((180+this.controls.target.x)*440/360-ww/2,(90+this.controls.target.z)*220/180-hh/2,ww,hh);
    const boxes:number[][]=[];
    const rank=(id:string)=>id===this.selected?0:NODES[id].kind==='mega'?1:this.alerts.get(id)?.visible?2:this.occupied.has(id)?3:4;
    const nodes=[...this.names].sort(([a],[b])=>rank(a)-rank(b));
    for(const [id,obj] of nodes){
      const priority=rank(id);
      const n=NODES[id];
      const p=pos(n).project(this.camera);
      const x=(p.x+1)*w/2,y=(1-p.y)*h/2;
      const detail=d<150;
      const px=h/d/.73;
      const r=Math.max(6,px*(n.kind==='mega'?2.85:2.15));
      const el=obj.element;
      el.classList.toggle('compact',!detail);
      const width=Math.max(36,n.name.length*(n.kind==='mega'?10:8)+28+(detail ? (el.querySelector("span")?.dataset.status?.length ?? 0)*8 : 0));
      const box=[x-width/2,y+r+1,x+width/2,y+r+27];
      const overlap=boxes.some(([l,t,r,b])=>l<box[2]&&box[0]<r&&t<box[3]&&box[1]<b);
      const show=x>0&&y>0&&x<w&&y<h&&(!overlap||priority===0)&&(priority<=2||d<(n.kind==='region'?66:190));
      if(show)boxes.push(box);
      el.classList.toggle('pin-only',!show);
      el.style.setProperty('--offset',Math.round(r+2)+'px');
      el.style.setProperty('--pin',d>155?(n.kind==='mega'?'9px':d>=190?'0px':'5px'):'0px');
      obj.visible=x>-20&&y>-20&&x<w+20&&y<h+20;
      const city=this.cities.get(id);
      if(city)city.visible=d<195;
    }
    if(d>=55)for(const item of this.stacks.children){
      const obj=item as CSS2DObject;
      if(!obj.element.classList.contains('summary'))continue;
      const p=obj.position.clone().project(this.camera);
      const x=(1+p.x)*w/2,y=(1-p.y)*h/2;
      const box=[x-26,y-14,x+26,y+14];
      obj.visible=!boxes.some(([l,t,r,b])=>l<box[2]&&box[0]<r&&t<box[3]&&box[1]<b);
      if(obj.visible)boxes.push(box);
    }
    this.details.visible=d<190;
    this.unitLayer.visible=d<55;
    this.flightLayer.visible=d<190;
    this.stacks.visible=d>=55;
    this.host.classList.toggle("near",d<54);
    this.host.classList.toggle('overview',d>=190);
  }

  /** Hit-test the visible models, leaving terrain dragging to MapControls. */
  unitAt(e: PointerEvent): number | undefined {
    if (!this.flightLayer.visible || e.target !== this.renderer.domElement) return;
    const visible=this.unitLayer.visible ? [...this.unitLayer.children,...this.flightLayer.children] : this.flightLayer.children;
    const rect=this.renderer.domElement.getBoundingClientRect();
    const v=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
    const ray=new THREE.Raycaster();
    ray.setFromCamera(v,this.camera);
    for(const hit of ray.intersectObjects(visible,true)){
      let obj:THREE.Object3D|null=hit.object;
      while(obj && obj.parent!==this.unitLayer && obj.parent!==this.flightLayer)obj=obj.parent;
      if(obj?.userData.formation)return obj.userData.formation;
    }
    // A small grab area also covers gaps between the model's meshes.
    let best:number|undefined, distance=11;
    for(const obj of visible){
      if(!obj.userData.formation)continue;
      const p=obj.position.clone().project(this.camera);
      const d=Math.hypot((p.x-v.x)*rect.width/2,(p.y-v.y)*rect.height/2);
      if(d<distance){distance=d;best=obj.userData.formation}
    }
    return best;
  }

  waterAt(e:PointerEvent,id:string){
    if(NODES[id].kind!=='sea')return;
    const rect=this.renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.camera);
    const hit=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3());
    if(!hit)return;
    const p={lon:hit.x,lat:-hit.z};
    return inside(id,p)?p:undefined;
  }
  pick(e: PointerEvent): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(v, this.camera);
    // Territories are small from far away, so take the closest one to the clicked ground point.
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!hit) return null;
    let best: string | null = null, bestD = 4.5;
    for (const m of this.pickables) {
      const d = Math.hypot(m.position.x - hit.x, m.position.z - hit.z);
      if (d < bestD) { bestD = d; best = m.userData.node as string; }
    }
    const area=this.earth.pick(hit.x,hit.z);
    if(area&&NODES[area].kind==='sea')return area;
    return best && bestD<1.2?best:area??best;
  }

  private resize(): void {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.dirty=true;
    this.renderer.setSize(w, h);
    this.labels.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // Orders can be issued while paused partway through an hour.
  recordDeparture(order:object,clock:number){
    this.departures.set(order,clock);
  }

  /** Rebuilds everything that depends on game state. Called a few times a second. */
  sync(s: GameState, selected: string | null, routes: Set<string>,reach:Reach,chosen=new Set<number>()): void {
    this.dirty=true;
    this.earth.sync(s,selected,reach);
    this.selected=selected;
    this.lastLayout='';
    this.occupied.clear();
    const counts = new Map<string,number>();
    for(const u of s.units){
      counts.set(u.node,(counts.get(u.node)??0)+1);
      this.occupied.add(u.node);
    }
    for(const [id,obj] of this.names){
      const n=NODES[id],ns=s.nodes[id],el=obj.element;
      el.classList.toggle('selected',id===selected);
      el.classList.toggle('independent',ns.owner==='human'&&!governs(s,id));
      el.classList.toggle('reachable',routes.has(id));
      el.classList.toggle('support',reach.support.has(id));
      el.classList.toggle('air-reach',!reach.attacking&&reach.air.has(id));
      el.classList.toggle('strike-target',reach.attacking&&reach.air.has(id));
      const inbound=s.asteroids?.find(a=>a.node===id);
      const status = inbound?'☄ '+(inbound.hour-s.hour)+'h':ns.fallout?'☢ '+ns.fallout+'h':ns.capture ? 'Capture '+ns.capture+'/'+captureHours(s,id)+'h'
        : ns.strike ? 'Strike '+ns.strike+'h' : ns.fort ? 'Fort '+ns.fort : '';
      el.querySelector('span')!.dataset.status = status;
      el.classList.toggle('hostile',ns.owner==='elven');
      el.classList.toggle('engaged',s.battles.includes(id));
      el.dataset.count=String(counts.get(id)??'');
      if(!['city','mega'].includes(n.kind))continue;
      const signature=(selected===id?1:0)+'|'+ns.fort+'/'+(ns.facilities??[]).join();
      if(this.built.get(id)===signature)continue;
      const old=this.cities.get(id);
      if(old){this.scene.remove(old);old.geometry.dispose();old.material.dispose()}
      const city=district(id,ns,selected===id);
      this.cities.set(id,city);this.built.set(id,signature);this.scene.add(city);
    }
    for (const [id, ring] of this.rings) {
      (ring.material as THREE.MeshBasicMaterial).color.setHex(OWNER_COLOR[s.nodes[id].owner]);
    }
    const warned = new Map(visibleLandings(s).map((l) => [l.node, l.hour - s.hour]));
    for (const [id, alert] of this.alerts) {
      const landing = warned.has(id), battle = s.battles.includes(id);
      alert.visible = landing || battle;
      (alert.material as THREE.MeshBasicMaterial).color.setHex(landing ? 0xff3b30 : 0xff9f0a);
    }
    this.selection.visible = !!selected;
    if (selected) this.selection.position.copy(pos(NODES[selected])).setY(0.35);

    this.poses=[];
    this.unitLayer.clear();
    this.flightLayer.clear();
    this.stacks.clear();
    const lines:number[]=[];
    const drawn=new Set<string>();
    for(const u of s.units){
      if(chosen.has(u.id)&&u.fallback){
        const a=NODES[u.node],b=NODES[u.fallback];
        lines.push(a.lon,.52,-a.lat,b.lon,.52,-b.lat);
        for(const layer of [this.unitLayer,this.stacks]){
          const tag=label('Fallback','unit-label human');tag.position.copy(pos(b)).setY(4);layer.add(tag);
        }
      }
      if(!u.move||!chosen.has(u.id)||u.faction!=='human')continue;
      let from=u.node;
      let leg=0;
      for(const dest of u.move.path){
        leg++;
        const key=[from,dest,u.move.speed,u.wait,u.move.aim?.lon,u.move.aim?.lat].join('/');
        if(!drawn.has(key)){
          const origin=u.mission?.origin??(leg===1?u.position:undefined);
          const end=leg===u.move.path.length?(u.move.aim??u.mission?.aim):undefined;
          const a=origin?new THREE.Vector3(origin.lon,0,-origin.lat):pos(NODES[from]),b=end?new THREE.Vector3(end.lon,0,-end.lat):pos(NODES[dest]);
          if(Math.abs(a.x-b.x)<=180)lines.push(a.x,.52,a.z,b.x,.52,b.z);
          else{
            const edge=Math.sign(a.x)*180;
            const z=a.z+(b.z-a.z)*(edge-a.x)/(b.x+2*edge-a.x);
            lines.push(a.x,.52,a.z,edge,.52,z,-edge,.52,z,b.x,.52,b.z);
          }
          const eta=remainingHours(s,{...u,move:{...u.move,aim:leg===u.move.path.length?u.move.aim:undefined,path:u.move.path.slice(0,leg)}});
          for(const layer of [this.unitLayer,this.stacks]){
            const tag=label('+'+eta+'h','unit-label human');
            tag.position.copy(b).setY(4);layer.add(tag);
          }
          drawn.add(key);
        }
        from=dest;
      }
    }
    const geometry=this.routes.geometry;
    geometry.dispose();
    this.routes.geometry=new THREE.BufferGeometry();
    this.routes.geometry.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
    this.animated=lines.length>0||warned.size>0||s.battles.length>0;
    this.routes.visible=lines.length>0;
    if(lines.length)this.routes.computeLineDistances();
    for (const [node, hours] of warned) {
      const t = label(`Landing in ${hours}h`, 'unit-label warn');
      t.position.copy(pos(NODES[node])).setY(3);
      this.unitLayer.add(t);
      const marker=label('Landing · '+hours+'h','unit-label warn');
      marker.position.copy(pos(NODES[node])).add(new THREE.Vector3(0,.8,-3.9));
      this.stacks.add(marker);
    }

    const notices=new Map<string,string>();
    for(let i=s.history.length-1;i>=0&&s.history[i].end>s.hour-6;i--){
      const b=s.history[i];
      if(!notices.has(b.node))notices.set(b.node,b.winner==='draw'?'Draw':b.winner==='human'?'Victory':'Defeat');
    }
    for(const w of s.orbit.wrecks)notices.set(w.node,'Wreck · '+w.tech);
    for(const a of s.asteroids??[])notices.set(a.node,'☄ Asteroid · '+(a.hour-s.hour)+'h');
    for(const [node,text] of notices)for(const layer of [this.unitLayer,this.stacks]){
      const marker=label(text,'unit-label warn');
      marker.position.copy(pos(NODES[node])).add(new THREE.Vector3(0,4,3));
      layer.add(marker);
    }

    for(const id of s.battles){
      const hp=(f:string)=>s.units.filter(u=>u.node===id&&u.faction===f&&!u.withdrawing).reduce((n,u)=>n+u.hp,0);
      const earth=hp('human'),share=Math.round(100*earth/Math.max(1,earth+hp('elven')));
      for(const layer of [this.unitLayer,this.stacks]){
        const tag=label('⚔ '+share+'%','unit-label balance');
        tag.element.style.setProperty('--share',share+'%');
        tag.position.copy(pos(NODES[id])).setY(5);
        layer.add(tag);
      }
    }
    // One marker per formation sharing location and orders. Merge on arrival.
    const slots=new Map<string,number>();
    for(const group of stacks(s)){
      const first=group[0], node=first.node, next=first.move?.path[0];
      const owned=commandsUnit(s,first);
      const mobile=group.filter(u=>mobileUnit(u));
      const aircraft=group.find(u=>u.mission);
      const lead=aircraft || (mobile.length?mobile:group).reduce((a,b)=>UNITS[a.type].hp>=UNITS[b.type].hp?a:b);
      const side=first.faction==='human'?1:-1;
      const key=node+side+'/'+(first.position?.lon??'')+'/'+(first.position?.lat??'');
      const index=slots.get(key)??0;
      if(!aircraft)slots.set(key,index+1);
      const p=pos(NODES[node]);
      if(first.position)p.set(first.position.lon,0,-first.position.lat);
      if(next){
        const goal=surfaceLeg(first).b;
        const b=new THREE.Vector3(goal.lon,0,-goal.lat),frac=moveFraction(first);
        let dx=b.x-p.x;
        if(Math.abs(dx)>180)dx-=Math.sign(dx)*360;
        p.x=((p.x+dx*frac+540)%360)-180;
        p.z+=(b.z-p.z)*frac;
      }
      const anchor=p.clone();
      if(!next&&!first.position)p.x+=side*(NODES[node].kind==='mega'?4.35:3.55);
      p.z+=index*2.6;
      p.y=.32;
      const lift=first.move?.lift;
      const sailing=lift==='sea'&&(NODES[node].kind==='sea'||next&&NODES[next].kind==='sea');
      const model=getModel(lift==='air'?'airlift':sailing?'transport':lead.type);
      model.scale.setScalar(1.88);
      model.position.copy(p);
      model.rotation.y=next?Math.atan2(NODES[next].lon-NODES[node].lon,NODES[node].lat-NODES[next].lat):side*2.36;
      if(owned&&mobile.length)model.userData.formation=lead.id;
      (aircraft ? this.flightLayer : this.unitLayer).add(model);
      const hp=group.reduce((sum,u)=>sum+u.hp,0)/group.reduce((sum,u)=>sum+UNITS[u.type].hp,0);
      const command=owned?'Coalition':first.command??'Elven';
      const title=command+' · '+NODES[node].name+(next?' → '+NODES[first.move!.path.at(-1)!].name:'')+' · '+group.length+' units';
      const cls='stack formation '+first.faction+(!owned&&side===1?' neutral':'');
      const tag=(near:boolean)=>{
        const obj=label('',cls+(near?' counter':node===selected||next||s.battles.includes(node)?'':' summary'));
        obj.element.classList.toggle('chosen',group.some(u=>chosen.has(u.id)));
        obj.element.title=title;
        obj.element.dataset.stack=String(lead.id);
        obj.element.setAttribute('aria-label',title+' · '+UNITS[lead.type].name+' '+Math.round(hp*100)+'%');
        obj.element.dataset.node=node;
        obj.element.innerHTML=`<span ${owned&&mobile.length?'data-unit="'+lead.id+'"':''}>
          ${symbol(lead.type,first.faction==='elven')}
          <b>${next?'› ':''}${group.length}${first.march?' '+first.march[0].toUpperCase():''}${first.lock?' •':''}${first.dig!==undefined?' D'+Math.floor(first.dig/6):''}</b></span><i style="width:${Math.round(100*hp)}%"></i>`;
        obj.element.onclick=()=>this.onPick(node,0);
        obj.element.oncontextmenu=e=>{e.preventDefault();this.onPick(node,2)};
        obj.position.copy(near?p:anchor);
        if(near){obj.position.z-=2.1;obj.position.y+=.9}
        else{
          obj.position.z-=(next?0:NODES[node].kind==='mega'?3.9:3.1);
          if(s.battles.includes(node))obj.position.x+=side*2.6;
          obj.position.z+=index*2.45;
        }
        return obj;
      };
      const near=tag(true), far=tag(false);
      this.unitLayer.add(near);
      this.stacks.add(far);
      if(aircraft){
        const order=aircraft.move??aircraft.mission!;
        const departure=this.departures.get(order) ?? s.hour;
        this.poses.push(flightPose(this.flightLayer,model,near,far,aircraft,s.hour,departure));
      }else if(next&&first.move){
        const m=first.move,{a,b}=surfaceLeg(first),base=moveFraction(first);
        const dx=((b.lon-a.lon+540)%360)-180,dz=a.lat-b.lat;
        const rate=legSpeed(s,first);
        const step=first.wait||first.march==='advance'&&s.battles.includes(node)?0:moveFraction({...first,move:{...m,progress:m.progress+rate}})-base;
        model.rotation.y=Math.atan2(dx,dz);
        const hour=s.hour;
        this.poses.push(clock=>{
          const t=THREE.MathUtils.clamp(clock-hour,0,1);
          const f=base+step*t*t*(3-2*t);
          const x=(a.lon+dx*f+540)%360-180,z=-a.lat+dz*f;
          // Blend the display offset into the route at departure and arrival.
          const parked=(id:string)=>side*(NODES[id].kind==='mega'?4.35:3.55);
          const depart=first.position?0:parked(node)*Math.max(0,1-5*f);
          const arrive=m.path.length===1&&!m.aim?parked(next)*Math.max(0,5*f-4):0;
          model.position.set(x+depart+arrive,m.lift==='air'?.32+3*Math.sin(Math.PI*f):.32,z+index*2.6);
          near.position.set(model.position.x,1.3,z+index*2.6-2);far.position.set(x,1,z+index*2.6);
        });
      }else{
        const idle=clipPose(model,'idle');
        if(idle)this.poses.push(idle);
      }
    }
  }

  private edge:()=>void;
  frame(clock:number): void {
    this.edge();
    const now=performance.now();
    if(!this.dirty && !this.impacts.length && ((!this.animated && !this.poses.length) || prefs.motion || (!this.isOverview()&&now-this.lastFrame<25)))return;
    this.lastFrame=now;
    this.dirty=false;
    const t = prefs.motion?0:now/1000;
    this.impacts=this.impacts.filter(update=>update(now));
    this.labels.domElement.style.opacity=now<this.flashUntil?'.18':'1';
    for(const pose of this.poses)pose(clock,t);
    this.routes.material.scale=1+Math.sin(t*1.5)*.04;
    const pulse = 1 + 0.12 * Math.sin(t * 5);
    for (const a of this.alerts.values()) if (a.visible) a.scale.set(pulse, 1, pulse);
    const tg = this.controls.target;
    const clampX=THREE.MathUtils.clamp(tg.x,-180,180),clampZ=THREE.MathUtils.clamp(tg.z,-77,65);
    this.camera.position.x+=clampX-tg.x;this.camera.position.z+=clampZ-tg.z;
    tg.x=clampX;tg.z=clampZ;
    this.controls.update();
    this.layout();
    this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);
  }
}

/** Small rotating preview of one unit model, used by the unit info panel. */
export class ModelPreview {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 1.6, 0.1, 50);
  private idle?:Pose;
  private model: THREE.Object3D | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setSize(canvas.width, canvas.height, false);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 2));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(2, 4, 3);
    this.scene.add(sun);
    this.camera.position.set(0, 2.6, 4.2);
    this.camera.lookAt(0, 0.7, 0);
  }

  showDistrict(id:string,state:GameState){
    this.model=district(id,state.nodes[id],true);
    this.model.position.set(0,.05,0);
    this.camera.position.set(4,3.7,5);
    this.camera.lookAt(0,1,0);
    this.scene.add(this.model);
  }

  show(id: string): void {
    if (this.model) this.scene.remove(this.model);
    this.model = getModel(id);
    this.idle=clipPose(this.model,"idle");
    const center = new THREE.Box3().setFromObject(this.model).getCenter(new THREE.Vector3());
    this.model.position.y = .7 - center.y;
    this.scene.add(this.model);
  }

  frame(): void {
    if (!this.model) return;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)this.model.rotation.y=performance.now()*.00048;
    this.idle?.(0,performance.now()/1000);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    if(this.model instanceof THREE.Mesh){
      this.model.geometry.dispose();this.model.material.dispose();
    }
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
