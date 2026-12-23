import {agendaById,agendasFor,capstone,whenText,type Agenda,type Grant,type When} from '../data/ops/agendas'
import {projectById,projects,tierDays,tierWork,type Project} from '../data/ops/research'
import {advisers,crises,decisions,doctrine,laws,masteryNeed,stepCost,type Decision} from '../data/ops/policy'
import {controls,type Forces} from './divisions'
import type {ProvinceMap} from './map'
import {chance,mod,morale,story,type Mod,type Mods,type Nation} from './nationState'
import {held} from './warState'
import {command,note} from './plans'

export type Service='land'|'air'|'sea'
export function initNation(f:Forces,seed=75319):Nation{
  const branch=()=>({steps:[0,0,0,0],mastery:[0,0,0,0]})
  return f.nation={queue:[],agendas:[],slots:[null,null,null],research:[],doctrine:{land:branch(),air:branch(),sea:branch()},
    xp:{air:25,sea:25},laws:Object.fromEntries(Object.keys(laws).map(k=>[k,0])),lawDay:{},advisers:[],mandate:80,command:40,
    dollars:1200,inflation:2,income:0,unity:58,cooldown:{},effects:[],events:0,civilians:0,mods:{},news:[],ledger:[],
    autonomy:'Standard',assist:false,difficulty:'Standard',seed:(seed^0x5bd1e995)>>>0}
}
export function refresh(f:Forces){
  const n=f.nation!,total:Mods={}
  const add=(m:Mods)=>{for(const k of Object.keys(m) as Mod[])total[k]=(total[k]??0)+m[k]!}
  for(const id of n.agendas)add(agendaById[id].mods)
  for(const id of n.research)add(projectById[id].mods)
  for(const [k,v] of Object.entries(n.laws))add(laws[k].options[v].mods)
  for(const id of n.advisers)add(advisers[id].mods)
  for(const s of ['land','air','sea'] as Service[]){
    const d=n.doctrine[s],t=doctrine[s]
    if(d.choice)add(t.choices[d.choice].mods)
    d.steps.forEach((k,i)=>{for(let j=0;j<k;j++)add(t.tracks[i].steps[j][1])})
  }
  for(const e of n.effects)add(e.mods)
  n.mods=total
}
export function happened(f:Forces,w:When){
  if(w==='contact')return !!f.war
  if(w==='fleet')return !!f.campaign?.wrecks.length
  if(w==='spire')return !!f.campaign?.spireKills
  return !!f.campaign?.cityLost
}
/** Empty string when the agenda can start now. */
export function agendaBlock(f:Forces,id:string){
  const n=f.nation!,x=agendaById[id]
  if(!x||x.mode&&x.mode!==f.mode)return 'Not available to this government'
  if(n.agendas.includes(id))return 'Complete'
  const rival=x.not.find(k=>n.agendas.includes(k)||n.agenda?.id===k)??n.agendas.find(k=>agendaById[k].not.includes(id))
  if(rival)return 'Closed by '+agendaById[rival].name
  if(x.when&&!happened(f,x.when))return 'Opens '+whenText[x.when]
  const missing=x.all.filter(k=>!n.agendas.includes(k))
  if(missing.length)return 'Needs '+missing.map(k=>agendaById[k].name).join(' and ')
  if(x.any.length&&!x.any.some(k=>n.agendas.includes(k)))return 'Needs '+x.any.map(k=>agendaById[k].name).join(' or ')
  return ''
}
export function startAgenda(f:Forces,id:string){
  const n=f.nation!,err=agendaBlock(f,id)
  if(err)throw Error(err)
  if(n.agenda)throw Error(agendaById[n.agenda.id].name+' is still under way')
  n.agenda={id,days:0}
  n.queue=n.queue.filter(k=>k!==id)
}
export function grant(f:Forces,g:Grant){
  const n=f.nation!,e=f.industry!,c=f.campaign!
  if(g.morale)morale(f,g.morale,'Government action')
  n.unity=Math.max(0,Math.min(100,n.unity+(g.unity??0)))
  n.mandate+=g.mandate??0;n.dollars+=g.dollars??0;e.men=Math.max(0,e.men+(g.men??0));e.xp+=g.xp??0
  n.xp.air+=g.airXp??0;n.xp.sea+=g.seaXp??0;c.charge=Math.min(210,c.charge+(g.charge??0))
  if(g.slot)for(let i=0;i<g.slot&&n.slots.length<6;i++)n.slots.push(null)
  const sites=Object.entries(e.sites).filter(([id])=>!f.war?.occupied.includes(id)).map(([,s])=>s)
    .sort((a,b)=>(b.slots-b.Civil-b.Arsenal-b.Shipyard-b.Refinery)-(a.slots-a.Civil-a.Arsenal-a.Shipyard-a.Refinery))
  const spread=(k:'Arsenal'|'Civil'|'Shipyard'|'Refinery'|'Infrastructure',count=0)=>{
    for(let i=0;i<Math.abs(count)&&sites.length;i++){
      const s=count>0?sites[i%sites.length]:sites.find(x=>x[k]>1)
      if(!s)return
      s[k]=Math.max(0,s[k]+Math.sign(count))
      if(k==='Infrastructure')s[k]=Math.min(5,s[k])
    }
  }
  spread('Arsenal',g.arsenals);spread('Civil',g.civil);spread('Shipyard',g.yards);spread('Refinery',g.refineries);spread('Infrastructure',g.infrastructure)
  for(const [k,v] of Object.entries(g.gear??{}))e.stock[k as keyof typeof e.stock]=(e.stock[k as keyof typeof e.stock]??0)+v!
}
const grantNames:Record<string,string>={morale:'morale',unity:'unity',mandate:'mandate',dollars:'dollars',men:'personnel',xp:'army experience',airXp:'air experience',
  seaXp:'fleet experience',arsenals:'arsenals',civil:'civil factories',yards:'shipyards',refineries:'refineries',slot:'research slot',charge:'orbital charge',infrastructure:'infrastructure'}
