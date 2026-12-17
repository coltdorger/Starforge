import {mobileUnit} from '../game/formations';
import {ambushTerrain,digBonus,withdraw} from '../game/engine';
import {terrainText,forecastText} from './battle';
import type {Stance} from '../game/types';
import {NODES} from '../data/map';
import {UNITS} from '../data/units';
import {commandsUnit} from '../game/presidency';
import {stacks,efficiency,travelSpeed} from '../game/formations';
import {commit,detach,halt,merge,plan,planDrag,describe,type Options} from '../game/orders';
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
  const units=()=>current().units.filter(v=>commandsUnit(current(),v)&&mobileUnit(v));
  const selected=()=>{const ids=new Set(ui.selectedIds(current()));return units().filter(v=>ids.has(v.id))};
  function clear(){document.querySelector('.drop-point')?.classList.remove('drop-point');document.querySelector('.attack-point')?.classList.remove('attack-point');ghost.hidden=true;view.preview([]);document.body.classList.remove('attacking')}
  function select(ids:number[],focus=false,keep=false){
    const first=units().find(v=>ids.includes(v.id));
    if(first){u.node=first.node;if(focus)view.focus(first.node)}
    if(!keep)pool=ids;
    ui.chooseIds(ids);clear();refresh();
  }
  const ids=(g:Unit[])=>g.map(v=>v.id);
  function cycle(battle:boolean){
    const s=current(),gs=stacks(s).map(g=>g.filter(v=>commandsUnit(s,v)&&!v.move&&!v.mission&&mobileUnit(v))).filter(g=>g.length&&s.battles.includes(g[0].node)===battle);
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
  const stances:Stance[]=['standard','assault','probe','bombard','hold','defend','delay','ambush'];
  const stance=(name:Stance)=>{
    for(const v of selected()){
      if(name==='ambush'&&!ambushTerrain(v.node)){ui.toast('Ambush needs forest, mountains or urban ground.');continue}
      if(name==='bombard'&&!UNITS[v.type].range)continue;
      v.stance=name;if(name!=='bombard')delete v.bombard;
    }
    refresh();
  };
  stances.forEach((v,i)=>bind(v,'F'+(i+2),()=>stance(v)));
  let fallback=false,advanced=false;
  function dig(){for(const v of selected())if(!v.move&&UNITS[v.type].domain==='land')v.dig??=0;refresh()}
  bind('Dig in','G',dig);
  bind('Together','J',()=>{opts.together=!opts.together;refresh()});
  bind('Fallback','K',()=>{fallback=true;ui.toast('Right-click a friendly adjacent fallback.')});
  bind('Battles','B',()=>{
    const s=current(),urgency=(id:string)=>s.units.reduce((a,v)=>a+(v.node===id?v.hp*(v.faction==='human'?-1:1):0),0);
    ui.showModal('<h1>Current battles</h1>'+[...s.battles].sort((a,b)=>urgency(b)-urgency(a)).map(id=>'<button class="report" data-front="'+id+'">'+NODES[id].name+'</button>').join('')+'<button data-a="close">Close</button>');
    document.querySelectorAll<HTMLButtonElement>('[data-front]').forEach(b=>b.onclick=()=>{ui.closeModal();view.choose(b.dataset.front!);view.focus(b.dataset.front!)});
  });
  document.addEventListener('click',e=>{
    const k=(e.target as HTMLElement).dataset.battle;
    if(!k||!u.node)return;
    const here=u.node;
    if(k==='Reinforce'){
      const g=stacks(current()).filter(g=>g[0].node!==here&&g.every(v=>commandsUnit(current(),v)&&!v.move&&!v.mission&&UNITS[v.type].domain==='land'))
        .map(g=>plan(current(),ids(g),here)).filter(p=>!p.error).sort((a,b)=>a.hours-b.hours)[0];
      if(!g){ui.toast('No available land formation.');return}
      if(!prefs.confirm||confirm(describe(g.units)+' in '+g.hours+' hours?'))commit(current(),g);
    }else{
      const local=units().filter(v=>v.node===here&&!v.move&&!v.home);
      select(ids(local));
      if(k==='Retreat')withdraw(current(),local);
      else {advanced=true;render();tray.querySelector<HTMLSelectElement>('[data-'+k.toLowerCase()+']')?.focus()}
    }
    refresh();
  });
  function order(dest:string,chosen=ui.selectedIds(current()),e?:PointerEvent,drop?:number,direct=false){
    const s=current(),g=s.units.filter(v=>chosen.includes(v.id));
    if(fallback){
      fallback=false;
      if(g.some(v=>!NODES[v.node].neighbors.includes(dest))||s.nodes[dest].owner==='elven'){ui.toast('Select an adjacent friendly tile.');return}
      for(const v of g)v.fallback=dest;
      refresh();return;
    }
    const target=drop?stacks(s).find(stack=>stack.some(v=>v.id===drop)):undefined;
    if(target&&target[0].node===g[0]?.node&&commandsUnit(s,target[0])){
      const joined=[...new Set([...g,...target])],eff=efficiency(joined);
      if(eff<1&&prefs.confirm&&!confirm('Merge at '+Math.round(eff*100)+'% efficiency?'))return;
      if(merge(s,joined))select(ids(joined));
      else ui.toast('Stop at the same position before merging.');
      return;
    }
    if(opts.mode==='hold')opts.mode='move';
    const enemy=target?.find(v=>v.faction==='elven');
    const p=(direct?planDrag:plan)(s,chosen,dest,{...opts,point:e&&!drop?view.waterAt(e,dest):undefined,queue:e?.shiftKey,priority:enemy?.id});
    if(p.error){ui.toast(p.error);return}
    if(p.efficiency<1&&prefs.confirm&&!confirm('Arrival efficiency '+Math.round(p.efficiency*100)+'%. Proceed?'))return;
    commit(s,p);
    const left=chosen.length-p.units.length;
    ui.toast(p.units.length+' → '+NODES[dest].name+' · '+p.hours+'h'+(left?' · '+left+' stayed behind':'')+(u.speed?'':' · Paused · Space to resume'));
    select(ids(p.units));
  }
  function preview(chosen:number[],dest:string|null,e:PointerEvent,direct=false){
    if(!chosen.length||!dest||ui.modalOpen){if(!ghost.hidden)clear();return}
    const s=current(),marker=(document.elementFromPoint(e.clientX,e.clientY) as HTMLElement|null)?.closest<HTMLElement>('[data-stack]');
    const enemy=s.units.find(v=>v.id===Number(marker?.dataset.stack)&&v.faction==='elven');
    const p=(direct?planDrag:plan)(s,chosen,dest,{...opts,point:marker?undefined:view.waterAt(e,dest),priority:enemy?.id,queue:e.shiftKey});
    const foes=s.units.filter(v=>v.node===dest&&v.faction==='elven');
    const routes=p.units.filter(v=>v.move);
    const danger=routes.some(v=>v.move!.path.slice(0,-1).some(k=>s.nodes[k].owner==='elven'));
    view.preview(routes);
    ghost.classList.toggle('blocked',!!p.error);
    ghost.textContent=NODES[dest].name+' · '+(describe(foes)||s.nodes[dest].owner)+'\n'+(p.error??
      ((routes.some(v=>v.move?.lift==='air')?'Airlift · ':routes.some(v=>v.move?.lift==='sea')?'Sealift · ':'')+p.hours+'h · '+clock(s.hour+p.hours)+' · '+Math.round(p.efficiency*100)+'% efficiency'+
      (danger?'\nEnemy held ground en route':'')+(p.units.some(v=>v.home)?'\nFuel checked · return reserve on patrol':'')+
      (routes[0]?'\n'+routes[0].move!.path.map(id=>NODES[id].name).join(' → '):'')));
    if(direct&&!p.error){
      const stay=s.units.filter(v=>chosen.includes(v.id)&&!p.units.some(t=>t.id===v.id));
      ghost.textContent='Release to order '+p.units.length+' → '+ghost.textContent+
        (stay.length?'\nStaying behind · '+describe(stay):'');
    }
    document.querySelector('.drop-point')?.classList.remove('drop-point');
    if(direct)document.querySelector('.node-label[data-node="'+dest+'"]')?.classList.add('drop-point');
    const attack=!!foes.length||s.nodes[dest].owner==='elven';
    document.body.classList.toggle('attacking',attack);
    document.querySelector('.attack-point')?.classList.remove('attack-point');
    if(attack){
      document.querySelector('[data-node="'+dest+'"].node-label')?.classList.add('attack-point');
      if(!p.error)ghost.textContent+='\nEarth · '+describe(p.units)+'\n'+terrainText(s,dest,[...p.units,...foes])+'\n'+forecastText(s,dest,p.units);
    }
    ghost.hidden=false;
    const right=document.getElementById('right')!.getBoundingClientRect().left;
    ghost.style.left=Math.max(5,e.clientX+ghost.offsetWidth+18>right?e.clientX-ghost.offsetWidth-18:e.clientX+18)+'px';
    const bottom=tray.hidden?innerHeight-42:tray.getBoundingClientRect().top;
    ghost.style.top=Math.max(6,e.clientY+ghost.offsetHeight+20<bottom?e.clientY+16:e.clientY-ghost.offsetHeight-12)+'px';
  }
  function render(){
    const s=current();
    if(s!==game){game=s;pool=[];groups.clear();last='';fallback=false;opts.mode='move';opts.fast=false;opts.together=false;clear()}
    const g=selected(),set=new Set(ids(g));
    tray.hidden=!g.length||s.phase==='won'||s.phase==='lost';
    if(tray.hidden)document.body.style.setProperty('--tray','0px');
    if(tray.hidden){pool=[];fallback=false;clear();return}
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
    const v=g[0],foes=s.units.filter(v=>v.faction==='elven');
    const fleet=g.filter(v=>UNITS[v.type].domain==='sea'&&NODES[v.node].kind==='sea');
    const coasts=NODES[v.node].neighbors.filter(k=>NODES[k].kind!=='sea');
    const friendly=s.units.filter(t=>!g.includes(t)&&t.node===v.node&&t.faction==='human'&&UNITS[t.type].domain==='sea');
    const sea=fleet.length?`<div class="strip">
      <select aria-label="Fleet station" id="station"><option value="">Manual sailing</option>
      ${['patrol','guard','escort','blockade','screen','shadow','close','avoid'].map(k=>'<option '+(k===v.station?.kind?'selected':'')+'>'+k+'</option>').join('')}</select>
      <select id="coast" aria-label="Coast">${coasts.map(k=>'<option value="'+k+'" '+(k===v.station?.coast?'selected':'')+'>'+NODES[k].name+'</option>').join('')}</select>
      <select id="anchor" aria-label="Escort target">${friendly.map(t=>'<option value="'+t.id+'" '+(v.station?.target===t.id?'selected':'')+'>'+UNITS[t.type].name+' #'+t.id+'</option>').join('')}</select>
      <button id="assign">Assign</button><small>Right-click water · shore band 550 km</small></div>`:'';
    const battleTools=`<div class="strip">
      <select data-stance aria-label="Stance">${stances.map(k=>'<option value="'+k+'" '+(k===(v.stance??'standard')?'selected':'')+'>'+k+' '+keyFor(k)+'</option>').join('')}</select>
      <select data-priority aria-label="Priority"><option value="">Auto target</option>${[...new Set(foes.map(t=>t.type))].map(k=>'<option value="'+k+'" '+(k===v.priority?'selected':'')+'>'+UNITS[k].name+'</option>').join('')}</select>
      <select data-retreat aria-label="Retreat"><option value="">Stance rule</option>${['never','outnumbered','15','30','50','75'].map(k=>'<option '+(String(v.retreat)===k?'selected':'')+' value="'+k+'">'+k+(+k?'% loss':'')+'</option>').join('')}</select>
      <button id="fallback">Fallback ${keyFor('Fallback')}</button><button id="dig">Dig ${keyFor('Dig in')} · ${Math.round(digBonus(v)/.03)}</button>
      <button id="together" class="${opts.together?'on':''}">Together ${keyFor('Together')}</button></div>`;
    const expanded=advanced;
    const buttons=Object.keys(act).filter(k=>expanded||['Move','Advance','Hold','Clear'].includes(k));
    const html='<div class="strip"><button id="options" aria-expanded="'+expanded+'">'+(expanded?'Fewer controls':'Tactics & splits')+'</button>'+buttons.map(k=>'<button data-cmd="'+k+'" class="'+(opts.mode===k.toLowerCase()||k==='Fast'&&opts.fast||k==='Lock'&&g.every(v=>v.lock)?'on':'')+'">'+k+' '+keyFor(k)+'</button>').join('')+'</div>'+
      '<div class="tiles">'+tiles+'</div>'+(expanded?battleTools:'')+sea+'<small>'+g.length+' selected · '+(opts.fast?'Fast units go ahead':'Slowest pace '+travelSpeed(g).toFixed()+' km/h')+' · Limits 10 land / 5 air / 5 sea · '+Math.round(efficiency(g)*100)+'%</small>';
    tray.style.height=(expanded?174:142)+(fleet.length?36:0)+'px';
    document.body.style.setProperty('--tray',tray.style.height);
    if(last===html||tray.querySelector('input:focus'))return;
    last=html;tray.innerHTML=html;
    tray.querySelector<HTMLButtonElement>('#options')!.onclick=()=>{advanced=!expanded;refresh()};
    if(fleet.length)tray.querySelector<HTMLButtonElement>('#assign')!.onclick=()=>{
      const read=(id:string)=>tray.querySelector<HTMLSelectElement>('#'+id)!.value;
      const kind=read('station') as NonNullable<Unit['station']>['kind'];
      const coast=read('coast'),target=Number(read('anchor'));
      if((kind==='guard'||kind==='blockade')&&!coast||(kind==='escort'||kind==='screen')&&!target){
        ui.toast('Select a coast or a separate friendly stack.');return;
      }
      for(const ship of fleet)ship.station=kind?{kind,coast,target}:undefined;
      refresh();
    };
    if(expanded){
    tray.querySelector<HTMLSelectElement>('[data-stance]')!.onchange=e=>stance((e.target as HTMLSelectElement).value as Stance);
    tray.querySelector<HTMLSelectElement>('[data-priority]')!.onchange=e=>{for(const v of g)v.priority=(e.target as HTMLSelectElement).value||undefined;refresh()};
    tray.querySelector<HTMLSelectElement>('[data-retreat]')!.onchange=e=>{
      const k=(e.target as HTMLSelectElement).value;
      for(const v of g)v.retreat=k==='never'||k==='outnumbered'?k:+k||undefined;
      refresh();
    };
    tray.querySelector<HTMLButtonElement>('#dig')!.onclick=dig;
    tray.querySelector<HTMLButtonElement>('#together')!.onclick=()=>{opts.together=!opts.together;refresh()};
    tray.querySelector<HTMLButtonElement>('#fallback')!.onclick=()=>{fallback=true;ui.toast('Right-click an adjacent tile')};
    }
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
