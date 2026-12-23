import type {Mods} from '../../ops/nationState'
import type {Grant} from './agendas'
type Step=[string,Mods]
type Tree={name:string,choices:Record<string,{name:string,mods:Mods,text:string}>,tracks:{name:string,mastery:string,steps:Step[]}[]}
/** Mastery needed for each step. Steps also cost experience. */
export const masteryNeed=[0,40,120,260,450],stepCost=[25,40,60,85,115]
export const doctrine:Record<'land'|'air'|'sea',Tree>={
  land:{name:'Land',choices:{
    mobile:{name:'Mobile Warfare',mods:{speed:.08,armor:.08,prepCap:.03},text:'Strike the landing zones before the Spires take root.'},
    firepower:{name:'Massed Firepower',mods:{ranged:.12,attack:.03},text:'They have no answer to a gun line.'},
    depth:{name:'Defense in Depth',mods:{defense:.07,entrench:3,withdraw:.1},text:'A line that bends has not broken.'}},
    tracks:[
      {name:'Assault',mastery:'Hours attacking',steps:[['Storm groups',{attack:.02}],['Infiltration',{prepRate:.1}],['Breach teams',{river:.1}],['Exploitation',{speed:.04}],['Annihilation',{attack:.05}]]},
      {name:'Defense',mastery:'Hours defending',steps:[['Reverse slopes',{entrench:2}],['Interlocking fire',{defense:.03}],['Switch lines',{works:.15}],['Counter-penetration',{hold:.05}],['Unbroken',{defense:.05}]]},
      {name:'Withdrawal',mastery:'Divisions withdrawn in good order',steps:[['Rear guards',{withdraw:.08}],['Night marches',{withdraw:.08}],['Denied ground',{interdict:.05}],['Rally drill',{recovery:.06}],['The long retreat',{withdraw:.12,moraleShield:.06}]]},
      {name:'Logistics',mastery:'Days of war in supply',steps:[['Forward dumps',{supplyRange:.2}],['Fuel discipline',{fuelUse:-.08}],['Replacement depots',{reinforce:.1}],['Rail regiments',{rail:.1}],['Sustained operations',{recovery:.08,supplyRange:.3}]]}]},
  air:{name:'Air',choices:{
    superiority:{name:'Air Superiority',mods:{air:.12},text:'Own the sky first. Everything else follows.'},
    ground:{name:'Ground Support',mods:{support:.18},text:'The army calls, the wing answers.'},
    strategic:{name:'Strategic Strike',mods:{missiles:.12,interdict:.08},text:'Break the towers and the hosts will starve.'}},
    tracks:[
      {name:'Fighter tactics',mastery:'Fighter sorties',steps:[['Loose pairs',{air:.03}],['Energy fighting',{air:.03}],['Ground control',{air:.04}],['Sweeps',{airRate:.04}],['Air dominance',{air:.07}]]},
      {name:'Close support',mastery:'Support sorties',steps:[['Forward controllers',{support:.05}],['Smoke and mark',{support:.05}],['Rolling barrage',{support:.06}],['Cab rank',{airRate:.05}],['Aerial spearhead',{support:.1}]]},
      {name:'Interdiction',mastery:'Strike sorties',steps:[['Route study',{interdict:.05}],['Bridge busting',{interdict:.06}],['Night intruders',{interdict:.06}],['Tower raids',{missiles:.06}],['Isolation of the battlefield',{interdict:.12}]]},
      {name:'Ground crews',mastery:'Sorties flown',steps:[['Hot refueling',{airRate:.03}],['Dispersed strips',{airRate:.03}],['Double shifts',{airRate:.04}],['Fuel economy',{fuelUse:-.05}],['Endless sorties',{airRate:.07}]]}]},
  sea:{name:'Sea',choices:{
    control:{name:'Sea Control',mods:{naval:.12},text:'Keep the lanes open.'},
    projection:{name:'Power Projection',mods:{landing:.15,sealift:4},text:'Put an army on any shore.'},
    denial:{name:'Sea Denial',mods:{naval:.06,interdict:.06},text:'Let nothing cross.'}},
    tracks:[
      {name:'Escort',mastery:'Days on escort',steps:[['Zigzag',{naval:.03}],['Hunter groups',{naval:.03}],['Picket lines',{sealift:2}],['Air cover',{naval:.05}],['Safe passage',{sealift:5}]]},
      {name:'Landing',mastery:'Landings made',steps:[['Beach parties',{landing:.04}],['Rehearsals',{landing:.05}],['Naval gunfire',{landing:.05}],['Follow-on waves',{sealift:3}],['Any shore',{landing:.08}]]},
      {name:'Carrier',mastery:'Carrier days',steps:[['Deck cycles',{airRate:.03}],['Strike groups',{support:.04}],['Combat air patrol',{air:.04}],['Night decks',{airRate:.04}],['Floating airfields',{support:.08}]]},
      {name:'Fleet train',mastery:'Days at sea',steps:[['Oilers',{fuelUse:-.03}],['Repair ships',{naval:.03}],['Convoy tables',{sealift:2}],['Forward bases',{naval:.04}],['Ocean fleet',{naval:.07}]]}]}
}
export type Law={name:string,options:{name:string,cost:number,mods:Mods,morale?:number,need?:string,unity?:number}[]}
export const laws:Record<string,Law>={
  conscription:{name:'Conscription',options:[
    {name:'Volunteer',cost:0,mods:{moraleGain:.05}},{name:'Selective service',cost:80,mods:{manpower:.4,factory:-.02}},
    {name:'General draft',cost:120,mods:{manpower:.9,factory:-.05,moraleGain:-.05},morale:50},
    {name:'Total levy',cost:150,mods:{manpower:1.6,factory:-.1,moraleGain:-.12},need:'total_mobilization'}]},
  economy:{name:'Economy',options:[
    {name:'Peacetime',cost:0,mods:{dollars:.1,construction:-.05,moraleGain:.03}},{name:'Partial mobilization',cost:80,mods:{factory:.06}},
    {name:'War economy',cost:130,mods:{factory:.14,dollars:-.12,moraleGain:-.03},morale:45},
    {name:'Total war',cost:160,mods:{factory:.22,construction:.1,dollars:-.25,moraleGain:-.08},need:'war_economy|labor_front'}]},
  press:{name:'Press',options:[
    {name:'Free press',cost:0,mods:{unity:3,moraleGain:.03}},{name:'Wartime guidance',cost:60,mods:{moraleShield:.1}},
    {name:'Censorship',cost:100,mods:{moraleShield:.22,unity:-6,mandate:-.2}}]},
  trade:{name:'Trade and aid',options:[
    {name:'Open',cost:0,mods:{dollars:.06}},{name:'Coalition preference',cost:70,mods:{unity:5,materials:.05,dollars:-.03}},
    {name:'Autarky',cost:100,mods:{materials:.14,rare:.1,unity:-6,dollars:-.1}}]},
  defense:{name:'Civil defense',options:[
    {name:'None',cost:0,mods:{}},{name:'Shelters',cost:60,mods:{civil:.25,construction:-.04}},
    {name:'Evacuation plans',cost:100,mods:{civil:.4,moraleShield:.08,construction:-.08}}]},
  occupation:{name:'Liberated ground',options:[
    {name:'Restoration',cost:0,mods:{unity:3}},{name:'Emergency administration',cost:70,mods:{construction:.08,unity:-4}}]}
}
export const advisers:Record<string,{name:string,role:string,cost:number,mods:Mods,chief?:boolean}>={
  steelworks:{name:'Ingrid Halvorsen',role:'Minister of Production',cost:110,mods:{factory:.07}},
  builder:{name:'Tomás Arriaga',role:'Works Commissioner',cost:90,mods:{construction:.12}},
  treasurer:{name:'Priya Raman',role:'War Treasurer',cost:90,mods:{dollars:.15}},
  recruiter:{name:'Joseph Adeyemi',role:'Manpower Director',cost:90,mods:{manpower:.15,training:.05}},
  scientist:{name:'Dr. Hana Kobayashi',role:'Science Adviser',cost:120,mods:{research:.08}},
  voice:{name:'Claire Dunmore',role:'Voice of the Nation',cost:100,mods:{moraleGain:.08}},
  diplomat:{name:'Samir Haddad',role:'Coalition Envoy',cost:100,mods:{unity:6,mandate:.3}},
  spymaster:{name:'Lena Voss',role:'Head of Intelligence',cost:110,mods:{intel:1,adaptSlow:.08}},
  engineer:{name:'Viktor Lindqvist',role:'Orbital Defense Director',cost:120,mods:{charge:.12}},
  army:{name:'Gen. Ruth Calloway',role:'Chief of the Army',cost:130,mods:{attack:.03,defense:.03},chief:true},
  fortress:{name:'Gen. Pavel Orlov',role:'Chief of Fortifications',cost:120,mods:{works:.2,entrench:2},chief:true},
  airchief:{name:'Air Marshal Dele Okonkwo',role:'Chief of the Air Staff',cost:120,mods:{air:.06,support:.06},chief:true},
  seachief:{name:'Adm. Sofia Marchetti',role:'Chief of Naval Operations',cost:110,mods:{naval:.08,sealift:3},chief:true},
  quartermaster:{name:'Gen. Isaac Boateng',role:'Quartermaster General',cost:120,mods:{supplyRange:.4,reinforce:.08},chief:true}
}
export type Decision={id:string,group:string,name:string,mandate:number,dollars:number,cooldown:number,once?:boolean,days?:number,mods?:Mods,grant?:Grant,
  war?:boolean,mode?:'president',need?:string,text:string}
