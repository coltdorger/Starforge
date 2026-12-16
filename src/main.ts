import { commission } from './game/city';
import { NODES, NODE_LIST } from './data/map';
import { buildFort, cancelBuild, createGame, orderMove, queueBuild, startResearch, strikeSpire, tick } from './game/engine';
import { adoptDoctrine, cancelDoctrine, resolveEvent } from './game/society';
import { clearSave, loadGame, saveGame } from './game/save';
import type { GameState } from './game/types';
import { loadFinalModels } from './render/models';
import { MapView, ModelPreview } from './render/view';
import { UI, clock, type UIState } from './ui/ui';

let state: GameState = createGame((Date.now() & 0x7fffffff) || 1);
const uiState: UIState = { node: null, picks: {}, tab: 'research', speed: 0, newsSeen: 0 };
/** The pending event the player has already been shown, so it is not reopened every frame. */
let eventShown = '';
let dirty = true;
let preview: ModelPreview | null = null;
let endShown = false;

const ui = new UI(uiState, {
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
  routes: () => ui.showModal(ui.routeHtml(state), true),
  order: id => sendOrder(id),
  build: (type) => report(uiState.node ? queueBuild(state, uiState.node, type) : null),
  strike: type => {
    const node = uiState.node;
    if (!node) return;
    const effect = type === 'nuclear_missile' ? 'Destroy one Spire and spend 15 morale' : 'Deal 180 damage to one Spire';
    if (!window.confirm(`${effect} at ${NODES[node].name}? This consumes one missile.`)) return;
    const error = strikeSpire(state, node, type);
    if (!error) uiState.picks = {};
    report(error);
  },
  cancel: (i) => { if (uiState.node) cancelBuild(state, uiState.node, i); },
  fortify: () => report(uiState.node ? buildFort(state, uiState.node) : null),
  research: (id) => report(startResearch(state, id)),
  info: (type) => {
    ui.showModal(ui.unitInfoHtml(type));
    preview?.dispose();
    preview = new ModelPreview(document.getElementById('preview') as HTMLCanvasElement);
    preview.show(type);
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

/** Opens decisions and extra editions as they arrive. The game is paused while a modal is open. */
function showArrivals(): void {
  if (ui.modalOpen) return;
  if (state.event) {
    const key = `${state.event.id}@${state.event.hour}`;
    if (key !== eventShown) {
      eventShown = key;
      ui.showModal(ui.eventHtml(state));
      return;
    }
  }
  const extra = state.news.find((n) => n.kind === 'extra' && n.id > uiState.newsSeen);
  if (extra) { showPaper(extra.id); return; }
  const weekly = state.news.find((n) => n.id > uiState.newsSeen);
  if (weekly && uiState.tab !== 'news' && weekly.id !== toasted) {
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
  if (button === 2) {
    if (!node) return;
    sendOrder(node);
  } else if (button === 0) {
    if (node !== uiState.node) uiState.picks = {};
    uiState.node = node;
    if(node && view.isOverview())view.focus(node);
  }
  dirty = true;
});

function sendOrder(node:string){
  if(endShown)return;
  if(node===uiState.node){ui.toast('Select a different destination.');return}
  const ids=ui.selectedIds(state);
  const error=orderMove(state,ids,node);
  if(error)ui.toast(error);
  else {
    uiState.picks={};
    ui.toast(`${ids.length} ordered to ${NODES[node].name}`);
  }
  dirty=true;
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
jump.onchange=()=>{if(jump.value)focusNode(jump.value);jump.value=''};
document.getElementById('world')!.onclick=()=>view.focus(null);
document.getElementById('closer')!.onclick=()=>view.zoom(.7);
document.getElementById('farther')!.onclick=()=>view.zoom(1.43);
document.getElementById('brief')!.onclick=()=>ui.showModal(ui.guideHtml(),true);
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){
    const close=document.querySelector<HTMLButtonElement>('#modal.show [data-a=close]');
    if(close)close.click();
    else if(!ui.modalOpen){uiState.picks={};dirty=true;document.body.classList.remove('expanded')}
    return;
  }
  if(endShown||ui.modalOpen||e.target instanceof HTMLSelectElement||e.target instanceof HTMLButtonElement)return;
  if(e.key===' '){e.preventDefault();uiState.speed=uiState.speed?0:1;dirty=true}
  if(e.key==='Home')view.focus(null);
  if(e.key==='+'||e.key==='=')view.zoom(.75);
  if(e.key==='-')view.zoom(1.33);
});

function showStart(confirmNew = false): void {
  const saved = loadGame();
  uiState.speed = 0;
  ui.showModal(`<div class="title-art"><i class="emblem"></i><div>CHAPTER　01　 /　 DEFENSE OF EARTH</div><h1>STARFORGE</h1></div>
    <p>An Elven invasion fleet is 30 days out. They are stronger than us unit for unit, but they have never fought a modern combined army. Research, build, fortify, and then take Earth back before they learn how we fight.</p>
    <div class="actions">
      ${saved ? `<button id="continue">Continue (${clock(saved.hour)})</button>` : ''}
      <button id="fresh">${saved?'New game · replace save':'New game'}</button>
      ${confirmNew ? '<button data-a="close">Cancel</button>' : ''}
    </div>`);
  document.getElementById('continue')?.addEventListener('click', () => {
    state = saved!;
    begin();
    uiState.newsSeen = state.news.at(-1)?.id ?? 0;
  });
  document.getElementById('fresh')?.addEventListener('click', () => {
    if(saved&&!confirm('Start over and replace this saved campaign?'))return;
    clearSave();
    state = createGame((Date.now() & 0x7fffffff) || 1);
    begin();
  });
}

function begin(): void {
  const start=state.battles[0]??'eu_lon';
  toasted=0;
  focusNode(start);
  if(start==='eu_lon')view.europe();
  uiState.tab='research';
  document.body.classList.remove('expanded');
  uiState.picks = {};
  uiState.newsSeen = 0;
  eventShown = '';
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
      ? `The last Elven forces were destroyed on ${clock(state.hour)}. Now we take the fight to them. Chapter 2, the solar system, comes next.`
      : state.endReason}</p>
    ${saved?'':'<p class="bad">Final save failed. Check browser storage.</p>'}<p>Waves faced　${state.wavesSent}　 ·　 Spires destroyed　${state.spiresDestroyed}</p>
    <p>Morale　${Math.round(state.morale)}%　 ·　 Unity　${Math.round(state.unity)}%</p>
    <div class="actions"><button id="fresh">New game</button><button data-a="paper" data-v="${state.news.at(-1)?.id}">Final edition</button><button data-a="close">Review map</button></div>`);
  document.getElementById('fresh')?.addEventListener('click', () => {
    clearSave();
    state = createGame((Date.now() & 0x7fffffff) || 1);
    begin();
  });
}

// Main loop: 1x speed is one in-game hour per second.
let last = performance.now();
let acc = 0;
let lastDraw = 0;
function frame(now: number): void {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (uiState.speed > 0 && !ui.modalOpen && !endShown) {
    acc += dt * uiState.speed;
    while (acc >= 1) {
      acc -= 1;
      const previous=state.battles;
      tick(state);
      dirty = true;
      const battle=state.battles.find(id=>!previous.includes(id));
      if(battle)ui.toast('Battle · '+NODES[battle].name);
      if (state.hour % 24 === 0 && !saveGame(state)) ui.toast("Autosave failed. Check browser storage.");
      if(state.phase==='won'||state.phase==='lost'||(state.event && state.event.id+'@'+state.event.hour!==eventShown))break;
    }
  }
  if ((state.phase === 'won' || state.phase === 'lost') && !endShown) showEnd();
  else if (!endShown) showArrivals();
  if (dirty && now - lastDraw > 120) {
    if (uiState.node && !NODES[uiState.node]) uiState.node = null;
    view.sync(state, uiState.node, ui.availableRoutes(state));
    ui.render(state);
    dirty = false;
    lastDraw = now;
  }
  view.frame();
  if (ui.modalOpen && document.getElementById('preview')) preview?.frame();
  else if(preview){preview.dispose();preview=null}
  requestAnimationFrame(frame);
}

// Exposed for debugging and automated checks in the browser console.
Object.assign(window, { starforge: { get state() { return state; }, tick: (n = 1) => { for (let i = 0; i < n; i++) tick(state); dirty = true; } } });

loadFinalModels().then((found) => {
  if (found.length) console.info(`Starforge: loaded final models for ${found.join(', ')}`);
  dirty = true;
});
showStart();
requestAnimationFrame(frame);
