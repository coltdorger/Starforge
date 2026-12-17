import {SHORE} from '../game/sea';
import type { Reach } from '../game/formations';
import * as T from 'three';
import { NODE_LIST, NODES, EARTH_RADIUS_KM } from '../data/map';
import type { GameState } from '../game/types';

type Boundaries = {features: {id:string;geometry:{coordinates:number[][][][]}}[]};
const w=4096, h=2048;
// Spherical destination formula, using the same sphere as distKm. Unwrap
// each segment locally and let the texture clip its copy at the other edge.
function flightBoundary(c:CanvasRenderingContext2D,node:string,km:number,outer=false){
  const rad=Math.PI/180, a=km/EARTH_RADIUS_KM;
  const {lon,lat}=NODES[node], phi=lat*rad;
  c.save();
  c.beginPath();
  let prev=0,previousY=0;
  for(let i=0;i<=1440;i++){
    const bearing=i*Math.PI/720;
    const y=Math.asin(T.MathUtils.clamp(Math.sin(phi)*Math.cos(a)+Math.cos(phi)*Math.sin(a)*Math.cos(bearing),-1,1));
    const x=lon+Math.atan2(Math.sin(bearing)*Math.sin(a)*Math.cos(phi),Math.cos(a)-Math.sin(phi)*Math.sin(y))/rad;
    const px=(x+540)%360*w/360, py=(90-y/rad)*h/180;
    if(!i)c.moveTo(px,py);
    else if(Math.abs(px-prev)>w/2){
      const shift=px>prev?-w:w;
      c.lineTo(px+shift,py);
      c.moveTo(prev-shift,previousY);
      c.lineTo(px,py);
    }else c.lineTo(px,py);
    prev=px;
    previousY=py;
  }
  if(outer)c.setLineDash([48,22]);
  c.strokeStyle='#042a38';c.lineWidth=15;c.stroke();
  c.strokeStyle=outer?'#90b8ff':'#65fff3';c.lineWidth=9;c.stroke();
  c.restore();
}

export class Earth {
  private areas = new Map<string, Path2D>();
  private paint = document.createElement('canvas');
  private ctx = this.paint.getContext('2d')!;
  private tex = new T.CanvasTexture(this.paint);
  private image = new Image();
  private previous = '';
  private state?: GameState;
  private selected: string|null = null;