export const grantText=(g:Grant={})=>[...Object.entries(g).filter(([k,v])=>k!=='gear'&&v).map(([k,v])=>(+v>0?'+':'−')+Math.abs(+v).toLocaleString('en-US')+' '+grantNames[k]),
  ...Object.entries(g.gear??{}).map(([k,v])=>'+'+v.toLocaleString('en-US')+' '+k)].join(' · ')

export function projectBlock(f:Forces,id:string){
  const n=f.nation!,p=projectById[id]
  if(n.research.includes(id))return 'Complete'
  if(n.slots.some(s=>s?.id===id))return 'In progress'
  if(p.after&&!n.research.includes(p.after))return 'Needs '+projectById[p.after].name
  if(p.when&&!happened(f,p.when))return 'Opens '+whenText[p.when]
  return ''
}
/** Working before a tier's intended date costs up to twice the time. */
export const projectDays=(f:Forces,p:Project)=>Math.ceil(tierWork[p.tier]*(1+Math.min(1,Math.max(0,tierDays[p.tier]-f.hour/24)/90)))
export function startResearch(f:Forces,id:string,slot=f.nation!.slots.indexOf(null)){
  const n=f.nation!,err=projectBlock(f,id)
  if(err)throw Error(err)
  if(slot<0)throw Error('Every research slot is busy')
  n.slots[slot]={id,days:0}
}
export function chooseDoctrine(f:Forces,s:Service,choice:string){
  const n=f.nation!,d=n.doctrine[s]
  if(!doctrine[s].choices[choice]||d.choice===choice)throw Error('Choose another doctrine')
  if(d.choice){
    if(d.switched)throw Error('Doctrine can change only once')
    if(n.mandate<150)throw Error('Changing doctrine costs 150 mandate')
    n.mandate-=150;d.switched=true;d.steps=[0,0,0,0]
  }
  d.choice=choice;refresh(f)
}
const purse=(f:Forces,s:Service)=>s==='land'?f.industry!.xp:f.nation!.xp[s]
export function stepBlock(f:Forces,s:Service,track:number){
  const d=f.nation!.doctrine[s],k=d.steps[track]
  if(!d.choice)return 'Choose an opening doctrine'
  if(k>=5)return 'Complete'
  if(d.mastery[track]<masteryNeed[k])return 'Needs '+masteryNeed[k]+' mastery'
  return purse(f,s)<stepCost[k]?'Needs '+stepCost[k]+' experience':''
}
export function buyStep(f:Forces,s:Service,track:number){
  const n=f.nation!,err=stepBlock(f,s,track)
  if(err)throw Error(err)
  const cost=stepCost[n.doctrine[s].steps[track]]
  if(s==='land')f.industry!.xp-=cost
  else n.xp[s]-=cost
  n.doctrine[s].steps[track]++;refresh(f)
}
export function lawBlock(f:Forces,k:string,i:number){
  const n=f.nation!,o=laws[k]?.options[i]
  if(!o)return 'Unknown law'
  if(n.laws[k]===i)return 'In force'
  if(f.hour-(n.lawDay[k]??-1e6)<30*24)return 'Changed within 30 days'
  if(o.need&&!o.need.split('|').some(x=>n.agendas.includes(x)))return 'Needs '+o.need.split('|').map(x=>agendaById[x].name).join(' or ')
  if(o.morale&&f.campaign!.morale<o.morale)return 'Needs '+o.morale+' morale'
  return n.mandate<o.cost?'Needs '+o.cost+' mandate':''
}
export function enact(f:Forces,k:string,i:number){
  const n=f.nation!,err=lawBlock(f,k,i)
  if(err)throw Error(err)
  n.mandate-=laws[k].options[i].cost;n.laws[k]=i;n.lawDay[k]=f.hour
  story(f,'Home',laws[k].name+' · '+laws[k].options[i].name,'The measure takes effect at midnight.')
  refresh(f)
}
export const seats=(f:Forces)=>({cabinet:Math.min(5,2+Math.floor(f.nation!.agendas.length/2)),chiefs:Math.min(3,1+Math.floor(f.nation!.agendas.length/3))})
export function hire(f:Forces,id:string){
  const n=f.nation!,x=advisers[id]
  if(n.advisers.includes(id)){n.advisers=n.advisers.filter(k=>k!==id);refresh(f);return}
  const used=n.advisers.filter(k=>!!advisers[k].chief===!!x.chief).length
  if(used>=(x.chief?seats(f).chiefs:seats(f).cabinet))throw Error('No open seat. Complete agendas to widen the cabinet.')
  if(n.mandate<x.cost)throw Error('Needs '+x.cost+' mandate')
  n.mandate-=x.cost;n.advisers.push(id);refresh(f)
}
export function decisionBlock(f:Forces,d:Decision){
  const n=f.nation!
  if(d.mode&&d.mode!==f.mode)return 'Not available to this government'
  if(d.war&&!f.war)return 'Opens after first contact'
  if(d.need&&!n.research.includes(d.need))return 'Research '+projectById[d.need].name
  if(d.id==='release'&&n.authorized)return 'Already authorized'
  if((n.cooldown[d.id]??0)>f.hour)return Math.ceil((n.cooldown[d.id]-f.hour)/24)+' days until available'
  if(n.mandate<d.mandate)return 'Needs '+d.mandate+' mandate'
  return n.dollars<d.dollars?'Needs $'+d.dollars:''
}
export function decide(f:Forces,id:string){
  const n=f.nation!,d=decisions.find(x=>x.id===id)!,err=decisionBlock(f,d)
  if(err)throw Error(err)
  n.mandate-=d.mandate;n.dollars-=d.dollars;n.cooldown[id]=f.hour+d.cooldown*24
  if(d.grant)grant(f,d.grant)
  if(d.mods)n.effects.push({name:d.name,until:f.hour+d.days!*24,mods:d.mods})
  if(id==='print')n.inflation+=4
  if(id==='austerity')n.inflation=Math.max(0,n.inflation-5)
  if(id==='release')n.authorized=true
  refresh(f)
}
export function resolve(f:Forces,i:number){
  const n=f.nation!,c=crises.find(x=>x.id===n.crisis?.id),o=c?.options[i]
  if(!c||!o)throw Error('No crisis pending')
  if(n.mandate<(o.mandate??0))throw Error('Needs '+o.mandate+' mandate')
  n.mandate-=o.mandate??0;grant(f,o.grant)
  if(o.mods)n.effects.push({name:c.name,until:f.hour+(o.days??30)*24,mods:o.mods})
  delete n.crisis
  story(f,'Home',c.name,'The government chose to '+o.name.toLowerCase()+'.')
  refresh(f)
}
export const abilities={
  rally:{name:'Rally',cost:25,text:'+20 cohesion to divisions out of battle'},
  dig:{name:'Dig in',cost:20,text:'+8 entrenchment to divisions standing still'},
  drive:{name:'Drive on',cost:30,text:'+6% offensive preparation'}
} as const
export function ability(f:Forces,a:number,k:keyof typeof abilities){
  const n=f.nation!,x=abilities[k],ds=f.armies[a].divisions.map(i=>f.divisions[i])
  if(!controls(f,f.armies[a]))throw Error('Allied command')
  if(n.command<x.cost)throw Error('Needs '+x.cost+' command points')
  if(k==='drive'){
    const p=command(f,a).plan
    if(!p)throw Error('Draw an offensive first')
    p.prep=Math.min(.36+mod(f,'prepCap'),p.prep+.06)
  }
  if(k==='rally')for(const d of ds)if(!d.battle)d.cohesion=Math.min(100,d.cohesion+20)
  if(k==='dig')for(const d of ds)if(!d.move&&!d.battle)d.entrench+=8
  n.command-=x.cost;note(f,a,x.name+' · '+x.text)
}

