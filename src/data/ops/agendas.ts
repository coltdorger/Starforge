import type {Mods} from '../../ops/nationState'

export type Grant={morale?:number,unity?:number,mandate?:number,dollars?:number,men?:number,xp?:number,airXp?:number,seaXp?:number,
  arsenals?:number,civil?:number,yards?:number,refineries?:number,slot?:number,charge?:number,infrastructure?:number,
  gear?:Partial<Record<'rifles'|'weapons'|'tanks'|'guns'|'aa'|'aircraft'|'missiles'|'carriers'|'trucks',number>>}
export type When='contact'|'spire'|'fleet'|'city'
export const whenText:Record<When,string>={contact:'after first contact',spire:'after a Spire is destroyed',fleet:'after a fleet is shot down',city:'after a mega city falls'}
export type Agenda={id:string,branch:string,name:string,days:number,all:string[],any:string[],not:string[],mods:Mods,grant:Grant,when?:When,mode?:'unified'|'president',flavor:string}
const list:Agenda[]=[]
let branch='',mode:Agenda['mode']
function a(name:string,days:number,after:string,mods:Mods,grant:Grant={},extra:{not?:string,when?:When,flavor?:string}={}){
  const key=(s:string)=>s.trim().toLowerCase().replace(/[^a-z0-9]+/g,'_')
  const any=after.includes('|')
  const parents=after?after.split(any?'|':'&').map(key):[]
  list.push({id:key(name),branch,mode,name,days,all:any?[]:parents,any:any?parents:[],not:extra.not?extra.not.split('&').map(key):[],
    mods,grant,when:extra.when,flavor:extra.flavor??''})
}
// ---- Command, Unified Earth ----
branch='Command';mode='unified'
a('Emergency World Summit',35,'',{unity:3},{unity:6,mandate:60},{flavor:'Every government at one table. Nothing is agreed except that something must be.'})
a('United Military Conference',35,'Emergency World Summit',{attack:.04,unity:8},{unity:6},{not:'Sovereign Commands',flavor:'Generals who trained to fight each other now share a map.'})
a('Common Signals Code',35,'United Military Conference',{prepRate:.15,command:1})
a('Joint Strike Doctrine',70,'Common Signals Code',{ranged:.08,support:.1})
a('Combined Arms Academy',70,'Joint Strike Doctrine',{armor:.07,infantry:.05},{xp:60})
a('One General Staff',70,'Combined Arms Academy',{attack:.05,prepCap:.05,command:2})
a('Sovereign Commands',35,'Emergency World Summit',{defense:.06,unity:-3},{},{not:'United Military Conference',flavor:'Each nation defends its own soil under its own flag.'})
a('Fortress Earth Accord',70,'Sovereign Commands',{works:.35,entrench:3})
a('National Redoubts',70,'Fortress Earth Accord',{hold:.06,defense:.04})
a('Home Guard',35,'Sovereign Commands',{manpower:.15},{gear:{rifles:9000}})
a('Every Village Armed',70,'Home Guard & Fortress Earth Accord',{infantry:.06,moraleShield:.08})
a('Global Reserve Corps',70,'One General Staff | National Redoubts',{reinforce:.2,training:.15})
a('Strategic Rail Compact',35,'Emergency World Summit',{rail:.15,speed:.04},{infrastructure:6})
a('Pooled Sealift',35,'Strategic Rail Compact',{sealift:8})
// ---- Coalition, US President ----
branch='Coalition';mode='president'
a('Address to the Nation',35,'',{unity:3},{morale:6,mandate:60},{flavor:'Fourteen minutes from the Oval Office. No notes.'})
a('Coalition of Nations',35,'Address to the Nation',{unity:6,mandate:.4},{unity:8},{not:'American Fortress'})
a('Lend Lease Act',35,'Coalition of Nations',{unity:4,materials:.06},{unity:6})
a('Combined Chiefs',70,'Coalition of Nations',{prepRate:.15,command:1})
a('Standardized Munitions',70,'Lend Lease Act',{factory:.05,reinforce:.1})
a('Transatlantic Bridge',70,'Combined Chiefs',{sealift:10,landing:.1})
a('Supreme Allied Command',70,'Combined Chiefs & Standardized Munitions',{attack:.07,prepCap:.05,command:2})
a('American Fortress',35,'Address to the Nation',{defense:.07,unity:-5},{},{not:'Coalition of Nations',flavor:'Two oceans have protected this country before.'})
a('Continental Defense Command',70,'American Fortress',{works:.35,hold:.05})
a('Hemispheric Compact',70,'Continental Defense Command',{materials:.08,rare:.1})
a('Militia Act',35,'American Fortress',{manpower:.18},{gear:{rifles:9000}})
a('National Guard Federalized',35,'Address to the Nation',{training:.12},{men:40000})
a('Global Arsenal',70,'Supreme Allied Command | Hemispheric Compact',{factory:.08,reinforce:.15})
a('Pacific Lifeline',35,'Transatlantic Bridge | American Fortress',{naval:.12,sealift:4})
// ---- Industry ----
branch='Industry';mode=undefined
a('Industrial Census',35,'',{construction:.08},{civil:4})
a('Arsenal of Earth',35,'Industrial Census',{factory:.08},{arsenals:6},{not:'Precision Industry'})
a('Round the Clock Shifts',35,'Arsenal of Earth',{factory:.07,moraleGain:-.03})
a('Standard Pattern Rifle',35,'Arsenal of Earth',{efficiency:.25},{gear:{rifles:12000,weapons:700}})
a('Tank Combines',70,'Round the Clock Shifts',{armor:.03},{arsenals:5,gear:{tanks:140}})
a('War Economy',70,'Round the Clock Shifts & Standard Pattern Rifle',{factory:.1,dollars:.1,materials:.1},{arsenals:6},{not:'Salvage Economy'})
a('Precision Industry',35,'Industrial Census',{research:.08,efficiency:.15},{},{not:'Arsenal of Earth'})
a('Machine Tool Program',35,'Precision Industry',{factory:.05,construction:.08},{civil:3})
a('Guided Munitions Line',70,'Machine Tool Program',{ranged:.06,missiles:.15},{gear:{missiles:60}})
a('Salvage Economy',70,'Machine Tool Program | Round the Clock Shifts',{rare:.35,research:.08},{},{not:'War Economy',when:'spire'})
a('Synthetic Fuels',35,'Industrial Census',{fuelUse:-.1},{refineries:4})
a('Strategic Minerals Board',35,'Industrial Census',{rare:.2,materials:.08})
a('National Highways',35,'Synthetic Fuels',{speed:.05,supplyRange:.4},{infrastructure:8})
a('Shipbuilding Emergency',70,'Strategic Minerals Board',{sealift:5,naval:.05},{yards:5})
a('Underground Factories',70,'War Economy | Guided Munitions Line',{civil:.1,factory:.05},{arsenals:4})
a('Reconstruction Corps',70,'National Highways',{construction:.2},{civil:5},{when:'contact'})
// ---- Society ----
branch='Society'
a('State of Emergency',35,'',{mandate:.5},{mandate:40})
a('Total Mobilization',35,'State of Emergency',{manpower:.25,training:.1,moraleGain:-.05},{morale:-5},{not:'Free Press Charter',flavor:'Everyone serves, and nobody is asked.'})
a('Rationing Boards',35,'Total Mobilization',{materials:.12,dollars:.06})
a('Labor Front',70,'Rationing Boards',{factory:.08,construction:.08})
a('Citizen Army',70,'Total Mobilization',{manpower:.2,reinforce:.12},{men:60000})
a('Free Press Charter',35,'State of Emergency',{moraleShield:.18},{morale:6},{not:'Total Mobilization',flavor:'Tell people the truth, including the bad news.'})
a('War Bonds Drive',35,'Free Press Charter',{dollars:.18},{dollars:900,morale:2})
a('Letters from the Front',35,'Free Press Charter',{moraleGain:.08})
a('Volunteer Spirit',70,'Letters from the Front',{infantry:.05,training:.12})
a('Civil Defense Corps',35,'State of Emergency',{civil:.25,moraleShield:.05})
a('Deep Shelters',70,'Civil Defense Corps',{civil:.25,moraleShield:.08})
a('Evacuation Rail Plan',35,'Civil Defense Corps',{civil:.15,withdraw:.12})
a('Cities Endure',70,'Deep Shelters',{hold:.05,moraleGain:.06},{},{when:'city'})
a('Never Surrender',105,'Labor Front | Citizen Army | Volunteer Spirit | War Bonds Drive',{hold:.08,moraleShield:.15,manpower:.1,unity:-5},{morale:10},{when:'contact',flavor:'The government will go on, from a cellar if it must.'})
// ---- Science ----
branch='Science'
a('Global Research Council',35,'',{research:.08},{slot:1})
a('Catch Up Program',35,'Global Research Council',{research:.05,rare:.1},{},{not:'Leap Ahead Program',flavor:'Take it apart. Work out why it hums.'})
a('Reverse Engineering Teams',70,'Catch Up Program',{attack:.03,research:.06},{},{when:'spire'})
a('Xenobiology Institute',70,'Catch Up Program',{attack:.03,adaptSlow:.1},{},{when:'contact'})
a('Shield Resonance',70,'Reverse Engineering Teams',{attack:.05,missiles:.2},{},{when:'fleet'})
a('Leap Ahead Program',35,'Global Research Council',{research:.12},{},{not:'Catch Up Program',flavor:'We do not need their answers. We need our own.'})
a('University Mobilization',35,'Leap Ahead Program',{research:.08},{slot:1})
a('Materials Science Prize',70,'Leap Ahead Program',{armor:.05,rare:.1})
a('Computing Consortium',70,'University Mobilization',{research:.08,prepRate:.1,intel:1})
a('Orbital Defense Initiative',35,'Global Research Council',{charge:.15},{charge:15})
a('Battery Crash Program',70,'Orbital Defense Initiative',{charge:.25},{charge:15})
a('Heavy Lift Rocketry',70,'Battery Crash Program',{charge:.15,missiles:.1},{slot:1})
a('Atomic Authority',70,'Orbital Defense Initiative',{missiles:.1},{gear:{missiles:40}},{when:'contact'})
a('Reach for Orbit',105,'Heavy Lift Rocketry',{charge:.3,moraleGain:.1},{morale:6},{when:'fleet'})
// ---- Intelligence ----
branch='Intelligence'
a('Global Observation Network',35,'',{warning:24,intel:1})
a('Observation Doctrine',35,'Global Observation Network',{intel:1,air:.05},{},{not:'Infiltration Program'})
a('Deep Space Watch',70,'Observation Doctrine',{warning:48,charge:.08})
a('Flying Observatories',70,'Observation Doctrine',{airRate:.08,support:.08})
a('Infiltration Program',35,'Global Observation Network',{adaptSlow:.15},{},{not:'Observation Doctrine',flavor:'Eleven volunteers. Two come back.'})
a('Prisoner Interrogation',35,'Infiltration Program',{attack:.03,adaptSlow:.1},{},{when:'contact'})
a('Deception Bureau',70,'Infiltration Program',{adaptSlow:.15,withdraw:.1})
a('Signals Exploitation',70,'Deep Space Watch | Prisoner Interrogation',{prepRate:.15,interdict:.1})
a('Know Your Enemy',70,'Signals Exploitation',{attack:.06,defense:.04,adaptSlow:.15},{},{when:'contact'})
a('Theater Intelligence Centers',35,'Global Observation Network',{command:1,prepRate:.08})
a('Lord Dossiers',70,'Theater Intelligence Centers',{attack:.03,intel:1},{},{when:'contact'})
// ---- Strategy ----
branch='Strategy'
a('War Plans Division',35,'',{prepRate:.1},{xp:40})
a('Hold Everything',35,'War Plans Division',{hold:.14,moraleGain:.06,withdraw:-.3},{},{not:'Fortress Lines & Deep Battle',flavor:'Not one step.'})
a('Bastion Cities',70,'Hold Everything',{defense:.07,entrench:4})
a('Last Reserves Forward',70,'Bastion Cities',{reinforce:.25,recovery:.08})
a('No Ground Given',70,'Bastion Cities',{hold:.1,moraleShield:.1})
a('Fortress Lines',35,'War Plans Division',{works:.5,withdraw:.3,entrench:5},{},{not:'Hold Everything & Deep Battle',flavor:'Trade ground for time, and make them pay for every kilometer.'})
a('Prepared Positions',70,'Fortress Lines',{defense:.07,recovery:.08})
a('Elastic Defense',70,'Prepared Positions',{withdraw:.2,defense:.05,prepRate:.1})
a('Counterstroke',70,'Prepared Positions',{attack:.07,prepCap:.08})
a('Deep Battle',35,'War Plans Division',{prepCap:.12,speed:.06},{},{not:'Hold Everything & Fortress Lines',flavor:'Break the shell, then never stop driving.'})
a('Shock Armies',70,'Deep Battle',{attack:.06,armor:.05})
a('Operational Maneuver Groups',70,'Shock Armies',{speed:.08,supplyRange:.6})
a('Simultaneous Pressure',70,'Shock Armies',{prepRate:.2,recovery:.08})
a('Theater Logistics Plan',35,'War Plans Division',{supplyRange:.5,rail:.12})
export const agendas=list
export const agendaById=Object.fromEntries(list.map(x=>[x.id,x])) as Record<string,Agenda>
export const branchesFor=(m:'unified'|'president')=>[m==='unified'?'Command':'Coalition','Industry','Society','Science','Intelligence','Strategy']
export const agendasFor=(m:'unified'|'president')=>list.filter(x=>!x.mode||x.mode===m)
export const capstone='never_surrender'
