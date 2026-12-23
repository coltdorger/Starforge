// The home front: morale, alliance unity, doctrines, random events, and the newspaper.
// Plain rules code like engine.ts. The engine calls the on...() hooks when things happen on
// the map, and societyTick() once per in-game hour.

import {declare,mobilized,pledgeName,pledged,requirements} from './resistance';
import {adjust,changes} from './ledger';
import {badNews,leak,ministryTick,power} from './ministry';

import { DOCTRINES, emptyMods, type Mods } from '../../src/data/doctrines';
import { EVENTS, EVENT_LIST, EVENT_TIMEOUT, INDECISION_UNITY, type EventDef, type EventOption } from '../../src/data/events';
import { LAND_NODES, MEGA_CITIES, NODES } from '../../src/data/map';
import { addLog, clamp, listNames, rand } from './core';
import type { GameState, NewsStory, WeekStats } from '../../src/game/types';

export const START_MORALE = 60;
export const START_UNITY = 50;
export const UNREST_MORALE = 25;
export const PAPER_NAME = 'The Earth Dispatch';
const WEEK = 168;
const NEWS_LIMIT = 60;

// ---------- modifiers ----------

/** Sum of every adopted doctrine's modifiers. */
export function getMods(s: GameState): Mods {
  const m = emptyMods();
  for (const id of Object.keys(s.doctrines)) {
    const mods = DOCTRINES[id]?.mods;
    if (!mods) continue;
    for (const k of Object.keys(mods) as (keyof Mods)[]) m[k] += mods[k] ?? 0;
  }
  return m;
}

// Both meters are neutral at 60. Morale swings combat by -18% to +12% and dollars and
// manpower by -24% to +16%. Unity swings combat by -12% to +8% and materials and research
// by -24% to +16%.
export const moraleCombat = (s: GameState) => 1 + ((s.morale-60)*(pledged(s)&&s.morale<60?.55:1)) * 0.003;
export const moraleEconomy = (s: GameState) => 1 + ((s.morale-60)*(pledged(s)&&s.morale<60?.55:1)) * 0.004;
export const unityCombat = (s: GameState) => 1 + (s.unity - 60) * 0.002;
export const unityEconomy = (s: GameState) => 1 + (s.unity - 60) * 0.004;

export function moraleLabel(v: number): string {
  return v >= 75 ? 'Defiant' : v >= 50 ? 'Steady' : v >= UNREST_MORALE ? 'Shaken' : 'Breaking';
}

export function unityLabel(v: number): string {
  return v >= 75 ? 'United' : v >= 50 ? 'Cooperative' : v >= 25 ? 'Strained' : 'Fractured';
}

export function changeMorale(s: GameState, delta: number,reason='Public response') {
  if (delta < 0) delta *= 1 - Math.min(0.6, getMods(s).moraleShield);
  return adjust(s,'morale',delta,reason);
}

export function changeUnity(s: GameState, delta: number,reason='Alliance response') {
  return adjust(s,'unity',delta,reason);
}

/** Where morale settles if nothing else happens: it follows how the war is going. */
export function moraleTarget(s: GameState): number {
  const megas = MEGA_CITIES.filter((m) => s.nodes[m.id].owner === 'human').length;
  const occupied = LAND_NODES.filter((n) => s.nodes[n.id].owner === 'elven').length;
  return clamp(25 + megas * 6 - Math.min(15, occupied * 0.5), megas?45:5, 95);
}

export function unityTarget(s: GameState): number {
  return clamp(55 + getMods(s).unityTarget, 5, 95);
}

// ---------- doctrines ----------

/** True if this doctrine can never be adopted in this game because a rival path was taken. */
export function doctrineClosed(s: GameState, id: string): boolean {
  const d = DOCTRINES[id];
  if (s.doctrines[id]) return false;
  if (d.excludes.some((x) => s.doctrines[x] || s.doctrine === x)) return true;
  return d.requires.some((r) => doctrineClosed(s, r));
}

