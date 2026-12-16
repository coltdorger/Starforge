import type { Reach } from '../game/formations';
import * as T from 'three';
import { NODE_LIST } from '../data/map';
import type { GameState } from '../game/types';

type Boundaries = {features: {id:string;geometry:{coordinates:number[][][][]}}[]};
const w=4096, h=2048;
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
    const signature=(this.selected??'')+[...this.reach?.support??[]].join()+':'+[...this.reach?.air??[]].join()+NODE_LIST.map(n=>s.nodes[n.id].owner[0]).join('');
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
      for(const [list,color,stroke,dash] of [[this.reach.air,'#44dbea36','#75e4fa',[10,7]],[this.reach.support,'#ff9b383d','#ffbe73',[]]] as const){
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
    if(this.selected && this.areas.has(this.selected)){
      c.strokeStyle='#ffe095ce';c.lineWidth=1.5;c.stroke(this.areas.get(this.selected)!);
    }
    this.tex.needsUpdate=true;
    this.invalidate();
  }
}
