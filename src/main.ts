import {mobileUnit} from './game/formations';
import {command} from './ui/command';
import {prefs,workspace,bind,isHeld} from './ui/workspace';
import {ministryHtml} from './ui/ministry';
import {report as reportStory,startCampaign,stopCampaign} from './game/ministry';
import { issueRelease, releases, type Release } from './game/contact';
import { AirSelection } from './ui/air';
import { reach } from './game/formations';
import { bindDrag } from './ui/drag';
import { diplomacyHtml, toll } from './ui/intel';
import { UNITS } from './data/units';
import { commandsUnit, negotiate, type Offer } from './game/presidency';
import { commission } from './game/city';
import { NODES, NODE_LIST } from './data/map';
import { printDollars,buildFort, cancelBuild, createGame, orderMove, queueBuild, startResearch, tick } from './game/engine';
import { adoptDoctrine, cancelDoctrine, resolveEvent } from './game/society';
import { clearSave, incompatibleSave, loadGame, saveGame } from './game/save';
import type { GameState } from './game/types';
import { loadFinalModels } from './render/models';
import { MapView, ModelPreview } from './render/view';
import { UI, clock, type UIState } from './ui/ui';

let state: GameState = createGame((Date.now() & 0x7fffffff) || 1);
const uiState: UIState = { node: null, picks: {}, tab: prefs.tab, speed: 0, newsSeen: 0 };
/** The pending event the player has already been shown, so it is not reopened every frame. */

let dirty = true;
let preview: ModelPreview | null = null;
let endShown = false;

