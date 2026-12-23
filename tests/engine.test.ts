import { describe, expect, it } from 'vitest';
import { LAND_NODES, MEGA_CITIES, NODES, NODE_LIST } from '../src/data/map';
import { TECH_LIST, TECHS } from '../src/data/tech';
import { ELVEN_UNITS, UNITS } from '../src/data/units';
import {
  PREP_HOURS, buildFort, createUnifiedGame as createGame, defenseBonus, elvenStage, findPath, groupInfo, landingDefense,
  orderMove, queueBuild, researchBlock, spawn, startResearch, tick, unitsIn, visibleLandings,
} from './reference/engine';
import type { GameState } from '../src/game/types';

function empty(seed = 7): GameState {
  const s = createGame(seed);
  s.policy = 'manual';
  s.units = [];
  return s;
}

function run(s: GameState, hours: number): void {
  for (let i = 0; i < hours; i++) tick(s);
}

/** Fights it out in one territory and reports who is left. */
function duel(node: string, humans: string[], elves: string[], owner: 'human' | 'elven' = 'human', seed = 3) {
  const s = empty(seed);
  s.phase = 'invasion';
  s.wavesSent = 1;
  s.nextWaveHour = 1e9;
  s.nodes[node].owner = owner;
  for (const t of humans) spawn(s, t, node);
  for (const t of elves) spawn(s, t, node);
  for (let i = 0; i < 2000 && unitsIn(s, node, 'human').length && unitsIn(s, node, 'elven').length; i++) tick(s);
  return { human: unitsIn(s, node, 'human').length, elven: unitsIn(s, node, 'elven').length, hours: s.hour };
}

describe('map', () => {
  it('has six mega cities and symmetric links', () => {
    expect(MEGA_CITIES).toHaveLength(6);
    for (const n of NODE_LIST) {
      expect(n.neighbors.length).toBeGreaterThan(0);
      for (const nb of n.neighbors) expect(NODES[nb].neighbors).toContain(n.id);
    }
  });

  it('every territory can be reached by sea and land together', () => {
    const fleet = { land: 1, cargo: 6, sea: false, fixed: false };
    for (const n of LAND_NODES) {
      if (n.id === 'na_ny') continue;
      expect(findPath('na_ny', fleet, (id) => id === n.id), n.name).not.toBeNull();
    }
  });
});

describe('movement and navy', () => {
  it('land units cannot cross the ocean without transports', () => {
    const s = empty();
    const inf = spawn(s, 'infantry', 'na_ny');
    expect(orderMove(s, [inf.id], 'eu_lon')).toMatch(/transport/i);
    expect(orderMove(s, [inf.id], 'na_chi')).toBeNull();
  });

  it('transports carry land units across the sea', () => {
    const s = empty();
    const inf = spawn(s, 'infantry', 'na_ny');
    const ship = spawn(s, 'transport', 'na_ny');
    expect(orderMove(s, [inf.id, ship.id], 'eu_lon')).toBeNull();
    expect(inf.move!.path).toEqual(['sz_bight','sz_natl','sz_celtic','sz_channel','eu_lon']);
    run(s, 24 * 14);
    expect(inf.node).toBe('eu_lon');
    expect(ship.node).toBe('eu_lon');
  });

  it('ships cannot go inland and a transport has a capacity limit', () => {
    const s = empty();
    const ship = spawn(s, 'transport', 'na_ny');
    expect(orderMove(s, [ship.id], 'na_chi')).toMatch(/inland/i);
    const troops = Array.from({ length: 7 }, () => spawn(s, 'infantry', 'na_ny'));
    expect(groupInfo([ship, ...troops]).cargo).toBe(6);
    expect(orderMove(s, [ship.id, ...troops.map((u) => u.id)], 'eu_lon')).not.toBeNull();
  });

  it('mountains are slower to enter than plains', () => {
    const s = empty();
    const a = spawn(s, 'infantry', 'na_chi');
    orderMove(s, [a.id], 'na_rock');
    let hours = 0;
    while (a.move && hours < 1000) { tick(s); hours++; }
    const b = spawn(s, 'infantry', 'na_rock');
    orderMove(s, [b.id], 'na_chi');
    let back = 0;
    while (b.move && back < 1000) { tick(s); back++; }
    expect(hours).toBeGreaterThan(back * 1.5);
  });
});

