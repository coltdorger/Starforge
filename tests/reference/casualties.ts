import { NODES } from '../../src/data/map';
import type { GameState } from '../../src/game/types';

// Scenario estimates per destroyed formation. Manpower is a recruitment cost,
// not a headcount. Expended weapons never represent a lost crew.
const personnel:Record<string,number>={
  infantry:1000, special_forces:150, airborne:800, mechanized:700, marines:800,
  tank:180, armored_vehicle:150, artillery:120, rocket_artillery:90, supply_truck:45,
  mobile_radar:24, radar_station:80, theater_defense:80, aa_battery:60, orbital_battery:100,
  fighter:12, stealth_fighter:12, helicopter:24, heavy_bomber:40, awacs:20,
  destroyer:300, cruiser:450, submarine:120, carrier:4500, cruise_missile:24,
};

export function removeDestroyed(s:GameState){
  s.units=s.units.filter(u=>{
    if(u.hp>0)return true;
    if(u.faction==='human'&&!u.projectile){
      const deaths=personnel[u.type]??0;
      s.deaths.military+=deaths;
      s.week.militaryDeaths+=deaths;
    }
    return false;
  });
}

// Each row is region, city, mega-city. Sea zones have no civilian population.
const estimates={
  battle:[2,25,100], capture:[200,5000,25000],
  nuclear:[10000,500000,2500000], asteroid:[5000,250000,1250000],
  fragments:[500,25000,125000],
};
type Cause=keyof typeof estimates;
export function civilianEstimate(id:string,cause:Cause){
  const kind=NODES[id].kind;
  return kind==='sea'?0:estimates[cause][kind==='mega'?2:kind==='city'?1:0];
}
export function civilianLoss(s:GameState,id:string,cause:Cause){
  const deaths=civilianEstimate(id,cause);
  s.deaths.civilian+=deaths;
  s.week.civilianDeaths+=deaths;
  return deaths;
}
