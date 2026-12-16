import { NODES } from './data/map';
import { buildFort, cancelBuild, createGame, orderMove, queueBuild, startResearch, tick } from './game/engine';
import { clearSave, loadGame, saveGame } from './game/save';
import type { GameState } from './game/types';
import { loadFinalModels } from './render/models';
import { MapView, ModelPreview } from './render/view';
import { UI, clock, type UIState } from './ui/ui';

let state: GameState = createGame((Date.now() & 0x7fffffff) || 1);
const uiState: UIState = { node: null, picks: {}, tab: 'research', speed: 0 };
let dirty = true;
let preview: ModelPreview | null = null;
let endShown = false;

const ui = new UI(uiState, {
  speed: (v) => { uiState.speed = v; },
  save: () => { saveGame(state); ui.toast('Game saved in this browser.'); },
  newGame: () => showStart(true),
  build: (type) => report(uiState.node ? queueBuild(state, uiState.node, type) : null),
  cancel: (i) => { if (uiState.node) cancelBuild(state, uiState.node, i); },
  fortify: () => report(uiState.node ? buildFort(state, uiState.node) : null),
  research: (id) => report(startResearch(state, id)),
  info: (type) => {
    ui.showModal(ui.unitInfoHtml(type));
    preview?.dispose();
    preview = new ModelPreview(document.getElementById('preview') as HTMLCanvasElement);
    preview.show(type);
  },
  changed: () => { dirty = true; },
});

function report(error: string | null): void {
  if (error) ui.toast(error);
  dirty = true;
}

const view = new MapView(document.getElementById('map')!, (node, button) => {
  if (button === 2) {
    if (!node) return;
    const ids = ui.selectedIds(state);
    const error = orderMove(state, ids, node);
    if (error) ui.toast(error);
    else if (ids.length) uiState.picks = {};
  } else if (button === 0) {
    if (node !== uiState.node) uiState.picks = {};
    uiState.node = node;
  }
  dirty = true;
});

function showStart(confirmNew = false): void {
  const saved = loadGame();
  uiState.speed = 0;
  ui.showModal(`<h1>STARFORGE</h1>
    <p class="dim">Chapter 1: Defense of Earth</p>
    <p>An Elven invasion fleet is 30 days out. They are stronger than us unit for unit, but they have never fought a modern combined army. Research, build, fortify, and then take Earth back before they learn how we fight.</p>
    <div class="actions">
      ${saved ? `<button id="continue">Continue (${clock(saved.hour)})</button>` : ''}
      <button id="fresh">New game</button>
      ${confirmNew ? '<button data-a="close">Cancel</button>' : ''}
    </div>`);
  document.getElementById('continue')?.addEventListener('click', () => { state = saved!; begin(); });
  document.getElementById('fresh')?.addEventListener('click', () => {
    clearSave();
    state = createGame((Date.now() & 0x7fffffff) || 1);
    begin();
  });
}

function begin(): void {
  uiState.node = null;
  uiState.picks = {};
  endShown = false;
  dirty = true;
  ui.closeModal();
}

function showEnd(): void {
  endShown = true;
  uiState.speed = 0;
  saveGame(state);
  const won = state.phase === 'won';
  ui.showModal(`<h1 class="${won ? 'good' : 'bad'}">${won ? 'EARTH IS RETAKEN' : 'EARTH HAS FALLEN'}</h1>
    <p>${won
      ? `The last Elven forces were destroyed on ${clock(state.hour)}. Now we take the fight to them. Chapter 2, the solar system, comes next.`
      : 'All six mega cities are in Elven hands.'}</p>
    <div class="actions"><button id="fresh">New game</button><button data-a="close">Look at the map</button></div>`);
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
  if (uiState.speed > 0 && !ui.modalOpen) {
    acc += dt * uiState.speed;
    while (acc >= 1) {
      acc -= 1;
      tick(state);
      dirty = true;
      if (state.hour % 24 === 0) saveGame(state);
    }
  }
  if ((state.phase === 'won' || state.phase === 'lost') && !endShown) showEnd();
  if (dirty && now - lastDraw > 120) {
    if (uiState.node && !NODES[uiState.node]) uiState.node = null;
    view.sync(state, uiState.node);
    ui.render(state);
    dirty = false;
    lastDraw = now;
  }
  view.frame();
  if (ui.modalOpen) preview?.frame();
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