/** Why a doctrine cannot be started right now, or null if it can. */
export function doctrineBlock(s: GameState, id: string): string | null {
  const d = DOCTRINES[id];
  if (!d) return 'Unknown doctrine.';
  if (s.doctrines[id]) return 'Adopted.';
  if (s.doctrine === id) return 'Being adopted.';
  if (doctrineClosed(s, id)) {
    const rival = d.excludes.find((x) => s.doctrines[x] || s.doctrine === x);
    return rival ? `Closed by ${DOCTRINES[rival].name}.` : 'This path is closed.';
  }
  if(id==='never_surrender'){
    const missing=Object.entries(requirements(s)).find(([,met])=>!met);
    if(missing)return 'Needs '+missing[0]+'.';
  }
  const missing = d.requires.filter((r) => !s.doctrines[r]);
  if (missing.length) return `Needs ${missing.map((m) => DOCTRINES[m].name).join(', ')}.`;
  if (s.doctrine) return `Finish or cancel ${DOCTRINES[s.doctrine].name} first.`;
  return null;
}

export function adoptDoctrine(s: GameState, id: string): string | null {
  const block = doctrineBlock(s, id);
  if (block) return block;
  s.doctrine = id;
  s.doctrineHours = 0;
  return null;
}

/** Abandons the doctrine in progress. The time spent on it is lost. */
export function cancelDoctrine(s: GameState): void {
  s.doctrine = null;
  s.doctrineHours = 0;
}

function doctrineTick(s: GameState): void {
  if (!s.doctrine) return;
  const d = DOCTRINES[s.doctrine];
  if (++s.doctrineHours < d.days * 24) return;
  s.doctrines[d.id] = true;
  s.doctrine = null;
  s.doctrineHours = 0;
  if(d.id==='free_press_charter')s.press.cred=Math.min(100,s.press.cred+10);
  if (d.morale) changeMorale(s, d.morale,d.name);
  if (d.unity) changeUnity(s, d.unity,d.name);
  if(d.id==='never_surrender'){
    declare(s);
    adjust(s,'morale',0,'Declaration');
    publish(s,'extra',pledgeName(s).toUpperCase(),d.desc,[{title:'The pledge',text:d.effect}]);
    s.week.doctrines.push(pledgeName(s));
    addLog(s,pledgeName(s)+' adopted.','good');
    return;
  }
  s.week.doctrines.push(d.name);
  addLog(s, `Doctrine adopted: ${d.name}.`, 'good');
}

// ---------- events ----------

function eligible(s: GameState, e: EventDef): boolean {
  if (s.eventsSeen.includes(e.id)) return false;
  const w = e.when;
  if(w.press==='hidden'&&!s.press.hidden.some(x=>x.leaked===undefined))return false;
  if(w.press==='news'&&!power(s,'news'))return false;
  if(w.press==='low'&&s.press.cred>=45)return false;
  if(w.impact&&!s.impacts)return false;
  if (w.phase && s.phase !== w.phase) return false;
  if (w.minOccupied && LAND_NODES.filter((n) => s.nodes[n.id].owner === 'elven').length < w.minOccupied) return false;
  if (w.minSpires && s.spiresDestroyed < w.minSpires) return false;
  if (w.maxMorale !== undefined && s.morale > w.maxMorale) return false;
  if (w.maxUnity !== undefined && s.unity > w.maxUnity) return false;
  if (w.researching && !s.research.technology && !s.research.military) return false;
  return true;
}

/** Why an option cannot be chosen (it costs more than the player has), or null. */
export function optionBlock(s: GameState, o: EventOption): string | null {
  if(pledged(s)&&o.effects.delayWave)return 'Never Surrender rules out negotiations.';
  const e = o.effects, r = s.resources;
  if (e.credits && e.credits < 0 && r.credits < -e.credits) return 'Not enough dollars.';
  if (e.materials && e.materials < 0 && r.materials < -e.materials) return 'Not enough materials.';
  if (e.energy && e.energy < 0 && r.energy < -e.energy) return 'Not enough energy.';
  return null;
}

/** Player-facing summary of what an option does, such as "Dollars -150 · Unity +8". */
export function effectsText(o: EventOption): string {
  const e = o.effects;
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  const parts: string[] = [];
  if (e.credits) parts.push(`Dollars ${sign(e.credits)}`);
  if (e.manpower) parts.push(`Manpower ${sign(e.manpower)}`);
  if (e.materials) parts.push(`Materials ${sign(e.materials)}`);
  if (e.energy) parts.push(`Energy ${sign(e.energy)}`);
  if (e.research) parts.push(`Research ${sign(e.research)}`);
  if (e.morale) parts.push(`Morale ${sign(e.morale)}`);
  if (e.unity) parts.push(`Unity ${sign(e.unity)}`);
  if (e.delayWave) parts.push(`Next Elven wave delayed ${e.delayWave}h`);
  return parts.join(' · ');
}