function assistant(f:Forces){
  const n=f.nation!,war=!!f.war
  if(!n.agenda){
    const wanted=n.queue.find(id=>!agendaBlock(f,id))
    const open=agendasFor(f.mode).filter(x=>!agendaBlock(f,x.id))
    const weight=(x:Agenda)=>(x.id==='global_research_council'?9:x.id==='orbital_defense_initiative'?8:0)+
      ({Industry:war?3:6,Strategy:5,Science:5,Command:4,Coalition:4,Society:3,Intelligence:2}[x.branch]??0)-x.days/35+(x.id==='fortress_lines'?3:0)-
      n.agendas.filter(k=>agendaById[k].branch===x.branch).length*.8
    const next=wanted??open.sort((a,b)=>weight(b)-weight(a))[0]?.id
    if(next)startAgenda(f,next)
  }
  while(n.slots.includes(null)){
    const score=(p:Project)=>-projectDays(f,p)/20+(p.mods.charge?2:0)+(p.mods.factory||p.mods.research?2.2:0)+(p.mods.attack||p.mods.defense||p.mods.infantry?2:0)+(p.mods.supplyRange?1:0)+(p.tab==='Salvage'?2:p.tab==='Space'||p.tab==='Naval'?-2:0)
    const p=projects.filter(p=>!projectBlock(f,p.id)).sort((a,b)=>score(b)-score(a))[0]
    if(!p)break
    startResearch(f,p.id)
  }
  if(!n.doctrine.land.choice)chooseDoctrine(f,'land','depth')
  if(!n.doctrine.air.choice)chooseDoctrine(f,'air','ground')
  if(!n.doctrine.sea.choice)chooseDoctrine(f,'sea','control')
  for(const s of ['land','air','sea'] as Service[])for(let i=0;i<4;i++)if(!stepBlock(f,s,i)&&(s!=='land'||f.industry!.xp>stepCost[n.doctrine[s].steps[i]]+20))buyStep(f,s,i)
  const spare=n.mandate-30
  for(const [k,i] of [['economy',1],['conscription',1],['defense',1],['economy',2],['conscription',2]] as const)
    if(n.laws[k]===i-1&&!lawBlock(f,k,i)&&spare>=laws[k].options[i].cost){enact(f,k,i);break}
  for(const id of ['steelworks','fortress','army','engineer','scientist','airchief','voice']){
    const x=advisers[id],used=n.advisers.filter(k=>!!advisers[k].chief===!!x.chief).length
    if(!n.advisers.includes(id)&&used<(x.chief?seats(f).chiefs:seats(f).cabinet)&&n.mandate>x.cost+20){hire(f,id);break}
  }
  const c=f.campaign!
  const try_=(id:string,when:boolean)=>{const d=decisions.find(x=>x.id===id)!;if(when&&!decisionBlock(f,d))decide(f,id)}
  try_('address',c.morale<50);try_('campaign',c.morale<60);try_('bonds',n.dollars<300);try_('talks',n.unity<45);try_('reserves',f.industry!.men<40000);try_('fortress',war&&n.mandate>90)
  if(n.crisis){
    const x=crises.find(q=>q.id===n.crisis!.id)!
    const i=x.options.map((o,j)=>({j,v:(o.grant.morale??0)*2+(o.grant.unity??0)+(o.grant.dollars??0)/300-(o.mandate??0)/25+(o.mods?1:0),ok:n.mandate>=(o.mandate??0)})).filter(o=>o.ok).sort((a,b)=>b.v-a.v)[0]
    if(i)resolve(f,i.j)
  }
}

