// Elven warband commanders. Style changes how the staff picks objectives and accepts odds.
export type Style='Reckless'|'Methodical'|'Raider'
export const lords:{name:string,style:Style}[]=[
  {name:'Lord Vael',style:'Reckless'},{name:'Lady Sereth',style:'Methodical'},{name:'Lord Oruvane',style:'Raider'},
  {name:'Lord Calthis',style:'Reckless'},{name:'Lady Mirune',style:'Raider'},{name:'Lord Thessar',style:'Methodical'},
  {name:'Lady Ilvane',style:'Reckless'},{name:'Lord Dorevar',style:'Methodical'},{name:'Lady Nyssel',style:'Raider'},
  {name:'Lord Aurekh',style:'Methodical'},{name:'Lady Veshara',style:'Reckless'},{name:'Lord Kaelix',style:'Raider'}
]
/** Force ratio a lord wants before attacking, indexed by learning stage 0 to 4. */
export const odds:Record<Style,number[]>={
  Reckless:[.35,.5,.7,.85,.95],Methodical:[.8,1,1.15,1.3,1.4],Raider:[.6,.8,1,1.1,1.2]
}
export const stages=['Frontal assaults','Probing','Siege craft','Combined arms','Encirclement']
export const stageDays=[0,45,100,165,240]
export const invasion={first:24,base:20,growth:3,spread:7,spires:4,raise:192,recover:3,maxHosts:280}
export const levels={Assisted:{size:.7,power:-.1},Standard:{size:1,power:0},Severe:{size:1.3,power:.1}}