/** Resolves the pending event with the chosen option. Pass -1 when the decision timed out. */
export function resolveEvent(s: GameState, index: number): string | null {
  if (!s.event) return 'No decision is pending.';
  const def = EVENTS[s.event.id];
  const timedOut = index < 0;
  const opt = def.options[timedOut ? def.fallback : index];
  if (!opt) return 'Unknown choice.';
  if (!timedOut) {
    const block = optionBlock(s, opt);
    if (block) return block;
  }
  const e = opt.effects, r = s.resources;
  r.credits = Math.max(0, r.credits + (e.credits ?? 0));
  r.manpower = Math.max(0, r.manpower + (e.manpower ?? 0));
  r.materials = Math.max(0, r.materials + (e.materials ?? 0));
  r.energy = Math.max(0, r.energy + (e.energy ?? 0));
  if(def.id==='journalist'){
    const story=s.press.hidden.find(x=>x.leaked===undefined);
    if(story)leak(s,story);
  }
  const hostile=['cult','elven_broadcast'].includes(def.id);
  if(hostile)changeMorale(s,-(1-s.press.cred/100)*5*(1-.5*power(s,'rumor')),'Hostile broadcasts');
  if(e.morale)changeMorale(s,e.morale*(def.id==='sensation'?power(s,'news'):1),def.title);
  if(e.unity)changeUnity(s,e.unity,def.title);
  if (e.research) {
    const active = [s.research.technology, s.research.military].filter((x): x is string => !!x);
    for (const id of active) s.progress[id] = (s.progress[id] ?? 0) + e.research / active.length;
  }
  if (e.delayWave) {
    s.orbit.delay += e.delayWave;
    s.nextWaveHour += e.delayWave;
    for (const l of s.landings) l.hour += e.delayWave;
  }
  if (timedOut) changeUnity(s, -INDECISION_UNITY);
  s.week.stories.push({ title: def.title, text: opt.news });
  addLog(s, timedOut ? `${def.title}: no decision was made in time.` : `${def.title}: ${opt.label}.`, timedOut ? 'bad' : 'info');
  s.eventsSeen.push(def.id);
  s.event = null;
  s.nextEventHour = s.hour + 96 + Math.floor(rand(s) * 120);
  return null;
}

function eventTick(s: GameState): void {
  if (s.event) {
    if (s.hour - s.event.hour >= EVENT_TIMEOUT) resolveEvent(s, -1);
    return;
  }
  if (s.hour < s.nextEventHour) return;
  const pool = EVENT_LIST.filter((e) => eligible(s, e));
  if (!pool.length) { s.nextEventHour = s.hour + 72; return; }
  let roll = rand(s) * pool.reduce((sum, e) => sum + e.weight, 0);
  let chosen = pool[0];
  for (const e of pool) { roll -= e.weight; if (roll <= 0) { chosen = e; break; } }
  s.event = { id: chosen.id, hour: s.hour };
  addLog(s, `Decision needed: ${chosen.title}.`, 'info');
}

// ---------- newspaper ----------

export function newWeek(s: { morale: number; unity: number }): WeekStats {
  return {
    lost: [], freed: [], militaryDeaths: 0, civilianDeaths: 0, humanLosses: 0, elvenLosses: 0, spires: 0, techs: [], doctrines: [],
    stories: [], moraleStart: s.morale, unityStart: s.unity,
  };
}

export function publish(s: GameState, kind: 'weekly' | 'extra', headline: string, deck: string, stories: NewsStory[]): void {
  s.news.push({
    id: s.nextNewsId++, hour: s.hour, kind, headline, deck, stories,
    morale: Math.round(s.morale), unity: Math.round(s.unity),
  });
  if (s.news.length > NEWS_LIMIT) s.news.splice(0, s.news.length - NEWS_LIMIT);
}

const PREP_HEADLINES = [
  ['A WORLD ARMS ITSELF', 'Recruiting offices open around the clock as governments pool their arsenals'],
  ['FACTORIES RUN THROUGH THE NIGHT', 'Car plants retool for armor as the fleet crosses the outer system'],
  ['CITIES DIG IN', 'Shelters, gun pits and tank traps ring the great cities'],
  ['"WE WILL BE READY"', 'Final preparations as the Elven fleet nears lunar orbit'],
];

