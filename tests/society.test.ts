import { describe, expect, it } from 'vitest';
import { DOCTRINES, DOCTRINE_LIST } from '../src/data/doctrines';
import { EVENTS, EVENT_LIST, EVENT_TIMEOUT } from '../src/data/events';
import { UNITS } from '../src/data/units';
import {
  PREP_HOURS, createUnifiedGame as createGame, defenseBonus, elvenStage, fortCost, incomePerDay, queueBuild, spawn, tick, unitsIn, warningHours,
} from '../src/game/engine';
import {
  adoptDoctrine, cancelDoctrine, changeMorale, doctrineBlock, doctrineClosed, effectsText, getMods, optionBlock,
  resolveEvent,
} from '../src/game/society';
import type { GameState } from '../src/game/types';

function run(s: GameState, hours: number): void {
  for (let i = 0; i < hours; i++) tick(s);
}

/** Adopts a doctrine and waits for it to finish. Events are kept out of the way. */
function adopt(s: GameState, id: string): void {
  expect(adoptDoctrine(s, id), id).toBeNull();
  s.nextEventHour = 1e9;
  run(s, DOCTRINES[id].days * 24);
  expect(s.doctrines[id], id).toBe(true);
}

describe('doctrine data', () => {
  it('references only real doctrines and exclusions go both ways', () => {
    for (const d of DOCTRINE_LIST) {
      for (const r of d.requires) expect(DOCTRINES[r], `${d.id} requires ${r}`).toBeDefined();
      for (const x of d.excludes) expect(DOCTRINES[x].excludes, `${d.id} excludes ${x}`).toContain(d.id);
    }
    const root = DOCTRINE_LIST.filter((d) => !d.requires.length);
    expect(root.map((d) => d.id)).toEqual(['world_summit']);
  });

  it('no two doctrines share a place in the tree', () => {
    const cells = new Set(DOCTRINE_LIST.map((d) => `${d.col},${d.row}`));
    expect(cells.size).toBe(DOCTRINE_LIST.length);
  });
});

describe('doctrines', () => {
  it('one at a time, in order, and rival paths close for good', () => {
    const s = createGame();
    expect(doctrineBlock(s, 'united_conference')).toMatch(/Emergency World Summit/);
    expect(adoptDoctrine(s, 'world_summit')).toBeNull();
    expect(doctrineBlock(s, 'world_summit')).toBe('Being adopted.');
    s.nextEventHour = 1e9;
    run(s, 3 * 24);
    expect(s.doctrines.world_summit).toBe(true);

    expect(adoptDoctrine(s, 'united_conference')).toBeNull();
    expect(doctrineBlock(s, 'mobile_warfare')).toMatch(/Finish or cancel/);
    expect(doctrineClosed(s, 'sovereign_commands')).toBe(true);
    cancelDoctrine(s);
    expect(doctrineClosed(s, 'sovereign_commands')).toBe(false);

    adopt(s, 'united_conference');
    expect(doctrineBlock(s, 'sovereign_commands')).toMatch(/Closed by United Military Conference/);
    expect(doctrineClosed(s, 'fortress_earth')).toBe(true);
    expect(doctrineClosed(s, 'home_guard')).toBe(true);
    expect(doctrineBlock(s, 'joint_strike')).toBeNull();
  });

  it('change income, morale and unity', () => {
    const s = createGame();
    adopt(s, 'world_summit');
    const before = incomePerDay(s).manpower;
    const morale = s.morale;
    adopt(s, 'total_mobilization');
    expect(s.morale).toBeLessThan(morale - 5);
    s.morale = morale;
    expect(incomePerDay(s).manpower).toBeCloseTo(before * 1.3, 0);
    const unity = s.unity;
    adopt(s, 'united_conference');
    expect(s.unity).toBeGreaterThan(unity + 8);
  });

  it('change defense, fortification cost, warning time and Elven adaptation', () => {
    const s = createGame();
    const defense = defenseBonus(s, 'na_chi');
    const warning = warningHours(s);
    s.doctrines.sovereign_commands = s.doctrines.fortress_earth = true;
    s.doctrines.observation_network = s.doctrines.know_your_enemy = true;
    expect(defenseBonus(s, 'na_chi')).toBeCloseTo(defense + 0.13);
    expect(fortCost(s)).toEqual({ credits: 30, materials: 20, hours: 12 });
    expect(warningHours(s)).toBe(warning + 24);
    s.invasionHour = -24 * 11;
    expect(elvenStage(s)).toBe(0);
    delete s.doctrines.know_your_enemy;
    expect(elvenStage(s)).toBe(1);
  });

  it('firepower doctrines make artillery hit harder', () => {
    const hit = (doctrine: boolean) => {
      const s = createGame(3);
      s.units = [];
      s.phase = 'invasion'; s.wavesSent = 1; s.nextWaveHour = 1e9; s.nextEventHour = 1e9;
      if (doctrine) s.doctrines.massed_firepower = true;
      spawn(s, 'artillery', 'na_chi');
      const walker = spawn(s, 'walker', 'na_rock');
      s.nodes.na_rock.owner = 'elven';
      run(s, 5);
      return UNITS.walker.hp - walker.hp;
    };
    expect(getMods({ ...createGame(), doctrines: { massed_firepower: true } }).ranged).toBeCloseTo(0.2);
    expect(hit(true)).toBeGreaterThan(hit(false) * 1.15);
  });
});