describe('research and production', () => {
  it('tier 2 needs its tier 1 parent in both trees', () => {
    const s = createGame();
    for (const t of TECH_LIST.filter((x) => x.tier === 2)) {
      expect(t.requires.length, t.name).toBeGreaterThan(0);
      for (const r of t.requires) expect(TECHS[r].tier).toBe(1);
    }
    expect(researchBlock(s, 'mil_rocket_artillery')).toMatch(/Field Artillery/);
    expect(researchBlock(s, 'mil_tank')).toBeNull();
    expect(researchBlock(s, 'salvage_analysis')).not.toBeNull();
  });

  it('research completes and unlocks units', () => {
    const s = createGame();
    expect(queueBuild(s, 'na_ny', 'artillery')).toMatch(/Field Artillery/);
    expect(startResearch(s, 'mil_artillery')).toBeNull();
    run(s, 24 * 12);
    expect(s.techs.mil_artillery).toBe(true);
    expect(queueBuild(s, 'na_ny', 'artillery')).toBeNull();
    const before = unitsIn(s, 'na_ny', 'human').length;
    run(s, UNITS.artillery.buildHours);
    expect(unitsIn(s, 'na_ny', 'human').length).toBe(before + 1);
  });

  it('ships can only be built in coastal cities', () => {
    const s = createGame();
    s.techs.mil_naval = true;
    expect(queueBuild(s, 'na_chi', 'destroyer')).toMatch(/coastal/);
    expect(queueBuild(s, 'na_ny', 'destroyer')).toBeNull();
  });

  it('mountains fortify higher than plains', () => {
    const s = createGame();
    s.techs.fortifications_1 = s.techs.fortifications_2 = true;
    s.resources.credits = s.resources.materials = 1e6;
    for (let i = 0; i < 6; i++) { buildFort(s, 'na_rock'); buildFort(s, 'na_chi'); run(s, 25); }
    expect(s.nodes.na_rock.fort).toBe(4);
    expect(s.nodes.na_chi.fort).toBe(2);
    expect(defenseBonus(s, 'na_rock')).toBeGreaterThan(defenseBonus(s, 'na_chi'));
  });
});

describe('combat balance', () => {
  it('Elven units beat their human counterparts one on one', () => {
    expect(duel('na_chi', ['tank'], ['walker'], 'elven').human).toBe(0);
    expect(duel('na_chi', ['infantry'], ['warrior'], 'elven').human).toBe(0);
    expect(duel('na_chi', ['armored_vehicle'], ['skimmer'], 'elven').human).toBe(0);
  });

  it('humans need roughly 2 to 3 to 1 on open ground', () => {
    expect(duel('na_chi', ['infantry', 'infantry'], ['warrior'], 'elven').human).toBe(0);
    expect(duel('na_chi', Array(3).fill('infantry'), ['warrior'], 'elven').elven).toBe(0);
    expect(duel('na_chi', Array(3).fill('tank'), ['walker'], 'elven').elven).toBe(0);
    expect(duel('na_chi', Array(3).fill('armored_vehicle'), ['skimmer'], 'elven').elven).toBe(0);
  });

  it('terrain and fortification let a smaller force hold', () => {
    const open = duel('na_chi', ['infantry', 'infantry'], ['warrior'], 'human');
    expect(open.human).toBe(0);
    const s = empty(3);
    s.phase = 'invasion'; s.wavesSent = 1; s.nextWaveHour = 1e9;
    s.nodes.na_rock.fort = 4;
    spawn(s, 'infantry', 'na_rock'); spawn(s, 'infantry', 'na_rock');
    spawn(s, 'warrior', 'na_rock');
    run(s, 400);
    expect(unitsIn(s, 'na_rock', 'elven')).toHaveLength(0);
    expect(unitsIn(s, 'na_rock', 'human').length).toBeGreaterThan(0);
  });

  it('early Elven ground forces cannot hit aircraft, adapted ones can', () => {
    const s = empty();
    s.phase = 'invasion'; s.wavesSent = 1; s.nextWaveHour = 1e9;
    s.invasionHour = 0;
    // Patrol from New York so the walker cannot destroy a parked jet by capture.
    s.nodes.na_chi.owner='elven';
    const jet = spawn(s, 'fighter', 'na_ny');
    expect(orderMove(s,[jet.id],'na_chi')).toBeNull();
    spawn(s, 'walker', 'na_chi');
    run(s, 24);
    expect(elvenStage(s)).toBe(0);
    expect(jet.hp).toBe(UNITS.fighter.hp);
    s.invasionHour = -24 * 30;
    expect(elvenStage(s)).toBe(2);
    run(s, 6);
    expect(jet.hp).toBeLessThan(UNITS.fighter.hp);
  });

  it('artillery fires into the next territory without being hit', () => {
    const s = empty();
    s.phase = 'invasion'; s.wavesSent = 1; s.nextWaveHour = 1e9;
    const gun = spawn(s, 'artillery', 'na_chi');
    const walker = spawn(s, 'walker', 'na_rock');
    s.nodes.na_rock.owner = 'elven';
    run(s, 5);
    expect(walker.hp).toBeLessThan(UNITS.walker.hp);
    expect(gun.hp).toBe(UNITS.artillery.hp);
  });
});

