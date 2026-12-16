import { commandsUnit } from '../game/presidency';
import { stackKey } from '../game/formations';
import { NODES } from '../data/map';
import { UNITS } from '../data/units';
import { previewMove } from '../game/engine';
import type { GameState } from '../game/types';
import type { MapView } from '../render/view';

interface Context {
  view: MapView;
  current(): GameState;
  enabled(): boolean;
  selected(): number[];
  origin(): string|null;
  select(node:string,ids:number[]): void;
  move(ids:number[],node:string): void;
  info(type:string): void;
}

/** Capture on window before MapControls. Empty ground still pans the map. */
export function bindDrag(ctx:Context){
  const map=document.getElementById('map')!;
  const ghost=document.createElement('div');
  ghost.className='move-preview';
  ghost.hidden=true;
  document.body.append(ghost);
  let drag: {pointer:number; x:number; y:number; ids:number[]; type:string; node:string; row:boolean; moved:boolean} | null=null;
  function end(){
    drag=null;
    ghost.hidden=true;
    document.body.classList.remove('dragging');
  }
  function destination(e:PointerEvent){
    const el=document.elementFromPoint(e.clientX,e.clientY);
    if(!el||!map.contains(el))return null;
    return el.closest<HTMLElement>('[data-node]')?.dataset.node ?? ctx.view.pick(e);
  }
  window.addEventListener('pointerdown',e=>{
    if(!ctx.enabled()||e.button!==0||!e.isPrimary||drag)return;
    const target=e.target as HTMLElement;
    const row=target.closest<HTMLElement>('[data-drag-type]')?.dataset.dragType;
    const id=Number(target.closest<HTMLElement>('[data-unit]')?.dataset.unit)||ctx.view.unitAt(e);
    const s=ctx.current();
    const u=s.units.find(u=>commandsUnit(s,u) && (row?u.node===ctx.origin()&&u.type===row:u.id===id));
    if(!u||UNITS[u.type].domain==='static')return;
    const selected=ctx.selected();
    const same=s.units.filter(v=>stackKey(s,v)===stackKey(s,u)&&UNITS[v.type].domain!=='static');
    const ids=row?(selected.includes(u.id)?selected:[u.id]):
      selected.length&&same.some(v=>selected.includes(v.id))?selected:same.map(v=>v.id);
    drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,ids,type:s.units.find(v=>v.id===ids[0])!.type,node:u.node,row:!!row,moved:false};
    e.preventDefault();
    e.stopPropagation();
    document.body.setPointerCapture(e.pointerId);
  },true);
  window.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.pointer)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
    drag.moved=true;
    document.body.classList.add('dragging');
    const dest=destination(e);
    const preview=dest?previewMove(ctx.current(),drag.ids,dest):{error:'Drop on the map'};
    const name=drag.ids.length>1?drag.ids.length+' formations':UNITS[drag.type].name;
    const eta=preview.hours??0;
    ghost.textContent=name+(dest?' → '+NODES[dest].name:'')+'\n'+(preview.error ??
      ('Est. '+Math.floor(eta/24)+'d '+eta%24+'h · '+(preview.path!.length===1?'Direct':preview.path!.length+' legs')));
    ghost.classList.toggle('blocked',!!preview.error);
    ghost.hidden=false;
    ghost.style.left=Math.max(4,Math.min(innerWidth-ghost.offsetWidth-6,e.clientX+16))+'px';
    ghost.style.top=Math.max(4,Math.min(innerHeight-ghost.offsetHeight-6,e.clientY+16))+'px';
  },true);
  window.addEventListener('pointerup',e=>{
    if(!drag||e.pointerId!==drag.pointer)return;
    e.stopPropagation();
    const d=drag;
    end();
    if(!ctx.enabled())return;
    if(!d.moved){
      if(d.row)ctx.info(d.type);
      else ctx.select(d.node,d.ids);
    }else{
      const dest=destination(e);
      if(dest&&dest!==d.node)ctx.move(d.ids,dest);
    }
  },true);
  window.addEventListener('pointercancel',end);
  window.addEventListener('blur',end);
  window.addEventListener('keydown',e=>{
    if(drag&&e.key==='Escape'){e.stopPropagation();end()}
  },true);
  return ()=>!!drag;
}