describe('morale and unity', () => {
  it('low morale and unity cut income', () => {
    const s = createGame();
    const base = incomePerDay(s);
    s.morale = 20;
    expect(incomePerDay(s).credits).toBeLessThan(base.credits * 0.9);
    s.morale = 60; s.unity = 10;
    expect(incomePerDay(s).research).toBeLessThan(base.research * 0.9);
  });

  it('losing a mega city is a heavy blow and makes the front page', () => {
    const s = createGame(11);
    s.units = s.units.filter((u) => u.node !== 'as_tok');
    for (let i = 0; i < 3; i++) spawn(s, 'warrior', 'as_tok');
    s.nextEventHour = 1e9;
    const before = s.morale;
    run(s, 8);
    expect(s.nodes.as_tok.owner).toBe('elven');
    expect(s.morale).toBeLessThan(before - 8);
    expect(s.news.at(-1)!.headline).toBe('TOKYO FALLS');
  });

  it('morale shields from doctrine soften losses', () => {
    const a = createGame(), b = createGame();
    b.doctrines.free_press_charter = true;
    changeMorale(a, -20);
    changeMorale(b, -20);
    expect(b.morale).toBeCloseTo(a.morale + 5);
  });

  it('morale at zero ends the war by capitulation', () => {
    const s = createGame();
    run(s, PREP_HOURS + 2);
    s.morale = 0;
    s.nextEventHour = 1e9;
    for (let i = 0; i < 30 && s.phase === 'invasion'; i++) { s.morale = 0; tick(s); }
    expect(s.phase).toBe('lost');
    expect(s.endReason).toMatch(/capitulated/);
    expect(s.news.at(-1)!.headline).toBe('GOVERNMENTS SUE FOR TERMS');
  });

  it('breaking morale causes strikes that halt production', () => {
    const s = createGame(6);
    s.nextEventHour = 1e9;
    s.nodes.na_ny.strike = 48;
    expect(queueBuild(s, 'na_ny', 'infantry')).toBeNull();
    const before = unitsIn(s, 'na_ny', 'human').length;
    run(s, 40);
    expect(unitsIn(s, 'na_ny', 'human').length).toBe(before);
    run(s, 20);
    expect(unitsIn(s, 'na_ny', 'human').length).toBe(before + 1);
  });
});

