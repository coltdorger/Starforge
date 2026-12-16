// A separate architectural silhouette and district profile for each production city.
// profile: landmark type, height, spacing, daylight palette, skyline density
export const profiles: Record<string,[string,number,number,number,number]> = {
 na_ny:['spire',1.25,9,0,1], na_chi:['twins',1.1,8,1,.95], na_la:['spire',.91,12,2,.7],
 na_sea:['needle',1.06,10,1,.68], na_rock:['steps',.84,14,3,.55], na_tex:['twins',.9,11,2,.78],
 na_mia:['sail',.93,13,0,.72], na_mex:['steps',.92,9,2,.64],
 sa_sp:['antenna',1.1,8,2,.94], sa_bog:['spire',.93,11,3,.62], sa_lim:['steps',.74,13,0,.55],
 sa_ba:['obelisk',1.03,12,1,.58], sa_scl:['sail',1.08,13,3,.56],
 eu_lon:['bridge',1,11,1,.64], eu_par:['lattice',1.16,12,2,.46], eu_mad:['twins',.89,11,0,.62],
 eu_ber:['needle',1.14,12,1,.52], eu_rom:['dome',.85,15,2,.35], eu_sto:['spire',.9,14,1,.43],
 eu_kyi:['dome',.84,11,3,.47], eu_mos:['onion',.93,9,1,.54], eu_ist:['minaret',1.05,14,2,.37],
 af_lag:['cable',1.09,9,0,.7], af_cai:['pyramid',.86,12,2,.39], af_cas:['minaret',1,15,0,.41],
 af_dak:['obelisk',.8,13,2,.47], af_kin:['steps',.79,11,0,.55], af_nai:['needle',.85,11,2,.57],
 af_add:['sail',.87,13,3,.48], af_jnb:['antenna',1.04,10,2,.72],
 as_del:['gate',1.01,12,2,.43], as_tok:['lattice',1.2,8,1,.96], as_riy:['arch',1.15,12,2,.72],
 as_teh:['needle',1.1,11,3,.53], as_kar:['dome',.85,10,2,.47], as_mum:['gate',.89,9,0,.73],
 as_ala:['antenna',1,14,3,.48], as_fe:['cable',1,12,1,.55], as_bei:['pagoda',.88,12,0,.67],
 as_sha:['pearl',1.17,9,1,.96], as_chq:['twins',1,8,3,.91], as_seo:['sail',1.23,10,1,.83],
 as_ban:['pagoda',1.03,10,2,.59], as_sin:['terrace',1.03,10,0,.86], as_jak:['obelisk',1,11,0,.61],
 as_man:['dome',.83,11,2,.72], oc_syd:['shell',.98,13,0,.64], oc_per:['sail',.95,12,2,.57],
 oc_akl:['needle',1.12,11,1,.59],
};