/** Daily research. Hidden laboratories under occupation work at a fraction of the usual pace. */
export function study(f:Forces,pace:number){
  const n=f.nation!,speed=pace*(1+mod(f,'research'))
  n.slots.forEach((s,i)=>{
    if(!s)return
    s.days+=speed
    const p=projectById[s.id]
    if(s.days<projectDays(f,p))return
    n.research.push(p.id);n.slots[i]=null
    story(f,'Science',p.name+' completed',p.unlock?'Now available: '+p.unlock+'.':p.tab+' research delivers its results to the field.')
  })
}
export function nationDay(f:Forces,map:ProvinceMap){
  const n=f.nation!,e=f.industry!,c=f.campaign!,w=f.war,day=f.hour/24
  const expired=n.effects.filter(x=>x.until<=f.hour).length
  if(expired)n.effects=n.effects.filter(x=>x.until>f.hour)
  if(n.agenda){
    n.agenda.days++
    const x=agendaById[n.agenda.id]
    if(n.agenda.days>=x.days){
      n.agendas.push(x.id);delete n.agenda
      grant(f,x.grant)
      if(x.id===capstone)c.pledge=true
      story(f,'Home',x.name,(x.flavor?x.flavor+' ':'')+'The program is complete.')
    }
  }
  if(!n.agenda&&n.queue.length){
    const i=n.queue.findIndex(id=>!agendaBlock(f,id))
    if(i>=0)startAgenda(f,n.queue[i])
  }
  study(f,1)
  // Unity drifts toward the level its policies support. Occupied partners pull it down.
  const sites=Object.keys(e.sites),lost=w?w.occupied.filter(id=>e.sites[id]).length/sites.length:0
  const goal=Math.max(5,Math.min(95,55+mod(f,'unity')+(c.morale-50)*.2-lost*60))
  n.unity+=(goal-n.unity)*.04
  n.mandate=Math.min(400,n.mandate+Math.max(.4,2+mod(f,'mandate')+(n.unity-50)/50))
  n.command=Math.min(100,n.command+4+mod(f,'command'))
  const live=Object.entries(e.sites).filter(([id])=>!w?.occupied.includes(id)).map(([,s])=>s)
  const mine=f.divisions.filter(d=>d.strength&&controls(f,d))
  const gross=live.reduce((t,s)=>t+s.Civil,0)*(f.homeland?1:.3)*(1+mod(f,'dollars'))*(.7+n.unity/200)*(1-Math.min(.6,n.inflation/100))
  const upkeep=mine.length*.35+(f.air?.wings.filter(x=>x.mission!=='Reserve').length??0)*.6+(f.air?.fleets.length??0)*1.5
  n.income=gross-upkeep;n.dollars+=n.income
  n.inflation=Math.max(0,n.inflation+(n.dollars<0?.08:-.02))
  if(n.dollars<0&&day%7===0)morale(f,-1,'Unpaid wages')
  const drift=mod(f,'moraleGain')
  if(drift)morale(f,drift,drift>0?'Public programs':'Hardship')
  // Mastery follows what the forces actually do.
  if(w){
    const land=n.doctrine.land.mastery,air=n.doctrine.air.mastery,sea=n.doctrine.sea.mastery
    for(const b of w.battles)land[b.elvenAttack?1:0]+=1.5
    land[2]+=mine.filter(d=>d.move?.withdrawal).length*1.2
    const fed=mine.filter(d=>d.supply>=75).length/Math.max(1,mine.length)
    land[3]+=fed>.8?1.4:.4
    const flying=(m:string)=>f.air?.wings.filter(x=>x.mission===m&&x.planes).length??0
    air[0]+=flying('Superiority')*.3+flying('Intercept')*.3;air[1]+=flying('Ground support')*.5
    air[2]+=flying('Interdiction')*.5+flying('Strategic strike')*.6
    const sorties=(f.air?.wings.filter(x=>x.mission!=='Reserve').length??0)
    air[3]+=sorties*.12;n.xp.air+=Math.min(1.5,sorties*.07)
    const ships=f.air?.fleets.filter(x=>x.mission!=='In port')??[]
    sea[0]+=ships.filter(x=>x.mission==='Escort'||x.mission==='Patrol').length*.8
    sea[1]+=mine.filter(d=>d.move?.landing==='sea').length*6
    sea[2]+=ships.filter(x=>x.mission==='Carrier operations').length*1.5;sea[3]+=ships.length*.5
    n.xp.sea+=Math.min(1,ships.length*.15)
  }
  // Allied governments replace losses from their own resources.
  if(f.homeland&&w)for(const a of f.armies)if(!controls(f,a)){
    const quota=c.quota?.[a.id]??0
    for(const i of a.divisions){const d=f.divisions[i];if(d.supply>=50&&!d.battle)d.strength=Math.min(100,d.strength+1.6)}
    if(a.divisions.length<quota&&day%6===a.id%6){
      const hostile=held(f),near=a.divisions.map(i=>f.divisions[i].province).find(p=>!hostile.has(p))
      const at=near??map.provinces.find(p=>p.depot&&!hostile.has(p.id)&&c.homes?.[a.id]===p.state)?.id
      if(at&&(!w.battles.some(b=>b.province===at))){
        const id=f.divisions.length
        f.divisions.push({id,owner:a.owner,army:a.id,template:'infantry',province:at,name:(id+1)+' · Allied infantry',
          strength:70,cohesion:60,xp:0,pin:false,supply:100,entrench:0})
        a.divisions.push(id)
      }
    }
  }
  if(w&&n.crisis&&n.crisis.due<=f.hour){
    const x=crises.find(q=>q.id===n.crisis!.id)!
    delete n.crisis;morale(f,-4,'Unanswered crisis')
    story(f,'Home',x.name,'No decision came. The matter settled itself, badly.')
  }
  if(w&&!f.occupation&&!n.crisis&&day%28===0&&chance(n)<.75){
    const x=crises[n.events%crises.length]
    n.events+=1+Math.floor(chance(n)*2);n.crisis={id:x.id,due:f.hour+x.days*24}
    story(f,'Home',x.name,x.text)
  }
  refresh(f)
  if(n.assist)assistant(f)
}
