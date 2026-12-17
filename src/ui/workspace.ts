import type {UI,UIState} from './ui';
import type {GameState} from '../game/types';
import {NODES} from '../data/map';

const storage='starforge.interface.1';
const settings={left:false,right:false,top:false,minimap:true,compass:true,controls:true,hints:true,
  edge:false,motion:matchMedia('(prefers-reduced-motion: reduce)').matches,safe:false,drag:true,confirm:true};
const defaults={...settings,leftWidth:0,rightWidth:0,scale:100,tab:'intel' as UIState['tab'],keys:{} as Record<string,string>,seen:[] as string[]};
export const prefs={...defaults};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(storage)??'{}'))}catch{}
function save(){try{localStorage.setItem(storage,JSON.stringify(prefs))}catch{}}
const bindings=new Map<string,{key:string;run:()=>void}>();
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
      b.textContent=(prefs[side]?'+':'−')+' '+keyFor(names[side]);
    }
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
  bind('Clear view','V',()=>{clear=!clear;apply()});
  function options(){
    ui.showModal(`<h1>Controls & settings</h1><div class="preferences">
    ${(Object.keys(names) as (keyof typeof settings)[]).map(k=>`<label><input type="checkbox" data-pref="${k}" ${prefs[k]?'checked':''}> ${names[k]}</label>`).join('')}
    </div><label>Interface size <input id="scale" type="range" min="90" max="120" step="5" value="${prefs.scale}"></label>
    <h3>Shortcuts · select a key to rebind</h3>
    <div class="preferences">${[...bindings.keys()].map(name=>`<button data-bind="${name}">${name}　<kbd></kbd></button>`).join('')}</div>
    <p>Tab moves between controls. Enter activates. Shift adds a stack or queues a waypoint. Right-click orders. Drag empty ground to select, middle-drag to pan. Escape clears or cancels.</p>
    <div class="actions"><button id="resetKeys">Restore defaults</button><button data-a="close">Close</button></div>`,true);
    byId('scale').oninput=e=>{prefs.scale=Number((e.target as HTMLInputElement).value);apply()};
    byId('resetKeys').onclick=()=>{prefs.keys={};prefs.seen=[];apply();options()};
    document.querySelectorAll<HTMLInputElement>('[data-pref]').forEach(b=>b.onchange=()=>{prefs[b.dataset.pref as keyof typeof settings]=b.checked;apply()});
    document.querySelectorAll<HTMLButtonElement>('[data-bind]').forEach(b=>{
      const name=b.dataset.bind!;
      b.querySelector('kbd')!.textContent=keyFor(name);
      b.onclick=()=>{
        b.textContent='Press new key…';
        window.addEventListener('keydown',e=>{
          e.preventDefault();e.stopImmediatePropagation();
          const key=normalize(e);
          if(key!=='ESCAPE'){
            const other=[...bindings.keys()].find(n=>keyFor(n)===key);
            if(other)prefs.keys[other]=keyFor(name);
            prefs.keys[name]=key;
          }
          apply();options();
        },{once:true,capture:true});
      };
    });
  }
  bind('Settings','F1',options);
  byId('shortcuts').onclick=options;
  byId('brief').onclick=options;
  function normalize(e:KeyboardEvent){return (e.ctrlKey?'CTRL+':'')+(e.key===' '?'SPACE':e.key.toUpperCase())}
  document.addEventListener('keydown',e=>{
    if(ui.modalOpen||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.metaKey||e.altKey)return;
    const key=normalize(e);
    for(const [name,b] of bindings)if(keyFor(name)===key){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)b.run();return;
    }
  },true);
  apply();
  return (s:GameState)=>{
    if(!ui.modalOpen&&prefs.tab!==u.tab){prefs.tab=u.tab;save()}
    for(const side of ['left','right'] as const)byId(side).inert=prefs[side];
    const attention=[s.event?'Decision':'',!s.doctrine?'Doctrine':'',Object.values(s.research).includes(null)?'Research':'',s.news.at(-1)?.id!>u.newsSeen?'News':''].filter(Boolean);
    byId('fold-right').dataset.badge=prefs.right?attention.join(' · '):'';
    byId('fold-left').dataset.badge=prefs.left&&s.battles.length?s.battles.length+' battles':'';
    const hint=byId('hint');
    if(!prefs.hints)hint.hidden=true;
    if(prefs.hints&&hint.hidden&&!ui.modalOpen){
      const item=[
        [s.battles.length,'Combat','Select a battle or press '+keyFor('Combat')+' to inspect the front.'],
        [Object.keys(u.picks).length,'Selection','Drag a tile to detach. Shift-right-click adds a stop.'],
        [u.node,'Map','Select a stack or box-drag across the map. Middle-drag pans.'],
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
