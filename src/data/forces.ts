import { additions } from './atlas';
// Approximate regional shares from World Bank MS.MIL.TOTL.P1, 2020.
// These are fictional formations, including support, not actual deployments.
export const commands = [
  ['North America', 'na_ny na_la na_chi na_tex na_sea na_rock na_mia na_can na_alk na_bas na_pla na_app na_pra na_yuk na_oz', 7],
  ['Latin America', 'sa_sp na_mex sa_bog sa_lim sa_ba sa_scl ca_pan sa_ama sa_and sa_cer sa_cha sa_ori na_son na_hud sa_pat sa_gui sa_alt', 14],
  ['Europe & Central Asia', 'eu_lon eu_par eu_ber eu_mos eu_rom eu_kyi eu_ist eu_mad eu_sto as_ala as_sib as_fe eu_alp eu_dan eu_vis eu_vol eu_ibe as_ura as_yak eu_bal eu_bri eu_car eu_kau as_amur as_kam', 25],
  ['Middle East & North Africa', 'af_cai as_riy as_teh af_cas af_sah as_lev af_atl', 24],
  ['Sub-Saharan Africa', 'af_lag af_nai af_jnb af_kin af_add af_dak af_sah2 af_lch af_nil af_zam af_kal af_rif af_hor af_con af_ang', 8],
  ['South Asia', 'as_del as_kar as_mum as_gan as_him as_ind as_dec', 19],
  ['East Asia & Pacific', 'as_tok as_bei as_sha as_seo as_ban as_chq as_jak as_man as_sin oc_syd oc_per oc_akl as_gob as_bur as_yan oc_nor oc_que oc_out as_tar as_mek oc_nul', 40],
] as const;

export const opening: Record<string,string> = {
  na_ny:'infantry airlift', na_la:'stealth_fighter', na_chi:'mechanized', na_tex:'tank', na_sea:'carrier', na_rock:'heavy_bomber',
  sa_sp:'infantry armored_vehicle fighter supply_truck', na_mex:'infantry helicopter', sa_bog:'infantry special_forces',
  sa_lim:'infantry', sa_ba:'mechanized infantry', sa_scl:'marines destroyer', ca_pan:'infantry',
  eu_lon:'infantry armored_vehicle fighter destroyer', eu_par:'mechanized artillery', eu_ber:'tank supply_truck',
  eu_mos:'infantry tank rocket_artillery helicopter', eu_rom:'marines transport', eu_kyi:'infantry mechanized',
  eu_ist:'infantry artillery', eu_mad:'airborne', eu_sto:'fighter', as_ala:'infantry', as_sib:'armored_vehicle',
  as_fe:'infantry submarine', eu_vis:'mobile_radar',
  af_cai:'infantry infantry tank artillery fighter transport', as_riy:'mechanized fighter theater_defense airlift',
  as_teh:'infantry infantry armored_vehicle rocket_artillery helicopter mobile_radar',
  af_cas:'infantry marines fighter destroyer', af_sah:'armored_vehicle supply_truck', as_lev:'infantry mechanized',
  af_lag:'infantry armored_vehicle helicopter', af_nai:'infantry', af_jnb:'mechanized', af_kin:'infantry', af_add:'infantry', af_dak:'infantry',
  as_del:'infantry infantry tank artillery fighter awacs', as_kar:'infantry mechanized fighter destroyer',
  as_mum:'infantry marines helicopter transport', as_gan:'infantry infantry', as_him:'special_forces', as_ind:'tank supply_truck',
  as_tok:'infantry mechanized fighter carrier awacs', as_bei:'infantry infantry tank rocket_artillery stealth_fighter radar_station',
  as_sha:'marines destroyer submarine transport fighter', as_seo:'infantry tank artillery theater_defense',
  as_ban:'infantry helicopter', as_chq:'infantry mechanized supply_truck heavy_bomber', as_jak:'infantry marines transport',
  as_man:'infantry fighter', as_sin:'airlift', oc_syd:'mechanized destroyer', oc_per:'fighter', oc_akl:'infantry',
  as_gob:'armored_vehicle', as_bur:'infantry', as_yan:'airborne artillery',
};

export const commandRegions = commands.map(([name,ids,strength]) => {
  const parents=ids.split(' ');
  return {name,nodes:parents.concat(additions.filter(a=>parents.includes(a.parent)).map(a=>a.id)),strength};
});
export const openingCount = Object.values(opening).reduce((sum,types)=>sum+types.split(' ').length,0);