const ui = new UI(uiState, {
  air:(a,v)=>{
    if(endShown)return;
    if(a==='air')air.start(state,v);
    if(a==='target')air.review(state,v);
    if(a==='launch')air.confirm(state);
    if(a==='abort')air.cancel();
  },
  strategy:(action,value)=>{
    if(endShown)return;
    if(action==='city-priority'){
      state.priorityCity=NODES[value]?.kind==='mega'?value:undefined;
      dirty=true;return;
    }
    if(action==='print'){
      const next=(state.treasury?.inflation??0)+4;
      if(!confirm('Print $1,000? Inflation rises to '+next+'%. This reduces future purchasing power and carries into reconstruction.'))return;
      printDollars(state);
    }else{
      delete state.briefing;
      state.commander=value==='offense'||value==='defense'?value:undefined;
      if(action==='briefing')ui.closeModal()
      if(state.commander){
        if(state.policy==='manual')state.policy='balanced';
        if(!uiState.speed)uiState.speed=10;
      }
      ui.toast(state.commander?'Commander active · '+value+' · Lock a stack for manual control':'Manual command');
    }
    dirty=true;
  },
  speed: (v) => { uiState.speed = v; },
  save: () => { ui.toast(saveGame(state)?'Game saved in this browser.':'Save failed. Browser storage is unavailable.'); },
  newGame: () => showStart(true),
  district: id => {
    ui.showModal(ui.districtHtml(state,id));
    preview?.dispose();
    preview=new ModelPreview(document.getElementById('preview') as HTMLCanvasElement);
    preview.showDistrict(id,state);
  },
  project: id => report(uiState.node ? commission(state,uiState.node,id) : null),
  focus: id => focusNode(id),
  summit: value=>{
    if(!state.presidency||endShown)return;
    const scroll=document.querySelector('#modal .card')?.scrollTop??0;
    if(value){
      const [key,name]=value.split('|');
      report(negotiate(state,name,key as Offer));
    }
    ui.showModal(diplomacyHtml(state),true);
    if(value)document.querySelector('#modal .card')!.scrollTop=scroll;
  },
  release:key=>{
    uiState.newsSeen=state.news.at(-1)?.id??0;
    issueRelease(state,key as Release);
    ui.closeModal();
    if(!saveGame(state))ui.toast('Save failed. Browser storage is unavailable.');
    dirty=true;
  },
  split:()=>commands.select(state.units.filter(v=>v.node===uiState.node&&commandsUnit(state,v)&&mobileUnit(v)).map(v=>v.id)),
  adjust:(type,delta)=>ui.adjust(state,type,delta),
  halt:()=>{
    const ids=ui.selectedIds(state);
    for(const u of state.units)if(ids.includes(u.id)&&u.move)u.move.path.splice(1);
    ui.toast('Selected units will halt at the next stop.');
  },
  selectDomain: domain=>{
    uiState.picks={};
    for(const u of state.units)if(u.node===uiState.node&&commandsUnit(state,u)&&UNITS[u.type].domain===domain){
      uiState.picks[u.type]=(uiState.picks[u.type]??0)+1;
    }
  },
  toggleFort:local=>{
    if(local&&uiState.node){
      const ns=state.nodes[uiState.node];
      ns.excludeFort=!ns.excludeFort;
    }else state.autoFortify=!state.autoFortify;
  },
  policy: policy => { state.policy=policy;state.productionNote=undefined; },
  priority: name => { state.productionFocus=name;state.productionNote=undefined; },
  routes: () => {view.focus(null);ui.toast('Right-click a highlighted destination')},
  order: id => sendOrder(id),
  build: (type) => report(uiState.node ? queueBuild(state, uiState.node, type) : null),
  cancel: (i) => { if (uiState.node) cancelBuild(state, uiState.node, i); },
  fortify: () => report(uiState.node ? buildFort(state, uiState.node) : null),
  research: (id) => report(startResearch(state, id)),
  info: (type) => {
    ui.showModal(ui.unitInfoHtml(type,state));
    preview?.dispose();
    preview = new ModelPreview(document.getElementById('preview') as HTMLCanvasElement);
    preview.show(type);
  },
  ministry:(action,id)=>{
    if(action==='report'||action==='suppress'){
      reportStory(state,action==='suppress');ui.closeModal();dirty=true;return;
    }
    if(action==='fund')state.press.funding=Number(id);
    if(action==='campaign'){
      const error=startCampaign(state,id);
      if(error)ui.toast(error);
    }
    if(action==='stop-campaign')stopCampaign(state,id);
    ui.showModal(ministryHtml(state),true);dirty=true;
  },
  home: ()=>ui.showModal(ui.homeHtml(state)),
  adopt: (id) => report(adoptDoctrine(state, id)),
  cancelDoctrine: () => cancelDoctrine(state),
  paper: (id) => showPaper(id),
  event: () => { if (state.event) ui.showModal(ui.eventHtml(state)); },
  choose: (i) => {
    const error = resolveEvent(state, i);
    if (error) ui.toast(error);
    else ui.closeModal();
  },
  changed: () => { dirty = true; },
});

function showPaper(id: number): void {
  const issue = state.news.find((n) => n.id === id);
  if (!issue) return;
  uiState.newsSeen = Math.max(uiState.newsSeen, id);
  ui.showModal(ui.paperHtml(issue), true);
}

/** News is passive. Only the opening and manual mega-city decisions interrupt play. */
function showArrivals(): void {
  if (ui.modalOpen) return;
  if(state.presidency&&!state.presidency.release&&state.phase==='prep'){
    ui.showModal(`<div class="press"><small>WHITE HOUSE　/　PRESS ROOM　 •　 DAY 1</small>
      <h1>What do we tell the world?</h1>
      <p>Astronomers recorded a string of lights beyond Neptune. No one has confirmed their origin. A preliminary plot puts their closest approach 120 days away.</p>
      ${Object.entries(releases).map(([key,r])=>`<button data-a="release" data-v="${key}"><b>${r.title}</b><p>“${r.body}”</p><small>${r.impact}</small></button>`).join('')}</div>`,true);
    return;
  }
  if(state.briefing&&!state.commander){
    const b=state.briefing;
    ui.showModal('<h1>'+NODES[b.node].name+(b.kind==='lost'?' has fallen':' liberated')+'</h1>'+
      '<p>Choose your response. Automatic command handles research, diplomacy, events and conventional orders.</p>'+
      '<div class="actions"><button data-a="briefing" data-v="manual">Stay in control</button><button data-a="briefing" data-v="defense">Defend cities</button><button data-a="briefing" data-v="offense">Counterattack</button></div>');
    return;
  }
  const weekly = state.news.find((n) => n.id > uiState.newsSeen);
  if (weekly && !state.commander && uiState.tab !== 'news' && weekly.id !== toasted) {
    toasted = weekly.id;
    ui.toast(`${weekly.headline} — new edition in the News tab.`);
  }
}
let toasted = 0;

