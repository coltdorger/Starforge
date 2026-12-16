// DOM interface: top bar, territory panel, research and event panel, and modals.
// It reads GameState and reports clicks through the handlers; it never changes state itself.

import { MEGA_CITIES, NODES } from '../data/map';
import { TERRAIN } from '../data/terrain';
import { TECHS, TECH_LIST } from '../data/tech';
import { DOCTRINES, DOCTRINE_LIST, type DoctrineBranch } from '../data/doctrines';
import { EVENTS, EVENT_TIMEOUT } from '../data/events';
import { HUMAN_UNITS, UNITS } from '../data/units';
import {
  CAPTURE_HOURS, STAGE_NAMES, buildBlock, defenseBonus, elvenStage, fortBlock, fortCap, fortCost,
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
  tab: 'research' | 'doctrine' | 'news' | 'log';
  speed: number;
  /** Highest newspaper issue id the player has opened or been shown. */
  newsSeen: number;
}

export interface Handlers {
  speed(v: number): void;
  save(): void;
  newGame(): void;
  build(type: string): void;
  strike(type: string): void;
  cancel(index: number): void;
  fortify(): void;
  research(id: string): void;
  info(type: string): void;
  adopt(id: string): void;
  cancelDoctrine(): void;
  paper(id: number): void;
  event(): void;
  choose(index: number): void;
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

function costText(d: UnitDef): string {
  const c = d.cost;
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
      case 'speed': this.h.speed(Number(v)); break;
      case 'save': this.h.save(); break;
      case 'new': this.h.newGame(); break;
      case 'strike': this.h.strike(v); break;
      case 'category': this.category = v; break;
      case 'build': this.h.build(v); break;
      case 'cancel': this.h.cancel(Number(v)); break;
      case 'fort': this.h.fortify(); break;
      case 'research': this.h.research(v); break;
      case 'info': this.h.info(v); break;
      case 'adopt': this.h.adopt(v); break;
      case 'cancel-doctrine': this.h.cancelDoctrine(); break;
      case 'paper': this.h.paper(Number(v)); break;
      case 'event': this.h.event(); break;
      case 'choose': this.h.choose(Number(v)); break;
      case 'tab': u.tab = v as UIState['tab']; break;
      case 'plus': u.picks[v] = (u.picks[v] ?? 0) + 1; break;
      case 'minus': u.picks[v] = Math.max(0, (u.picks[v] ?? 0) - 1); break;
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
  }

  closeModal(): void {
    this.modal.classList.remove('show');
    this.modal.innerHTML = '';
  }

  get modalOpen(): boolean {
    return this.modal.classList.contains('show');
  }

  render(s: GameState): void {
    this.set('top', this.top, this.topHtml(s));
    this.set('left', this.left, this.leftHtml(s));
    this.set('right', this.right, this.rightHtml(s));
  }

  private set(key: 'top' | 'left' | 'right', el: HTMLElement, html: string): void {
    if (this.last[key] === html) return;
    this.last[key] = html;
    const scroll = el.scrollTop;
    el.innerHTML = html;
    el.scrollTop = scroll;
  }

  private topHtml(s: GameState): string {
    const inc = incomePerDay(s), r = s.resources;
    const res = (name: string, have: number, per: number) =>
      `<span class="res">${name} <b>${fmt(have)}</b> <small class="${per < 0 ? 'neg' : ''}">${per >= 0 ? '+' : ''}${Math.round(per)}/d</small></span>`;
    const speeds = [0, 1, 2, 5, 10].map((v) =>
      `<button data-a="speed" data-v="${v}" class="${this.ui.speed === v ? 'on' : ''}">${v === 0 ? 'Pause' : v + 'x'}</button>`).join('');
    let status: string;
    if (s.phase === 'prep') status = `<span class="status prep">Elven fleet arrives in ${duration(s.invasionHour - s.hour)}</span>`;
    else status = `<span class="status invasion">Elven: ${esc(STAGE_NAMES[elvenStage(s)])} · Mega cities held ${megaCount(s, 'human')}/${MEGA_CITIES.length}</span>`;
    return `<span class="brand">STARFORGE</span><span>${clock(s.hour)}</span>${speeds}
      ${res('Credits', r.credits, inc.credits)}${res('Manpower', r.manpower, inc.manpower)}
      ${res('Materials', r.materials, inc.materials)}${res('Energy', r.energy, inc.energy)}
      <span class="res">Research <b>${Math.round(inc.research)}</b><small>/d</small></span>
      ${this.meter('Morale', s.morale, moraleLabel(s.morale))}${this.meter('Unity', s.unity, unityLabel(s.unity))}
      ${s.event ? `<button class="alert" data-a="event">Decision needed: ${esc(EVENTS[s.event.id].title)} (${EVENT_TIMEOUT - (s.hour - s.event.hour)}h)</button>` : ''}
      ${s.shortage ? '<span class="bad">Shortage: units fight at 75%</span>' : ''}
      ${status}<button data-a="save">Save</button><button data-a="new">New game</button>`;
  }

