import * as T from 'three';
import { profiles } from '../data/cities';
import { monument } from '../data/architecture';
import { NODES } from '../data/map';
import type { NodeState } from '../game/types';

// Collapse a whole district into one colored mesh, including its upgrades.
export function district(id: string, state: NodeState, detail=false) {
  const [style,height,gap,palette,density] = profiles[id];
  const pos:number[] = [], colors:number[] = [];
  function block(x:number,z:number,w:number,d:number,y:number,h:number,color:number,top=w) {
    const c = new T.Color(color);
    const v = [0,1].flatMap(k => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) =>
      [x+i*(k?top:w)/2, y+k*h, z+j*d/2*(k?Math.min(1,top/w):1)]));
    for(const idx of [4,7,6,4,6,5,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]){
      pos.push(...v[idx]);
      colors.push(c.r,c.g,c.b);
    }
  }
  // Thin illuminated strips on the visible faces, baked into the same vertex buffer.
  function windows(x:number,z:number,w:number,d:number,y:number,h:number){
    if(!detail){
      if(h>.24){
        block(x,z+d/2,w*.8,.01,y+h*.63,.046,0x294965);
        block(x+w/2,z,.01,d*.8,y+h*.63,.046,0x567e92);
      }
      return;
    }
    for(let j=0;j<Math.floor(h/.087);j++){
      const alt=y+.045+j*.087;
      const color=(j+Math.floor(Math.abs(x+2*z)*13))%4===0?0xffcd84:0x283e56;
      for(const sign of [-1,1]){
        block(x,z+sign*d/2,w*.76,.005,alt,.031,color);
        block(x+sign*w/2,z,.005,d*.76,alt,.031,color);
      }
    }
    for(const sign of [-1,1]){
      block(x+sign*w*.26,z,.012,d+.01,y,h,0xa2adac);
      block(x,z+sign*d*.26,w+.01,.012,y,h,0x7d8c99);
    }
  }
  const tint = [0x9ab8bb,0xa1b1c2,0xc6af93,0x96a8bc][palette];
  block(0,0,2.55,2.55,-.04,.12,0x253746);
  for(const i of [-1,1]){
    block(i*1.19,0,.06,2.39,.083,.02,0x496067);
    block(0,i*1.19,2.39,.06,.083,.02,0x496067);
    for(let j=-4;j<=4;j++){
      block(i*1.18,j*.26,.046,.046,.113,.035,0xffc982);
      block(j*.26,i*1.18,.046,.046,.113,.035,0xffd397);
    }
  }
  if(detail){
    for(const s of [-1,1]){
      block(s*1.24,0,.04,2.48,.08,.035,0x91b9c8);
      block(0,s*1.24,2.48,.04,.08,.035,0x91b9c8);
    }
    for(let j=-10;j<=10;j++){
      block(j*.11,.474,.068,.008,.081,.004,0xe4ce86);
      block(.474,j*.11,.008,.068,.081,.004,0xe4ce86);
    }
    if(style==='bridge'||style==='cable'){
      block(0,0,2.46,.79,.081,.008,0x235b75);
      for(const s of [-1,1])block(0,s*.4,2.48,.035,.081,.068,0xc9bea6);
      for(let j=-12;j<=12;j++)block(j*.09,.268*Math.sin(12*j),.055,.008,.09,.002,0x86bac6);
    }else{
      block(0,0,1.54,.82,.081,.02,0x707b73);
      for(const s of [-1,1])for(let j=-4;j<=4;j++){
        block(j*.166,.39*s,.068,.065,.1,.13,0x436f59,.03);
      }
    }
  }
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    if (Math.abs(j)<2 && Math.abs(i)<3 || i*i+j*j>14)continue;
    if(Math.abs(i)>=2&&Math.abs(j)>=2 && state.facilities?.includes(j>0?(i>0?'hospital':'factory'):i>0?'dock':'lab'))continue;
    const h = .12+density*(.52+.48*Math.sin(82*i+j*gap+height))*1.1;
    block(i*.32,j*.32,.246,.23,.07,h,(i+j)%2?tint:0x617891);
    windows(i*.32,j*.32,.246,.23,.09,h-.02);
    const x=i*.32,z=j*.32;
    block(x,z,.251,.239,h+.07,.018,0xb8c6ca);
    if(h>.38){
      block(x,z,.17,.14,h+.088,.054,0x405761);
      block(x+.037,z,.065,.093,h+.14,.042,0xbfc0b3);
      if(detail&&h>.6){
        block(x-.05,z,.009,.009,h+.14,.17,0x80929c);
        block(x-.05,z,.02,.02,h+.31,.018,0xf58064);
      }
    }
  }
  for(const [x,y,w,h,t,col,z,d] of monument(style)){
    if(w===t && w>=16 && h>=24)windows(x*.016,z*.016,w*.016,Math.min(.76,d*.016),.08+y*.021*height,h*.021*height);
    block(x*.016,z*.016,Math.max(.018,w*.016),Math.min(.76,d*.016),.08+y*.021*height,h*.021*height,[0xe4e0d1,0x99cbe4,0xe3a865][col],Math.max(.014,t*.016));
  }
  if(style==='bridge'){
    for(const s of [-1,1]){
      block(.576*s,0,.398,.39,.086,.26,0x728496);
      for(const y of [.57,1.16,1.46]) block(.576*s,0,.351,.345,y,.035,0xb4a58a);
        for(let i=-33;i<=33;i++){
          const x=i*.036;
          const y=.62+.64*Math.pow(Math.max(0,1-Math.abs(Math.abs(x)-.58)/.58),1.8);
          block(x,.109*s,.038,.014,y,.08,0x78bace);
          if(i%3===0)block(x,.108*s,.012,.012,.458,y-.38,0xadc5d3);
        }
    }
    block(0,0,2.56,.178,.478,.012,0x465364);
  }
  for(const side of [-1,1]){
    if(state.fort){
      const h=.13*state.fort;
      block(side*1.22,0,.075,2.5,.08,h,0xb9b5a4);
      block(0,side*1.2,2.5,.075,.08,h,0xb9b5a4);
    }
  }
  for(const f of state.facilities ?? []){
    if(f==='station'){
      block(0,-1.16,.45,.31,.1,.42,0x536777);
      block(0,-1.16,.12,.12,.52,1.8,0xffffff,.035);
      for(const y of [1,1.55,2.1])block(0,-1.16,.19,.19,y,.14,0xe45532);
    }else if(f==='hospital'){
      block(.72,.86,.62,.53,.1,1,0xc5d6df);
      windows(.72,.86,.62,.53,.11,.91);
      block(.72,.86,.42,.12,1.11,.04,0xbf4641);
      block(.72,.86,.12,.42,1.11,.04,0xbf4641);
    }else if(f==='factory'){
      block(-.74,.86,.68,.56,.1,.94,0x8e9999);
      for(let j=0;j<4;j++)block(-.97+j*.15,.86,.1,.54,1.04,.114,0xa5b2ac,.025);
      windows(-.74,.86,.68,.56,.14,.75);
      for(const x of [-.88,-.64])block(x,.91,.12,.12,1,.44,0xcd8959,.09);
    }else if(f==='lab'){
      block(-.8,-.9,.65,.51,.09,1.2,0x519dc2);
      windows(-.8,-.9,.65,.51,.12,1.08);
      block(-.8,-.9,.48,.38,1.29,.24,0xc9ecfd,.21);
    }else if(f==='dock'){
      block(.8,-.91,.79,.59,.1,.06,0x2c7593);
      for(const y of [-1.1,-.77])block(.8,y,.74,.065,.16,.08,0xada899);
      block(1.13,-.91,.025,.025,.83,.7,0x485057);
      block(1.13,-.91,.095,.095,.76,.08,0xf4ad48);
      for(const x of [.6,1])block(x,-.91,.09,.09,.08,1.45,0xecaf63);
      block(.8,-.91,.95,.12,1.53,.1,0xecaf63);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const mesh = new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.13}));
  mesh.scale.setScalar(NODES[id].kind==='mega'?1.34:1.09);
  mesh.position.set(NODES[id].lon,.19,-NODES[id].lat);
  return mesh;
}
