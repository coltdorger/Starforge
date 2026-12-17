import {NODES} from '../data/map';
import {UNITS} from '../data/units';
import {commandsUnit} from '../game/presidency';
import {stacks,efficiency,travelSpeed} from '../game/formations';
import {commit,detach,halt,merge,plan,describe,type Options} from '../game/orders';
import {remainingHours} from '../game/engine';
import type {GameState,Unit} from '../game/types';
import type {MapView} from '../render/view';
import {bind,keyFor,prefs} from './workspace';
import {clock,type UI,type UIState} from './ui';

export function command(ui:UI,u:UIState,view:MapView,current:()=>GameState,refresh:()=>void){
  const tray=document.createElement('section'),ghost=document.createElement('div');
  tray.id='tray';ghost.className='move-preview';ghost.hidden=true;
  document.body.append(tray,ghost);
  const opts:Options={mode:'move'};
  let pool:number[]=[],active='',last='',game=current();
  const groups=new Map<number,number[]>();
  const units=()=>current().units.filter(v=>commandsUnit(current(),v)&&!v.carriedBy&&UNITS[v.type].domain!=='static');
  const selected=()=>{const ids=new Set(ui.selectedIds(current()));return units().filter(v=>ids.has(v.id))};
  function clear(){ghost.hidden=true;view.preview([]);document.body.classList.remove('attacking')}
  function select(ids:number[],focus=false,keep=false){
    const first=units().find(v=>ids.includes(v.id));
    if(first){u.node=first.node;if(focus)view.focus(first.node)}
    if(!keep)pool=ids;
    ui.chooseIds(ids);clear();refresh();
  }
  const ids=(g:Unit[])=>g.map(v=>v.id);
  function cycle(battle:boolean){
    const s=current(),gs=stacks(s).map(g=>g.filter(v=>commandsUnit(s,v)&&!v.move&&!v.mission&&UNITS[v.type].domain!=='static')).filter(g=>g.length&&s.battles.includes(g[0].node)===battle);
    const i=gs.findIndex(g=>g.some(v=>ui.selectedIds(s).includes(v.id)));
    if(gs.length)select(ids(gs[(i+1)%gs.length]),true);
  }
  bind('Idle','I',()=>cycle(false));bind('Combat','C',()=>cycle(true));
  for(let n=0;n<=9;n++){
    bind('Store '+n,'CTRL+'+n,()=>{groups.set(n,ui.selectedIds(current()));ui.toast('Group '+n+' stored')});
    bind('Recall '+n,String(n),()=>select(groups.get(n)??[],true));
  }
  const act:Record<string,()=>void>={
    Move:()=>{opts.mode='move'},Advance:()=>{opts.mode='advance'},
    Hold:()=>{opts.mode='hold';halt(selected())},
    Half:()=>select(ids(selected().slice(0,Math.ceil(selected().length/2))),false,true),
    Type:()=>select(ids(selected().filter(v=>v.type===(active||selected()[0]?.type))),false,true),
    Damaged:()=>select(ids(selected().filter(v=>v.hp<UNITS[v.type].hp)),false,true),
    Lock:()=>{const g=selected();if(g.every(v=>v.lock))g.forEach(v=>delete v.lock);else detach(current(),g)},
    Fast:()=>{opts.fast=!opts.fast},Clear:()=>select([])
  };
  const keys=['M','A','H','X','Y','D','L','F','Q'];
  function action(name:string){act[name]();last='';refresh()}
  Object.keys(act).forEach((name,i)=>bind(name,keys[i],()=>action(name)));
  function order(dest:string,chosen=ui.selectedIds(current()),e?:PointerEvent,drop?:number){
    const s=current(),g=s.units.filter(v=>chosen.includes(v.id));
    const target=drop?stacks(s).find(stack=>stack.some(v=>v.id===drop)):undefined;
    if(target&&target[0].node===g[0]?.node&&commandsUnit(s,target[0])){
      const joined=[...new Set([...g,...target])],eff=efficiency(joined);
      if(eff<1&&prefs.confirm&&!confirm('Merge at '+Math.round(eff*100)+'% efficiency?'))return;
      if(merge(s,joined))select(ids(joined));
      return;
    }
    if(opts.mode==='hold')opts.mode='move';
    const p=plan(s,chosen,dest,{...opts,queue:e?.shiftKey});
    if(p.error){ui.toast(p.error);return}
    if(p.efficiency<1&&prefs.confirm&&!confirm('Arrival efficiency '+Math.round(p.efficiency*100)+'%. Proceed?'))return;
    commit(s,p);
    ui.toast(chosen.length+' → '+NODES[dest].name+' · '+p.hours+'h');
    select(chosen);
  }
  function preview(chosen:number[],dest:string|null,e:PointerEvent){
    if(!chosen.length||!dest||ui.modalOpen){if(!ghost.hidden)clear();return}
    const s=current(),p=plan(s,chosen,dest,{...opts,queue:e.shiftKey});
    const foes=s.units.filter(v=>v.node===dest&&v.faction==='elven');
    const routes=p.units.filter(v=>v.move);
    const danger=routes.some(v=>v.move!.path.slice(0,-1).some(k=>s.nodes[k].owner==='elven'));
    view.preview(routes);
    ghost.classList.toggle('blocked',!!p.error);
    ghost.textContent=NODES[dest].name+' · '+(describe(foes)||s.nodes[dest].owner)+'\n'+(p.error??
      (p.hours+'h · '+clock(s.hour+p.hours)+' · '+Math.round(p.efficiency*100)+'% efficiency'+
      (danger?'\nEnemy held ground en route':'')+(p.units.some(v=>v.home)?'\nFuel checked · return reserve on patrol':'')+
      (routes[0]?'\n'+routes[0].move!.path.map(id=>NODES[id].name).join(' → '):'')));
    ghost.hidden=false;
    ghost.style.left=Math.max(5,Math.min(innerWidth-ghost.offsetWidth-6,e.clientX+18))+'px';
    ghost.style.top=Math.max(5,Math.min(innerHeight-ghost.offsetHeight-6,e.clientY+16))+'px';
  }
  function render(){
    const s=current();
    if(s!==game){game=s;pool=[];groups.clear();last='';clear()}
    const g=selected(),set=new Set(ids(g));
    tray.hidden=!g.length||s.phase==='won'||s.phase==='lost';
    document.body.style.setProperty('--tray',tray.hidden?'0px':'136px');
    if(tray.hidden){pool=[];clear();return}
    if(g.some(v=>!pool.includes(v.id)))pool=ids(g);
    const available=units().filter(v=>pool.includes(v.id));
    const types=[...new Set(available.map(v=>v.type))];
    if(!types.includes(active))active=types[0];
    const tiles=types.map(type=>{
      const all=available.filter(v=>v.type===type),take=all.filter(v=>set.has(v.id));
      const hp=Math.round(all.reduce((a,v)=>a+v.hp,0)*100/UNITS[type].hp/all.length);
      const v=take[0]??all[0];
      return `<div class="tile" data-tile="${type}"><button data-pick="${type}"><img src="/units/${type}.webp" alt="">${UNITS[type].name}</button>
        <div><input aria-label="${type} count" type="number" min="0" max="${all.length}" value="${take.length}"> /${all.length} · ${hp}% · ${v.mission?.order??(v.move?remainingHours(s,v)+'h':s.battles.includes(v.node)?'Fighting':'Idle')}</div></div>`;
    }).join('');
    const html='<div class="strip">'+Object.keys(act).map(k=>'<button data-cmd="'+k+'" class="'+(opts.mode===k.toLowerCase()||k==='Fast'&&opts.fast||k==='Lock'&&g.every(v=>v.lock)?'on':'')+'">'+k+' '+keyFor(k)+'</button>').join('')+'</div>'+
      '<div class="tiles">'+tiles+'</div><small>'+g.length+' selected · '+(opts.fast?'Fast units go ahead':'Slowest pace '+travelSpeed(g).toFixed()+' km/h')+' · Limits 10 land / 5 air / 5 sea · '+Math.round(efficiency(g)*100)+'%</small>';
    if(last===html||tray.querySelector('input:focus'))return;
    last=html;tray.innerHTML=html;
    tray.querySelectorAll<HTMLButtonElement>('[data-cmd]').forEach(b=>b.onclick=()=>action(b.dataset.cmd!));
    tray.querySelectorAll<HTMLElement>('[data-tile]').forEach(tile=>{
      const t=tile.dataset.tile!,all=available.filter(v=>v.type===t);
      const field=tile.querySelector('input')!;
      const update=(n:number)=>{
        active=t;field.blur();
        select(ids([...g.filter(v=>v.type!==t),...all.slice(0,Math.max(0,n))]),false,true);
      };
      tile.onmouseenter=()=>active=t;
      tile.querySelector('button')!.onclick=e=>update(e.shiftKey?all.length:1);
      field.onchange=()=>update(+field.value);
      field.onkeydown=e=>{if(e.key==='Enter')field.blur()};
      tile.onwheel=e=>{e.preventDefault();update(+field.value-Math.sign(e.deltaY))};
    });
  }
  return {select,order,preview,render,clear};
}