function report(error: string | null): void {
  if (error) ui.toast(error);
  dirty = true;
}

const view = new MapView(document.getElementById('map')!, (node, button) => {
  if(air.mode){
    if(button===2)air.cancel();
    else if(node)air.pick(state,node);
    dirty=true;
    return;
  }
  if (button === 2) {
    if (!node) return;
    sendOrder(node);
  } else if (button === 0) {
    uiState.picks = {};
    uiState.node = node;
    if(node && view.isOverview())view.focus(node);
  }
  dirty = true;
});

const air=new AirSelection(ui,()=>{dirty=true},units=>{
  for(const u of units)if(u.move)view.recordDeparture(u.move,state.hour+acc);
});
// Selecting a different panel action leaves map targeting before dispatch.
document.addEventListener('pointerdown',e=>{
  if(!air.mode||ui.modalOpen||e.button!==0)return;
  const action=(e.target as Element).closest<HTMLElement>('[data-a]')?.dataset.a;
  if(action&&action!=='abort')air.cancel();
},true);
document.addEventListener('contextmenu',e=>{
  if(air.mode){e.preventDefault();air.cancel()}
});
const commands=command(ui,uiState,view,()=>state,()=>{dirty=true});
const dragging=bindDrag({
  view,
  current:()=>state,
  enabled:()=>!air.mode&&!ui.modalOpen && !endShown,
  selected:()=>ui.selectedIds(state),
  origin:()=>uiState.node,
  select:ids=>commands.select(ids),
  preview:commands.preview,clear:commands.clear,
  order:(ids,node,e,drop,direct)=>commands.order(node,ids,e,drop,direct),
  info:type=>document.querySelector<HTMLButtonElement>('#left [data-drag-type="'+type+'"]')?.click(),
});

function sendOrder(node:string,ids=ui.selectedIds(state)){
  if(!endShown)commands.order(node,ids);
}
function focusNode(id:string){
  document.body.classList.remove('expanded');
  if(id!==uiState.node)uiState.picks={};
  uiState.node=id;
  view.focus(id);
  dirty=true;
}
const jump=document.querySelector<HTMLSelectElement>('#jump')!;
jump.add(new Option('Find territory…',''));
for(const n of [...NODE_LIST].sort((a,b)=>a.name.localeCompare(b.name)))jump.add(new Option(n.name,n.id));
jump.onchange=()=>{if(jump.value){if(air.mode)air.pick(state,jump.value);else focusNode(jump.value)}jump.value=''};
document.getElementById('world')!.onclick=()=>view.focus(null);
document.getElementById('closer')!.onclick=()=>view.zoom(.7);
document.getElementById('farther')!.onclick=()=>view.zoom(1.43);
const layout=workspace(ui,uiState,()=>{dirty=true});
bind('Pause','SPACE',()=>{uiState.speed=uiState.speed?0:1;dirty=true});
const panKeys=[
  ['Pan left','ARROWLEFT',-1,0],['Pan right','ARROWRIGHT',1,0],
  ['Pan up','ARROWUP',0,-1],['Pan down','ARROWDOWN',0,1]
] as const;
for(const [name,key,x,y] of panKeys)bind(name,key,()=>view.pan(x,y,.02));
bind('World','HOME',()=>view.focus(null));
bind('Zoom in','=',()=>view.zoom(.75));
bind('Zoom out','-',()=>view.zoom(1.33));
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){
    if(air.mode){air.cancel();return}
    const close=document.querySelector<HTMLButtonElement>('#modal.show [data-a=close]');
    if(close)close.click();
    else if(!ui.modalOpen){commands.select([]);dirty=true;document.body.classList.remove('expanded')}
    return;
  }
});

