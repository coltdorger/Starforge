import type {UI,UIState} from './ui';
import type {GameState} from '../game/types';
import {NODES} from '../data/map';

const storage='starforge.interface.1';
const settings={left:false,right:false,top:false,minimap:true,compass:true,controls:true,hints:true,
  edge:false,motion:matchMedia('(prefers-reduced-motion: reduce)').matches,safe:false,drag:true,confirm:true};
const defaults={...settings,leftWidth:0,rightWidth:0,scale:100,tab:'intel' as UIState['tab'],keys:{} as Record<string,string>,codes:{} as Record<number,string>,seen:[] as string[]};
export const prefs={...defaults};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(storage)??'{}'))}catch{}
function save(){try{localStorage.setItem(storage,JSON.stringify(prefs))}catch{}}
const bindings=new Map<string,{key:string;run:()=>void}>();
const held=new Map<string,string>();
export const isHeld=(name:string)=>held.has(name);
export function bind(name:string,key:string,run:()=>void){bindings.set(name,{key,run})}
export const keyFor=(name:string)=>prefs.keys[name]??bindings.get(name)?.key??'';
const byId=(id:string)=>document.getElementById(id)!;
const names:Record<keyof typeof settings,string>={
  left:'Fold territory',right:'Fold command',top:'Fold resources',minimap:'Minimap',compass:'Compass',
  controls:'Map controls',hints:'First-use hints',edge:'Edge scroll',motion:'Reduced motion',safe:'Color-blind palette',
  drag:'Drag orders',confirm:'Confirm risky orders'
};

