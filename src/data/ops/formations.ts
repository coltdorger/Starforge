// Phase 2 balance values. Cost per item, material requirement and available generations.
function kit(cost:number,materials:number,...generations:string[]){
  return {cost,materials,generations}
}
export const equipment={
  rifles:kit(1,1,'Small arms','Improved rifles','Salvage rifles'),
  weapons:kit(4,2,'Support weapons','Guided weapons'),
  trucks:kit(12,6,'Trucks'), carriers:kit(34,18,'Armored carriers','Tracked carriers'),
  tanks:kit(100,50,'Main battle tanks','Heavy tanks','Salvage armor'),
  guns:kit(28,12,'Artillery','Self-propelled artillery','Precision guns'),
  aa:kit(35,14,'Air defense','Theater defense'), helicopters:kit(120,50,'Helicopters'),
  aircraft:kit(220,70,'Aircraft','Stealth aircraft'), missiles:kit(75,30,'Missiles'),
  ships:kit(1200,600,'Ships'), stores:kit(3,1,'Engineering stores')
}
export type Gear=Partial<Record<keyof typeof equipment,number>>
function unit(name:string,men:number,gear:Gear,width:number,speed:number,soft:number,hard:number,
  air:number,defense:number,breakthrough:number,hardness:number,armor:number,piercing:number,
  supply:number,fuel:number,suppression=1){
  return {name,men,gear,width,speed,soft,hard,air,defense,breakthrough,hardness,armor,piercing,supply,fuel,suppression}
}
export const battalions={
  infantry:unit('Infantry',900,{rifles:800,weapons:40},2,5,8,2,0,20,5,0,0,4,6,0),
  mountain:unit('Mountain infantry',850,{rifles:750,weapons:48},2,5,9,2,0,21,6,0,0,4,7,0),
  marines:unit('Marines',850,{rifles:750,weapons:52},2,5,10,3,0,18,8,0,0,6,8,0),
  airborne:unit('Airborne',700,{rifles:650,weapons:30},2,6,7,1,0,15,6,0,0,3,5,0),
  special:unit('Special forces',400,{rifles:400,weapons:45},1,7,9,4,0,11,8,0,0,8,5,0),
  motorized:unit('Motorized infantry',850,{rifles:750,trucks:55},2,14,8,2,0,18,7,10,2,5,9,14),
  mechanized:unit('Mechanized infantry',800,{rifles:620,carriers:52},2,12,11,6,1,22,12,55,22,18,12,20),
  tank:unit('Tank',500,{tanks:48,trucks:20},2,10,12,22,0,11,30,90,65,60,18,38),
  artillery:unit('Artillery',450,{guns:24,trucks:30},3,6,25,4,0,7,6,5,0,9,14,6),
  rocket:unit('Rocket artillery',400,{guns:18,trucks:36},3,9,32,5,0,5,9,8,0,10,20,12),
  antiTank:unit('Anti-tank',360,{weapons:52,trucks:20},1,6,3,23,0,10,3,0,0,85,7,4),
  airDefense:unit('Air defense',360,{aa:28,trucks:20},1,6,3,4,28,9,2,5,0,13,8,5),
  helicopter:unit('Attack helicopter',400,{helicopters:16},1,45,20,22,5,5,18,20,8,68,24,50),
  guard:unit('Home guard',650,{rifles:600},2,4,4,1,0,16,2,0,0,2,4,0,2)
}
export const companies={
  engineers:unit('Engineers',250,{stores:120},0,0,0,0,0,6,3,0,0,0,3,0),
  recon:unit('Reconnaissance',150,{carriers:8},0,0,2,1,0,2,3,0,0,4,2,2),
  signals:unit('Signals',120,{trucks:10},0,0,0,0,0,1,2,0,0,0,2,1),
  hospital:unit('Field hospital',200,{trucks:14},0,0,0,0,0,0,0,0,0,0,3,1),
  logistics:unit('Logistics',170,{trucks:22},0,0,0,0,0,0,0,0,0,0,2,2),
  maintenance:unit('Maintenance',180,{stores:50},0,0,0,0,0,0,1,0,0,0,2,0),
  guns:unit('Field artillery',200,{guns:12},0,0,12,2,0,3,2,0,0,6,6,0),
  aa:unit('Air defense',150,{aa:12},0,0,1,1,14,3,0,0,0,9,4,0),
  at:unit('Anti-tank',160,{weapons:25},0,0,1,11,0,4,0,0,0,58,4,0),
  police:unit('Military police',200,{rifles:180},0,0,1,0,0,2,0,0,0,0,1,0,10)
}
export type Battalion=keyof typeof battalions
export type Support=keyof typeof companies
export interface Template{
  name:string,role:'Line'|'Assault'|'Mobile'|'Garrison'|'Special',
  line:Battalion[][],support:Support[],priority:'Reserve'|'Normal'|'Elite',
  allowed:Partial<Record<keyof Gear,number[]>>
}
function design(name:string,role:Template['role'],counts:Partial<Record<Battalion,number>>,support:Support[]):Template{
  const slots=(Object.keys(counts) as Battalion[]).flatMap(k=>Array<Battalion>(counts[k]!).fill(k))
  const line:Battalion[][]=[]
  while(slots.length)line.push(slots.splice(0,5))
  return {name,role,line,support,priority:role==='Garrison'?'Reserve':'Normal',allowed:{}}
}
export const templates={
  infantry:design('Infantry division','Line',{infantry:9},['engineers','guns']),
  armor:design('Armored division','Assault',{tank:6,mechanized:4},['maintenance','signals','recon']),
  mobile:design('Mechanized division','Mobile',{mechanized:8,artillery:1},['logistics']),
  fire:design('Fire support brigade','Line',{artillery:4,rocket:2,infantry:2},[]),
  guard:design('Home guard brigade','Garrison',{guard:6},[]),
  marine:design('Marine brigade','Special',{marines:6},['engineers']),
  airborne:design('Airborne brigade','Special',{airborne:6},['signals'])
}
export type Design=keyof typeof templates
export const ranks=['Green','Trained','Seasoned','Veteran','Elite']
export const officers=[
  'Aline Renaud','Chidi Okafor','Felix Scholz','Kavita Mehta','Owen Ward','Wei Chen',
  'Marco Russo','Ji Han','Andrés Ortiz','Amir Salim','Nadia Grant','Roy Hayes',
  'Ivan Volkov','Vera Belova','Mei Lin','João Ribeiro','Dev Rao','Kofi Mensah'
].map((name,id)=>({
  name,id,attack:5+(id*3+1)%5,defense:5+(id*2+3)%5,planning:5+(id+2)%5,
  logistics:5+(id*4)%5,staff:6+id%4,
  trait:['River specialist','Field engineer','Armor specialist','Urban defense','Winter veteran'][id%5]
}))
