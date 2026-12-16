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
  // Maneuver regions
  ['na_bas', 'Great Basin', -116, 40, 'desert', 'region'],
  ['na_pla', 'Great Plains', -100, 37, 'plains', 'region'],
  ['na_app', 'Appalachia', -81, 36, 'mountains', 'region'],
  ['na_pra', 'Prairies', -110, 53, 'plains', 'region'],
  ['na_yuk', 'Yukon', -136, 63, 'mountains', 'region'],
  ['sa_and', 'Central Andes', -68, -17, 'mountains', 'region'],
  ['sa_cer', 'Cerrado', -48, -13, 'plains', 'region'],
  ['sa_cha', 'Gran Chaco', -60, -24, 'forest', 'region'],
  ['sa_ori', 'Orinoco', -64, 7, 'plains', 'region'],
  ['eu_alp', 'Alps', 10, 47, 'mountains', 'region'],
  ['eu_dan', 'Danube Basin', 20, 46, 'plains', 'region'],
  ['eu_vis', 'Vistula', 21, 52, 'forest', 'region'],
  ['eu_vol', 'Volga', 48, 53, 'plains', 'region'],
  ['eu_ibe', 'Pyrenees', 0, 43, 'mountains', 'region'],
  ['af_sah2', 'Sahel', 1, 14, 'plains', 'region'],
  ['af_lch', 'Lake Chad', 15, 13, 'desert', 'region'],
  ['af_nil', 'Upper Nile', 31, 16, 'desert', 'region'],
  ['af_zam', 'Zambezi', 27, -15, 'plains', 'region'],
  ['af_kal', 'Kalahari', 20, -23, 'desert', 'region'],
  ['af_rif', 'Rift Valley', 32, -9, 'mountains', 'region'],
  ['as_ura', 'Urals', 61, 59, 'mountains', 'region'],
  ['as_gob', 'Gobi', 104, 44, 'desert', 'region'],
  ['as_yak', 'Yakutia', 126, 62, 'forest', 'region'],
  ['as_ind', 'Indus', 70, 30, 'plains', 'region'],
  ['as_gan', 'Ganges', 86, 24, 'plains', 'region'],
  ['as_bur', 'Irrawaddy', 96, 21, 'forest', 'region'],
  ['as_yan', 'Yangtze', 113, 30, 'plains', 'region'],
  ['as_lev', 'Levant', 37, 33, 'desert', 'region'],
  ['oc_nor', 'Top End', 132, -15, 'plains', 'region'],
  ['oc_que', 'Queensland', 146, -22, 'forest', 'region'],
  ['na_oz', 'Ozarks', -93, 36, 'forest', 'region'],
  ['na_son', 'Sonora', -111, 29, 'desert', 'region'],
  ['na_hud', 'Hudson Lowlands', -86, 54, 'forest', 'region'],
  ['sa_pat', 'Patagonia', -69, -44, 'plains', 'region'],
  ['sa_gui', 'Guiana Shield', -58, 4, 'forest', 'region'],
  ['sa_alt', 'Altiplano', -65, -13, 'mountains', 'region'],
  ['eu_bal', 'Baltic Coast', 25, 57, 'forest', 'region'],
  ['eu_bri', 'Brittany', -3, 48, 'plains', 'region'],
  ['eu_car', 'Carpathians', 26, 47, 'mountains', 'region'],
  ['eu_kau', 'Caucasus', 44, 43, 'mountains', 'region'],
  ['af_atl', 'Atlas', 1, 34, 'mountains', 'region'],
  ['af_hor', 'Horn of Africa', 47, 8, 'desert', 'region'],
  ['af_con', 'Congo Basin', 23, 1, 'forest', 'region'],
  ['af_ang', 'Angolan Plateau', 16, -14, 'plains', 'region'],
  ['as_tar', 'Tarim Basin', 84, 40, 'desert', 'region'],
  ['as_amur', 'Amur', 132, 51, 'forest', 'region'],
  ['as_dec', 'Deccan', 78, 15, 'plains', 'region'],
  ['as_mek', 'Mekong', 105, 16, 'forest', 'region'],
  ['as_kam', 'Kamchatka', 159, 56, 'mountains', 'region'],
  ['oc_nul', 'Nullarbor', 128, -31, 'desert', 'region'],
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
na_oz-na_pla na_oz-na_chi na_oz-na_app na_oz-na_tex
na_son-na_la na_son-na_mex na_son-na_tex
na_hud-na_can na_hud-na_chi na_hud-na_ny
sa_pat-sa_ba sa_pat-sa_scl sa_pat-sz_satl
sa_gui-sa_ori sa_gui-sa_ama sa_gui-sa_cer
sa_alt-sa_lim sa_alt-sa_and sa_alt-sa_cer sa_alt-sa_ama
eu_bal-eu_vis eu_bal-eu_sto eu_bal-eu_mos eu_bal-eu_kyi
eu_bri-eu_lon eu_bri-eu_par eu_bri-eu_ibe eu_bri-sz_natl
eu_car-eu_vis eu_car-eu_dan eu_car-eu_kyi eu_car-eu_ist
eu_kau-eu_ist eu_kau-eu_vol eu_kau-as_teh eu_kau-as_lev
af_atl-af_cas af_atl-af_sah af_atl-af_cai
af_hor-af_add af_hor-af_nai af_hor-sz_arab
af_con-af_kin af_con-af_nai af_con-af_lch af_con-af_rif
af_ang-af_kin af_ang-af_kal af_ang-af_zam
as_tar-as_ala as_tar-as_him as_tar-as_gob
as_amur-as_fe as_amur-as_yak as_amur-as_bei
as_dec-as_mum as_dec-as_del as_dec-as_gan
as_mek-as_ban as_mek-as_yan as_mek-as_bur as_mek-sz_scs
as_kam-as_fe as_kam-as_yak as_kam-sz_npac
oc_nul-oc_per oc_nul-oc_out oc_nul-oc_syd
na_bas-na_sea na_bas-na_la na_bas-na_rock
na_pla-na_rock na_pla-na_tex na_pla-na_chi na_pla-na_mex
na_app-na_ny na_app-na_mia na_app-na_chi na_app-na_tex
na_pra-na_can na_pra-na_rock na_pra-na_sea na_pra-na_pla
na_yuk-na_alk na_yuk-na_can na_yuk-na_pra na_yuk-na_sea
sa_and-sa_lim sa_and-sa_scl sa_and-sa_ama sa_and-sa_ba
sa_cer-sa_ama sa_cer-sa_sp sa_cer-sa_and sa_cer-sa_cha
sa_cha-sa_sp sa_cha-sa_ba sa_cha-sa_and sa_cha-sa_ama
sa_ori-sa_bog sa_ori-sa_ama sa_ori-sa_cer sa_ori-sz_carib
eu_alp-eu_ber eu_alp-eu_rom eu_alp-eu_par eu_alp-eu_dan
eu_dan-eu_rom eu_dan-eu_ist eu_dan-eu_kyi eu_dan-eu_ber
eu_vis-eu_ber eu_vis-eu_kyi eu_vis-eu_dan eu_vis-eu_sto
eu_vol-eu_mos eu_vol-as_ala eu_vol-eu_kyi eu_vol-as_ura
eu_ibe-eu_par eu_ibe-eu_mad eu_ibe-eu_alp
af_sah2-af_sah af_sah2-af_lag af_sah2-af_dak af_sah2-af_lch
af_lch-af_lag af_lch-af_kin af_lch-af_sah af_lch-af_nil
af_nil-af_cai af_nil-af_add af_nil-af_nai af_nil-af_sah
af_zam-af_kin af_zam-af_jnb af_zam-af_nai af_zam-af_kal
af_kal-af_kin af_kal-af_jnb
af_rif-af_nai af_rif-af_jnb af_rif-af_zam af_rif-af_kin
as_ura-eu_mos as_ura-as_sib as_ura-as_ala
as_gob-as_bei as_gob-as_sib as_gob-as_ala as_gob-as_chq
as_yak-as_sib as_yak-as_fe as_yak-as_gob
as_ind-as_kar as_ind-as_del as_ind-as_teh as_ind-as_ala
as_gan-as_del as_gan-as_him as_gan-as_bur as_gan-as_mum
as_bur-as_chq as_bur-as_ban as_bur-as_him
as_yan-as_chq as_yan-as_sha as_yan-as_bei as_yan-as_ban
as_lev-eu_ist as_lev-af_cai as_lev-as_teh as_lev-as_riy
oc_nor-oc_per oc_nor-oc_out oc_nor-oc_que oc_nor-sz_ind
oc_que-oc_out oc_que-oc_syd oc_que-sz_tas
na_alk-na_sea na_can-na_sea na_can-na_chi na_can-na_ny
na_sea-na_rock na_la-na_rock na_la-na_mex na_rock-na_chi
na_chi-na_ny na_chi-na_tex na_tex-na_mia na_tex-na_mex na_mex-ca_pan ca_pan-sa_bog
sa_bog-sa_lim sa_lim-sa_ama sa_ba-sa_scl
eu_lon-eu_par eu_par-eu_ber eu_par-eu_rom eu_ber-eu_sto
eu_kyi-eu_mos eu_sto-eu_mos eu_kyi-eu_ist eu_mad-af_cas eu_ist-as_teh

