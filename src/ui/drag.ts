import {mobileUnit} from '../game/formations';
import {commandsUnit} from '../game/presidency';
import {stacks,stackKey} from '../game/formations';
import {UNITS} from '../data/units';
import type {GameState} from '../game/types';
import type {MapView} from '../render/view';
import {prefs} from './workspace';

interface Context {
  view:MapView;current():GameState;enabled():boolean;selected():number[];
  select(ids:number[]):void;
  order(ids:number[],dest:string,e:PointerEvent,drop?:number,direct?:boolean):void;
  clear():void;
  preview(ids:number[],dest:string|null,e:PointerEvent,direct?:boolean):void;
  info(type:string):void;
  origin():string|null;
}
export function bindDrag(ctx:Context){
  const map=document.getElementById('map')!;
  const box=document.createElement('div');box.id='box';document.body.append(box);
  let drag:{x:number;y:number;ids:number[];clickIds?:number[];moved:boolean;pan:boolean;row?:string;type?:string;tile?:boolean;box:boolean}|undefined;
  let last='',time=0;
  const idAt=(el:Element|null)=>Number(el?.closest<HTMLElement>('[data-stack]')?.dataset.stack);
  function over(e:PointerEvent){
    const el=document.elementFromPoint(e.clientX,e.clientY);
    return el&&map.contains(el)?el.closest<HTMLElement>('[data-node]')?.dataset.node??ctx.view.pick(e):null;
  }
  function visible(){
    const s=ctx.current();
    return stacks(s).flatMap(g=>{
      const el=g.flatMap(u=>Array.from(document.querySelectorAll<HTMLElement>('.stack[data-stack="'+u.id+'"]'))).find(el=>el.offsetWidth);
      if(!el)return [];
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      if(!map.contains(document.elementFromPoint(x,y)))return [];
      return [{x,y,group:g.filter(u=>commandsUnit(s,u)&&mobileUnit(u))}];
    });
  }
  function end(){
    if(drag)ctx.clear();
    drag=undefined;box.hidden=true;document.body.classList.remove('dragging')}
  end();
  map.addEventListener('contextmenu',e=>{
    if(ctx.enabled()&&ctx.selected().length){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  window.addEventListener('pointerdown',e=>{
    if(!ctx.enabled()||!e.isPrimary)return;
    const el=e.target as HTMLElement;
    const row=el.closest<HTMLElement>('[data-drag-type]')?.dataset.dragType;
    const tile=el.closest<HTMLElement>('[data-tile]')?.dataset.tile;
    if(!map.contains(el)&&!row&&!tile||el.closest('input,select'))return;
    const s=ctx.current(),selected=ctx.selected();
    if(e.button===2){
      const node=over(e);
      if(node&&selected.length){e.stopPropagation();e.preventDefault();ctx.order(selected,node,e,idAt(el))}
      return;
    }
    if(e.button!==0||e.altKey)return;
    const id=idAt(el)||ctx.view.unitAt(e);
    const unit=s.units.find(u=>mobileUnit(u)&&commandsUnit(s,u)&&(row?u.node===ctx.origin()&&u.type===row:u.id===id));
    // Labels can start a selection rectangle too. A stationary click still selects the territory.
    const group=unit?s.units.filter(u=>stackKey(s,u)===stackKey(s,unit)&&mobileUnit(u)):[];
    const ids=tile?s.units.filter(u=>u.type===tile&&selected.includes(u.id)).map(u=>u.id):
      row&&unit?[unit.id]:group.map(u=>u.id);
    const pan=!unit&&!tile&&!e.shiftKey;
    // Dragging a selected counter respects an existing split or multi-selection.
    const takeSelection=!tile&&!row&&ids.some(id=>selected.includes(id));
    drag={x:e.clientX,y:e.clientY,ids:takeSelection?selected:ids,row,type:tile??unit?.type,
      tile:!!tile,moved:false,box:!unit&&!tile&&!pan,pan};
    if(takeSelection)drag.clickIds=ids;
    e.preventDefault();e.stopPropagation();document.body.setPointerCapture(e.pointerId);
  },true);
  window.addEventListener('pointermove',e=>{
    if(!ctx.enabled())return;
    if(!drag){ctx.preview(ctx.selected(),over(e),e);return}
    const d=drag;
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<5&&!d.moved)return;
    if(d.pan){
      d.moved=true;
      ctx.view.panPixels(d.x,d.y,e.clientX,e.clientY);
      d.x=e.clientX;d.y=e.clientY;
      ctx.preview([],null,e);
      document.body.classList.add('dragging');
      return;
    }
    if(!prefs.drag&&!d.box)return;
    document.body.classList.add('dragging');
    d.moved=true;
    if(d.box){
      box.hidden=false;
      Object.assign(box.style,{left:Math.min(d.x,e.clientX)+'px',top:Math.min(d.y,e.clientY)+'px',
        width:Math.abs(d.x-e.clientX)+'px',height:Math.abs(d.y-e.clientY)+'px'});
    }else ctx.preview(d.ids,over(e),e,true);
  },true);
  window.addEventListener('pointerup',e=>{
    if(!drag)return;
    const d=drag;end();e.stopPropagation();
    if(!ctx.enabled())return;
    const selected=ctx.selected();
    if(d.pan&&d.moved)return;
    if(d.moved&&!d.box){
      const dest=over(e);
      if(dest)ctx.order(d.ids,dest,e,idAt(document.elementFromPoint(e.clientX,e.clientY)),true);
    }else if(d.row)ctx.info(d.row);
    else if(d.pan||d.box&&!d.moved){
      const node=over(e);
      if(node&&!prefs.drag&&selected.length)ctx.order(selected,node,e);
      else ctx.view.choose(node);
    }else{
      let ids=d.clickIds??d.ids;
      if(d.box)ids=visible().filter(({x,y})=>(x-d.x)*(x-e.clientX)<=0&&(y-d.y)*(y-e.clientY)<=0).flatMap(g=>g.group.map(u=>u.id));
      if(d.tile){
        document.querySelector<HTMLButtonElement>('[data-pick="'+d.type+'"]')?.dispatchEvent(new MouseEvent('click',{shiftKey:e.shiftKey}));return;
      }
      if(!d.box&&d.type===last&&performance.now()-time<350)ids=visible().flatMap(g=>g.group.filter(u=>u.type===d.type).map(u=>u.id));
      time=performance.now();last=d.type??'';
      ctx.select(e.shiftKey&&!d.box?[...selected.filter(id=>!ids.includes(id)),...ids.filter(id=>!selected.includes(id))]:ids);
    }
    ctx.preview([],null,e);
  },true);
  window.addEventListener('pointercancel',end);
  window.addEventListener('blur',end);
  window.addEventListener('keydown',e=>{if(e.key==='Escape')end()},true);
  return ()=>!!drag;
}