const STAGE_ANALYSIS = [
  'Analysts note the Elven still advance in dense columns with no artillery or air cover. "They fight like an army that has never been shelled," said one staff officer. "That will not last."',
  'The enemy has begun fielding siege weapons copied from the lessons of our own guns. Field commanders report their columns no longer walk blindly into prepared fire.',
  'Elven aircraft now contest the skies and their ground troops have learned to shoot back at ours. The easy weeks are over.',
  'The Elven now fight much as we do, with guns, aircraft and armor working together, and with better machines than ours. Every week the war continues favors them.',
];

function trend(now: number, before: number, what: string): string {
  const d = Math.round(now - before);
  if (d >= 4) return `${what} rose sharply this week, to ${Math.round(now)}%.`;
  if (d >= 1) return `${what} edged up to ${Math.round(now)}%.`;
  if (d <= -4) return `${what} fell sharply this week, to ${Math.round(now)}%.`;
  if (d <= -1) return `${what} slipped to ${Math.round(now)}%.`;
  return `${what} held at ${Math.round(now)}%.`;
}

function weeklyEdition(s: GameState, stage: number): void {
  const w = s.week;
  const weekNo = Math.round(s.hour / WEEK);
  const megas = MEGA_CITIES.filter((m) => s.nodes[m.id].owner === 'human').length;
  const occupied = LAND_NODES.filter((n) => s.nodes[n.id].owner === 'elven').length;
  let headline: string, deck: string;
  const stories: NewsStory[] = [];

  if (s.phase === 'prep') {
    [headline, deck] = PREP_HEADLINES[Math.min(Math.floor((weekNo-1)/5), PREP_HEADLINES.length - 1)];
    const days = Math.ceil((s.invasionHour - s.hour) / 24);
    if(s.presidency&&s.hour<720){
      headline=['THE FIRST PHOTOGRAPHS','OBSERVATORIES COMPARE NOTES','THE LIGHTS CHANGE COURSE','A SECOND SURVEY'][weekNo-1];
      deck='Researchers have yet to identify the objects beyond Neptune';
      stories.push({title:'Unconfirmed reports',text:'Independent teams are checking the projected approach. The White House has asked governments to share their observations.'});
    }else stories.push({ title: 'Countdown', text: `Astronomers put the Elven fleet ${days} day${days === 1 ? '' : 's'} from Earth orbit. Its course has not changed since it was first detected.` });
  } else {
    if (w.freed.length && w.freed.length >= w.lost.length) {
      headline = w.freed.length === 1 ? `${NODES[w.freed[0]].name.toUpperCase()} RETAKEN` : `${w.freed.length} TERRITORIES LIBERATED`;
    } else if (w.lost.length) {
      headline = w.lost.length === 1 ? `ENEMY TAKES ${NODES[w.lost[0]].name.toUpperCase()}` : `ENEMY ADVANCES ON ${w.lost.length} FRONTS`;
    } else if (w.spires) {
      headline = w.spires === 1 ? 'A SPIRE FALLS' : `${w.spires} SPIRES DESTROYED`;
    } else {
      headline = occupied ? 'THE LINE HOLDS' : 'NO ENEMY ON EARTH SOIL';
    }
    deck = `Earth holds ${megas} of ${MEGA_CITIES.length} mega cities. ${occupied} territor${occupied === 1 ? 'y' : 'ies'} under occupation.`;
    let front = `Command confirms ${w.humanLosses} unit${w.humanLosses === 1 ? '' : 's'} lost this week and claims ${w.elvenLosses} enemy unit${w.elvenLosses === 1 ? '' : 's'} destroyed.`;
    if (w.lost.length) front += ` Lost: ${listNames(w.lost.map((id) => NODES[id].name))}.`;
    if (w.freed.length) front += ` Liberated: ${listNames(w.freed.map((id) => NODES[id].name))}.`;
    stories.push({ title: 'From the Front', text: front });
    stories.push({ title: 'Know the Enemy', text: STAGE_ANALYSIS[stage] });
  }

  let home = `${trend(s.morale, w.moraleStart, 'Public confidence')} ${trend(s.unity, w.unityStart, 'Cooperation between allied governments')}`;
  if (s.morale < UNREST_MORALE) home += ' Strikes and protests are spreading, and ministers privately fear the public will not stand much more.';
  stories.push({ title: 'The Home Front', text: home+(s.press.cred<45?' Readers openly question the official figures.':'') });

  if (w.techs.length || w.doctrines.length) {
    let text = '';
    if (w.doctrines.length) text += `The Council adopted ${listNames(w.doctrines)}. `;
    if (w.techs.length) text += `Laboratories and proving grounds delivered ${listNames(w.techs)}.`;
    stories.push({ title: 'Council and Science', text: text.trim() });
  }
  if(w.militaryDeaths || w.civilianDeaths)stories.push({title:'Human toll',
    text:`Estimated deaths this week · ${w.militaryDeaths.toLocaleString('en-US')} military and ${w.civilianDeaths.toLocaleString('en-US')} civilian. Total recorded · ${(s.deaths.military+s.deaths.civilian).toLocaleString('en-US')}.`});
  stories.push(...w.stories);

  publish(s, 'weekly', headline, deck, stories);
  s.week = newWeek(s);
}

