// DOM interface: top bar, territory panel, research and event panel, and modals.
// It reads GameState and reports clicks through the handlers; it never changes state itself.

import {trend,breakdown} from './ministry';
import { airRow } from './air';
import { combatRadius, SERVICE, missile } from '../game/air';
import { commandsUnit, governs, commandOf } from '../game/presidency';
import { intelHtml } from './intel';
import type { Policy } from '../game/types';
import { contactStage } from '../game/contact';
import { occupationTime,occupationType,remainingHours } from '../game/engine';
import { efficiency,travelSpeed,reach } from '../game/formations';
import {captureHours,manpower,mobilized,pledged,pledgeName,requirements,strain} from '../game/resistance';
import { badges } from './insignia';
import { facilities, projectBlock, factoryRate } from '../game/city';
import { getMods, moraleCombat, moraleEconomy, moraleTarget, unityCombat, unityEconomy, unityTarget } from '../game/society';
import { MEGA_CITIES, NODES } from '../data/map';
import { TERRAIN } from '../data/terrain';
import { TECHS, TECH_LIST } from '../data/tech';
import { DOCTRINES, DOCTRINE_LIST, type DoctrineBranch } from '../data/doctrines';
import { EVENTS, EVENT_TIMEOUT } from '../data/events';
import { HUMAN_UNITS, UNITS } from '../data/units';
import {
  fortStatus, destinations, CAPTURE_HOURS, STAGE_NAMES, buildBlock, defenseBonus, elvenStage, fortBlock, fortCap, fortCost,
  incomePerDay, landingDefense, regionalWarning, megaCount, nodeYield, researchBlock, unitsIn, visibleLandings,
} from '../game/engine';
import {
  PAPER_NAME, doctrineBlock, doctrineClosed, effectsText, moraleLabel, optionBlock, unityLabel,
} from '../game/society';
import type { GameState, NewsIssue, UnitDef } from '../game/types';

export interface UIState {
  node: string | null;
  /** Unit type -> how many of the player's units of that type are selected in the territory. */
  picks: Record<string, number>;
  tab: 'intel' | 'research' | 'doctrine' | 'news' | 'log';
  speed: number;
  /** Highest newspaper issue id the player has opened or been shown. */
  newsSeen: number;
}

export interface Handlers {
  air(a:string,v:string):void;
  speed(v: number): void;
  save(): void;
  newGame(): void;
  district(id:string):void;
  project(id:string):void;
  focus(node:string):void;
  order(node:string):void;
  build(type: string): void;
  cancel(index: number): void;
  toggleFort(local:boolean):void;
  fortify(): void;
  research(id: string): void;
  info(type: string): void;
  adopt(id: string): void;
  ministry(action:string,id:string):void;
  home(): void;
  cancelDoctrine(): void;
  paper(id: number): void;
  event(): void;
  choose(index: number): void;
  summit(offer?:string): void;
  release(key:string):void;
  adjust(type:string,delta:number):void;
  split():void;
  halt():void;
  selectDomain(domain:string): void;
  policy(value:Policy): void;
  priority(name:string): void;
  routes(): void;
  changed(): void;
}

const fmt = (n: number) => Math.floor(n).toLocaleString();
const pct = (n: number) => `${Math.round(n * 100)}%`;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function clock(hour: number): string {
  return `Day ${Math.floor(hour / 24) + 1}, ${String(hour % 24).padStart(2, '0')}:00`;
}

function duration(hours: number): string {
  const d = Math.floor(hours / 24), h = hours % 24;
  return d ? `${d}d ${h}h` : `${h}h`;
}

function costText(d: UnitDef,s:GameState): string {
  const c = {...d.cost,manpower:manpower(s,d.cost.manpower)};
  return [`${c.credits}c`, c.manpower && `${c.manpower} mp`, c.materials && `${c.materials} mat`, c.energy && `${c.energy} en`].filter(Boolean).join(' · ');
}

export class UI {
  private top = document.getElementById('topbar')!;
  private left = document.getElementById('left')!;
  private right = document.getElementById('right')!;
  private toastEl = document.getElementById('toast')!;
  private modal = document.getElementById('modal')!;
  private toastTimer = 0;
  private category = 'All';
  private buildings = false;
  private territory: string|null = null;
  private theater='';
  private last = { top: '', left: '', right: '' };

