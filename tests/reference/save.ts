import { UNITS,retiredLift } from '../../src/data/units';
import { NODE_LIST } from '../../src/data/map';
import { SAVE_VERSION } from './engine';
import type { GameState } from '../../src/game/types';

const KEY = 'starforge.save.v1';

export function saveGame(s: GameState): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as GameState;
    if(NODE_LIST.some(n=>!s.nodes[n.id]))return null;
    if(s.version===10){
      // Demobilize old lift units and grant the corresponding capability.
      for(const u of s.units){
        if(retiredLift(u.type))s.techs[u.type==='transport'?'sealift':'airlift']=true;
        if(u.carriedBy){
          delete u.carriedBy;
          if(u.move)u.move.lift='air';
        }
        if(u.type==='cruise_missile'&&u.mission)u.projectile=true;
      }
      s.units=s.units.filter(u=>!retiredLift(u.type));
      for(const n of Object.values(s.nodes)){
        n.queue=n.queue.filter(q=>{
          if(!retiredLift(q.type))return true;
          const cost=UNITS[q.type].cost;
          s.resources.credits+=cost.credits;
          s.resources.manpower+=q.paidManpower??cost.manpower;
          s.resources.materials+=cost.materials;
          s.resources.energy+=cost.energy;
          return false;
        });
      }
      s.version=11;
    }
    if(s.version===11){
      s.orbit={charge:0,delay:((s.nextWaveHour-s.invasionHour)%168+168)%168,wrecks:[]};
      s.deaths={military:0,civilian:0,since:s.hour};
      s.week.militaryDeaths=s.week.civilianDeaths=0;
      if(s.policy && !['balanced','manual'].includes(s.policy)){
        s.policy='balanced';
        delete s.productionNote;
      }
      s.version=12;
    }
    if(s.version!==SAVE_VERSION)return null;
    return s;
  } catch {
    return null;
  }
}

export function incompatibleSave(){
  try { return !!localStorage.getItem(KEY) && !loadGame(); } catch { return false; }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