// ---------- hooks called by the engine ----------

export function onGameStart(s: GameState): void {
  if(s.presidency){
    publish(s,'extra','LIGHTS BEYOND NEPTUNE','Unconfirmed sightings prompt a White House briefing',[
      {title:'A question of distance',text:'The first photographs show a faint chain of lights. Astronomers disagree about their size, origin and destination. A preliminary calculation puts their closest approach four months away.'},
      {title:'The press gathers',text:'A news crew has arrived at the White House. The President will make the first public statement.'},
    ]);
    return;
  }
  publish(s, 'extra', 'FLEET DETECTED', 'Deep-space arrays track an armada 120 days from Earth', [
    { title: 'What We Know', text: 'The objects were first taken for a comet swarm. They are decelerating. Every observatory that has looked agrees on the count, the course, and the arrival date.' },
    { title: 'The Council Convenes', text: s.presidency ? 'Washington has called for a joint command. The President can open the Coalition summit in Intel and make offers to eight delegations. Each will keep its own command until support reaches 100%.' : 'Heads of government have been summoned to an emergency session. No nation has the means to meet this alone, and none has yet agreed who will command.' },
  ]);
}

export function onInvasion(s: GameState, sites: string[]): void {
  changeMorale(s,-8,'Invasion');
  publish(s, 'extra', 'THEY ARE HERE', `Elven forces land at ${listNames(sites.map((id) => NODES[id].name))}`, [
    { title: 'The First Hours', text: 'Drop ships came down before dawn. At each landing site the invaders have raised a towering Spire, and more troops are arriving beside it by the hour.' },
    { title: 'What Command Says', text: 'Spires guide weekly reinforcements. Ten independent fleet assaults will follow every 21 days. Our orbital defenses are charging. Every day they stand, the enemy grows stronger and learns more about how we fight.' },
  ]);
}

export function onLandingRepelled(s: GameState): void {
  changeMorale(s,3,'Landing repelled');
}

export function onCapture(s: GameState, node: string, invader: 'human' | 'elven'): void {
  const n = NODES[node];
  const mega = n.kind === 'mega';
  if(mega)s.briefing={node,hour:s.hour,kind:invader==='elven'?'lost':'saved'};
  if (invader === 'elven') {
    s.quietSince=s.hour;s.defeatUntil=s.hour+120;
    const hit=changeMorale(s,(mega?-10:-1.5)*(1-.35*power(s,'know',node)),'Territory lost');
    if(!mega)badNews(s,n.name+' has fallen.',-hit,node);
    if (mega) {
      s.week.lost.push(node);
      changeUnity(s,-4,'Mega city lost');
      publish(s, 'extra', `${n.name.toUpperCase()} FALLS`, 'One of Earth\'s six great cities is in enemy hands', [
        { title: 'The Last Reports', text: `Contact with the defenders of ${n.name} was lost overnight. Elven banners now fly over the city center.` },
        { title: 'Recriminations', text: 'Allied capitals are already asking why reinforcements did not arrive, and whose they should have been.' },
      ]);
    }
  } else {
    s.week.freed.push(node);
    changeMorale(s,(mega?10:2)*(pledged(s)?1.5:1),'Liberation');
    if (mega) {
      changeUnity(s,3,'Mega city liberated');
      publish(s, 'extra', `${n.name.toUpperCase()} LIBERATED`, 'Crowds fill the streets as Earth forces retake the city', [
        { title: 'Scenes of Joy', text: `Church bells, car horns and gunfire into the air greeted the first columns into ${n.name}.` },
      ]);
    }
  }
}