describe('events', () => {
  it('data is well formed', () => {
    for (const e of EVENT_LIST) {
      expect(e.options.length, e.id).toBeGreaterThanOrEqual(2);
      expect(e.options[e.fallback], e.id).toBeDefined();
      for (const o of e.options) {
        expect(effectsText(o).length, `${e.id}: ${o.label}`).toBeGreaterThan(0);
        expect(o.news.length).toBeGreaterThan(20);
      }
    }
  });

  it('an event arrives, waits for a decision, and applies the choice', () => {
    const s = createGame(5);
    run(s, 73);
    expect(s.event).not.toBeNull();
    const def = EVENTS[s.event!.id];
    const opt = def.options[0];
    s.resources.credits = 10000; s.resources.materials = 10000; s.resources.energy = 10000;
    const credits = s.resources.credits, morale = s.morale, unity = s.unity;
    expect(resolveEvent(s, 0)).toBeNull();
    expect(s.event).toBeNull();
    expect(s.resources.credits).toBe(credits + (opt.effects.credits ?? 0));
    if (opt.effects.morale) expect(Math.sign(s.morale - morale)).toBe(Math.sign(opt.effects.morale));
    if (opt.effects.unity) expect(Math.sign(s.unity - unity)).toBe(Math.sign(opt.effects.unity));
    expect(s.eventsSeen).toContain(def.id);
    expect(s.week.stories.at(-1)!.text).toBe(opt.news);
    expect(s.nextEventHour).toBeGreaterThanOrEqual(s.hour + 96);
  });

  it('an option that costs too much cannot be chosen', () => {
    const s = createGame();
    s.event = { id: 'factory_strike', hour: 0 };
    s.resources.credits = 50;
    expect(optionBlock(s, EVENTS.factory_strike.options[0])).toMatch(/dollars/);
    expect(resolveEvent(s, 0)).toMatch(/dollars/);
    expect(s.event).not.toBeNull();
    expect(resolveEvent(s, 1)).toBeNull();
  });

  it('indecision resolves itself and costs unity', () => {
    const s = createGame();
    s.event = { id: 'volunteer_wave', hour: 0 };
    s.nextEventHour = 1e9;
    const manpower = s.resources.manpower, unity = s.unity;
    run(s, EVENT_TIMEOUT);
    expect(s.event).toBeNull();
    expect(s.resources.manpower).toBeGreaterThan(manpower + 100);
    // fallback gives +3 unity, indecision takes 3 away
    expect(Math.abs(s.unity - unity)).toBeLessThan(1.5);
  });

  it('no event repeats and each respects its conditions', () => {
    const s = createGame(8);
    const seen: string[] = [];
    for (let i = 0; i < PREP_HOURS - 1; i++) {
      tick(s);
      if (s.event) { seen.push(s.event.id); resolveEvent(s, EVENTS[s.event.id].fallback); }
    }
    expect(seen.length).toBeGreaterThanOrEqual(3);
    expect(new Set(seen).size).toBe(seen.length);
    for (const id of seen) expect(EVENTS[id].when.phase).not.toBe('invasion');
  });
});

describe('newspaper', () => {
  it('prints the detection, a weekly edition, and the invasion', () => {
    const s = createGame(4);
    expect(s.news[0].headline).toBe('FLEET DETECTED');
    run(s, 168);
    const weekly = s.news.filter((n) => n.kind === 'weekly');
    expect(weekly).toHaveLength(1);
    expect(weekly[0].stories.map((x) => x.title)).toContain('The Home Front');
    run(s, PREP_HOURS - 168);
    const landed = s.news.find((n) => n.headline === 'THEY ARE HERE')!;
    expect(landed).toBeDefined();
    expect(landed.deck).toMatch(/land at/);
    run(s, 168);
    // A late capture may also generate an extra after the weekly edition.
    const report=s.news.find(n=>n.kind==='weekly' && n.hour===Math.floor((PREP_HOURS+168)/168)*168);
    expect(report?.stories.map(x=>x.title)).toContain('From the Front');
  });

  it('reports the decisions the player made', () => {
    const s = createGame();
    s.event = { id: 'panic_buying', hour: 0 };
    s.nextEventHour = 1e9;
    resolveEvent(s, 0);
    run(s, 168);
    const text = s.news.at(-1)!.stories.map((x) => x.text).join(' ');
    expect(text).toMatch(/price controls/);
  });
});
