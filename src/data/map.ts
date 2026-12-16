import type { Terrain } from '../game/types';

export type NodeKind = 'mega' | 'city' | 'region' | 'sea';

export interface MapNode {
  id: string;
  name: string;
  lon: number;
  lat: number;
  terrain: Terrain;
  kind: NodeKind;
  neighbors: string[];
  /** Land territory that borders a sea zone. */
  coastal: boolean;
}

type Row = [id: string, name: string, lon: number, lat: number, terrain: Terrain, kind: NodeKind];

// Positions are nudged slightly from true coordinates where cities would overlap on the map.
const ROWS: Row[] = [
  // North and Central America
  ['na_ny', 'New York', -74, 41, 'urban', 'mega'],
  ['na_chi', 'Chicago', -88, 43, 'plains', 'city'],
  ['na_la', 'Los Angeles', -118, 34, 'desert', 'city'],
  ['na_sea', 'Seattle', -123, 48, 'forest', 'city'],
  ['na_rock', 'Denver', -105, 40, 'mountains', 'city'],
  ['na_tex', 'Houston', -96, 30, 'plains', 'city'],
  ['na_mia', 'Miami', -81, 26, 'plains', 'city'],
  ['na_can', 'Canadian Shield', -96, 56, 'forest', 'region'],
  ['na_alk', 'Alaska', -150, 63, 'mountains', 'region'],
  ['na_mex', 'Mexico City', -100, 19, 'mountains', 'city'],
  ['ca_pan', 'Panama', -82, 10, 'forest', 'region'],
  // South America
  ['sa_sp', 'São Paulo', -47, -23, 'urban', 'mega'],
  ['sa_bog', 'Bogotá', -73, 4, 'mountains', 'city'],
  ['sa_lim', 'Lima', -77, -12, 'mountains', 'city'],
  ['sa_ama', 'Amazon Basin', -60, -4, 'forest', 'region'],
  ['sa_ba', 'Buenos Aires', -58, -35, 'plains', 'city'],
  ['sa_scl', 'Santiago', -71, -32, 'mountains', 'city'],
  // Europe
  ['eu_lon', 'London', -2, 54, 'urban', 'mega'],
  ['eu_par', 'Paris', 3, 47, 'plains', 'city'],
  ['eu_mad', 'Madrid', -5, 40, 'plains', 'city'],
  ['eu_ber', 'Berlin', 13, 53, 'plains', 'city'],
  ['eu_rom', 'Rome', 12, 42, 'mountains', 'city'],
  ['eu_sto', 'Stockholm', 18, 60, 'forest', 'city'],
  ['eu_kyi', 'Kyiv', 30, 50, 'plains', 'city'],
  ['eu_mos', 'Moscow', 38, 56, 'forest', 'city'],
  ['eu_ist', 'Istanbul', 29, 41, 'urban', 'city'],
  // Africa
  ['af_lag', 'Lagos', 3, 7, 'urban', 'mega'],
  ['af_cai', 'Cairo', 31, 30, 'desert', 'city'],
  ['af_sah', 'Sahara', 6, 23, 'desert', 'region'],
  ['af_cas', 'Casablanca', -7, 32, 'desert', 'city'],
  ['af_dak', 'Dakar', -16, 15, 'plains', 'city'],
  ['af_kin', 'Kinshasa', 16, -4, 'forest', 'city'],
  ['af_nai', 'Nairobi', 37, -1, 'plains', 'city'],
  ['af_add', 'Addis Ababa', 39, 9, 'mountains', 'city'],
  ['af_jnb', 'Johannesburg', 28, -26, 'plains', 'city'],
  // Asia
  ['as_del', 'Delhi', 77, 28, 'urban', 'mega'],
  ['as_tok', 'Tokyo', 140, 36, 'urban', 'mega'],
  ['as_riy', 'Riyadh', 46, 24, 'desert', 'city'],
  ['as_teh', 'Tehran', 52, 35, 'mountains', 'city'],
  ['as_kar', 'Karachi', 66, 25, 'desert', 'city'],
  ['as_mum', 'Mumbai', 73, 18, 'plains', 'city'],
  ['as_him', 'Himalaya', 87, 31, 'mountains', 'region'],
  ['as_ala', 'Almaty', 72, 43, 'plains', 'city'],
  ['as_sib', 'Siberia', 95, 60, 'forest', 'region'],
  ['as_fe', 'Vladivostok', 133, 46, 'forest', 'city'],
  ['as_bei', 'Beijing', 115, 41, 'plains', 'city'],
  ['as_sha', 'Shanghai', 121, 31, 'urban', 'city'],
  ['as_chq', 'Chongqing', 105, 29, 'mountains', 'city'],
  ['as_seo', 'Seoul', 127, 38, 'urban', 'city'],
  ['as_ban', 'Bangkok', 100, 15, 'forest', 'city'],
  ['as_sin', 'Singapore', 103, 2, 'urban', 'city'],
  ['as_jak', 'Jakarta', 108, -7, 'forest', 'city'],
  ['as_man', 'Manila', 122, 14, 'forest', 'city'],
  // Oceania
  ['oc_syd', 'Sydney', 151, -34, 'plains', 'city'],
  ['oc_per', 'Perth', 116, -32, 'desert', 'city'],
  ['oc_out', 'Outback', 134, -24, 'desert', 'region'],
  ['oc_akl', 'Auckland', 175, -38, 'plains', 'city'],
  // Sea zones
  ['sz_npac', 'North Pacific', -165, 38, 'ocean', 'sea'],
  ['sz_epac', 'East Pacific', -108, 4, 'ocean', 'sea'],
  ['sz_spac', 'South Pacific', -125, -32, 'ocean', 'sea'],
  ['sz_natl', 'North Atlantic', -40, 38, 'ocean', 'sea'],
  ['sz_carib', 'Caribbean', -70, 18, 'ocean', 'sea'],
  ['sz_satl', 'South Atlantic', -18, -18, 'ocean', 'sea'],
  ['sz_med', 'Mediterranean', 18, 35, 'ocean', 'sea'],
  ['sz_nsea', 'North Sea', 5, 63, 'ocean', 'sea'],
  ['sz_ind', 'Indian Ocean', 78, -14, 'ocean', 'sea'],
  ['sz_arab', 'Arabian Sea', 60, 14, 'ocean', 'sea'],
  ['sz_scs', 'South China Sea', 113, 11, 'ocean', 'sea'],
  ['sz_wpac', 'West Pacific', 150, 22, 'ocean', 'sea'],
  ['sz_tas', 'Tasman Sea', 162, -24, 'ocean', 'sea'],
];