  constructor(scene:T.Scene,private invalidate:()=>void){
    this.paint.width=w; this.paint.height=h;
    this.ctx.fillStyle='#123348'; this.ctx.fillRect(0,0,w,h);
    this.tex.colorSpace=T.SRGBColorSpace;
    this.tex.anisotropy=4;
    const mesh=new T.Mesh(new T.PlaneGeometry(360,180).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:this.tex}));
    mesh.position.y=-.31;
    scene.add(mesh);
    this.image.src='/earth/relief.webp';
    this.image.onload=()=>{this.previous='';this.refresh()};
    fetch('/earth/territories.geojson').then(r=>r.json()).then((data:Boundaries)=>{
      for(const f of data.features){
        const path=new Path2D();
        for(const poly of f.geometry.coordinates)for(const ring of poly){
          ring.forEach(([x,y],i)=>i?path.lineTo((180+x)*w/360,(90-y)*w/360):path.moveTo((180+x)*w/360,(90-y)*w/360));
          path.closePath();
        }
        this.areas.set(f.id,path);
      }
      this.previous='';this.refresh();
    }).catch(()=>console.warn('Territory outlines unavailable'));
  }
  private reach?:Reach;
  sync(state:GameState,selected:string|null,reach:Reach){
    this.reach=reach;
    this.state=state;this.selected=selected;this.refresh();
  }
  pick(x:number,z:number){
    for(const [id,path] of this.areas)
      if(this.ctx.isPointInPath(path,(x+180)*w/360,(90+z)*w/360,'evenodd'))return id;
    return null;
  }
  private refresh(){
    const s=this.state;
    if(!s||!this.image.naturalWidth)return;
    const signature=[this.selected,this.reach?.node,this.reach?.radius,this.reach?.inner,this.reach?.attacking,this.reach?.coasts.join()].join('/')+[...this.reach?.support??[]].join()+':'+[...this.reach?.air??[]].join()+NODE_LIST.map(n=>s.nodes[n.id].owner[0]+(s.nodes[n.id].fallout?'!':s.nodes[n.id].recovery?'X':'')).join('');
    if(signature===this.previous)return;
    this.previous=signature;
    const c=this.ctx;
    c.drawImage(this.image,0,0,w,h);
    for(const [id,path] of this.areas){
      const owner=s.nodes[id].owner;
      if(owner==='elven'||id===this.selected){
        c.fillStyle=owner==='elven'?'#8033a666':'#ffdc7d27';
        c.fill(path,'evenodd');
      }
      c.strokeStyle=owner==='none'?'#7194af35':owner==='elven'?'#dfa1ff':'#d2e3d54f';
      c.lineWidth=owner==='elven'?1.4:.74;
      c.stroke(path);
    }
    if(this.reach){
      for(const [list,color,stroke,dash] of [[this.reach.air,this.reach.attacking?'#ff315460':'#44dbea36',this.reach.attacking?'#ff5478':'#75e4fa',[10,7]],[this.reach.support,'#ff9b383d','#ffbe73',[]]] as const){
        c.setLineDash([...dash]);
        for(const id of list){
          const path=this.areas.get(id);
          if(!path)continue;
          c.fillStyle=color;c.fill(path,'evenodd');
          c.strokeStyle=stroke;c.lineWidth=2;c.stroke(path);
        }
      }
      c.setLineDash([]);
    }
    if(this.reach?.coasts.length){
      const zone=this.areas.get(this.reach.node);
      if(zone){
        c.save();c.clip(zone,'evenodd');
        for(const coast of this.reach.coasts)flightBoundary(c,coast,SHORE,true);
        c.restore();
      }
    }
    if(this.selected && this.areas.has(this.selected)){
      c.strokeStyle='#ffe095ce';c.lineWidth=1.5;c.stroke(this.areas.get(this.selected)!);
    }
    if(this.reach?.radius){
      flightBoundary(c,this.reach.node,this.reach.radius,this.reach.inner!==undefined);
      if(this.reach.inner)flightBoundary(c,this.reach.node,this.reach.inner);
      for(const id of this.reach.air){
        const {lon,lat}=NODES[id];
        c.beginPath();
        c.arc((180+lon)*w/360,(90-lat)*h/180,3.25*w/360,0,Math.PI*2);
        c.strokeStyle=this.reach.attacking?'#ff3154':'#65fff3';c.lineWidth=this.reach.attacking?14:6;c.stroke();
      }
    }
    for(const n of NODE_LIST)if(s.nodes[n.id].fallout){
      const path=this.areas.get(n.id);
      c.fillStyle='#d9ef3680';
      if(path)c.fill(path,'evenodd');
      c.beginPath();c.arc((180+n.lon)*w/360,(90-n.lat)*h/180,51,0,Math.PI*2);
      c.fill();c.strokeStyle='#efff58';c.lineWidth=10;c.stroke();
    }
    for(const n of NODE_LIST)if(s.nodes[n.id].recovery){
      const x=(180+n.lon)*w/360,y=(90-n.lat)*h/180;
      const crater=c.createRadialGradient(x,y,0,x,y,68);
      crater.addColorStop(0,'#150f0c');crater.addColorStop(.73,'#543c2c');
      crater.addColorStop(.79,'#e9b988');crater.addColorStop(1,'#29170700');
      c.fillStyle=crater;c.fillRect(x-68,y-68,136,136);
    }
    this.tex.needsUpdate=true;
    this.invalidate();
  }
}
