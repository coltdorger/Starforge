import {controls,type Forces,type Division} from './divisions'

/** Additive national modifiers. 0.1 is +10% unless the label says otherwise. */
export const modNames={
  attack:'Attack',defense:'Defense',infantry:'Infantry combat',armor:'Armor and mechanized combat',ranged:'Fire support',
  hold:'Hold posture',entrench:'Entrenchment cap',river:'River crossing',recovery:'Cohesion recovery',speed:'Division speed',
  prepCap:'Offensive preparation cap',prepRate:'Preparation rate',withdraw:'Withdrawal cohesion',works:'Fieldwork speed',
  supplyRange:'Depot reach (provinces)',rail:'Rail capacity',fuelUse:'Fuel use',factory:'Factory output',efficiency:'Line efficiency growth',
  construction:'Construction speed',materials:'Materials',rare:'Rare materials',manpower:'Recruitment',training:'Training speed',reinforce:'Reinforcement rate',
  research:'Research speed',mandate:'Mandate per day',dollars:'Dollar income',moraleShield:'Morale loss resistance',moraleGain:'Morale per day',
  unity:'Unity level',adaptSlow:'Elven learning delay',warning:'Landing warning (hours)',intel:'Intelligence reach',
  air:'Air combat',support:'Ground support',interdict:'Interdiction',airRate:'Sortie rate',naval:'Naval combat',sealift:'Sealift divisions',
  landing:'Landing assaults',missiles:'Missile effect',charge:'Orbital defense charge',civil:'Civilian protection',command:'Command points per day'
} as const
export type Mod=keyof typeof modNames
export type Mods=Partial<Record<Mod,number>>
export const flat:Mod[]=['supplyRange','warning','sealift','mandate','command','unity','entrench','moraleGain','intel']
export const describe=(m:Mods)=>(Object.keys(m) as Mod[]).map(k=>{
  const v=m[k]!,sign=v>0?'+':'−',n=Math.abs(v)
  return modNames[k]+' '+sign+(flat.includes(k)?+n.toFixed(2):Math.round(n*100)+'%')
}).join(' · ')

export type Branch={choice?:string,steps:number[],mastery:number[],switched?:boolean}
export type Story={hour:number,kind:'War'|'Home'|'Industry'|'Science'|'Opinion',title:string,text:string}
export type Nation={
  agenda?:{id:string,days:number},queue:string[],agendas:string[],
  slots:({id:string,days:number}|null)[],research:string[],
  doctrine:{land:Branch,air:Branch,sea:Branch},xp:{air:number,sea:number},
  laws:Record<string,number>,advisers:string[],lawDay:Record<string,number>,
  mandate:number,command:number,dollars:number,inflation:number,income:number,unity:number,
  cooldown:Record<string,number>,effects:{name:string,until:number,mods:Mods}[],
  crisis?:{id:string,due:number},events:number,civilians:number,
  mods:Mods,news:Story[],ledger:{day:number,text:string,value:number}[],
  autonomy:'Advisory'|'Standard'|'Full',assist:boolean,difficulty:'Assisted'|'Standard'|'Severe',
  seed:number,authorized?:boolean
}
export const mod=(f:Forces,k:Mod)=>f.nation?.mods[k]??0
/** Allied partners in President mode do not inherit American national choices. */
export const bonus=(f:Forces,d:Division,k:Mod)=>controls(f,d)?mod(f,k):0
export function story(f:Forces,kind:Story['kind'],title:string,text:string){
  const n=f.nation
  if(!n)return
  n.news.unshift({hour:f.hour,kind,title,text})
  n.news.length=Math.min(60,n.news.length)
}
export function chance(n:Nation){
  n.seed=(Math.imul(n.seed,1664525)+1013904223)>>>0
  return n.seed/4294967296
}
export function morale(f:Forces,amount:number,text:string){
  // Confidence is easy to restore and hard to perfect. Gains fade above 60.
  if(amount>0&&f.campaign)amount*=Math.max(.1,Math.min(1,(100-f.campaign.morale)/40))
  const c=f.campaign,n=f.nation
  if(!c)return
  const v=amount<0?amount*(1-Math.min(.75,mod(f,'moraleShield'))):amount
  c.morale=Math.max(0,Math.min(100,c.morale+v))
  if(n&&Math.abs(v)>=.05){
    const day=Math.floor(f.hour/24),old=n.ledger.find(e=>e.text===text&&day-e.day<7)
    if(old)old.value+=v
    else {n.ledger.unshift({day,text,value:v});n.ledger.length=Math.min(24,n.ledger.length)}
  }
}