const LINKS = `
na_alk-na_can na_alk-na_sea na_can-na_sea na_can-na_chi na_can-na_ny na_can-na_rock
na_sea-na_rock na_sea-na_la na_la-na_rock na_la-na_mex na_rock-na_chi na_rock-na_tex
na_chi-na_ny na_chi-na_tex na_ny-na_mia na_tex-na_mia na_tex-na_mex na_mex-ca_pan ca_pan-sa_bog
sa_bog-sa_lim sa_bog-sa_ama sa_lim-sa_ama sa_lim-sa_scl sa_ama-sa_sp sa_sp-sa_ba sa_ba-sa_scl
eu_lon-eu_par eu_par-eu_mad eu_par-eu_ber eu_par-eu_rom eu_ber-eu_rom eu_ber-eu_sto eu_ber-eu_kyi
eu_kyi-eu_mos eu_sto-eu_mos eu_kyi-eu_ist eu_rom-eu_ist eu_mad-af_cas eu_ist-as_teh eu_ist-af_cai
eu_mos-as_ala eu_mos-as_sib
af_cas-af_sah af_cas-af_dak af_dak-af_sah af_dak-af_lag af_sah-af_cai af_sah-af_lag af_lag-af_kin
af_cai-af_add af_add-af_nai af_nai-af_kin af_kin-af_jnb af_nai-af_jnb af_cai-as_riy
as_riy-as_teh as_teh-as_kar as_teh-as_ala as_kar-as_del as_kar-as_mum as_del-as_mum as_del-as_him
as_ala-as_sib as_ala-as_him as_him-as_chq as_him-as_ban as_chq-as_bei as_chq-as_sha as_chq-as_ban
as_bei-as_sha as_bei-as_seo as_bei-as_sib as_bei-as_fe as_sib-as_fe as_fe-as_seo as_ban-as_sin
oc_per-oc_out oc_out-oc_syd
sz_npac-sz_wpac sz_npac-sz_epac sz_epac-sz_spac sz_spac-sz_tas sz_wpac-sz_tas sz_wpac-sz_scs
sz_scs-sz_ind sz_ind-sz_arab sz_ind-sz_tas sz_arab-sz_med sz_med-sz_natl sz_natl-sz_nsea
sz_natl-sz_carib sz_natl-sz_satl sz_carib-sz_epac sz_satl-sz_ind sz_satl-sz_spac
sz_npac-na_alk sz_npac-na_sea sz_npac-na_la
sz_epac-na_la sz_epac-na_mex sz_epac-ca_pan sz_epac-sa_bog sz_epac-sa_lim
sz_spac-sa_scl sz_spac-sa_lim sz_spac-oc_akl
sz_natl-na_ny sz_natl-na_can sz_natl-na_mia sz_natl-eu_lon sz_natl-eu_par sz_natl-eu_mad sz_natl-af_cas sz_natl-af_dak
sz_carib-na_mia sz_carib-na_tex sz_carib-na_mex sz_carib-ca_pan sz_carib-sa_bog
sz_satl-sa_sp sz_satl-sa_ba sz_satl-sa_ama sz_satl-af_lag sz_satl-af_kin sz_satl-af_jnb
sz_med-eu_mad sz_med-eu_par sz_med-eu_rom sz_med-eu_ist sz_med-af_cai sz_med-af_cas
sz_nsea-eu_lon sz_nsea-eu_ber sz_nsea-eu_sto
sz_ind-af_nai sz_ind-af_jnb sz_ind-oc_per sz_ind-as_jak sz_ind-as_sin
sz_arab-as_riy sz_arab-as_kar sz_arab-as_mum sz_arab-af_add
sz_scs-as_sin sz_scs-as_ban sz_scs-as_man sz_scs-as_sha sz_scs-as_jak
sz_wpac-as_tok sz_wpac-as_seo sz_wpac-as_fe sz_wpac-as_sha sz_wpac-as_man
sz_tas-oc_syd sz_tas-oc_akl
`;