af_cas-af_sah af_cas-af_dak af_dak-af_sah af_dak-af_lag af_sah-af_cai
 af_add-af_nai af_nai-af_kin af_cai-as_riy
as_riy-as_teh as_teh-as_kar as_teh-as_ala as_kar-as_mum as_del-as_mum as_del-as_him
as_ala-as_sib as_ala-as_him as_him-as_chq as_him-as_ban as_chq-as_bei
as_bei-as_sha as_bei-as_seo as_bei-as_fe as_fe-as_seo as_ban-as_sin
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

export const EARTH_RADIUS_KM = 6371;
const distCache = new Map<string, number>();

/** Great-circle distance in km between two territories. */
export function distKm(a: string, b: string): number {
  const key = a < b ? a + b : b + a;
  let d = distCache.get(key);
  if (d === undefined) {
    const A = NODES[a], B = NODES[b];
    d = distanceBetween(A,B);
    distCache.set(key, d);
  }
  return d;
}

export function distanceBetween(A:Pick<MapNode,'lat'|'lon'>,B:Pick<MapNode,'lat'|'lon'>){
  const rad=Math.PI/180;
  const dLat=(B.lat-A.lat)*rad,dLon=(B.lon-A.lon)*rad;
  const h=Math.sin(dLat/2)**2+Math.cos(A.lat*rad)*Math.cos(B.lat*rad)*Math.sin(dLon/2)**2;
  return EARTH_RADIUS_KM*2*Math.asin(Math.sqrt(Math.min(1,h)));
}