function showStart(confirmNew = false): void {
  const saved = loadGame(), incompatible=!saved&&incompatibleSave();
  uiState.speed = 0;
  ui.showModal(`<div class="title-art"><i class="emblem"></i><div>CHAPTER　01　 /　 DEFENSE OF EARTH</div><h1>STARFORGE</h1></div>
    <p><b>Washington, D.C.　/　120 days to first contact</b></p>
    <p>As President of the United States, you command 76 of Earth’s 300 formations. Eight foreign delegations control the rest. Open Intel to negotiate a coalition before the Elven fleet arrives. Automatic production is on.</p>
    <p class="dim">Prefer a united command? Unified Earth starts with 137 formations under your control and less technology.</p>
    <div class="actions">
      ${incompatible?'<p class="warn">This save is damaged or uses an earlier map. Start a new campaign for map version 12.</p>':''}
      ${saved ? `<button id="continue">Continue (${clock(saved.hour)})</button>` : ''}
      <button id="fresh">US President</button><button id="unified">Unified Earth</button>
      ${confirmNew ? '<button data-a="close">Cancel</button>' : ''}
    </div>
    ${!confirmNew ? `<section class="ops-launch">
      <b>Theater Command</b>　<span class="dim">Combat and supply · choose First contact to fight</span>
      <div><button id="atlantic">Atlantic · Plans</button><button id="opsEarth">Unified Earth · 264</button><button id="opsUS">US President · 76</button>
      <button id="provinceMap">Province Map</button></div>
    </section>` : ''}`);
  document.getElementById('atlantic')?.addEventListener('click', () => location.assign('?map=provinces&command=unified&scenario=atlantic'))
  document.getElementById('opsEarth')?.addEventListener('click', () => location.assign('?map=provinces&command=unified'))
  document.getElementById('opsUS')?.addEventListener('click', () => location.assign('?map=provinces&command=president'))
  document.getElementById('provinceMap')?.addEventListener('click', () => location.assign('?map=provinces'))
  document.getElementById('continue')?.addEventListener('click', () => {
    state = saved!;
    begin();
    uiState.newsSeen = state.news.at(-1)?.id ?? 0;
  });
  for(const mode of ['fresh','unified'])document.getElementById(mode)?.addEventListener('click', () => {
    if((saved||incompatible)&&!confirm('Start over and replace this saved campaign?'))return;
    clearSave();
    state = createGame((Date.now() & 0x7fffffff) || 1,mode==='unified'?'unified':'president');
    begin();
  });
}

function begin(): void {
  air.cancel();
  const start=state.battles[0]??(state.presidency?'na_ny':'eu_lon');
  toasted=0;
  focusNode(start);
  if(start==='eu_lon')view.europe();
  uiState.tab=prefs.tab;
  document.body.classList.remove('expanded');
  uiState.picks = {};
  uiState.newsSeen = 0;

  acc=0;
  endShown = false;
  dirty = true;
  ui.closeModal();
}

function showEnd(): void {
  endShown = true;
  uiState.speed = 0;
  const saved=saveGame(state);
  document.body.classList.remove('expanded');
  const won = state.phase === 'won';
  ui.showModal(`<div class="ending ${won?'victory':'defeat'}"><i class="emblem"></i><div class="finale">CHAPTER 01　/　${clock(state.hour)}</div>
    <h1 class="${won ? 'good' : 'bad'}">${won ? 'EARTH IS RETAKEN' : 'EARTH HAS FALLEN'}</h1></div>
    <p>${won
      ? state.orbit.wrecks.length===0?state.endReason:`Earth’s defenses brought down the command fleet on ${clock(state.hour)}. Salvage crews recovered an interstellar drive for the space program.`
      : state.endReason}</p>
    ${toll(state)}
    ${state.orbit.wrecks.length?'<h3>Recovered technology</h3>'+state.orbit.wrecks.map(w=>w.tech+' · '+NODES[w.node].name).join('<br>'):''}
    ${saved?'':'<p class="bad">Final save failed. Check browser storage.</p>'}<p>Wartime printing　$${state.treasury?.printed??0} · Inflation　${state.treasury?.inflation??0}%</p><p>Waves faced　${state.wavesSent}　 ·　 Spires destroyed　${state.spiresDestroyed}</p>
    ${state.presidency?`<p>US-led coalition　${Object.values(state.presidency.support).filter(v=>v===100).length} of 9 members</p>`:''}
    <p>Morale　${Math.round(state.morale)}%　 ·　 Unity　${Math.round(state.unity)}%</p>
    <div class="actions"><button id="fresh">New game</button><button data-a="paper" data-v="${state.news.at(-1)?.id}">Final edition</button><button data-a="close">Review map</button></div>`);
  document.getElementById('fresh')?.addEventListener('click', () => {
    showStart(true);
  });
}