describe('the invasion', () => {
  it('gives warning, lands on schedule, and starts without combined arms', () => {
    const s = createGame(11);
    // Isolate the global warning window from starting regional sensors.
    s.units = s.units.filter(u=>!['radar_station','mobile_radar','awacs'].includes(u.type));
    run(s, PREP_HOURS - 10);
    expect(s.phase).toBe('prep');
    expect(s.landings.length).toBe(4);
    expect(visibleLandings(s)).toHaveLength(0);
    s.techs.early_warning = true;
    expect(visibleLandings(s)).toHaveLength(4);
    run(s, 10);
    expect(s.phase).toBe('invasion');
    const elves = s.units.filter((u) => u.faction === 'elven');
    expect(elves.filter((u) => u.type === 'spire')).toHaveLength(4);
    const allowed = ELVEN_UNITS.filter((d) => d.minStage === 0).map((d) => d.id);
    for (const u of elves) expect(allowed).toContain(u.type);
  });

  it('the Elven escalate over time', () => {
    const early = createGame(5);
    run(early, PREP_HOURS - 10);
    expect(early.landings.flatMap((l) => l.units)).not.toContain('siege_caster');
    const late = createGame(5);
    late.invasionHour = -24 * 30;
    late.nextWaveHour = 100;
    run(late, 40);
    expect(elvenStage(late)).toBe(2);
    const force = late.landings.flatMap((l) => l.units);
    expect(force).toContain('siege_caster');
    expect(force).toContain('wyvern');
  });

  it('batteries shoot down part of a landing', () => {
    const s = empty();
    spawn(s, 'orbital_battery', 'na_chi');
    spawn(s, 'aa_battery', 'na_chi');
    expect(landingDefense(s, 'na_chi')).toBeCloseTo(0.35);
    s.techs.orbital_tracking = true;
    expect(landingDefense(s, 'na_chi')).toBeCloseTo(0.49);
  });

  it('an undefended Earth is lost, and the game always ends cleanly', () => {
    const s = createGame(2);
    run(s, 24 * 400);
    expect(s.phase).toBe('lost');
  });

  it('destroying the first landing leaves the orbital fleets intact', () => {
    const s = createGame(9);
    run(s, PREP_HOURS + 1);
    s.units = s.units.filter((u) => u.faction === 'human');
    tick(s);
    expect(s.phase).toBe('invasion');
  });
});

describe('saving', () => {
  it('a saved game continues exactly as the original would', () => {
    const a = createGame(4);
    run(a, PREP_HOURS + 100);
    const b = JSON.parse(JSON.stringify(a)) as GameState;
    run(a, 200);
    run(b, 200);
    expect(b).toEqual(a);
  });
});