export const decisions:Decision[]=[
  {id:'address',group:'Ministry of Information',name:'National address',mandate:35,dollars:0,cooldown:30,grant:{morale:4},text:'Speak plainly to the public.'},
  {id:'campaign',group:'Ministry of Information',name:'Information campaign',mandate:25,dollars:350,cooldown:45,days:30,mods:{moraleGain:.15},text:'Posters, broadcasts and a steady message for a month.'},
  {id:'heroes',group:'Ministry of Information',name:'Celebrate a victory',mandate:20,dollars:150,cooldown:40,war:true,grant:{morale:3,unity:2},text:'Bring decorated soldiers home to tell their story.'},
  {id:'bonds',group:'Treasury',name:'War bond issue',mandate:30,dollars:0,cooldown:50,grant:{dollars:900},text:'Borrow from the public.'},
  {id:'print',group:'Treasury',name:'Print dollars',mandate:10,dollars:0,cooldown:20,grant:{dollars:1200},text:'Immediate money. Inflation rises by four points and erodes all income.'},
  {id:'austerity',group:'Treasury',name:'Emergency budget',mandate:45,dollars:0,cooldown:60,grant:{morale:-3},text:'Cuts inflation by five points at a cost in morale.'},
  {id:'reserves',group:'Mobilization',name:'Call up reserves',mandate:50,dollars:200,cooldown:45,grant:{men:60000,morale:-1},text:'Older classes report for duty.'},
  {id:'convert',group:'Mobilization',name:'Convert civil factories',mandate:60,dollars:300,cooldown:60,grant:{arsenals:4,civil:-4},text:'Four civil factories become arsenals.'},
  {id:'transport',group:'Mobilization',name:'Requisition transport',mandate:35,dollars:250,cooldown:50,days:40,mods:{rail:.25,speed:.05,moraleGain:-.03},text:'Civilian rail and trucking serve the front.'},
  {id:'overtime',group:'Mobilization',name:'Emergency overtime',mandate:30,dollars:200,cooldown:50,days:30,mods:{factory:.12,moraleGain:-.06},text:'Thirty days of double shifts.'},
  {id:'fortress',group:'Front',name:'Fortify the line',mandate:40,dollars:200,cooldown:45,days:45,mods:{works:.6},text:'Engineers and civilians dig along every drawn line.'},
  {id:'stand',group:'Front',name:'Stand order',mandate:40,dollars:0,cooldown:60,days:21,war:true,mods:{hold:.12,moraleGain:-.05},text:'Three weeks in which nobody falls back willingly.'},
  {id:'offensive',group:'Front',name:'Offensive supply surge',mandate:45,dollars:400,cooldown:60,days:25,war:true,mods:{prepRate:.4,supplyRange:.6},text:'Everything on wheels goes forward.'},
  {id:'deception',group:'Strategic weapons',name:'Deception operation',mandate:40,dollars:250,cooldown:70,days:25,war:true,mods:{attack:.07},text:'Dummy armies and false signals cover the real blow.'},
  {id:'release',group:'Strategic weapons',name:'Authorize nuclear release',mandate:80,dollars:0,cooldown:20,war:true,need:'nuclear_release',text:'Permits one nuclear strike. The fleet may answer with an asteroid.'},
  {id:'talks',group:'Coalition',name:'Coalition talks',mandate:30,dollars:0,cooldown:30,grant:{unity:4},text:'Reassure wavering partners.'},
  {id:'aid',group:'Coalition',name:'Send aid',mandate:15,dollars:600,cooldown:30,mode:'president',grant:{unity:7},text:'Food, medicine and rifles for partners at the front.'},
  {id:'summit',group:'Coalition',name:'Leaders\' summit',mandate:60,dollars:300,cooldown:90,grant:{unity:10,mandate:10},text:'Every partner in one room.'}
]
export type Crisis={id:string,name:string,text:string,days:number,options:{name:string,mandate?:number,grant:Grant,mods?:Mods,days?:number}[]}
export const crises:Crisis[]=[
  {id:'strike',name:'Dockworkers walk out',days:7,text:'Three ports are silent. The union wants shelters at the quays and shorter shifts.',options:[
    {name:'Meet their terms',grant:{dollars:-400,morale:2}},{name:'Send in the army',grant:{morale:-4,unity:-3}},{name:'Appeal to duty',mandate:25,grant:{morale:1}}]},
  {id:'refugees',name:'Refugee columns',days:7,text:'Hundreds of thousands are on the roads, and the roads are needed for the army.',options:[
    {name:'Open the cities',grant:{unity:4,dollars:-300}},{name:'Clear the roads',grant:{morale:-3},mods:{speed:.05},days:30},{name:'Organize rail convoys',mandate:30,grant:{morale:2,unity:2}}]},
  {id:'broadcast',name:'A voice on every channel',days:5,text:'The Elven are transmitting surrender terms in forty languages.',options:[
    {name:'Jam it',mandate:15,grant:{}},{name:'Answer them live',mandate:30,grant:{morale:5}},{name:'Ignore it',grant:{morale:-3}}]},
  {id:'mutiny',name:'A division refuses orders',days:5,text:'They have been in the line for ninety days and will not go forward again.',options:[
    {name:'Rotate them out',grant:{men:-9000,morale:1}},{name:'Make an example',grant:{morale:-4},mods:{hold:.04},days:40},{name:'Visit the front',mandate:35,grant:{morale:3}}]},
  {id:'harvest',name:'A failed harvest',days:7,text:'Smoke from the landing zones has dimmed the sun over the grain belt.',options:[
    {name:'Ration bread',grant:{morale:-3}},{name:'Buy abroad',grant:{dollars:-600}},{name:'Release army stores',grant:{men:-6000,unity:3}}]},
  {id:'scientist',name:'The defector',days:7,text:'An Elven artisan has walked into a checkpoint with their hands raised.',options:[
    {name:'Put them to work',grant:{xp:20},mods:{research:.08},days:60},{name:'Interrogate',grant:{},mods:{attack:.04},days:45},{name:'Tell the world',mandate:10,grant:{morale:4}}]},
  {id:'profiteers',name:'War profiteers exposed',days:7,text:'Boots with cardboard soles. The contracts trace back to a minister\'s cousin.',options:[
    {name:'Public trials',mandate:20,grant:{morale:4}},{name:'Quiet fines',grant:{dollars:500,morale:-1}},{name:'Look away',grant:{morale:-3,arsenals:1}}]},
  {id:'choir',name:'The song under the city',days:7,text:'Workers near a dead Spire hear music in the metal. Some will not leave it.',options:[
    {name:'Seal the site',grant:{morale:-1}},{name:'Study it',grant:{dollars:-300},mods:{research:.06,adaptSlow:.1},days:60},{name:'Melt it down',grant:{gear:{tanks:40},morale:1}}]}
]
