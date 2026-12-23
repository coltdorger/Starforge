import {expect,it} from 'vitest';
import raw from '../public/earth/territories.geojson?raw';
import {LAND_NODES,MEGA_CITIES,NODES,NODE_LIST,distKm} from '../src/data/map';
import {TERRAIN} from '../src/data/terrain';
import {createUnifiedGame,spawn,previewMove,nodeYield} from './reference/engine';
import {inside} from './reference/sea';

it('covers the connected map exactly once with matching polygons and mutual links',()=>{
  const seas=NODE_LIST.filter(n=>n.kind==='sea');
  expect(LAND_NODES.length).toBeGreaterThanOrEqual(180);
  expect(seas.length).toBeGreaterThanOrEqual(60);
  expect(MEGA_CITIES.map(n=>n.id)).toEqual(['na_ny','sa_sp','eu_lon','af_lag','as_del','as_tok']);
  const visited=new Set(['na_ny']);
  for(const id of visited)for(const next of NODES[id].neighbors){
    expect(NODES[next].neighbors).toContain(id);
    expect(next).not.toBe(id);
    visited.add(next);
  }
  expect(visited.size).toBe(NODE_LIST.length);
  const ids:string[]=[];
  for(const f of JSON.parse(raw).features){
    expect(NODES[f.id].kind).toBe(f.properties.kind);
    expect(f.geometry.coordinates[0][0].length).toBeGreaterThanOrEqual(4);
    ids.push(f.id);
  }
  expect(ids.sort()).toEqual([...visited].sort());
  for(const z of seas)expect(inside(z.id,z),z.name).toBe(true);
  for(const [resource,budget] of Object.entries({credits:673,manpower:259,materials:424,energy:168,research:158}))
    expect(LAND_NODES.reduce((a,n)=>a+nodeYield(n)[resource as keyof ReturnType<typeof nodeYield>],0)).toBeCloseTo(budget);
});

it.each([
  ['destroyer','na_ny','eu_lon'],['destroyer','as_tok','as_sin'],
  ['tank','as_mum','as_del'],['tank','na_chi','na_ny']
])('matches independent edge relaxation for %s from %s to %s',(type,from,to)=>{
  const s=createUnifiedGame(1);
  const path=previewMove(s,[spawn(s,type,from).id],to).path!;
  const sea=type==='destroyer';
  const cost=(a:string,b:string)=>distKm(a,b)*(sea?1:TERRAIN[NODES[b].terrain].move);
  const best:Record<string,number>={[from]:0};
  for(let i=0;i<NODE_LIST.length;i++){
    let changed=false;
    for(const {id,neighbors,kind} of NODE_LIST){
      if(!(id in best)||sea&&kind!=='sea'&&id!==from)continue;
      for(const b of neighbors){
        if((NODES[b].kind==='sea')!==sea&&b!==to)continue;
        if(sea&&kind!=='sea'&&NODES[b].kind!=='sea')continue;
        const d=best[id]+cost(id,b);
        if(d<(best[b]??Infinity)){best[b]=d;changed=true}
      }
    }
    if(!changed)break;
  }
  let total=0,a=from;
  for(const b of path){
    expect(NODES[a].neighbors).toContain(b);
    if(b!==to)expect(NODES[b].kind==='sea').toBe(sea);
    total+=cost(a,b);a=b;
  }
  expect(a).toBe(to);
  expect(total).toBeCloseTo(best[to]);
});