  private meter(name: string, value: number, label: string): string {
    const cls = value >= 50 ? 'good' : value >= 25 ? 'warn' : 'bad';
    return `<span class="res meter" title="${name}: ${label}">${name} <b class="${cls}">${Math.round(value)}%</b> <small>${label}</small></span>`;
  }

  /** The player's units selected in the current territory, as unit ids. */
  selectedIds(s: GameState): number[] {
    if (!this.ui.node) return [];
    const mine = unitsIn(s, this.ui.node, 'human');
    if (this.ui.picks['*']) return mine.filter((u) => UNITS[u.type].domain !== 'static').map((u) => u.id);
    const ids: number[] = [];
    for (const [type, n] of Object.entries(this.ui.picks)) {
      ids.push(...mine.filter((u) => u.type === type).slice(0, n).map((u) => u.id));
    }
    return ids;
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
        <p>Radar gives earlier landing alerts. Supply trucks repair troops and carriers repair aircraft outside battle. Move a missile to a Spire to unlock a single-use order.</p>
        <p>Hold the six mega cities. Destroy every Spire and Elven unit to win. The longer the war lasts, the better the Elven get at fighting you.</p>`;
    }
    const n = NODES[id], ns = s.nodes[id], terrain = TERRAIN[n.terrain];
    const kind = { mega: 'Mega city', city: 'City', region: 'Region', sea: 'Sea zone' }[n.kind];
    let html = `<h2>${esc(n.name)}</h2><p class="dim">${kind} · ${terrain.name}</p><p>${terrain.note}</p>`;

    if (n.kind !== 'sea') {
      const owner = ns.owner === 'human' ? '<b class="human">Earth forces</b>' : '<b class="elven">Elven</b>';
      html += `<p>Held by ${owner} · Defense bonus <b>${pct(defenseBonus(s, id))}</b></p>`;
      if (ns.capture > 0) html += `<p class="bad">Being captured: ${ns.capture}/${CAPTURE_HOURS}h</p>`;
      html += `<p>Landing warning <b>${regionalWarning(s, id)}h</b> · Landing defense <b>${pct(landingDefense(s, id))}</b></p>`;
      const landing = visibleLandings(s).find((l) => l.node === id);
      if (landing) html += `<p class="bad">Elven landing in ${landing.hour - s.hour}h (${landing.units.length} units).</p>`;
      if (ns.owner === 'human') {
        const y = nodeYield(n);
        html += `<p class="dim">Yields per day: ${y.credits}c · ${y.manpower} mp · ${y.materials} mat · ${y.energy} en · ${y.research} res</p>`;
        const block = fortBlock(s, id);
        const fc = fortCost(s);
        const building = ns.fortHours > 0 ? ` (building, ${ns.fortHours}h)` : '';
        html += `<div class="row"><span class="grow">Fortification ${ns.fort}/${fortCap(s, id)}${building}</span>
          <button data-a="fort" ${block ? 'disabled' : ''} title="${esc(block ?? '')}">Fortify ${fc.credits}c · ${fc.materials} mat</button></div>`;
      }
    }

    const mine = unitsIn(s, id, 'human'), foes = unitsIn(s, id, 'elven');
    const count = (list: typeof mine) => {
      const m = new Map<string, { n: number; hp: number; moving: number }>();
      for (const u of list) {
        const e = m.get(u.type) ?? { n: 0, hp: 0, moving: 0 };
        e.n++; e.hp += u.hp / UNITS[u.type].hp; if (u.move) e.moving++;
        m.set(u.type, e);
      }
      return m;
    };
    html += `<h3>Your units</h3>`;
    if (!mine.length) html += `<p class="dim">None here.</p>`;
    else {
      const all = !!this.ui.picks['*'];
      for (const [type, e] of count(mine)) {
        const d = UNITS[type];
        const fixed = d.domain === 'static';
        const picked = fixed ? 0 : all ? e.n : Math.min(e.n, this.ui.picks[type] ?? 0);
        html += `<div class="row"><button class="link grow" data-a="info" data-v="${type}">${d.name} ×${e.n}</button>
          <small>${pct(e.hp / e.n)}${e.moving ? ' · moving' : ''}</small>
          ${fixed ? '<small>fixed</small>' : `<button data-a="minus" data-v="${type}" ${all || !picked ? 'disabled' : ''}>−</button>
          <span class="num">${picked}</span><button data-a="plus" data-v="${type}" ${all || picked >= e.n ? 'disabled' : ''}>+</button>`}</div>`;
      }
      html += `<div class="row"><button data-a="all" class="${all ? 'on' : ''}">All</button><button data-a="none">None</button>
        <small>then right-click a destination</small></div>`;
    }
    if (foes.some(u => u.type === 'spire') && s.phase === 'invasion') {
      for (const type of ['cruise_missile', 'nuclear_missile']) {
        if (!mine.some(u => u.type === type && !u.move)) continue;
        const nuclear = type === 'nuclear_missile';
        html += `<p><button data-a="strike" data-v="${type}" ${nuclear && s.morale <= 15 ? 'disabled' : ''}>${nuclear ? 'Nuclear strike · −15 morale' : 'Cruise strike · −180 Spire HP'}</button></p>`;
        if (nuclear && s.morale <= 15) html += '<small>Requires more than 15 morale.</small>';
      }
    }
    if (foes.length) {
      html += `<h3>Elven forces</h3>`;
      for (const [type, e] of count(foes)) {
        html += `<div class="row"><button class="link grow elven" data-a="info" data-v="${type}">${UNITS[type].name} ×${e.n}</button><small>${pct(e.hp / e.n)}</small></div>`;
      }
    }

    if (ns.owner === 'human' && (n.kind === 'mega' || n.kind === 'city')) {
      html += `<h3>Production${n.kind === 'mega' ? ' (double speed)' : ''}</h3>`;
      if (ns.strike > 0) html += `<p class="bad">General strike: no production for ${ns.strike}h. Raise morale to stop strikes.</p>`;
      ns.queue.forEach((q, i) => {
        html += `<div class="row"><span class="grow">${UNITS[q.type].name}</span><small>${i === 0 ? duration(Math.ceil(q.remaining / (n.kind === 'mega' ? 2 : 1))) : 'queued'}</small>
          <button data-a="cancel" data-v="${i}">✕</button></div>`;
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
          <button data-a="build" data-v="${d.id}" ${block ? 'disabled' : ''} title="${esc(block ?? '')}">${costText(d)}</button></div>`;
      }
      const locked = options.filter((d) => d.requires && !s.techs[d.requires]);
      if (locked.length) html += `<p class="dim">Locked by research: ${locked.map(d => `<button class="link" data-a="info" data-v="${d.id}">${d.name}</button>`).join(', ')}.</p>`;
    }
    return html;
  }

  private rightHtml(s: GameState): string {
    const tab = this.ui.tab;
    const unread = s.news.filter((n) => n.id > this.ui.newsSeen).length;
    const tabBtn = (id: UIState['tab'], label: string) => `<button data-a="tab" data-v="${id}" class="${tab === id ? 'on' : ''}">${label}</button>`;
    let html = `<div class="tabs">${tabBtn('research', 'Research')}${tabBtn('doctrine', 'Doctrine')}
      ${tabBtn('news', unread ? `News (${unread})` : 'News')}${tabBtn('log', 'Log')}</div>`;
    if (tab === 'log') {
      html += `<div class="log">`;
      for (const e of [...s.log].reverse()) html += `<p class="${e.kind === 'info' ? '' : e.kind}"><time>${clock(e.hour)}</time>${esc(e.msg)}</p>`;
      return html + `</div>`;
    }
    if (tab === 'news') return html + this.newsListHtml(s);
    if (tab === 'doctrine') return html + this.doctrineHtml(s);
    for (const tree of ['technology', 'military'] as const) {
      const active = s.research[tree];
      html += `<h3>${tree === 'technology' ? 'Technology tree' : 'Military tree'}</h3>`;
      if (!active) html += `<p class="bad">Nothing being researched.</p>`;
      for (const tier of [1, 2]) {
        html += `<p class="dim">Tier ${tier}</p>`;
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
    }
    return html;
  }

  private doctrineHtml(s: GameState): string {
    let html = '';
    if (s.doctrine) {
      const d = DOCTRINES[s.doctrine];
      const p = s.doctrineHours / (d.days * 24);
      html += `<div class="tech"><div class="row"><span class="grow">Adopting <b>${d.name}</b></span><small>${duration(d.days * 24 - s.doctrineHours)} left</small>
        <button data-a="cancel-doctrine" title="Progress is lost">Cancel</button></div><div class="bar"><i style="width:${pct(p)}"></i></div></div>`;
    } else {
      html += `<p class="bad">No doctrine is being adopted.</p>`;
    }
    html += `<p class="dim">One doctrine at a time. Choosing one path can close another for the rest of the war.</p>`;
    const branches: DoctrineBranch[] = ['Summit', 'Command', 'Warfare', 'Society', 'Intelligence'];
    for (const branch of branches) {
      html += `<h3>${branch}</h3>`;
      for (const d of DOCTRINE_LIST.filter((x) => x.branch === branch)) {
        const done = !!s.doctrines[d.id];
        const closed = doctrineClosed(s, d.id);
        const block = doctrineBlock(s, d.id);
        let right: string;
        if (done) right = `<small class="good">Adopted</small>`;
        else if (s.doctrine === d.id) right = `<small>${pct(s.doctrineHours / (d.days * 24))}</small>`;
        else if (closed) right = `<small class="bad">Closed</small>`;
        else right = `<button data-a="adopt" data-v="${d.id}" ${block ? 'disabled' : ''} title="${esc(block ?? '')}">${d.days} days</button>`;
        const rivals = d.excludes.length && !done && !closed ? ` <span class="warn">Closes ${d.excludes.map((x) => DOCTRINES[x].name).join(' and ')}.</span>` : '';
        html += `<div class="tech ${done ? 'done' : ''} ${closed ? 'closed' : ''}" style="margin-left:${(d.row - 1) * 10}px">
          <div class="row"><span class="grow"><b>${d.name}</b></span>${right}</div>
          <small>${d.effect}${rivals}${!done && !closed && block && s.doctrine !== d.id ? ` <span class="bad">${esc(block)}</span>` : ''}</small>
          <small class="dim"><i>${esc(d.desc)}</i></small></div>`;
      }
    }
    return html;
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

  unitInfoHtml(type: string): string {
    const d = UNITS[type];
    const a = d.attack;
    const rows: [string, string][] = [
      ['Class', d.class], ['Health', String(d.hp)], ['Armor', pct(d.armor)],
      ['Attack vs infantry', String(a.infantry)], ['Attack vs armor', String(a.armor)],
      ['Attack vs air', String(a.air) + (d.adaptAir ? ` (${d.adaptAir} once adapted)` : '')],
      ['Attack vs ships', String(a.ship)], ['Attack vs structures', String(a.structure)],
      ['Range', d.range ? 'Adjacent territory' : 'Own territory'],
      ['Speed', d.speed ? `${d.speed} km/h` : 'Fixed'],
    ];
    if (d.cargo) rows.push(['Cargo', `${d.cargo} land units`]);
    if (d.landingDefense) rows.push(['Landing defense', `${pct(d.landingDefense)} shot down`]);
    if (d.faction === 'human') {
      rows.push(['Cost', costText(d)], ['Build time', `${d.buildHours}h`], ['Upkeep', `${d.upkeep}c per day`]);
      if (d.requires) rows.push(['Unlocked by', TECHS[d.requires].name]);
      if (d.upgradesTo) rows.push(['Upgrade path', d.upgradesTo.map((u) => UNITS[u].name).join(', ')]);
    } else if (d.minStage) {
      rows.push(['First appears', STAGE_NAMES[d.minStage].split(':')[0]]);
    }
    return `<h1 class="${d.faction}">${d.name}</h1><p>${d.role}</p>
      <canvas id="preview" width="400" height="220"></canvas>
      <table>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}</table>
      <div class="actions"><button data-a="close">Close</button></div>`;
  }
}
