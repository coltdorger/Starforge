import type {Terrain} from '../game/types';

// id, longitude, latitude, terrain, administrative parent, links, display name.
// A dash marks an ocean without an administrative parent.
const routes=`
na_hudson -74 43 forest na_ny na_ny,na_erie,na_quebec,na_neweng Hudson Valley
na_neweng -71 44 forest na_ny na_ny,na_quebec,sz_maine New England
na_jersey -75 40 plains na_ny na_ny,na_ches,na_penn,sz_bight New Jersey
na_ches -77 38 plains na_app na_penn,na_app,sz_bight Chesapeake Bay
na_penn -78 41 mountains na_app na_hudson,na_erie,na_app Allegheny Front
na_erie -81 41 plains na_chi na_chi,na_ont,na_app Lake Erie Plain
na_quebec -73 47 forest na_can na_ont,na_hud,sz_labrador St Lawrence Valley
na_ont -82 48 forest na_can na_hud,na_chi,na_can Ontario Highlands
na_dakota -101 46 plains na_pla na_pla,na_pra,na_chi Missouri Plateau
na_cascade -121 45 mountains na_sea na_sea,na_bas,na_cal Cascades
na_cal -120 37 plains na_la na_la,na_bas,sz_cal Central Valley
na_delta -91 32 plains na_tex na_tex,na_oz,na_app,sz_gulf Mississippi Delta
na_fla -83 30 forest na_mia na_mia,na_delta,na_app,sz_gulf Florida Panhandle
na_bc -126 55 mountains na_can na_yuk,na_pra,na_sea,sz_alaska Coast Mountains
ca_teh -95 17 forest na_mex na_mex,ca_gua,sz_teh,sz_gulf Tehuantepec
ca_gua -90 15 mountains ca_pan ca_pan,sz_teh,sz_carib Guatemalan Highlands
ca_cuba -79 22 plains ca_pan sz_florida,sz_carib,sz_yuc Cuba
sa_para -49  -25 forest sa_sp sa_sp,sa_igu,sa_pamp,sz_brazil Paraná Plateau
sa_minas -44 -19 mountains sa_sp sa_sp,sa_cer,sa_rio,sa_bahia Minas Gerais
sa_rio -43 -22 forest sa_sp sa_sp,sz_brazil Serra do Mar
sa_tiete -50 -21 plains sa_sp sa_sp,sa_cer,sa_igu,sa_para Tietê Valley
sa_igu -55 -25 forest sa_cha sa_cha,sa_pamp Iguaçu Basin
sa_pamp -59 -31 plains sa_ba sa_ba,sa_cha,sz_plata Pampas
sa_bahia -41 -12 plains sa_cer sa_cer,sa_ne,sz_brazil Bahia
sa_ne -39 -6 desert sa_cer sa_cer,sa_amaz,sz_equator Sertão
sa_amaz -52 -2 forest sa_ama sa_ama,sa_gui,sz_equator Amazon Delta
sa_negro -65 -1 forest sa_ama sa_ama,sa_ori,sa_bog Rio Negro
sa_atac -70 -24 desert sa_and sa_and,sa_scl,sa_alt,sz_peru Atacama
sa_mag -74 8 plains sa_bog sa_bog,sa_ori,ca_pan,sz_carib Magdalena Valley
sa_tierra -68 -54 mountains sa_pat sa_pat,sz_drake,sz_plata Tierra del Fuego
eu_kent 0.6 51.3 plains eu_lon eu_lon,eu_ang,sz_channel,eu_calais Kent
eu_west -3 51.8 plains eu_lon eu_lon,eu_wales,sz_celtic Severn Valley
eu_ang 0.7 52.7 plains eu_lon eu_lon,sz_nsea East Anglia
eu_wales -4 52.7 mountains eu_lon eu_lon,sz_irish Cambrian Mountains
eu_high -4 57 mountains eu_lon eu_lon,sz_irish,sz_nsea Scottish Highlands
eu_ire -8 53 plains eu_lon sz_irish,sz_celtic Ireland
eu_calais 2 50.7 plains eu_par eu_par,eu_low,sz_channel Strait of Dover
eu_low 5 52 plains eu_par eu_par,eu_ber,eu_rhine,sz_nsea Low Countries
eu_rhine 7 49 forest eu_ber eu_ber,eu_alp,eu_par Upper Rhine
eu_bren 11.5 46.9 mountains eu_alp eu_alp,eu_dan,eu_rom Brenner Pass
eu_balk 23 42 mountains eu_ist eu_ist,eu_dan,sz_aegean Balkan Mountains
eu_fin 26 63 forest eu_bal eu_bal,eu_mos,sz_baltic Finnish Lakeland
eu_scand 14 65 mountains eu_sto eu_sto,eu_fin,sz_norwegian Scandinavian Mountains
eu_don 39 49 plains eu_kyi eu_kyi,eu_vol,eu_kau,sz_black Don Basin
eu_gib -5.5 36.4 mountains eu_mad eu_mad,sz_gib Andalusia
af_yor 4 8 forest af_lag af_lag,af_niger,af_benin,af_sah2 Yorubaland
af_benin 1.7 7 plains af_lag af_lag,af_volta,sz_guinea Dahomey Gap
af_niger 6.6 6 forest af_lag af_lag,af_cam,af_middle,sz_guinea Niger Delta
af_middle 8 10 plains af_lag af_yor,af_lch,af_cam,af_sah2 Middle Belt
af_volta -1 9 plains af_dak af_sah2,af_ivory,sz_guinea Volta Basin
af_ivory -7 7 forest af_dak af_dak,af_sah2,sz_guinea Upper Guinea
af_cam 12 5 forest af_kin af_lch,af_con,af_gabon Cameroon Highlands
af_gabon 11 -1 forest af_kin af_kin,af_con,sz_guinea Ogooué Basin
af_sinai 34 29 desert af_cai af_cai,as_lev,sz_red Sinai
af_nubia 34 21 desert af_cai af_nil,af_cai,sz_red Nubian Desert
af_tunis 10 35 plains af_atl af_atl,af_sah,sz_sicily Tell Atlas
af_lib 21 28 desert af_sah af_cai,af_atl,af_sah,sz_med Libyan Desert
af_mad 47 -19 forest af_nai sz_moz,sz_ind Madagascar
af_cape 20 -33 mountains af_jnb af_jnb,af_kal,sz_cape Cape Fold Belt
af_moz 35 -19 plains af_zam af_zam,af_jnb,af_rif,sz_moz Mozambique Lowlands
as_pun 75 31 plains as_del as_del,as_ind,as_thar,as_sut Punjab
as_thar 73 27 desert as_del as_del,as_ind,as_kar,as_guj Thar Desert
as_yam 79 27 plains as_del as_del,as_gan,as_sat,as_terai Yamuna Valley
as_sut 77 31 mountains as_del as_del,as_him,as_terai Sutlej Valley
as_terai 82 29 forest as_him as_him,as_gan Terai
as_sat 78 22 mountains as_dec as_dec,as_mum,as_guj,as_gan Satpura Range
as_guj 72 23 plains as_mum as_mum,as_ind,sz_arab Gujarat
as_bengal 90 24 plains as_gan as_gan,as_bur,sz_bengal Bengal Delta
as_khyber 71 34 mountains as_ind as_ind,as_teh,as_ala Khyber Pass
as_tohoku 141 39 mountains as_tok as_tok,as_niig,sz_japan,sz_sanriku Tohoku
as_niig 138.8 37.5 plains as_tok as_tok,as_chubu,sz_japan Echigo Plain
as_chubu 137 36 mountains as_tok as_tok,as_kansai,sz_sanriku Japanese Alps
as_kansai 135 35 plains as_tok as_kyushu,sz_japan,sz_ryukyu Kansai
as_kyushu 131 33 mountains as_tok sz_korea,sz_ryukyu Kyushu
as_hokkaido 143 43 forest as_tok sz_sanriku,sz_okhotsk,sz_japan Hokkaido
as_taiwan 121 24 mountains as_sha sz_taiwan,sz_phil Taiwan
as_luzon 121 17 mountains as_man as_man,sz_phil,sz_scs Luzon Cordillera
as_borneo 115 1 forest as_jak sz_scs,sz_java,sz_celebes Borneo
as_sum 101 0 forest as_jak sz_malacca,sz_java,sz_ind Sumatra
as_malay 101 5 forest as_sin as_sin,as_ban,sz_malacca Malay Peninsula
as_pearl 113 23 plains as_sha as_yan,as_mek,sz_scs Pearl River Delta
as_mancho 125 45 plains as_bei as_bei,as_fe,as_seo,as_amur Manchurian Plain
as_ob 74 59 forest as_sib as_sib,as_ura,as_ala Ob Basin
as_lena 110 63 forest as_sib as_sib,as_yak,as_gob Lena Plateau
as_baikal 107 52 mountains as_sib as_gob,as_lena,as_amur Lake Baikal
as_tigris 44 34 plains as_riy as_lev,as_teh,as_riy Tigris Basin
as_oman 56 22 desert as_riy as_riy,sz_oman Hajar Foothills
oc_png 144 -6 mountains oc_que sz_coral,sz_arafura,sz_bismarck New Guinea Highlands
oc_murray 144 -35 plains oc_syd oc_syd,oc_out,oc_nul,sz_bass Murray Basin
oc_kim 126 -17 desert oc_nor oc_nor,oc_per,oc_out,sz_timor Kimberley
oc_tas 147 -42 forest oc_syd sz_tas,sz_bass Tasmania
oc_south 170 -44 mountains oc_akl sz_tas,sz_spac Southern Alps
sz_bight -72 39 ocean - na_ny,sz_maine,sz_natl,sz_sarg New York Bight
sz_maine -68 43 ocean - sz_labrador,sz_natl Gulf of Maine
sz_labrador -54 57 ocean - na_can,sz_natl,sz_denmark Labrador Sea
sz_denmark -28 67 ocean - sz_natl,sz_norwegian Denmark Strait
sz_norwegian 1 69 ocean - sz_nsea,sz_natl Norwegian Sea
sz_baltic 19 57 ocean - sz_nsea,eu_ber,eu_sto,eu_bal Baltic Sea
sz_irish -5 53 ocean - sz_celtic,sz_natl Irish Sea
sz_celtic -8 49 ocean - sz_natl,sz_channel,sz_biscay Celtic Sea
sz_channel -1 50 ocean - sz_nsea,eu_lon,eu_bri,eu_par English Channel
sz_biscay -6 46 ocean - eu_bri,eu_mad,sz_iberia Bay of Biscay
sz_iberia -13 39 ocean - sz_natl,sz_gib,sz_canary,eu_mad Iberian Basin
sz_gib -5.6 35.95 ocean - af_cas,sz_alboran Strait of Gibraltar
sz_alboran -2 36 ocean - sz_sicily,eu_mad,af_atl Alboran Sea
sz_sicily 12 37 ocean - sz_med,eu_rom Strait of Sicily
sz_aegean 25 38 ocean - sz_med,sz_black,eu_ist Aegean Sea
sz_black 34 43 ocean - eu_ist,eu_kau,eu_kyi Black Sea
sz_red 39 20 ocean - sz_med,sz_aden,af_cai,as_riy Red Sea
sz_aden 48 13 ocean - sz_arab,af_hor,sz_somali Gulf of Aden
sz_oman 59 24 ocean - sz_arab,sz_hormuz,as_kar Gulf of Oman
sz_hormuz 56.5 26.5 ocean - as_riy,as_teh Strait of Hormuz
sz_bengal 89 14 ocean - as_bur,as_dec,sz_ind,sz_malacca,sz_arab Bay of Bengal
sz_malacca 99 5 ocean - sz_scs,as_sin,sz_ind Strait of Malacca
sz_taiwan 119 24 ocean - sz_scs,sz_ryukyu,as_sha Taiwan Strait
sz_korea 129 34 ocean - sz_yellow,sz_japan,sz_ryukyu,as_seo Korea Strait
sz_yellow 123 36 ocean - as_seo,as_sha,sz_taiwan Yellow Sea
sz_japan 134 40 ocean - as_fe,sz_okhotsk Sea of Japan
sz_sanriku 144 38 ocean - as_tok,sz_wpac,sz_okhotsk,sz_npac Sanriku Coast
sz_okhotsk 150 53 ocean - as_kam,sz_bering Sea of Okhotsk
sz_ryukyu 128 26 ocean - sz_wpac,sz_phil Ryukyu Trench
sz_phil 134 16 ocean - as_man,sz_wpac,sz_celebes Philippine Sea
sz_celebes 123 4 ocean - sz_scs,sz_java,sz_bismarck Celebes Sea
sz_java 111 -5 ocean - as_jak,sz_scs,sz_timor Java Sea
sz_timor 127 -11 ocean - oc_nor,sz_ind,sz_arafura Timor Sea
sz_arafura 137 -10 ocean - oc_nor,sz_coral Arafura Sea
sz_coral 155 -16 ocean - oc_que,sz_bismarck,sz_tas,sz_fiji Coral Sea
sz_bismarck 150 -3 ocean - sz_wpac,sz_fiji Bismarck Sea
sz_fiji 178 -17 ocean - sz_tas,sz_spac,sz_central Fiji Basin
sz_bass 146 -39.5 ocean - sz_tas,sz_bightau Bass Strait
sz_bightau 127 -37 ocean - oc_nul,oc_per,sz_ind Great Australian Bight
sz_somali 50 1 ocean - af_hor,af_nai,sz_ind,sz_moz Somali Basin
sz_moz 42 -18 ocean - sz_ind,sz_cape Mozambique Channel
sz_cape 21 -37 ocean - sz_ind,sz_satl,af_jnb Cape Basin
sz_guinea 2 2 ocean - af_lag,sz_satl,sz_equator,af_kin Gulf of Guinea
sz_canary -20 26 ocean - af_dak,af_cas,sz_natl,sz_equator Canary Basin
sz_equator -29 0 ocean - sz_natl,sz_satl,sz_brazil,sz_carib Equatorial Atlantic
sz_brazil -39 -23 ocean - sa_sp,sz_satl,sz_plata Brazil Basin
sz_plata -53 -37 ocean - sa_ba,sz_satl,sa_pat Río de la Plata
sz_drake -64 -59 ocean - sz_spac,sz_satl,sz_peru Drake Passage
sz_peru -84 -18 ocean - sa_lim,sa_scl,sz_epac,sz_spac Peru Basin
sz_teh -96 13 ocean - sz_epac,sz_cal,ca_pan Gulf of Tehuantepec
sz_cal -127 31 ocean - na_la,sz_epac,sz_alaska,sz_npac California Current
sz_alaska -144 55 ocean - na_alk,na_sea,sz_npac,sz_bering Gulf of Alaska
sz_bering -177 59 ocean - as_kam,na_alk,sz_npac Bering Sea
sz_central -158 10 ocean - sz_npac,sz_spac,sz_epac,sz_wpac Central Pacific
sz_sarg -59 28 ocean - sz_natl,sz_carib,sz_florida Sargasso Sea
sz_gulf -90 25 ocean - na_tex,sz_yuc,sz_florida,na_mex Gulf of Mexico
sz_yuc -86 22 ocean - sz_carib,na_mex Yucatán Channel
sz_florida -80 24 ocean - sz_carib,na_mia Florida Straits
`;
export const additions=routes.trim().split('\n').map(row=>{
  const [id,x,y,terrain,parent,links,...words]=row.trim().split(/\s+/);
  return {id,name:words.join(' '),lon:+x,lat:+y,terrain:terrain as Terrain,parent,links:links.split(',')};
});