// Main loop: 1x speed is one in-game hour per second.
let last = performance.now();
let acc = 0;
let lastDraw = 0;
let holdUntil=0;
function step(){
  tick(state);
  if(state.effects?.length){
    view.showImpacts(state);
    const wreck=state.effects.find(e=>e.kind==='wreck');
    if(wreck)ui.toast('Fleet down · '+NODES[wreck.node].name+' · '+state.orbit.wrecks.at(-1)!.tech);
    if(state.effects.some(e=>e.kind.match(/^(nuclear|asteroid|fragments|wreck)$/)))holdUntil=performance.now()+3200;
  }
}
function frame(now: number): void {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (now>=holdUntil && !air.mode && uiState.speed > 0 && !dragging() && !ui.modalOpen && !endShown) {
    acc += dt * uiState.speed;
    while (acc >= 1) {
      acc -= 1;
      const previous=state.battles;
      step();
      if(!state.commander&&state.phase==='invasion'&&uiState.speed===24){uiState.speed=1;acc=0}
      dirty = true;
      const battle=state.battles.find(id=>!previous.includes(id));
      if(battle)ui.toast('Battle · '+NODES[battle].name);
      if (state.hour % 24 === 0 && !saveGame(state)) ui.toast("Autosave failed. Check browser storage.");
      if(holdUntil>now||state.briefing&&!state.commander){acc=0;break}
      if(state.phase==='won'||state.phase==='lost')break;
    }
  }
  if(now>=holdUntil&&!air.mode&&!endShown){
    if(state.phase==='won'||state.phase==='lost')showEnd();
    else showArrivals();
  }
  if (dirty && now - lastDraw > 120) {
    if (uiState.node && !NODES[uiState.node]) uiState.node = null;
    const selected=new Set(ui.selectedIds(state));
    const selection=air.mode?air.force:state.units.filter(u=>selected.has(u.id));
    const routes=air.mode?air.valid:ui.availableRoutes(state);
    const envelope=reach(state,selection);
    envelope.attacking=!!air.mode&&air.mode!=='rebase';
    if(envelope.radius||envelope.attacking)envelope.air=routes;
    if(envelope.attacking)envelope.support.clear();
    view.sync(state, uiState.node, envelope.attacking?new Set():routes,envelope,selected);
    ui.render(state);layout(state);commands.render();
    dirty = false;
    lastDraw = now;
  }
  if(!ui.modalOpen){
    let dx=0,dz=0;
    for(const [name,,x,z] of panKeys)if(isHeld(name)){dx+=x;dz+=z}
    if(dx||dz)view.pan(dx,dz,.55*Math.min(dt,.08));
  }
  view.frame(state.hour+Math.min(acc,1));
  if (ui.modalOpen && document.getElementById('preview')) preview?.frame();
  else if(preview){preview.dispose();preview=null}
  requestAnimationFrame(frame);
}

// Exposed for debugging and automated checks in the browser console.
Object.assign(window, { starforge: { get state() { return state; }, tick: (n = 1) => { for (let i = 0; i < n; i++) step(); dirty = true; } } });

loadFinalModels().then((found) => {
  if (found.length) console.info(`Starforge: loaded final models for ${found.join(', ')}`);
  dirty = true;
});
showStart();
requestAnimationFrame(frame);