export const NODES: Record<string, MapNode> = {};
export const NODE_LIST: MapNode[] = [];

for (const [id, name, lon, lat, terrain, kind] of ROWS) {
  const n: MapNode = { id, name, lon, lat, terrain, kind, neighbors: [], coastal: false };
  NODES[id] = n;
  NODE_LIST.push(n);
}

export const LINK_LIST: [string, string][] = [];
for (const pair of LINKS.split(/\s+/).filter(Boolean)) {
  const [a, b] = pair.split('-');
  if (!NODES[a] || !NODES[b]) throw new Error(`Bad map link: ${pair}`);
  NODES[a].neighbors.push(b);
  NODES[b].neighbors.push(a);
  LINK_LIST.push([a, b]);
}
for (const n of NODE_LIST) {
  n.coastal = n.kind !== 'sea' && n.neighbors.some((id) => NODES[id].kind === 'sea');
}

export const MEGA_CITIES = NODE_LIST.filter((n) => n.kind === 'mega');
export const LAND_NODES = NODE_LIST.filter((n) => n.kind !== 'sea');

const distCache = new Map<string, number>();

/** Great-circle distance in km between two territories. */
export function distKm(a: string, b: string): number {
  const key = a < b ? a + b : b + a;
  let d = distCache.get(key);
  if (d === undefined) {
    const A = NODES[a], B = NODES[b];
    const rad = Math.PI / 180;
    const dLat = (B.lat - A.lat) * rad, dLon = (B.lon - A.lon) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(A.lat * rad) * Math.cos(B.lat * rad) * Math.sin(dLon / 2) ** 2;
    d = 6371 * 2 * Math.asin(Math.sqrt(h));
    distCache.set(key, d);
  }
  return d;
}