  constructor(private ui: UIState, private h: Handlers) {
    // Panels are re-rendered several times a second, so act on pointerdown: a click can be
    // lost if the element is replaced between press and release.
    const activate = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
      if (!el || (el as HTMLButtonElement).disabled) return;
      this.act(el.dataset.a!, el.dataset.v ?? '');
    };
    document.body.addEventListener('pointerdown', activate);
    document.body.addEventListener('click', e => { if (e.detail === 0) activate(e); });
  }

  private act(a: string, v: string): void {
    const u = this.ui;
    switch (a) {
      case 'air':case 'target':case 'launch':case 'abort':this.h.air(a,v);break;
      case 'speed': this.h.speed(Number(v)); break;
      case 'save': this.h.save(); break;
      case 'new': this.h.newGame(); break;
      case 'buildings': this.buildings=!this.buildings;break;
      case 'district': this.h.district(v);break;
      case 'project': this.h.project(v);break;
      case 'focus': this.h.focus(v);break;
      case 'summit':this.h.summit();break;
      case 'offer':this.h.summit(v);break;
      case 'auto-fort': case 'exclude-fort':this.h.toggleFort(a==='exclude-fort');break;
      case 'policy': this.h.policy(v as Policy); break;
      case 'priority': this.h.priority(v);break;
      case 'theater': this.theater=this.theater===v?'':v;break;
      case 'routes': this.h.routes(); break;
      case 'dispatch': this.closeModal(); this.h.order(v); break;
      case 'order': this.h.order(v);break;
      case 'category': this.category = v; break;
      case 'build': this.h.build(v); break;
      case 'cancel': this.h.cancel(Number(v)); break;
      case 'fort': this.h.fortify(); break;
      case 'research': this.h.research(v); break;
      case 'info': this.h.info(v); break;
      case 'ministry':case 'fund':case 'campaign':case 'stop-campaign':case 'report':case 'suppress':
        this.h.ministry(a,v);break;
      case 'home': this.h.home();break;
      case 'adopt': {
        const d=DOCTRINES[v];
        if(!d.excludes.length){this.h.adopt(v);break}
        const closed = new Set(d.excludes);
        for (let count = -1; count!==closed.size;) {
          count=closed.size;
          for(const other of DOCTRINE_LIST)if(other.requires.some(key=>closed.has(key)))closed.add(other.id);
        }
        this.showModal(`<p class="human">DOCTRINE · ${d.days} DAYS</p><h1>${d.name}</h1><p>${d.effect}</p>
          <p>${esc(d.desc)}</p><h3>Paths closed by this choice</h3>
          <p class="warn">${[...closed].map(id=>DOCTRINES[id].name).join(' · ')}</p>
          <p>Cancel before adoption finishes to reopen these paths. Canceling loses time invested.</p>
          <div class="actions"><button data-a="commit" data-v="${v}">Begin adoption</button><button data-a="close">Go back</button></div>`);
        break;
      }
      case 'commit': this.closeModal();this.h.adopt(v);break;
      case 'cancel-doctrine': this.h.cancelDoctrine(); break;
      case 'paper': this.h.paper(Number(v)); break;
      case 'event': this.h.event(); break;
      case 'choose': this.h.choose(Number(v)); break;
      case 'expand': document.body.classList.toggle('expanded');this.right.scrollTop=0;break;
      case 'tab': u.tab = v as UIState['tab']; this.right.scrollTop=0;break;
      case 'plus': this.h.adjust(v,1);break;
      case 'split': this.h.split();break;
      case 'halt':this.h.halt();break;
      case 'clear-split':
        for(const el of this.modal.querySelectorAll<HTMLInputElement>('input[name=formation]'))el.checked=false;
        break;
      case 'detach':{
        const ids=Array.from(this.modal.querySelectorAll<HTMLInputElement>('input[name=formation]:checked'),e=>Number(e.value));
        this.chooseIds(ids);
        this.closeModal();
        break;
      }
      case 'range': u.picks={[v]:1};this.closeModal();break;
      case 'minus':this.h.adjust(v,-1);break;
      case 'release': this.h.release(v);break;
      case 'domain':this.h.selectDomain(v);break;
      case 'all': u.picks = { '*': 1 }; break;
      case 'none': u.picks = {}; break;
      case 'close': this.closeModal(); break;
    }
    this.h.changed();
  }

  toast(msg: string): void {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), 3500);
  }

  showModal(html: string, wide = false): void {
    this.modal.innerHTML = `<div class="card${wide ? ' wide' : ''}">${html}</div>`;
    this.modal.classList.add('show');
    for(const child of document.querySelectorAll<HTMLElement>('body > :not(#modal):not(script)'))child.inert=true;
    this.modal.tabIndex=-1;this.modal.focus();
  }

  closeModal(): void {
    this.modal.classList.remove('show');
    for(const child of document.querySelectorAll<HTMLElement>('body > [inert]'))child.inert=false;
    this.modal.innerHTML = '';
  }

  get modalOpen(): boolean {
    return this.modal.classList.contains('show');
  }

  render(s: GameState): void {
    if(this.territory!==this.ui.node){
      this.territory=this.ui.node;this.left.scrollTop=0;this.buildings=false;this.category='All';
    }
    document.body.classList.toggle('finished',s.phase==='won'||s.phase==='lost');
    this.set('top', this.top, this.topHtml(s));
    this.set('left', this.left, this.leftHtml(s));
    this.set('right', this.right, this.rightHtml(s));
    this.right.dataset.tab=this.ui.tab;
    if(s.phase==='won'||s.phase==='lost'){
      for(const button of document.querySelectorAll<HTMLButtonElement>('button[data-a]')){
        if(['air','summit','offer','auto-fort','exclude-fort','policy','priority','speed','build','strike','cancel','adopt','research','project','fort','order','halt','split','range','domain','minus','plus','all','none','cancel-doctrine','event'].includes(button.dataset.a!))button.disabled=true;
      }
    }
    this.right.querySelector('[data-a=expand]')?.setAttribute('aria-expanded',String(document.body.classList.contains('expanded')));
  }

  private set(key: 'top' | 'left' | 'right', el: HTMLElement, html: string): void {
    if (this.last[key] === html) return;
    this.last[key] = html;
    const scroll = el.scrollTop;
    const focus = document.activeElement as HTMLElement;
    const match = el.contains(focus) && focus.dataset.a ? [focus.dataset.a,focus.dataset.v] : null;
    const expandedIndustry=el.querySelector('details.industry[open]')?.getAttribute('data-city');
    const budgetOpen=!!el.querySelector('.intel details[open]');
    el.innerHTML = html;
    if(expandedIndustry)el.querySelector('details.industry[data-city="'+expandedIndustry+'"]')?.setAttribute('open','');
    if(budgetOpen)el.querySelector('.intel details')?.setAttribute('open','');
    if(match)Array.from(el.querySelectorAll<HTMLElement>('[data-a]')).find(b=>b.dataset.a===match[0]&&b.dataset.v===match[1])?.focus({preventScroll:true});
    el.scrollTop = scroll;
  }

  private topHtml(s: GameState): string {
    const inc = incomePerDay(s), r = s.resources;
    const res = (name: string, have: number, per: number) =>
      `<span class="res"><label>${name}</label> <b>${fmt(have)}</b> <small class="${per < 0 ? 'neg' : ''}">${per >= 0 ? '+' : ''}${Math.round(per)}/d</small></span>`;
    const speeds = [0, 1, 2, 5, 10, ...(s.phase==='prep'?[24]:[])].map((v) =>
      `<button data-a="speed" data-v="${v}" class="${this.ui.speed === v ? 'on' : ''}">${v === 0 ? 'Pause' : v + 'x'}</button>`).join('');
    let status: string;
    if (s.phase === 'prep') status = `<span class="status prep">${s.presidency?contactStage(s).title:'Elven fleet'} · ${duration(s.invasionHour - s.hour)}</span>`;
    else status = `<span class="status invasion">Elven: ${esc(STAGE_NAMES[elvenStage(s)])} · Mega cities held ${megaCount(s, 'human')}/${MEGA_CITIES.length}</span>`;
    if(s.phase==='won'||s.phase==='lost')status=`<span class="status">${s.phase==='won'?'Earth is retaken':'Earth has fallen'} · Map review</span>`;
    return `<div class="economy"><span class="brand"><i class="emblem"></i>STARFORGE</span>
      ${res('Credits', r.credits, inc.credits)}${res('Manpower', r.manpower, inc.manpower)}
      ${res('Materials', r.materials, inc.materials)}${res('Energy', r.energy, inc.energy)}
      <span class="res"><label>Research</label> <b>${Math.round(inc.research)}</b><small>/d</small></span>
      ${this.meter('Morale', s.morale, moraleLabel(s.morale)+trend(s,'morale'))}${this.meter('Unity', s.unity, unityLabel(s.unity)+trend(s,'unity'))}
      <div class="file"><button data-a="save">Save</button><button data-a="new">New game</button></div></div>
      <div class="timeline"><strong>${clock(s.hour)}</strong>${speeds}
      ${s.event ? `<button class="alert" data-a="event">Decision needed: ${esc(EVENTS[s.event.id].title)} (${EVENT_TIMEOUT - (s.hour - s.event.hour)}h)</button>` : ''}
      ${s.exileUntil?'<b class="bad">Exile · '+(s.exileUntil-s.hour)+'h</b>':''}
      ${(s.asteroids??[]).map(a=>'<b class="bad">☄ '+NODES[a.node].name+' '+(a.hour-s.hour)+'h</b>').join('')}
      ${Object.values(s.nodes).some(ns=>ns.fallout)?'<b class="bad">☢ Fallout</b>':''}
      ${s.shortage ? '<span class="bad">Shortage: units fight at 75%</span>' : ''}
      ${status}<span class="chapter">CHAPTER 01　 /　 DEFENSE OF EARTH</span></div>`;
  }

  private meter(name: string, value: number, label: string): string {
    const cls = value >= 50 ? 'good' : value >= 25 ? 'warn' : 'bad';
    return `<button data-a="home" class="res meter" title="${name}: ${label}" style="--amount:${pct(value/100)}"><label>${name}</label> <b class="${cls}">${Math.round(value)}%</b> <small>${label}</small></button>`;
  }

  /** The player's units selected in the current territory, as unit ids. */
  selectedIds(s: GameState): number[] {
    if (!this.ui.node) return [];
    const mine = unitsIn(s, this.ui.node, 'human').filter(u=>commandsUnit(s,u));
    if (this.ui.picks['*']) return mine.filter((u) => UNITS[u.type].domain !== 'static').map((u) => u.id);
    const ids: number[] = [];
    for (const [type, n] of Object.entries(this.ui.picks)) {
      if(type.startsWith('@')){
        const id=Number(type.slice(1));
        if(mine.some(u=>u.id===id))ids.push(id);
        continue;
      }
      ids.push(...mine.filter((u) => u.type === type).slice(0, n).map((u) => u.id));
    }
    return ids;
  }

  chooseIds(ids:number[]){
    this.ui.picks=Object.fromEntries(ids.map(id=>['@'+id,1]));
  }
  adjust(s:GameState,type:string,delta:number){
    const ids=new Set(this.selectedIds(s));
    const unit=s.units.find(u=>u.node===this.ui.node&&commandsUnit(s,u)&&u.type===type&&ids.has(u.id)===(delta<0));
    if(unit){
      if(delta<0)ids.delete(unit.id);else ids.add(unit.id);
    }
    this.chooseIds([...ids]);
  }
  openSplit(s:GameState){
    const selected=new Set(this.selectedIds(s));
    const units=s.units.filter(u=>u.node===this.ui.node&&commandsUnit(s,u)&&UNITS[u.type].domain!=='static');
    this.showModal(`<div class="split"><small>${NODES[this.ui.node!].name.toUpperCase()}　 /　 ${units.length} MOBILE</small>
      <h1>Split stack</h1><p>Choose the formations to detach. Give them a destination on the map. The others keep their orders.</p>
      <div class="manifest">${units.map(u=>`<label><input type="checkbox" name="formation" value="${u.id}" ${selected.has(u.id)?'checked':''}>
        <img alt="" src="/units/${u.type}.webp"><span><b>${UNITS[u.type].name}</b>　#${u.id}<br>
        <small>${u.move?'→ '+NODES[u.move.path.at(-1)!].name:'Stationed'} · ${Math.ceil(u.hp)}/${UNITS[u.type].hp} HP</small></span></label>`).join('')}</div>
      <div class="actions"><button data-a="detach">Select detachment</button><button data-a="clear-split">Clear all</button><button data-a="close">Cancel</button></div></div>`,true);
  }

  availableRoutes(s: GameState) {
    const ids = new Set(this.selectedIds(s));
    return destinations(s.units.filter(u => ids.has(u.id)),s);
  }

  routeHtml(s: GameState) {
    const from = NODES[this.ui.node!];
    const routes = [...this.availableRoutes(s)].sort((a,b) => NODES[a].name.localeCompare(NODES[b].name));
    return `<h1>Move from ${from.name}</h1>
      <p>${this.selectedIds(s).length} selected · Choose a destination to issue the order.</p>
      <div class="route-grid">${routes.map(id => `<button data-a="dispatch" data-v="${id}">${NODES[id].name}${s.nodes[id].owner === 'elven' ? ' · Enemy' : ''}</button>`).join('')}</div>
      <div class="actions"><button data-a="close">Cancel</button></div>`;
  }

  districtHtml(s:GameState,id:string){
    const ns=s.nodes[id];
    return `<div class="panorama" style="--vista:url('/earth/${id}.webp')"><label>District overview</label><h2>${NODES[id].name}</h2></div>
      <canvas id="preview" width="440" height="275"></canvas>
      <p>Fortification level ${ns.fort}　·　${ns.facilities?.length??0} buildings</p>
      ${(ns.facilities??[]).map(key=>`<p><b>${facilities[key].name}</b>　${facilities[key].effect}</p>`).join('')}
      ${ns.project?`<p>Building ${facilities[ns.project.id].name} · ${duration(ns.project.left)} remaining</p>`:''}
      <p class="dim">City buildings appear as construction finishes.</p>
      <div class="actions"><button data-a="close">Return to map</button></div>`;
  }

  homeHtml(s:GameState){
    const delta=(n:number)=> (n>=1?'+':'')+Math.round((n-1)*1000)/10+'%';
    return `<h1>Home front</h1><button data-a="ministry">Ministry of Information</button>
      <h3>Morale · ${Math.round(s.morale)}% · ${moraleLabel(s.morale)}</h3>
      ${breakdown(s,'morale')}
      <p>Combat ${delta(moraleCombat(s))}　·　Credits and manpower ${delta(moraleEconomy(s))}</p>
      <p>Current target ${Math.round(moraleTarget(s))}%. Hold mega cities and liberate occupied territories to raise it. Strikes can begin below 25%. ${pledged(s)?'The pledge prevents capitulation.':'Zero morale ends the war.'}</p>
      <h3>Unity · ${Math.round(s.unity)}% · ${unityLabel(s.unity)}</h3>
      ${breakdown(s,'unity')}
      <p>Combat ${delta(unityCombat(s))}　·　Materials and research ${delta(unityEconomy(s))}</p>
      <p>Current target ${Math.round(unityTarget(s))}%. Doctrines shape the alliance. Respond to events before time runs out.</p>
      <h3>This week</h3><p>Earth losses　${s.week.humanLosses}　·　Elven losses　${s.week.elvenLosses}　·　Spires destroyed　${s.week.spires}</p>
      ${s.shortage?'<p class="bad">Shortage in effect. Repairs paused and attack reduced by 25%.</p>':''}
      <div class="actions"><button data-a="close">Return to command</button></div>`;
  }

  guideHtml(): string {
    return `<h1>Command guide</h1>
      <h3>01　Prepare for the invasion</h3>
      <p>As US President, open the Coalition summit from Intel to seek leadership. Offer talks, aid or a summit. Each delegation joins at 100% support. Allied formations then accept movement orders. Intel shows regional strengths and manages recruitment. Choose a priority region or let the manager allocate worldwide. Manual stops new contracts. Existing orders can be canceled for a refund. Research licenses new production of advanced units already deployed. Choose a city on the map or use Find territory. Pick a unit name for details and its cost to start production. Build facilities to specialize each city. Research and military projects share research income.</p>
      <h3>02　Deploy your forces</h3>
      <p>Click a stack to select its mobile units. Split stack lets you choose individual formations. Units merge automatically when they arrive together. Above 10 land, 5 sea or 5 air formations, larger groups lose combat efficiency and surface groups also lose speed. Solid orange borders show combat reach. The inner turquoise line shows combat radius. The dashed blue line shows rebase range. Cyan rings mark move destinations and red rings mark strike targets. Move to a base to rebase, or elsewhere to patrol until recalled or low on fuel. Aircraft fly directly at their own speeds.</p>
      <p>Drag a stack or its 3D model to move the group. Drag one unit name to move it separately. Pick + or All to drag a group together. You can also right-click a destination or open All destinations. Underlined locations are reachable. Surface groups move at the slowest member’s speed. Friendly roads give ground groups 80% extra speed. Ships carry six land units per transport, airlifts carry three. Airborne squads cross independently.</p>
      <h3>03　Hold the line</h3>
      <p>Combat resolves hourly. Pair infantry with direct-fire armor for 15% more ground damage. Ranged units support the next territory but fight at half strength up close. Keep support trucks behind the front. Shortages suspend repairs.</p>
      <p>Capture takes ${CAPTURE_HOURS} hours without defenders. Destroy all Spires to stop later waves. Reinforcements already within 72 hours will still arrive. Eliminate every invader and reclaim all territory to win. Losing all six mega cities or all morale ends the campaign unless Never Surrender is adopted.</p>
      <h3>Controls</h3><p>Space pauses or resumes. Home fits the world. + and − zoom. Escape clears a selection or closes a panel. Choose the small world map to jump to a region.</p>
      <div class="actions"><button data-a="close">Return to command</button></div>`;
  }

  private leftHtml(s: GameState): string {
    const id = this.ui.node;
    if (!id) {
      return `<h2>Earth</h2><p class="dim">Chapter 1: Defense of Earth</p>
        <h3>How to play</h3>
        <p>Left-click a territory to select it. Drag to pan, scroll to zoom.</p>
        <p>Build units in your cities and start research on the right. Both trees can research at once.</p>
        <p>To move, choose units in a territory with + and All, then right-click the destination.</p>
        <p>Cross seas with transports, airlifts or airborne infantry. Select a unit name to inspect its abilities.</p>
        <p>Radar gives earlier landing alerts. Supply trucks repair troops and carriers repair aircraft outside battle. Use Attack at the launch site for a single-use missile strike.</p>
        <p>Hold the six mega cities. Destroy every Spire and Elven unit to win. The longer the war lasts, the better the Elven get at fighting you.</p>`;
    }
    const n = NODES[id], ns = s.nodes[id], terrain = TERRAIN[n.terrain];
    const kind = { mega: 'Mega city', city: 'City', region: 'Region', sea: 'Sea zone' }[n.kind];
    const urban=n.kind==='city'||n.kind==='mega';
    let html = `<div class="panorama" style="--vista:url('/earth/${urban?id:'relief'}.webp')">
      <label>${kind}　/　${terrain.name}${n.coastal?'　·　Port':''}</label><h2>${esc(n.name)}</h2>
      ${urban?`<button class="inspect" data-a="district" data-v="${id}">3D city</button>`:''}
      <button data-a="focus" data-v="${id}" aria-label="Center on ${n.name}">◎</button></div><p class="dim">${terrain.note}</p>`;
    const fight=s.engagements?.[id];
    if(ns.recovery)html+='<p class="bad">Impact recovery · Half yield and production for '+ns.recovery+'h</p>';
    if(ns.fallout)html+=`<p class="bad">☢ Fallout · ${ns.fallout}h left · No production or construction · −2 HP/h</p>`;
    if(fight && s.hour-fight.hour<48){
      html+=`<div class="combat"><strong>${fight.hour===s.hour?'In combat':'Last engagement'} · ${fight.hour-fight.started+1}h</strong>
        <div>Earth lost ${Math.round(fight.human)} HP · ${fight.humanLoss} units</div>
        <div>Elven lost ${Math.round(fight.elven)} HP · ${fight.elvenLoss} units</div></div>`;
    }

    if (n.kind !== 'sea') {
      const owner = ns.owner === 'human' ? '<b class="human">Earth forces</b>' : '<b class="elven">Elven</b>';
      html += `<p>Held by ${owner} · Defense bonus <b>${pct(defenseBonus(s, id))}</b></p>`;
      if(s.presidency&&ns.owner==='elven'){
        html+=`<p class="warn">Elven production · ${UNITS[occupationType(id)].name} · ${duration(occupationTime*(pledged(s)?1.5:1)-(ns.occupationHours??0))} left${s.battles.includes(id)?' (paused)':''}</p>`;
      }
      if (ns.capture > 0) html += `<p class="bad">Being captured: ${ns.capture}/${captureHours(s,id)}h</p>`;
      html += `<p>Landing warning <b>${regionalWarning(s, id)}h</b> · Landing defense <b>${pct(landingDefense(s, id))}</b></p>`;
      const landing = visibleLandings(s).find((l) => l.node === id);
      if (landing) html += `<p class="bad">Elven landing in ${landing.hour - s.hour}h (${landing.units.length} units).</p>`;
      if(ns.owner==='human'&&!governs(s,id)){
        html+=`<p class="warn">${commandOf[id]} · Independent command</p><button data-a="summit">Open coalition summit</button>`;
      }
      if (ns.owner === 'human' && governs(s,id)) {
        const y = ns.fallout?{credits:0,manpower:0,materials:0,energy:0,research:0}:nodeYield(n);
        if(ns.recovery)for(const key of Object.keys(y) as (keyof typeof y)[])y[key]/=2;
        html += `<p class="dim">Base / day　${y.credits}c · ${y.manpower} mp · ${y.materials} mat · ${y.energy} en · ${y.research+(!ns.fallout&&ns.facilities?.includes('lab')?(ns.recovery?3:6):0)} res</p>`;
        const block = fortBlock(s, id);
        const fc = fortCost(s);
        const building = ns.fortHours > 0 ? ` (building, ${ns.fortHours}h)` : '';
        html += `<div class="row"><span class="grow">Fortification ${ns.fort}/${fortCap(s, id)}${building}</span>
          <button data-a="fort" ${block ? 'disabled' : ''} title="${esc(block ?? '')}">${ns.autoFort?'Take over':'Fortify '+fc.credits+'c · '+fc.materials+' mat'}</button></div>`;
        html+=`<div class="row"><small class="grow">${fortStatus(s,id)}</small>
          <button data-a="exclude-fort">${ns.excludeFort?'Include':'Exclude'} auto fort</button></div>`;
        if (block && !building)html+=`<small class="dim">${esc(block)}</small>`;
        if(urban){
          html+=`<button class="facilities" data-a="buildings" aria-expanded="${this.buildings}">City buildings　${ns.facilities?.length??0} / ${n.kind==='mega'?3:2}　${this.buildings?'−':'+'}</button>`;
          if(ns.project)html+=`<p class="human">${facilities[ns.project.id].name} · ${duration(ns.project.left)} left</p>`;
          if(this.buildings)for(const [key,f] of Object.entries(facilities)){
            if(key==='dock'&&!n.coastal)continue;
            const reason=projectBlock(s,id,key),done=ns.facilities?.includes(key);
            html+=`<div class="tech ${done?'done':''}"><div class="row"><b class="grow">${f.name}</b>${done?'✓ Built':`<button data-a="project" data-v="${key}" ${reason?'disabled':''}>${f.credits}c · ${f.materials} mat</button>`}</div>
              <small>${done?'':duration(f.hours)+' · '}${f.effect}</small>${reason&&!done?`<small class="warn">${reason}</small>`:''}</div>`;
          }
        }
      }
    }

    const locals=unitsIn(s,id,'human');
    const mine = locals.filter(u=>commandsUnit(s,u)), foes = unitsIn(s, id, 'elven');
    const count = (list: typeof mine) => {
      const m = new Map<string, { n: number; hp: number; moving: number }>();
      for (const u of list) {
        const e = m.get(u.type) ?? { n: 0, hp: 0, moving: 0 };
        e.n++; e.hp += u.hp / UNITS[u.type].hp; if (u.move) e.moving++;
        m.set(u.type, e);
      }
      return m;
    };
    const independent=locals.filter(u=>!commandsUnit(s,u));
    if(independent.length){
      html+='<h3>Independent forces</h3>';
      for(const [t,e] of count(independent))html+=`<button class="link" data-a="info" data-v="${t}">${UNITS[t].name} ×${e.n}</button>　`;
    }
    const ids=new Set(this.selectedIds(s));
    const selected=ids.size;
    const pickedUnits=mine.filter(u=>ids.has(u.id));
    html += `<h3>Your units <small>${selected?selected+' selected':mine.length+' present'}</small></h3>`;
    const moving=new Set(mine.filter(u=>u.move).map(u=>u.move!.path.at(-1)!));
    for(const dest of moving){
      const enRoute=mine.filter(u=>u.move?.path.at(-1)===dest);
      const eta=Math.max(...enRoute.map(u=>remainingHours(s,u)));
      html+=`<p class="human">→ ${NODES[dest].name} · ${enRoute.length} en route · ${duration(eta)}<br><small>Last arrival ≈ ${clock(s.hour+eta)}</small></p>`;
    }
    if (!mine.length) html += `<p class="dim">None here.</p>`;
    else {
      const mobile=mine.filter(u=>UNITS[u.type].domain!=='static');
      const group=selected?pickedUnits:mobile;
      if(group.length){
        const envelope=reach(s,pickedUnits);
        const hp=group.reduce((a,u)=>a+u.hp,0);
        const speeds=group.map(u=>UNITS[u.type].speed);
        const speed=group.every(u=>UNITS[u.type].flightRangeKm)
          ? [...new Set(speeds)].sort((a,b)=>a-b).join(' / ')
          : Math.round(travelSpeed(group,getMods(s).armorSpeed));
        html+=`<div class="group-info"><span>${Math.ceil(hp)} HP · ${speed} km/h · ${pct(efficiency(group))} efficiency</span>
          <button data-a="split">Split stack</button></div>`;
        if(selected)html+=`<div class="legend">${envelope.support.size?'<b>Combat</b> '+(envelope.support.size>1?'local + adjacent':'local'):'Support only'}
          ${envelope.inner!==undefined?' · Combat radius '+Math.floor(envelope.inner)+' km':''}
          ${envelope.radius?' · <em>Full reach</em> '+Math.floor(envelope.radius)+' km':''}
          ${group.some(u=>u.move&&!u.mission)?'<button data-a="halt">Halt at next stop</button>':''}</div>`;
      }
      const all = !!this.ui.picks['*'];
      const domains=['land','air','sea'].filter(d=>mine.some(u=>UNITS[u.type].domain===d));
      if(domains.length>1)html+=`<div class="policies">${domains.map(d=>`<button data-a="domain" data-v="${d}">Select ${d} · ${mine.filter(u=>UNITS[u.type].domain===d).length}</button>`).join('')}</div>`;
      for (const [type, e] of count(mine)) {
        const d = UNITS[type];
        const fixed = d.domain === 'static';
        const picked = fixed ? 0 : all ? e.n : pickedUnits.filter(u=>u.type===type).length;
        html += `<div class="row"><button class="link grow badge" ${fixed?'':`data-drag-type="${type}"`} data-a="info" data-v="${type}"><img alt="" src="/units/${type}.webp">${d.name} ×${e.n}</button>
          <small class="health" style="--hp:${pct(e.hp / e.n)}">${pct(e.hp / e.n)}${e.moving ? ' · moving' : ''}</small>
          ${fixed ? '<small>fixed</small>' : `<button aria-label="Remove ${d.name} from selection" data-a="minus" data-v="${type}" ${all || !picked ? 'disabled' : ''}>−</button>
          <span class="num">${picked}</span><button aria-label="Select ${d.name}" data-a="plus" data-v="${type}" ${all || picked >= e.n ? 'disabled' : ''}>+</button>`}</div>`;
        if(d.domain==='air')for(const u of mine.filter(u=>u.type===type))html+=airRow(s,u);
      }
      html += `<div class="row"><button data-a="all" class="${all ? 'on' : ''}">All</button><button data-a="none">None</button>
        <small>Drag or right-click to move</small></div>`;
      if(selected&&!pickedUnits.some(u=>missile(u)||u.mission)) {
        const routes = this.availableRoutes(s);
        html += routes.size ? `<div class="orders"><button data-a="routes">All destinations (${routes.size})</button>
          ${n.neighbors.filter(nb=>routes.has(nb)).map(nb=>`<button data-a="order" data-v="${nb}">${NODES[nb].name}</button>`).join(' ')}</div>`
          : '<p class="warn">No routes available. Try a smaller group or add transports.</p>';
      }
    }
    if (foes.length) {
      html += `<h3>Elven forces</h3>`;
      for (const [type, e] of count(foes)) {
        html += `<div class="row"><button class="link grow badge elven" data-a="info" data-v="${type}"><img alt="" src="/units/${type}.webp">${UNITS[type].name} ×${e.n}</button><small>${pct(e.hp / e.n)}</small></div>`;
      }
    }

    if (ns.owner === 'human' && governs(s,id) && (n.kind === 'mega' || n.kind === 'city')) {
      html += `<details class="industry" data-city="${id}" ${s.presidency?'':'open'}><summary>Production　${ns.queue.length} / 5${n.kind === 'mega' ? ' · 2× speed' : ''}</summary>`;
      if (ns.strike > 0) html += `<p class="bad">General strike: no production for ${ns.strike}h. Raise morale to stop strikes.</p>`;
      ns.queue.forEach((q, i) => {
        html += `<div class="row"><span class="grow">${UNITS[q.type].name}${q.auto?' · Auto':''}</span><small>${i === 0 ? duration(Math.ceil(q.remaining / factoryRate(s,id,q.type) / (1+getMods(s).buildSpeed) / (n.kind === 'mega' ? 2 : 1))) : 'queued'}</small>
          <button aria-label="Cancel ${UNITS[q.type].name}" data-a="cancel" data-v="${i}">✕</button></div>`;
      });
      const group = (d: UnitDef) => d.id.endsWith('_missile') ? 'Strategic'
        : d.domain === 'air' ? 'Air' : d.domain === 'sea' ? 'Sea' : 'Land';
      const categories = ['All', 'Land', 'Air', ...(n.coastal ? ['Sea'] : []), 'Strategic'];
      const selected = categories.includes(this.category) ? this.category : 'All';
      html += `<div class="categories" role="group" aria-label="Production filter">${categories.map(c =>
        `<button data-a="category" data-v="${c}" aria-pressed="${selected === c}" class="${selected === c ? 'on' : ''}">${c}</button>`).join('')}</div>`;
      const options = HUMAN_UNITS.filter(d => (selected === 'All' || group(d) === selected) && (n.coastal || d.domain !== 'sea'));
      for (const d of options) {
        if (d.requires && !s.techs[d.requires]) continue;
        const block = buildBlock(s, id, d.id);
        html += `<div class="row production"><button class="link grow" data-a="info" data-v="${d.id}">${d.name}</button>
          <button aria-label="Build ${d.name}, ${costText(d,s)}" data-a="build" data-v="${d.id}" ${block ? 'disabled' : ''} title="${esc(block ?? '')}">${costText(d,s)}</button></div>${block?`<small class="dim">${esc(block)}</small>`:''}`;
      }
      const locked = options.filter((d) => d.requires && !s.techs[d.requires]);
      if (locked.length) html += `<p class="dim">Locked by research: ${locked.map(d => `<button class="link" data-a="info" data-v="${d.id}">${d.name}</button>`).join(', ')}.</p>`;
      html+='</details>';
    }
    return html;
  }

  private rightHtml(s: GameState): string {
    const tab = this.ui.tab;
    const unread = s.news.filter((n) => n.id > this.ui.newsSeen).length;
    const tabBtn = (id: UIState['tab'], label: string) => `<button data-a="tab" data-v="${id}" class="${tab === id ? 'on' : ''}">${label}</button>`;
    let html = `<div class="tabs">${tabBtn('intel','Intel')}${tabBtn('research', 'Research')}${tabBtn('doctrine', 'Doctrine')}
      ${tabBtn('news', unread ? `News (${unread})` : 'News')}${tabBtn('log', 'Log')}<button data-a="expand" aria-label="Toggle full panel">⛶</button></div>`;
    const contested = Object.keys(s.nodes).filter(id=>s.nodes[id].capture||s.nodes[id].owner==='elven');
    const incidents=[...new Set([...s.battles,...visibleLandings(s).map(l=>l.node),...s.units.filter(u=>u.type==='spire').map(u=>u.node),...contested])];
    if(incidents.length){
      html+='<div class="contacts"><h3>Operations　'+incidents.length+'</h3>';
      for(const node of incidents){
        const l=visibleLandings(s).find(x=>x.node===node);
        html+=`<button data-a="focus" data-v="${node}">${NODES[node].name} · ${s.battles.includes(node)?'Battle':l?'Landing in '+(l.hour-s.hour)+'h':s.units.some(u=>u.node===node&&u.type==='spire')?'Spire':s.nodes[node].capture?'Contested':'Occupied'}</button>`;
      }
      html+='</div>';
    }
    if (tab === 'intel') return html+intelHtml(s,this.theater);
    if (tab === 'log') {
      html += `<div class="log">`;
      for (const e of [...s.log].reverse()) html += `<p class="${e.kind === 'info' ? '' : e.kind}"><time>${clock(e.hour)}</time>${esc(e.msg)}</p>`;
      return html + `</div>`;
    }
    if (tab === 'news') return html + this.newsListHtml(s);
    if (tab === 'doctrine') return html + this.doctrineHtml(s);
    for (const tree of ['technology', 'military'] as const) {
      const active = s.research[tree];
      html += `<section class="tree"><h3>${tree === 'technology' ? 'Technology tree' : 'Military tree'}</h3>`;
      if (!active) html += TECH_LIST.some(t=>t.tree===tree&&!s.techs[t.id])?'<p class="warn">Choose a project</p>':'<p class="good">Research complete</p>';
      else {
        const project=TECHS[active],left=project.cost-(s.progress[active]??0);
        const rate=incomePerDay(s).research/Object.values(s.research).filter(Boolean).length;
        html+=`<p class="human">${project.name}　·　${rate>0?duration(Math.ceil(24*left/rate))+' left':'Paused'}</p>`;
      }
      for (const tier of [1, 2]) {
        html += `<p class="tier">Tier ${tier}　/　${TECH_LIST.find(t=>t.tier===tier)?.cost} research</p>`;
        for (const t of TECH_LIST.filter((x) => x.tree === tree && x.tier === tier)) {
          const done = !!s.techs[t.id];
          const block = researchBlock(s, t.id);
          const p = (s.progress[t.id] ?? 0) / t.cost;
          let right: string;
          if (done) right = `<small class="good">Done</small>`;
          else if (active === t.id) right = `<small>${pct(p)}</small>`;
          else right = `<button data-a="research" data-v="${t.id}" ${block ? 'disabled' : ''} title="${esc(block ?? '')}">${p > 0 ? 'Resume' : 'Research'}</button>`;
          html += `<div class="tech ${done ? 'done' : ''}"><div class="row"><span class="grow"><b>${t.name}</b></span>${right}</div>
            <small class="dim">${t.effect}${!done && block ? ` <span class="bad">${esc(block)}</span>` : ''}</small>
            ${active === t.id ? `<div class="bar"><i style="width:${pct(p)}"></i></div>` : ''}</div>`;
        }
      }
      html+='</section>';
    }
    return html;
  }

  private doctrineHtml(s: GameState): string {
    let html = '';
    if (s.doctrine) {
      const d = DOCTRINES[s.doctrine];
      const p = s.doctrineHours / (d.days * 24);
      html += `<div class="tech"><div class="row"><span class="grow">Adopting <b>${d.name}</b></span><small>${duration(d.days * 24 - s.doctrineHours)} left</small>
        <button data-a="cancel-doctrine" title="Progress is lost">Cancel · lose progress</button></div><div class="bar"><i style="width:${pct(p)}"></i></div></div>`;
    } else {
      html += '<p class="human">Choose your next doctrine</p>';
    }
    html += `<p class="dim">One doctrine at a time. Choosing one path can close another for the rest of the war.</p>`;
    html+='<div class="paths">';
    const branches: DoctrineBranch[] = ['Summit', 'Command', 'Warfare', 'Society', 'Intelligence'];
    for (const branch of branches) {
      html += `<section class="branch" data-branch="${branch}"><h3>${branch}</h3>`;
      for (const d of DOCTRINE_LIST.filter((x) => x.branch === branch && x.id!=='never_surrender')) {
        const done = !!s.doctrines[d.id];
        const closed = doctrineClosed(s, d.id);
        const block = doctrineBlock(s, d.id);
        let right: string;
        if (done) right = `<small class="good">Adopted</small>`;
        else if (s.doctrine === d.id) right = `<small>${pct(s.doctrineHours / (d.days * 24))}</small>`;
        else if (closed) right = `<small class="bad">Closed</small>`;
        else right = `<button data-a="adopt" data-v="${d.id}" ${block ? 'disabled' : ''} title="${esc(block ?? '')}">${d.days} days</button>`;
        const rivals = d.excludes.length && !done && !closed ? ` <span class="warn">Closes ${d.excludes.map((x) => DOCTRINES[x].name).join(' and ')}.</span>` : '';
        html += `<div class="tech ${done ? 'done' : ''} ${closed ? 'closed' : ''}" style="--col:${d.col+1};--row:${d.row+3};margin-left:${Math.max(0,d.row - 1) * 10}px">
          <div class="row"><svg class="insignia" viewBox="0 0 24 24" aria-hidden="true"><path d="${badges[d.id]}"/></svg><span class="grow"><b>${d.name}</b></span>${right}</div>
          <small>${d.effect}${rivals}${!done && !closed && block && s.doctrine !== d.id ? ` <span class="bad">${esc(block)}</span>` : ''}</small>
          <small class="dim"><i>${esc(d.desc)}</i></small></div>`;
      }
      html+='</section>';
    }
    const d=DOCTRINES.never_surrender,block=doctrineBlock(s,d.id);
    const variant=!mobilized(s)&&!s.doctrines.free_press_charter?'Free Press favors trust and recovery. Mobilization favors city defense, partisans and lower campaign prices.':mobilized(s)?'Total Resistance · 12 morale floor, +30% city fire, 10 partisan damage, cheaper campaigns.':
      'We Shall Never Surrender · 20 morale floor, +20% city fire, 6 partisan damage, faster recovery and +15 trust.';
    return html+`</div><section class="tech ${pledged(s)?'done':''}">
      <div class="row"><svg class="insignia" viewBox="0 0 24 24"><path d="${badges[mobilized(s)?'total_resistance':d.id]}"/></svg>
      <b class="grow">${pledgeName(s)}</b><button data-a="adopt" data-v="never_surrender" ${block?'disabled':''}>${pledged(s)?'Adopted':s.doctrine===d.id?'Adopting':'12 days'}</button></div>
      <p>${d.effect}</p><p>${variant}</p>
      ${Object.entries(requirements(s)).map(([key,met])=>'<div class="'+(met?'good':'dim')+'">'+(met?'✓ ':'○ ')+key+'</div>').join('')}
      <small>${block??'Ready for adoption'}</small></section>`;
  }

  private newsListHtml(s: GameState): string {
    let html = `<p class="dim">${PAPER_NAME} prints a weekly edition, and an extra when something big happens.</p>`;
    for (const n of [...s.news].reverse()) {
      const fresh = n.id > this.ui.newsSeen;
      html += `<div class="tech"><button class="link news-item" data-a="paper" data-v="${n.id}">
        <small class="dim">${clock(n.hour)} · ${n.kind === 'extra' ? '<span class="warn">EXTRA</span>' : 'Weekly'}${fresh ? ' · <span class="good">new</span>' : ''}</small>
        <b>${esc(n.headline)}</b></button></div>`;
    }
    return html;
  }

  paperHtml(n: NewsIssue): string {
    return `<div class="paper">
      <div class="masthead">${PAPER_NAME.toUpperCase()}</div>
      <div class="dateline"><span>${clock(n.hour)}</span><span>${n.kind === 'extra' ? 'EXTRA EDITION' : 'WEEKLY EDITION'}</span><span>No. ${n.id}</span></div>
      <h1>${esc(n.headline)}</h1>
      <p class="deck">${esc(n.deck)}</p>
      <div class="columns">${n.stories.map((st) => `<div class="story"><h4>${esc(st.title)}</h4><p>${esc(st.text)}</p></div>`).join('')}</div>
      <div class="dateline"><span>Public confidence ${n.morale}%</span><span>Allied cooperation ${n.unity}%</span></div>
    </div><div class="actions"><button data-a="close">Close</button></div>`;
  }

  eventHtml(s: GameState): string {
    const def = EVENTS[s.event!.id];
    const left = EVENT_TIMEOUT - (s.hour - s.event!.hour);
    const options = def.options.map((o, i) => {
      const block = optionBlock(s, o);
      return `<button class="choice" data-a="choose" data-v="${i}" ${block ? 'disabled' : ''}>
        <b>${esc(o.label)}</b><small>${effectsText(o)}${block ? ` · <span class="bad">${block}</span>` : ''}</small></button>`;
    }).join('');
    return `<p class="dim">DECISION REQUIRED · ${left}h to answer</p><h1 class="event-title">${esc(def.title)}</h1>
      <p>${esc(def.text)}</p>${options}
      <p class="dim">If no decision is made in time, events take their own course and Unity drops by 3.</p>
      <div class="actions"><button data-a="close">Decide later</button></div>`;
  }

  unitInfoHtml(type: string,s:GameState): string {
    const d = UNITS[type];
    const a = d.attack;
    const rows: [string, string][] = [
      ['Class', d.class], ['Health', String(d.hp)], ['Armor', pct(d.armor)],
      ['Attack vs infantry', String(a.infantry)], ['Attack vs armor', String(a.armor)],
      ['Attack vs air', String(a.air) + (d.adaptAir ? ` (${d.adaptAir} once adapted)` : '')],
      ['Attack vs ships', String(a.ship)], ['Attack vs structures', String(a.structure)],
      ['Combat reach', Object.values(d.attack).some(v=>v>0)?(d.range ? 'Local and adjacent' : 'Local'):'No direct attack'],
      ['Speed', d.speed ? `${d.speed} km/h` : 'Fixed'],
    ];
    if(d.flightRangeKm)rows.push(['Fuel / full range',d.flightRangeKm+' km'],['Combat radius',combatRadius(d.flightRangeKm)+' km'],
      ['Refuel and rearm',SERVICE+'h · double during strike or energy shortage'],['Strikes per load',String(d.sorties)]);
    if(d.missileRangeKm)rows.push(['Launch range',d.missileRangeKm+' km'],['Interception','0–75% · exact chance shown at target selection']);
    if (d.cargo) rows.push(['Cargo', `${d.cargo} land units`]);
    if (d.landingDefense) rows.push(['Landing defense', `${pct(d.landingDefense)} shot down`]);
    if (d.faction === 'human') {
      rows.push(['Cost', costText(d,s)], ['Build time', `${d.buildHours}h`], ['Upkeep', `${+(d.upkeep*strain(s)).toFixed(2)}c per day`]);
      if (d.requires) rows.push(['Unlocked by', TECHS[d.requires].name]);
      if (d.upgradesTo) rows.push(['Upgrade path', d.upgradesTo.map((u) => UNITS[u].name).join(', ')]);
    } else if(['thorn_guard','sun_weaver','shard_engine'].includes(d.id)){
      rows.push(['First appears','After five days of occupation']);
    } else if (d.minStage) {
      rows.push(['First appears', STAGE_NAMES[d.minStage].split(':')[0]]);
    }
    return `<h1 class="${d.faction}">${d.name}</h1><p>${d.role}</p>
      <canvas id="preview" width="400" height="220"></canvas>
      ${s.units.some(u=>u.node===this.ui.node&&u.type===type&&commandsUnit(s,u))?`<button data-a="range" data-v="${type}">Show range on map</button>`:''}
      <table>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}</table>
      <div class="actions"><button data-a="close">Close</button></div>`;
  }
}