export function onSpireDestroyed(s: GameState, node: string): void {
  s.week.spires++;
  changeMorale(s,4,'Spire destroyed');
  if (s.spiresDestroyed === 1) {
    publish(s, 'extra', 'FIRST SPIRE DESTROYED', `The beacon at ${NODES[node].name} is brought down`, [
      { title: 'Proof', text: 'For the first time since the landings, an Elven Spire lies in ruins. Its local reinforcement link is down.' },
    ]);
  }
}

export function onLosses(s: GameState, human: number, elven: number): void {
  s.week.humanLosses += human;
  s.week.elvenLosses += elven;
  if(human){
    const remaining=3+(changes(s,'morale',24)['Unit losses']??0);
    changeMorale(s,-Math.max(0,Math.min(remaining,.1*human*(1-.35*power(s,'know')))),'Unit losses');
  }
  if(elven)changeMorale(s,.04*elven,'Enemy losses');
}

export function onTech(s: GameState, name: string): void {
  s.week.techs.push(name);
}

export function onEnd(s: GameState): void {
  if (s.phase === 'won') {
    publish(s, 'extra', 'EARTH IS FREE', 'Humanity brings down the Elven command fleet', [
      { title: 'Victory', text: 'It is over. Not one Spire stands. Not one invader remains under arms on the soil of Earth.' },
      { title: 'What Comes Next', text: 'Salvage teams have recovered an interstellar drive from the last flagship. The Council has ordered every rocket program on Earth merged into one.' },
    ]);
  } else {
    publish(s, 'extra', s.endReason.includes('capitulat') ? 'GOVERNMENTS SUE FOR TERMS' : 'EARTH FALLS SILENT', 'This is the final edition', [
      { title: 'The End', text: s.endReason },
    ]);
  }
}

/** Called once per in-game hour. `stage` is the Elven adaptation stage. */
export function societyTick(s: GameState, stage: number): void {
  while(s.ledger.length&&s.ledger[0].hour<=s.hour-WEEK)s.ledger.shift();
  doctrineTick(s);
  ministryTick(s);

  // Both meters drift toward where the state of the war says they should be.
  const mt = moraleTarget(s), ut = unityTarget(s);
  adjust(s,'morale',clamp(mt-s.morale,-1,pledged(s)&&(s.defeatUntil??0)>s.hour?(mobilized(s)?2.4:3):1.6)/24,'Target drift');
  adjust(s,'unity',clamp(ut-s.unity,-.5,.5)/24,'Target drift');
  if(MEGA_CITIES.some(n=>s.nodes[n.id].capture||s.battles.includes(n.id)))s.quietSince=s.hour;
  if(s.hour-s.quietSince>=24&&s.morale<mt)changeMorale(s,.2/24,'Quiet front');
  if(s.shortage)changeMorale(s,-1/24,'Shortage');

  // Unrest: when morale is breaking, strikes shut down production.
  if (s.morale < UNREST_MORALE && s.hour % 24 === 0 && rand(s) < 0.3) {
    const cities = LAND_NODES.filter((n) => s.nodes[n.id].owner === 'human' && n.kind !== 'region' && s.nodes[n.id].strike === 0 && (s.nodes[n.id].protectedUntil??0)<=s.hour);
    if (cities.length) {
      const city = cities[Math.floor(rand(s) * cities.length)];
      const ns=s.nodes[city.id],rumor=power(s,'rumor',city.id);
      const chance=(ns.facilities?.includes('station')?.5:1)*(1-rumor*.5);
      if(chance===1||rand(s)<chance){
        ns.strike=Math.round(48*(1-rumor*.5)*(pledged(s)?.6:1));
        addLog(s,'A general strike has shut down '+city.name+' for '+ns.strike+' hours.','bad');
      }
    }
  }

  eventTick(s);

  if (stage > s.lastStage) {
    s.lastStage = stage;
    const heads = ['', 'THE ENEMY IS LEARNING', 'WYVERNS OVERHEAD', 'A CHANGED ENEMY'];
    const decks = ['', 'Elven siege weapons sighted for the first time', 'Elven aircraft enter the war', 'The Elven now fight with combined arms'];
    publish(s, 'extra', heads[stage], decks[stage], [{ title: 'Know the Enemy', text: STAGE_ANALYSIS[stage] }]);
  }

  if (s.hour > 0 && s.hour % WEEK === 0) weeklyEdition(s, stage);
}
