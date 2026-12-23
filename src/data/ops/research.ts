import type {Mods} from '../../ops/nationState'
import type {When} from './agendas'
/** Four tiers per lane. A tier has an intended start day; working early costs extra time. */
export const tierDays=[0,60,170,300],tierWork=[45,65,85,110]
export type Project={id:string,tab:string,lane:string,tier:number,name:string,after?:string,mods:Mods,when?:When,unlock?:string}
const list:Project[]=[]
type Row=[string,Mods,string?]
function lane(tab:string,name:string,rows:Row[],when?:When){
  let after:string|undefined
  rows.forEach(([title,mods,unlock],tier)=>{
    const id=title.toLowerCase().replace(/[^a-z0-9]+/g,'_')
    list.push({id,tab,lane:name,tier,name:title,after,mods,when:tier?undefined:when,unlock})
    after=id
  })
}
lane('Infantry','Small arms',[['Modular rifles',{infantry:.03}],['Improved cartridges',{infantry:.04},'Improved rifles line'],['Powered optics',{infantry:.05}],['Exo-frame trials',{infantry:.06,speed:.03}]])
lane('Infantry','Support weapons',[['Squad guided launchers',{defense:.02}],['Top-attack seekers',{defense:.03},'Guided weapons line'],['Networked mortars',{attack:.03}],['Coilgun teams',{attack:.04}]])
lane('Infantry','Specialists',[['Combat engineers',{river:.1,works:.1}],['Mountain and jungle schools',{recovery:.05}],['Rapid field surgery',{reinforce:.12,recovery:.04}],['Ranger brigades',{landing:.1,infantry:.03}]])
lane('Armor','Tanks',[['Composite plate',{armor:.04}],['Heavy tank program',{armor:.05},'Heavy tanks line'],['Active protection',{armor:.06}],['Railgun turret',{armor:.08}]])
lane('Armor','Carriers',[['Tracked carriers',{speed:.03},'Tracked carriers line'],['Hybrid drives',{fuelUse:-.1}],['Armored logistics',{supplyRange:.4}],['Autonomous convoys',{supplyRange:.5,rail:.08}]])
lane('Armor','Maintenance',[['Forward workshops',{reinforce:.08}],['Modular powerpacks',{fuelUse:-.06,speed:.02}],['Predictive repair',{recovery:.06}],['Field fabrication',{reinforce:.15}]])
lane('Artillery','Guns',[['Counter-battery radar',{ranged:.04}],['Self-propelled mounts',{ranged:.05},'Self-propelled artillery line'],['Sensor-fused shells',{ranged:.06}],['Hypervelocity rounds',{ranged:.08}]])
lane('Artillery','Rockets',[['Salvo computers',{ranged:.03}],['Extended rockets',{attack:.02}],['Loitering munitions',{ranged:.04,interdict:.05}],['Swarm batteries',{ranged:.06}]])
lane('Artillery','Air defense',[['Layered radar',{air:.03}],['Theater defense network',{air:.04,civil:.08},'Theater defense line'],['Directed energy guns',{air:.06}],['Dome batteries',{civil:.15,charge:.08}]])
lane('Air','Fighters',[['Beyond-visual missiles',{air:.05}],['Stealth fighter',{air:.07},'Stealth aircraft line'],['Drone wingmen',{air:.08,airRate:.05}],['High-altitude interceptors',{air:.1,charge:.05}]])
lane('Air','Strike',[['Precision glide bombs',{support:.06}],['All-weather strike',{airRate:.07}],['Convoy hunting',{interdict:.12}],['Deep strike packages',{support:.1,missiles:.05}]])
lane('Air','Support',[['Aerial refueling',{airRate:.06}],['Airborne warning',{intel:1,air:.03}],['Strategic airlift',{landing:.1,sealift:3}],['Continuous sortie bases',{airRate:.12}]])
lane('Naval','Escorts',[['Convoy screens',{naval:.05}],['Fast frigates',{naval:.06,sealift:3}],['Autonomous pickets',{naval:.08}],['Lane denial grid',{naval:.1}]])
lane('Naval','Capital ships',[['Missile cruisers',{naval:.05}],['Shore bombardment control',{landing:.1}],['Carrier modernization',{airRate:.05,naval:.05}],['Arsenal ships',{missiles:.15,naval:.05}]])
lane('Naval','Sealift',[['Roll-on transports',{sealift:4}],['Artificial harbors',{landing:.12,sealift:3}],['Heavy landing craft',{landing:.12}],['Fast sealift',{sealift:8}]])
lane('Engineering','Fieldworks',[['Prefabricated bunkers',{works:.2}],['Reinforced concrete lines',{entrench:3}],['Deep trench systems',{works:.25,defense:.02}],['Hardened strongpoints',{entrench:4,defense:.03}]])
lane('Engineering','Mobility',[['Assault bridging',{river:.15}],['Rapid rail repair',{rail:.12}],['Pontoon divisions',{river:.15,speed:.02}],['Freight automation',{rail:.18,supplyRange:.3}]])
lane('Engineering','Electronics',[['Digital battlefield',{prepRate:.1}],['Secure networks',{command:1}],['Targeting fusion',{attack:.03}],['Decision support',{prepCap:.05,prepRate:.1}]])
lane('Industry','Factories',[['Line balancing',{factory:.04}],['Robotic assembly',{factory:.06}],['Additive tooling',{efficiency:.2}],['Lights-out plants',{factory:.09}]])
lane('Industry','Construction',[['Standard modules',{construction:.08}],['Site prefabrication',{construction:.1}],['Heavy earthmovers',{works:.15,construction:.06}],['Rapid cities',{construction:.15}]])
lane('Industry','Extraction',[['Deep mining',{materials:.08}],['Rare earth refining',{rare:.12}],['Recycling mandate',{materials:.08}],['Seabed nodules',{rare:.2,materials:.06}]])
lane('Strategic','Orbital defense',[['Orbital tracking',{warning:24,charge:.05}],['Kinetic interceptors',{charge:.12}],['Battery coordination',{charge:.15}],['Hull breakers',{charge:.2}]])
lane('Strategic','Cruise missiles',[['Terrain-following guidance',{missiles:.08}],['Hypersonic glide',{missiles:.12}],['Spire penetrators',{missiles:.15}],['Saturation launch',{missiles:.18}]])
lane('Strategic','Nuclear',[['Strategic stockpile review',{missiles:.05}],['Nuclear release',{missiles:.05},'Nuclear strikes, once authorized under Decisions'],['Clean warheads',{civil:.1}],['Enhanced yield',{missiles:.2}]])
lane('Salvage','Elven arms',[['Hostblade metallurgy',{infantry:.05}],['Lance capacitors',{attack:.05}],['Walker joints',{armor:.07}],['Warsong frequencies',{adaptSlow:.2,recovery:.05}]],'contact')
lane('Salvage','Spire systems',[['Spire materials',{works:.15,rare:.1}],['Beam logistics',{supplyRange:.6}],['Shield emitters',{defense:.06}],['Gate mathematics',{charge:.2}]],'spire')
lane('Salvage','Fleet wreckage',[['Hull cartography',{charge:.15}],['Guidance arrays',{missiles:.2,air:.05}],['Fusion cores',{factory:.1,fuelUse:-.15}],['Interstellar drive',{research:.15}]],'fleet')
lane('Space','Launch vehicles',[['Reusable boosters',{charge:.05}],['Super-heavy lift',{charge:.08}],['Orbital tugs',{warning:24}],['Assembly platforms',{construction:.05,charge:.08}]])
lane('Space','Habitation',[['Closed-loop water',{civil:.08}],['Vacuum welding',{construction:.05}],['Rotating habitats',{moraleGain:.05}],['Lunar foundry plan',{materials:.1}]])
lane('Space','Navigation',[['Deep space network',{intel:1}],['Solar cartography',{warning:24}],['Ion transfer stages',{research:.05}],['The long road out',{moraleGain:.1,research:.08}]])
export const projects=list
export const projectById=Object.fromEntries(list.map(x=>[x.id,x])) as Record<string,Project>
export const tabs=[...new Set(list.map(x=>x.tab))]