export function workspace(ui:UI,u:UIState,refresh:()=>void){
  const root=document.body;
  let clear=false;
  const sides=['left','right','top'] as const;
  const chrome=document.createElement('div');
  chrome.id='workspace';
  chrome.innerHTML=sides.map(side=>'<button id="fold-'+side+'" aria-label="'+names[side]+'"></button>'+
    (side==='top'?'':'<div class="grip" id="grip-'+side+'"></div>')).join('')+
    '<button id="shortcuts">F1</button><button id="urgent" hidden></button><div id="hint" hidden></div>';
  root.append(chrome);
  const apply=()=>{
    for(const side of sides){
      root.classList.toggle('fold-'+side,prefs[side]);
      const b=byId('fold-'+side);
      b.setAttribute('aria-expanded',String(!prefs[side]));
      b.textContent=(prefs[side]?'Show ':'Hide ')+({left:'Territory',right:'Intel',top:'Budget'})[side]+' '+keyFor(names[side]);
    }
    byId('wide').textContent=prefs.left&&prefs.right?'Restore panels':'More map';
    byId('shortcuts').textContent=keyFor('Settings');
    for(const [id,show] of [['overview',prefs.minimap],['compass',prefs.compass],['chart',prefs.controls]] as const)
      byId(id).style.display=show?'':'none';
    root.classList.toggle('clear',clear);
    root.classList.toggle('motion-off',prefs.motion);
    root.classList.toggle('safe',prefs.safe);
    root.style.setProperty('--scale',String(prefs.scale/100));
    for(const side of ['left','right'] as const){
      const width=prefs[side==='left'?'leftWidth':'rightWidth'];
      root.style.setProperty('--'+side,width?'clamp(320px,'+width+'px,35vw)':'var(--side)');
    }
    save();refresh();
  };
  for(const [i,side] of sides.entries()){
    const toggle=()=>{prefs[side]=!prefs[side];root.classList.remove('expanded');apply()};
    bind(names[side],['[',']','T'][i],toggle);
    byId('fold-'+side).onclick=toggle;
    if(side==='top')continue;
    const grip=byId('grip-'+side);
    grip.onpointerdown=e=>grip.setPointerCapture(e.pointerId);
    grip.onpointermove=e=>{
      if(!grip.hasPointerCapture(e.pointerId))return;
      prefs[side==='left'?'leftWidth':'rightWidth']=Math.max(320,Math.min(innerWidth*.35,side==='left'?e.clientX:innerWidth-e.clientX));
      apply();
    };
  }
  // Context keys reach generated controls, including choices inside dialogs.
  const layer=document.createElement('div');
  layer.id='access-keys';root.append(layer);
  let targets:HTMLElement[]=[],prefix='';
  function dismiss(){layer.replaceChildren();targets=[];prefix=''}
  function controls(){
    return [...(ui.modalOpen?byId('modal'):root).querySelectorAll<HTMLElement>('button:enabled,select:enabled,input:enabled,summary')].filter(el=>{
      const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      return r.width&&r.height&&el.contains(document.elementFromPoint(x,y));
    });
  }
  const code=(i:number)=>prefs.codes?.[i]??String.fromCharCode(65+Math.floor(i/26),65+i%26);
  function showKeys(){
    dismiss();targets=controls();
    targets.forEach((el,i)=>{
      const r=el.getBoundingClientRect(),badge=document.createElement('kbd');
      badge.textContent=code(i);
      badge.style.left=Math.max(0,r.right-21)+'px';
      badge.style.top=Math.max(0,r.top-5)+'px';
      layer.append(badge);
    });
  }
  bind('Show action keys','Z',showKeys);
  window.addEventListener('blur',dismiss);
  window.addEventListener('pointerdown',dismiss,true);
  window.addEventListener('scroll',dismiss,true);
  const wide=byId('wide');
  let prior:[boolean,boolean]|undefined;
  wide.onclick=()=>{
    if(prefs.left&&prefs.right){
      [prefs.left,prefs.right]=prior??[false,false];prior=undefined;
    }else{
      prior=[prefs.left,prefs.right];prefs.left=prefs.right=true;
    }
    root.classList.remove('expanded');apply();
  };
  bind('Clear view','V',()=>{clear=!clear;apply()});
  function options(){
    const actions=controls();
    ui.showModal(`<h1>Controls & settings</h1><div class="preferences">
    ${(Object.keys(names) as (keyof typeof settings)[]).map(k=>`<label><input type="checkbox" data-pref="${k}" ${prefs[k]?'checked':''}> ${names[k]}</label>`).join('')}
    </div><label>Interface size <input id="scale" type="range" min="90" max="120" step="5" value="${prefs.scale}"></label>
    <h3>Shortcuts · select a key to rebind</h3>
    <div class="preferences">${[...bindings.keys()].map(name=>`<button data-bind="${name}">${name}　<kbd></kbd></button>`).join('')}</div>
    <h3>Context keys</h3>
    <p>Press <kbd id="leader"></kbd> to reveal two letters on each visible control. Type the letters to activate it. Scroll for more actions and reveal again. Choose a control below to rebind its slot. Slots follow visible control order.</p>
    <div class="preferences" id="current-keys"></div>
    <p>Tab moves between controls. Enter activates. Shift adds a stack or queues a waypoint. Right-click orders. Drag a counter to order. Drag the map to pan. Shift-drag empty ground to select. Escape clears or cancels.</p>
    <div class="actions"><button id="resetKeys">Restore defaults</button><button data-a="close">Close</button></div>`,true);
    byId('leader').textContent=keyFor('Show action keys');
    actions.forEach((el,i)=>{
      const line=document.createElement('button');
      line.textContent=code(i)+' · '+(el.getAttribute('aria-label')||el.textContent?.trim()||el.id).slice(0,32);
      line.onclick=()=>{
        const chosen=prompt('Two letters for this control slot',code(i))?.toUpperCase();
        if(!chosen||!/^[A-Z]{2}$/.test(chosen))return;
        const previous=code(i);
        for(let j=0;j<676;j++)if(code(j)===chosen){prefs.codes[j]=previous;break}
        prefs.codes[i]=chosen;
        save();ui.closeModal();options();
      };
      byId('current-keys').append(line);
    });
    byId('scale').oninput=e=>{prefs.scale=Number((e.target as HTMLInputElement).value);apply()};
    byId('resetKeys').onclick=()=>{prefs.keys={};prefs.codes={};prefs.seen=[];apply();options()};
    document.querySelectorAll<HTMLInputElement>('[data-pref]').forEach(b=>b.onchange=()=>{prefs[b.dataset.pref as keyof typeof settings]=b.checked;apply()});
    document.querySelectorAll<HTMLButtonElement>('[data-bind]').forEach(b=>{
      const name=b.dataset.bind!;
      b.querySelector('kbd')!.textContent=keyFor(name);
      b.onclick=()=>{
        b.textContent='Press new key…';
        const listen=(e:KeyboardEvent)=>{
          e.preventDefault();e.stopImmediatePropagation();
          if(['Control','Shift','Alt','Meta'].includes(e.key))return;
          window.removeEventListener('keydown',listen,true);
          const key=normalize(e);
          if(key!=='ESCAPE'){
            const other=[...bindings.keys()].find(n=>keyFor(n)===key);
            if(other)prefs.keys[other]=keyFor(name);
            prefs.keys[name]=key;
          }
          apply();options();
        };
        window.addEventListener('keydown',listen,true);
      };
    });
  }
  bind('Settings','F1',options);
  byId('shortcuts').onclick=options;
  byId('brief').onclick=options;
  byId('left').addEventListener('click',e=>{
    if((e.target as Element).closest('[data-a=settings]'))options();
  });
  // Release by physical key even if modifiers changed while it was held.
  window.addEventListener('keyup',e=>{
    for(const [name,code] of held)if(code===(e.code||e.key))held.delete(name);
  },true);
  const release=()=>held.clear();
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);
  document.addEventListener('focusin',release);
  function normalize(e:KeyboardEvent){return (e.ctrlKey?'CTRL+':'')+(e.key===' '?'SPACE':e.key.toUpperCase())}
  document.addEventListener('keydown',e=>{
    if(targets.length){
      e.preventDefault();e.stopImmediatePropagation();
      prefix+=e.key.toUpperCase();
      if(/^[A-Z]$/.test(prefix)){
        for(const b of layer.children)(b as HTMLElement).hidden=!b.textContent?.startsWith(prefix);
        return;
      }
      const el=targets.find((_,i)=>code(i)===prefix);
      dismiss();
      if(el?.isConnected){el.focus();el.click()}
      return;
    }
    if(normalize(e)===keyFor('Show action keys')&&!e.altKey&&!e.metaKey&&!(e.target instanceof HTMLInputElement)){
      e.preventDefault();e.stopImmediatePropagation();showKeys();return;
    }
    if(ui.modalOpen||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.metaKey||e.altKey)return;
    const key=normalize(e);
    for(const [name,b] of bindings)if(keyFor(name)===key){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat){
        held.set(name,e.code||e.key);
        b.run();
      }
      return;
    }
  },true);
  apply();
  return (s:GameState)=>{
    if(ui.modalOpen)release();
    if(!ui.modalOpen&&prefs.tab!==u.tab){prefs.tab=u.tab;save()}
    for(const side of ['left','right'] as const)byId(side).inert=prefs[side];
    const attention=[s.event?'Decision':'',!s.doctrine?'Doctrine':'',Object.values(s.research).includes(null)?'Research':'',s.news.at(-1)?.id!>u.newsSeen?'News':''].filter(Boolean);
    byId('fold-right').dataset.badge=prefs.right?attention.join(' · '):'';
    byId('fold-left').dataset.badge=prefs.left&&s.battles.length?s.battles.length+' battles':'';
    const hint=byId('hint');
    if(!prefs.hints)hint.hidden=true;
    if(prefs.hints&&hint.hidden&&!ui.modalOpen&&!clear){
      const item=[
        [s.battles.length,'Combat','Select a battle or press '+keyFor('Combat')+' to inspect the front.'],
        [Object.keys(u.picks).length,'Selection','Drag a tile to detach. Open Tactics & splits for combat orders. Shift-right-click adds a stop.'],
        [Object.values(s.research).includes(null),'Research','Choose research on the right. Both trees can run at once.'],
        [!s.doctrine,'Doctrine','Choose a doctrine to begin training. Check exclusive branches first.'],
        [u.node&&NODES[u.node].kind==='sea','Sea','Right-click open water to sail. Pick a station and use Assign for continuous orders.'],
        [s.units.some(v=>v.node===u.node&&v.home),'Air','Choose Attack for a strike. The inner ring reserves fuel to return.'],
        [u.node&&NODES[u.node].coastal,'Port','Research Strategic Sealift for automatic crossings. Airlift connects friendly cities.'],
        [u.node&&['city','mega'].includes(NODES[u.node].kind),'City','Open city buildings for facilities. Radar adds warning time and supply trucks repair nearby troops.'],
        [s.event,'Decision','Open the decision alert to review your choices.'],
        [u.node,'Map','Drag a counter to move. Drag the map to pan. Shift-drag a box to select.'],
      ].find(([ready,id])=>ready&&!prefs.seen.includes(String(id)));
      if(item){
        hint.textContent=String(item[2]);hint.hidden=false;
        prefs.seen.push(String(item[1]));save();setTimeout(()=>hint.hidden=true,5500);
      }
    }
    const alert=byId('urgent'),node=s.asteroids?.[0]?.node??s.battles[0];
    alert.hidden=!node&&!s.event;
    alert.textContent=node?(s.asteroids?.length?'Impact '+(s.asteroids[0].hour-s.hour)+'h':'Battle')+' · '+NODES[node].name:'Decision pending';
    alert.onclick=()=>{clear=false;apply();if(!node){document.querySelector<HTMLButtonElement>('[data-a=event]')?.click();return}if(node)(byId('jump') as HTMLSelectElement).value=node;byId('jump').dispatchEvent(new Event('change'))};
  };
}
