import {launchSites,occupation as cfg,openings,orders,type Cause,type Kind} from '../data/ops/occupation'
import {levels,lords} from '../data/ops/lords'
import {hosts} from '../data/ops/combat'
import {atlas,initAirSea} from './airsea'
import {loss} from './supply'
import type {Division,Forces} from './divisions'
import {initialize} from './industry'
import {distance,type ProvinceMap} from './map'
import {morale,story} from './nationState'
import {active,adjacent,enemy,held,initWar,random,report} from './warState'

export type Cell={net:number,heat:number,garrison:number,depot:number,shops:number,ready:number,free:boolean,shield:number,fed:number}
export type Task={id:number,kind:Kind,state:string,due:number,started:number}
export type Outcome={result:string,cause?:Cause,day:number,mode:Forces['mode'],seed:number,difficulty:string,
  morale:number,unity:number,inflation:number,dollars:number,exile:boolean,agendas:string[],research:string[],
  doctrine:Record<string,string|undefined>,laws:Record<string,number>,losses:number,civilians:number,
  cities:Record<string,boolean>,contaminated:string[],sites:Record<string,{civil:number,arsenal:number,shipyard:number}>,
  wrecks:string[],veterans:{name:string,xp:number}[],hostile:number,stage:number}
export type Occupation={
  stage:'Survive'|'Organize'|'Rise',cause:Cause,began:number,seed:number,supplies:number,anchor:number,
  veterans:{name:string,xp:number}[],cells:Record<string,Cell>,tasks:Task[],next:number,
  sweeps:{state:string,due:number}[],drive:{site:string,clue:number,taken:boolean},sites:{name:string,id:string}[],
  launch?:{site:string,due:number},rising?:{states:string[],due:number},spires:number,raids:number,held:number,risings:number,broken?:boolean,record?:Outcome
}

const links=new WeakMap<ProvinceMap,Record<string,string[]>>()
/** Land states that touch each other. */
export function neighbors(map:ProvinceMap,state:string){
  let all=links.get(map)
  if(!all){
    const sets:Record<string,Set<string>>={}
    for(const p of map.provinces)if(p.terrain!=='sea')for(const e of adjacent(map,p.id)){
      const s=map.byId[e.id].state
      if(s!==p.state)(sets[p.state]??=new Set()).add(s)
    }
    links.set(map,all=Object.fromEntries(Object.entries(sets).map(([k,v])=>[k,[...v]])))
  }
  return all[state]??[]
}
const lands=new WeakMap<ProvinceMap,string[]>()
export function landStates(map:ProvinceMap){
  let list=lands.get(map)
  if(!list)lands.set(map,list=Object.values(map.regions).filter(r=>r.kind!=='sea').map(r=>r.id))
  return list
}
const port=(map:ProvinceMap,state:string)=>map.regions[state].provinces.some(id=>map.byId[id].port)
const place=(map:ProvinceMap,state:string)=>map.regions[state].name

/** What one chapter leaves for the next. Pure, so any ending can write one. */
export function outcome(f:Forces,map:ProvinceMap):Outcome{
  const c=f.campaign!,n=f.nation!,e=f.industry!,w=f.war,taken=held(f)
  return {result:c.stage,cause:c.fall,day:Math.floor(f.hour/24),mode:f.mode,seed:c.seed,difficulty:n.difficulty,
    morale:Math.round(c.morale),unity:Math.round(n.unity),inflation:+n.inflation.toFixed(1),dollars:Math.round(n.dollars),exile:c.exile,
    agendas:[...n.agendas],research:[...n.research],doctrine:{land:n.doctrine.land.choice,air:n.doctrine.air.choice,sea:n.doctrine.sea.choice},
    laws:{...n.laws},losses:w?.losses??0,civilians:n.civilians,
    cities:Object.fromEntries(map.provinces.filter(p=>p.objective===50).map(p=>[p.id,!taken.has(p.id)])),
    contaminated:Object.keys(f.air?.fallout??{}),
    sites:Object.fromEntries(Object.entries(e.sites).map(([k,s])=>[k,{civil:s.Civil,arsenal:s.Arsenal,shipyard:s.Shipyard}])),
    wrecks:[...c.wrecks],hostile:f.hostile.length,stage:w?.adaptation??0,
    veterans:f.divisions.filter(d=>d.strength&&!enemy(d)).sort((a,b)=>b.xp-a.xp||b.strength-a.strength||a.id-b.id).slice(0,12).map(d=>({name:d.name,xp:d.xp}))}
}
/** Older saves ended without a recorded reason, so read it from the board. */
function reason(f:Forces,map:ProvinceMap):Cause{
  const taken=held(f)
  if(!f.divisions.some(d=>active(d)&&!enemy(d)))return 'Army'
  return map.provinces.every(p=>p.objective!==50||taken.has(p.id))?'Cities':'Morale'
}

/** Turn a lost war into an occupied Earth. The old armies stand down and the map changes hands. */
export function occupy(f:Forces,map:ProvinceMap){
  const c=f.campaign!
  if(c.stage!=='Defeat')throw Error('Only a lost war leads here')
  const cause=c.fall??=reason(f,map),open=openings[cause],record=c.record??=outcome(f,map)
  const level=levels[f.nation!.difficulty],old=f.war!
  f.hour=Math.ceil(f.hour/24)*24+cfg.calm*24
  const o:Occupation={stage:'Survive',cause,began:f.hour,seed:c.seed+17,supplies:open.supplies,anchor:0,
    veterans:record.veterans.slice(0,open.veterans).map(v=>({...v})),cells:{},tasks:[],next:1,sweeps:[],
    drive:{site:'',clue:0,taken:false},sites:[],spires:0,raids:0,held:0,risings:0}
  const land=map.provinces.filter(p=>p.terrain!=='sea'),home=map.byId[c.capital].state
  // Spires: those that stand, one over each mega city, then wherever the net is thinnest.
  const spires:string[]=[]
  const far=(id:string,km:number)=>spires.every(s=>distance(map.byId[s].center,map.byId[id].center)>km)
  for(const p of land)if(p.objective===50)spires.push(p.id)
  for(const s of old.spires)if(spires.length<cfg.spires&&far(s,1500))spires.push(s)
  const size=new Map<string,Set<string>>()
  for(const p of land){const k=map.landmass![p.id];(size.get(k)??size.set(k,new Set()).get(k)!).add(p.state)}
  const rest=land.filter(p=>p.objective>=5&&p.objective<50&&size.get(map.landmass![p.id])!.size>=6)
  while(spires.length<cfg.spires){
    const gap=(id:string)=>Math.min(...spires.map(s=>distance(map.byId[s].center,map.byId[id].center)))
    const best=[...rest].map(p=>({id:p.id,v:gap(p.id)})).sort((a,b)=>b.v-a.v||a.id.localeCompare(b.id))[0]
    if(!best||best.v<800)break
    spires.push(best.id)
  }
  // Which states the resistance can already reach.
  const start=new Map<string,number>(),free=new Set<string>()
  const near=landStates(map).filter(s=>!map.regions[s].provinces.some(id=>spires.includes(id)))
  const km=(a:string,b:string)=>distance(map.regions[a].center,map.regions[b].center)
  const reach=[...near].sort((a,b)=>km(a,home)-km(b,home)||a.localeCompare(b))
  if(cause==='Morale')for(const s of reach.slice(0,3))start.set(s,24)
  if(cause==='Cities'){
    const harbors=reach.filter(s=>port(map,s)).slice(0,3)
    for(const s of harbors){free.add(s);start.set(s,45)}
    for(const s of harbors)for(const x of neighbors(map,s))if(near.includes(x)&&!start.has(x)&&start.size<6)start.set(x,14)
  }
  if(cause==='Army')for(const s of reach){
    if(start.size>=4)break
    if([...start.keys()].every(x=>km(x,s)>900))start.set(s,28)
  }
  for(const s of landStates(map)){
    const ps=map.regions[s].provinces.map(id=>map.byId[id]),value=ps.reduce((n,p)=>n+p.objective,0)
    const guard=(ps.some(p=>p.objective===50)?5:0)+(ps.some(p=>spires.includes(p.id))?2:0)+(value>=30?1:0)
    o.cells[s]={net:start.get(s)??0,heat:cause==='Morale'&&start.has(s)?26:start.has(s)?10:0,garrison:free.has(s)?0:guard,depot:60+Math.min(40,value),
      shops:start.has(s)?cause==='Morale'?2:1:0,ready:0,free:free.has(s),shield:0,fed:0}
  }
  // Thin patrols take whatever is left of the garrison pool, richest ground first.
  let pool=Math.round(cfg.hosts*level.size)-Object.values(o.cells).reduce((n,x)=>n+x.garrison,0)
  const worth=(s:string)=>map.regions[s].provinces.reduce((n,id)=>n+map.byId[id].objective,0)
  for(const s of [...landStates(map)].sort((a,b)=>worth(b)-worth(a)||a.localeCompare(b))){
    if(pool<=0)break
    if(!free.has(s)){o.cells[s].garrison++;pool--}
  }
  const quiet=spires.filter(s=>map.byId[s].objective<50)
  o.drive.site=quiet[Math.floor(random(o)*quiet.length)]??spires[0]
  o.cells[map.byId[o.drive.site].state].garrison+=2
  o.sites=launchSites.map(x=>({name:x.name,id:[...land].sort((a,b)=>distance(a.center,[...x.at])-distance(b.center,[...x.at]))[0].id}))
  o.spires=spires.length

  // One command from here on. Ids restart because the old order of battle no longer exists.
  delete f.plans;delete f.intel;delete f.homeland;delete c.warning
  f.divisions=[]
  for(const a of f.armies)a.divisions=[]
  f.hostile=land.filter(p=>!free.has(p.state)).map(p=>p.id)
  o.held=f.hostile.length
  const w=initWar(f,c.capital)
  w.seed=c.seed+5;w.adaptation=old.adaptation;w.spires=spires;w.occupied=landStates(map).filter(s=>!free.has(s));w.fuel=0
  for(const s of spires)w.landings[s]=f.hour
  initialize(f,map,landStates(map))
  const e=f.industry!
  for(const k of Object.keys(e.stock) as (keyof typeof e.stock)[])e.stock[k]=0
  e.men=0;e.fuel=0;e.xp=60
  initAirSea(f,map)
  f.air!.wings=[];f.air!.fleets=cause==='Cities'?f.air!.fleets.slice(0,2):[]
  for(const x of f.air!.fleets)x.strength=55
  const n=f.nation!
  delete n.agenda;delete n.crisis;n.queue=[];n.effects=[];n.dollars=0;n.ledger=[]
  c.stage='Occupied';c.morale=open.trust;c.brief=open.leader
  f.occupation=o
  story(f,'Home','UNDER OCCUPATION',open.text)
  return o
}

/** Teams that can carry out orders at once. */
export const teams=(o:Occupation)=>Math.min(10,3+Math.floor(Object.values(o.cells).reduce((n,x)=>n+(x.free?30:x.net),0)/130))
export const known=(o:Occupation)=>o.drive.taken||o.drive.clue>=100
/** Chance that a raid or rescue succeeds. */
export const chances=(o:Occupation,state:string,kind:Kind)=>{
  const x=o.cells[state]
  return Math.max(.1,Math.min(.92,(kind==='rescue'?.5:.42)+x.net/180-x.garrison*.05-Math.max(0,x.heat-20)/160))
}
export function orderBlock(f:Forces,map:ProvinceMap,kind:Kind,state:string):string{
  const o=f.occupation!,x=o.cells[state],spec=orders[kind]
  if(!x)return 'Choose a land state'
  if(x.free)return place(map,state)+' is already free'
  if(o.tasks.some(t=>t.state===state&&t.kind===kind))return 'Already under way here'
  if(kind==='network'){
    if(x.net>=100)return 'Network complete'
    if(!x.net){
      const linked=neighbors(map,state).some(s=>o.cells[s].free||o.cells[s].net>=25)
      const sea=port(map,state)&&landStates(map).some(s=>(o.cells[s].free||o.cells[s].net>=35)&&port(map,s))
      if(!linked&&!sea)return 'No contact. Build a neighbor to 25 first, or link two ports'
    }
  }else if(x.net<spec.net)return 'Needs network '+spec.net
  if(o.stage==='Survive'&&(kind==='raid'||kind==='muster'))return 'Opens once three states reach network '+cfg.organize.net
  if(kind==='workshop'&&x.shops+Number(o.tasks.some(t=>t.state===state&&t.kind==='workshop'))>=4)return 'No more hiding places'
  if(kind==='aid'&&f.campaign!.morale>=50)return 'Trust is already 50 or higher'
  if(kind==='listen'&&known(o))return 'The drive has been found'
  if(kind==='raid'&&x.depot<25)return 'The depot is nearly empty'
  if(kind==='muster'&&!x.shops)return 'Needs a workshop'
  if(kind==='muster'&&x.ready>=6)return 'No more room to hide troops'
  if(o.tasks.length>=teams(o))return 'All teams are busy'
  return o.supplies<spec.supplies?'Needs '+spec.supplies+' supplies':''
}
export function give(f:Forces,map:ProvinceMap,kind:Kind,state:string){
  const err=orderBlock(f,map,kind,state)
  if(err)throw Error(err)
  const o=f.occupation!
  o.supplies-=orders[kind].supplies
  if(kind==='ground')o.cells[state].shield=f.hour+(orders.ground.days+8)*24
  o.tasks.push({id:o.next++,kind,state,started:f.hour,due:f.hour+orders[kind].days*24})
}
const warm=(x:Cell,n:number)=>{x.heat=Math.max(0,Math.min(100,x.heat+n))}

function finish(f:Forces,map:ProvinceMap,t:Task){
  const o=f.occupation!,x=o.cells[t.state],name=place(map,t.state),spec=orders[t.kind]
  if(x.free)return
  if(t.kind==='raid'||t.kind==='rescue'){
    const won=random(o)<chances(o,t.state,t.kind)
    if(!won){
      warm(x,spec.heat+8);x.net=Math.max(0,x.net-12);morale(f,-1.5,'Failed operations')
      report(f,spec.name+' failed in '+name);return
    }
    warm(x,spec.heat)
    if(t.kind==='raid'){
      const loot=Math.round(10+x.depot*.25)
      o.supplies+=loot;x.depot=Math.max(0,x.depot-45);o.raids++
      o.anchor=Math.max(0,o.anchor-cfg.anchorRaid)
      for(const s of neighbors(map,t.state))warm(o.cells[s],6)
      morale(f,3.5,'Successful raids')
      report(f,'Depot raided in '+name+' · '+loot+' supplies taken')
      if(o.raids===1||o.raids%5===0)story(f,'War','Depot burns in '+name,'No one claimed it. By morning everyone knew.')
    }else{
      morale(f,3,'Prisoners freed')
      o.veterans.push({name:['Night','River','Harbor','Winter','Signal','Iron'][o.next%6]+' column',xp:2})
      report(f,'Prisoners freed in '+name)
    }
    return
  }
  warm(x,spec.heat)
  if(t.kind==='network'){
    const fresh=!x.net
    x.net=Math.min(100,x.net+(fresh?16:13))
    if(fresh)report(f,'First contact with cells in '+name)
  }
  if(t.kind==='workshop')x.shops++
  if(t.kind==='aid'){
    // Food keeps hope alive. It does not win a war, and one town cannot be fed twice.
    const again=x.fed>f.hour?.5:1
    x.fed=f.hour+60*24
    f.campaign!.morale=Math.min(50,f.campaign!.morale+3.2*again)
  }
  if(t.kind==='decoy'){
    const to=[...neighbors(map,t.state)].filter(s=>!o.cells[s].free).sort((a,b)=>o.cells[a].net-o.cells[b].net||a.localeCompare(b))[0]
    if(to){
      warm(o.cells[to],18)
      if(x.garrison>0&&o.stage!=='Rise'){x.garrison--;o.cells[to].garrison++}
    }
  }
  if(t.kind==='listen'){
    o.drive.clue=Math.min(100,o.drive.clue+(map.regions[t.state].provinces.some(id=>f.war!.spires.includes(id))?22:12))
    if(o.drive.clue>=100){
      const p=map.byId[o.drive.site]
      report(f,'The drive is held at '+p.name)
      story(f,'Science','They kept it','Intercepts from a dozen towns agree. The interstellar drive is under guard at '+p.name+', '+place(map,p.state)+'.')
    }
  }
  if(t.kind==='muster'){x.ready++;report(f,'A division stands ready in '+name)}
}

function sweep(f:Forces,map:ProvinceMap,state:string){
  const o=f.occupation!,x=o.cells[state],name=place(map,state)
  if(x.free)return
  const blunt=x.shield>f.hour?.3:1,hurt=(cfg.sweep.base+x.heat*cfg.sweep.scale)*blunt
  x.net=Math.max(0,x.net-hurt);warm(x,-34)
  if(blunt===1){
    x.shops=Math.floor(x.shops/2);x.ready=Math.floor(x.ready*.6)
    morale(f,-2.2,'Reprisals')
  }else morale(f,-.5,'Reprisals')
  o.tasks=o.tasks.filter(t=>t.state!==state||t.kind==='ground')
  if(o.stage!=='Rise'){
    const from=neighbors(map,state).filter(s=>o.cells[s].garrison>1).sort((a,b)=>o.cells[b].garrison-o.cells[a].garrison)[0]
    if(from){o.cells[from].garrison--;x.garrison++}
  }
  report(f,(blunt<1?'Sweep found little in ':'Sweep tore through ')+name)
  if(blunt===1)story(f,'Home','Doors broken in '+name,x.net<5?'The network there is gone. Some of the names were on a list.':'Whole streets were emptied. Part of the network survived.')
}

/** Everything hidden, in every stage: work, attention, sweeps, trust and the Anchor. */
function shadowDay(f:Forces,map:ProvinceMap){
  const o=f.occupation!,days=(f.hour-o.began)/24,level=levels[f.nation!.difficulty].size
  for(const t of o.tasks.filter(t=>t.due<=f.hour))finish(f,map,t)
  o.tasks=o.tasks.filter(t=>t.due>f.hour&&!o.cells[t.state].free)
  for(const [s,x] of Object.entries(o.cells)){
    x.depot=Math.min(100,x.depot+.6)
    if(x.free){o.supplies+=o.stage==='Rise'?.14:.7;continue}
    // Free neighbors shelter and arm the cells next door.
    if(o.stage==='Rise'&&x.net<60&&neighbors(map,s).some(k=>o.cells[k].free))x.net+=.7
    if(!x.net&&!x.heat)continue
    const busy=o.tasks.some(t=>t.state===s&&t.kind!=='ground')
    x.heat=Math.max(x.shops*6+x.net*.22,x.heat-(busy?.6:1.3))
    if(x.net>=20&&x.heat<40)x.net=Math.min(100,x.net+.22*(.5+f.campaign!.morale/100))
    if(x.heat>70)x.net=Math.max(0,x.net-.5)
    o.supplies+=x.shops*.42+x.net*.002
    const cap=2+Math.floor(days/120),risk=(x.heat-cfg.sweep.heat+6)/100*.12*level*(x.garrison>=1?1:.45)
    if(x.net>0&&x.heat>=cfg.sweep.heat&&o.sweeps.length<cap&&!o.sweeps.some(q=>q.state===s)&&random(o)<risk){
      o.sweeps.push({state:s,due:f.hour+cfg.sweep.notice*24})
      report(f,'Sweep forming around '+place(map,s))
    }
  }
  o.supplies=Math.min(400,o.supplies)
  for(const q of o.sweeps.filter(q=>q.due<=f.hour))sweep(f,map,q.state)
  o.sweeps=o.sweeps.filter(q=>q.due>f.hour&&!o.cells[q.state].free)
  morale(f,-(cfg.decay+days*cfg.decayGrowth)*(o.stage==='Rise'?.5:1),'Life under occupation')
  const before=o.anchor
  o.anchor=Math.min(100,o.anchor+cfg.anchor*(o.stage==='Rise'?.5:1)*(.6+.4*f.war!.spires.length/Math.max(1,o.spires)))
  for(const k of [50,75,90])if(before<k&&o.anchor>=k)
    story(f,'Science','The Anchor is '+k+'% complete','When it closes, Earth joins the other worlds and nobody will be able to leave. Raids and fallen Spires set it back.')
  if(o.stage==='Survive'&&Object.values(o.cells).filter(x=>x.free||x.net>=cfg.organize.net).length>=cfg.organize.states+Number(o.cause==='Cities')*2){
    o.stage='Organize';f.campaign!.brief='The cells are talking to each other. Raid, muster and prepare a rising.'
    story(f,'Home','One network','For the first time since the surrender, a message crossed three borders and came back answered.')
  }
}

/** States that could rise together with this one, and why it cannot yet. */
export function risingBlock(f:Forces,map:ProvinceMap,states:string[]){
  const o=f.occupation!,late=o.stage==='Rise'
  if(o.stage==='Survive')return 'Link three states first'
  if(o.rising)return 'A rising is already set'
  if(!states.length)return 'Choose the states that will rise'
  const weak=states.find(s=>o.cells[s].free||o.cells[s].net<cfg.rising.net)
  if(weak)return place(map,weak)+(o.cells[weak].free?' is already free':' needs network '+cfg.rising.net)
  const ready=states.reduce((n,s)=>n+o.cells[s].ready,0),need=late?cfg.rising.late:cfg.rising.ready
  if(ready<need)return 'Needs '+need+' hidden divisions, has '+ready
  if(late)return ''
  if(states.length<cfg.rising.states)return 'Needs '+cfg.rising.states+' states'
  const seen=[states[0]]
  for(const s of seen)for(const x of neighbors(map,s))if(states.includes(x)&&!seen.includes(x))seen.push(x)
  return seen.length<states.length?'The states must border one another':''
}
export function callRising(f:Forces,map:ProvinceMap,states:string[]){
  const err=risingBlock(f,map,states)
  if(err)throw Error(err)
  f.occupation!.rising={states:[...states],due:f.hour+cfg.rising.notice*24}
  report(f,'The rising is set for day '+(Math.floor(f.hour/24)+1+cfg.rising.notice))
}

function garrisons(f:Forces,map:ProvinceMap){
  const o=f.occupation!,w=f.war!
  w.bands=w.spires.map((_,i)=>({id:i,lord:i%lords.length,since:f.hour,landed:f.hour}))
  const extra=new Map<string,number>()
  for(const [s,x] of Object.entries(o.cells)){
    if(x.free)continue
    const ps=map.regions[s].provinces.map(id=>map.byId[id])
      .sort((a,b)=>Number(w.spires.includes(b.id))-Number(w.spires.includes(a.id))||b.objective-a.objective||b.port+b.depot-a.port-a.depot||a.id.localeCompare(b.id))
    const land=map.landmass!
    // Each warband belongs to one landmass, so it never waits for hosts across an ocean.
    const mass=land[ps[0].id],near=w.spires.map((id,i)=>({i,id,km:distance(map.byId[id].center,ps[0].center)})).filter(q=>land[q.id]===mass).sort((a,b)=>a.km-b.km)[0]
    let band=near?.i??extra.get(mass)
    if(band===undefined&&x.garrison){
      band=w.bands.length;extra.set(mass,band)
      w.bands.push({id:band,lord:band%lords.length,since:f.hour,landed:f.hour})
    }
    for(let i=0;i<x.garrison;i++)host(f,ps[Math.floor(i/2)%ps.length].id,band!,55+x.depot*.45,i)
  }
}
function host(f:Forces,province:string,band:number,strength:number,i:number){
  const kind=[0,0,1,2][i%4],h=hosts[kind],id=f.divisions.length
  f.divisions.push({id,owner:'Elven',army:-1,host:kind,band,landed:f.hour,name:h.name+' host '+(id+1),template:h.base,province,
    cohesion:90,strength:Math.min(100,strength),supply:100,entrench:4,xp:1,pin:false})
}
function troops(f:Forces,map:ProvinceMap,province:string,template:Division['template'],name:string,xp:number,strength:number){
  // Fighters join an army that is already nearby, so no command is split by an ocean.
  const land=map.landmass!,away=(a:Forces['armies'][number])=>{
    const at=f.divisions[a.divisions[0]].province
    return distance(map.byId[at].center,map.byId[province].center)+(land[at]===land[province]?0:20000)
  }
  const local=f.armies.filter(a=>a.divisions.length&&a.divisions.length<22).sort((x,y)=>away(x)-away(y))[0]
  const a=local&&away(local)<3000?local:f.armies.find(a=>!a.divisions.length)??local??f.armies[0]
  const id=f.divisions.length
  f.divisions.push({id,owner:a.owner,army:a.id,template,province,name:(id+1)+' · '+name,strength,cohesion:85,xp,pin:false,supply:100,entrench:3})
  a.divisions.push(id)
}

/** The chosen states throw off the occupation. Garrisons keep the ground they stand on. */
function rise(f:Forces,map:ProvinceMap){
  const o=f.occupation!,w=f.war!,c=f.campaign!,states=o.rising!.states.filter(s=>o.cells[s].net>=30)
  delete o.rising
  if(!states.length||!states.some(s=>o.cells[s].ready)){
    morale(f,-6,'A rising betrayed');report(f,'The rising was broken before it began');return
  }
  const first=o.stage!=='Rise'
  if(first){
    o.stage='Rise';o.risings++
    f.divisions=[]
    for(const a of f.armies)a.divisions=[]
    delete f.plans
    garrisons(f,map)
    w.started=f.hour;w.ai=true;w.fuel=Math.max(w.fuel,5000);f.industry!.fuel=w.fuel
    f.industry!.men+=45000
    f.nation!.dollars=Math.max(300,f.nation!.dollars)
  }
  const manned=new Set(f.divisions.filter(d=>active(d)&&enemy(d)).map(d=>d.province))
  const freed=new Set<string>()
  for(const s of states)for(const id of map.regions[s].provinces)if(!manned.has(id))freed.add(id)
  f.hostile=f.hostile.filter(id=>!freed.has(id))
  const value=(id:string)=>{const p=map.byId[id];return p.port*6+p.depot*5+p.objective}
  for(const s of states){
    const x=o.cells[s],ground=map.regions[s].provinces.filter(id=>freed.has(id)).sort((a,b)=>value(b)-value(a)||a.localeCompare(b))
    if(!ground.length)continue
    for(let i=0;i<x.ready;i++){
      const v=o.veterans.shift()
      troops(f,map,ground[i%Math.min(3,ground.length)],'infantry',v?.name.replace(/^\d+ · /,'')??'Resistance division',v?.xp??1,85)
    }
    for(let i=0;i<Math.floor(x.net/25);i++)troops(f,map,ground[(i+1)%ground.length],'guard','Militia',0,80)
    x.ready=0
  }
  if(first){
    const seat=[...freed].sort((a,b)=>value(b)-value(a)||a.localeCompare(b))[0]
    if(seat)c.capital=w.capital=seat
  }
  // Captured stores keep the first weeks supplied.
  for(const id of freed)if(map.byId[id].depot)w.stock[id]=400
  claim(f,map)
  o.held=f.hostile.length
  w.updated=-1
  c.brief='The rising has begun. Hold what you free, then break the Spires.'
  morale(f,first?14:6,'The rising')
  story(f,'War',first?'THE RISING':'Another front opens in '+place(map,states[0]),first?
    'At one hour, in '+states.length+' states, every light went out. When they came back on, the flags had changed.':'They heard it could be done.')
}
/** Mark states whose value is mostly in Earth hands as free, and collect what they bring. */
function claim(f:Forces,map:ProvinceMap){
  const o=f.occupation!,w=f.war!,e=f.industry!,taken=held(f)
  const count:Record<string,number>={}
  for(const d of f.divisions)if(enemy(d)&&d.strength){const s=map.byId[d.province].state;count[s]=(count[s]??0)+1}
  w.occupied=[]
  for(const [s,x] of Object.entries(o.cells)){
    const ps=map.regions[s].provinces,total=ps.reduce((n,id)=>n+map.byId[id].objective+1,0)
    const lost=ps.reduce((n,id)=>n+(taken.has(id)?map.byId[id].objective+1:0),0)*2>total
    if(lost)w.occupied.push(s)
    x.garrison=count[s]??0
    if(lost&&x.free){x.free=false;x.net=Math.max(20,x.net*.6);x.heat=30}
    if(!lost&&!x.free){
      x.free=true
      // Volunteers and hidden arms, once per liberation and scaled by the network that prepared it.
      const share=.5+x.net/100
      e.men+=Math.round(9000*share);w.fuel+=250*share
      for(const [k,n] of [['rifles',5200],['weapons',330],['stores',110],['guns',14],['trucks',60]] as const)e.stock[k]=(e.stock[k]??0)+Math.round(n*share)
    }
  }
}

/** Every eighth liberated harbor puts another squadron back to sea. */
function harbors(f:Forces,map:ProvinceMap){
  const o=f.occupation!,a=f.air!,taken=held(f)
  const ports=map.provinces.filter(p=>p.port&&!taken.has(p.id)&&atlas(map).ports[p.id]).sort((x,y)=>y.port-x.port||x.id.localeCompare(y.id))
  if(a.fleets.length>=Math.min(5,Math.floor(new Set(ports.map(p=>p.state)).size/8)))return
  const berth=ports.find(p=>!a.fleets.some(x=>x.port===p.id))
  if(!berth)return
  const id=a.fleets.length
  a.fleets.push({id,name:['Harbor','Tide','Storm','Lantern','Homeward'][id]+' Squadron',escorts:12,capitals:2,carriers:0,transports:12,
    port:berth.id,sea:map.byId[atlas(map).ports[berth.id][0]].state,mission:o.stage==='Rise'?'Patrol':'In port',strength:70})
  report(f,'A squadron puts to sea from '+berth.name)
}

/** Empty ground next to free land opens its gates if anyone there is listening. */
function gates(f:Forces,map:ProvinceMap){
  const o=f.occupation!,w=f.war!,taken=held(f)
  const guards=[...new Set(f.divisions.filter(d=>enemy(d)&&d.strength).map(d=>d.province))].map(id=>map.byId[id].center)
  // A Spire nobody defends is pulled down by the people living under it.
  for(const id of [...w.spires])if((o.broken||o.cells[map.byId[id].state].net>=20)&&!guards.some(c=>distance(c,map.byId[id].center)<320)){
    w.spires=w.spires.filter(s=>s!==id);delete w.landings[id];w.updated=-1
    report(f,'Undefended Spire pulled down at '+map.byId[id].name)
  }
  const near=[...guards,...w.spires.map(id=>map.byId[id].center)]
  const open=new Set(f.hostile.filter(id=>{
    const x=o.cells[map.byId[id].state]
    return x.net>=25&&adjacent(map,id).some(e=>!taken.has(e.id))&&!near.some(c=>distance(c,map.byId[id].center)<(x.net>=40?260:400))
  }))
  if(!open.size)return 0
  f.hostile=f.hostile.filter(id=>!open.has(id))
  for(const id of open)delete w.capture[id]
  w.updated=-1
  report(f,open.size+' provinces open their gates near '+map.byId[[...open][0]].name)
  return open.size
}
/** Quiet garrisons send hosts toward the nearest fighting, and each Spire slowly raises more. */
function respond(f:Forces,map:ProvinceMap){
  const w=f.war!,taken=held(f),day=Math.floor((f.hour-w.started)/24),level=levels[f.nation!.difficulty].size
  const live=f.divisions.filter(d=>enemy(d)&&active(d))
  if(day%3===0){
    const front=new Set<number>()
    for(const d of live)if(adjacent(map,d.province).some(e=>!taken.has(e.id)))front.add(d.band??0)
    const land=map.landmass!
    for(const band of front){
      const lead=live.find(d=>d.band===band&&adjacent(map,d.province).some(e=>!taken.has(e.id)))!
      const spare=live.filter(d=>!front.has(d.band??0)&&!d.battle&&land[d.province]===land[lead.province]&&!w.spires.includes(d.province)&&map.byId[d.province].objective<50)
        .map(d=>({d,km:distance(map.byId[d.province].center,map.byId[lead.province].center)})).filter(x=>x.km<4000).sort((a,b)=>a.km-b.km)
      for(const x of spare.slice(0,6))x.d.band=band
    }
  }
  const o=f.occupation!,cells=Object.values(o.cells)
  if(!o.broken&&cells.filter(x=>x.free).length>=cells.length*cfg.breaking){
    o.broken=true
    f.campaign!.brief='The occupation is breaking. Isolated hosts are withering.'
    story(f,'War','THE OCCUPATION BREAKS','Most of Earth is free. The Spires that remain no longer answer one another, and nothing new comes down them.')
  }
  if(o.broken)for(const d of live)if(!d.battle)loss(f,d,cfg.wither,'Withered')
  if(day&&!o.broken&&day%cfg.raise===0){
    let room=Math.round(cfg.reserve*level)-live.length
    w.spires.forEach((id,i)=>{if(room-->0&&taken.has(id)){
      const at=live.filter(d=>d.province===id).length
      if(at<(map.byId[id].objective===50?7:4))host(f,id,w.bands.find(b=>live.some(d=>d.band===b.id&&d.province===id))?.id??i%w.bands.length,100,day+i)
    }})
  }
}

export function launchBlock(f:Forces,site:string){
  const o=f.occupation!
  if(o.launch)return 'Launch preparations are under way'
  if(!o.drive.taken)return 'Take the drive first'
  return held(f).has(site)?'Free the launch site first':''
}
export function launch(f:Forces,map:ProvinceMap,site:string){
  const err=launchBlock(f,site)
  if(err)throw Error(err)
  f.occupation!.launch={site,due:f.hour+cfg.launch*24}
  report(f,'Launch preparations begin at '+map.byId[site].name)
}
function end(f:Forces,map:ProvinceMap,stage:'Liberation'|'Escape'|'Silence',brief:string,title:string,text:string){
  const c=f.campaign!
  c.stage=stage;c.brief=brief
  story(f,stage==='Silence'?'Home':'War',title,text)
  f.occupation!.record=outcome(f,map)
}

export function occupationHour(f:Forces,map:ProvinceMap,run:{war:()=>void,day:()=>void,study:()=>void}){
  const o=f.occupation!,c=f.campaign!,w=f.war!
  if(o.stage==='Rise')run.war()
  else f.hour++
  if(f.hour%24)return
  if(o.stage==='Rise'){
    run.day()
    if((f.hour-w.started)%72===0)gates(f,map)
    claim(f,map);respond(f,map);harbors(f,map)
    const change=o.held-f.hostile.length
    if(change)morale(f,Math.max(-1.5,Math.min(.8,change*(change>0?.03:.07))),change>0?'Ground freed':'Ground lost')
    o.held=f.hostile.length
    const fallen=towersDown(o,w.spires.length)
    if(fallen){
      o.anchor=Math.max(0,o.anchor-cfg.anchorSpire*fallen);morale(f,6*fallen,'Spire destroyed')
      story(f,'War','A Spire comes down','People walked for days to stand where it had been. '+w.spires.length+' remain.')
    }
    if(!o.drive.taken&&!held(f).has(o.drive.site)){
      o.drive.taken=true;o.drive.clue=100
      report(f,'The interstellar drive is in our hands')
      story(f,'Science','WE HAVE THE DRIVE','Crews loaded it at '+map.byId[o.drive.site].name+' under fire. It hums when nobody is touching it.')
    }
    if(o.launch){
      if(held(f).has(o.launch.site)){report(f,'Launch site lost at '+map.byId[o.launch.site].name);delete o.launch}
      else if(o.launch.due<=f.hour){
        end(f,map,'Escape','The drive has left Earth.','LIFTOFF','One ship cleared the atmosphere. Below it, the lights of occupied Earth went out one city at a time, on purpose, to say goodbye.');return
      }
    }
    const cities=map.provinces.filter(p=>p.objective===50&&!held(f).has(p.id)).length
    if(o.drive.taken&&!w.spires.length&&cities>=cfg.liberate){
      end(f,map,'Liberation','Earth is free.','EARTH RISES','The last Spire is down. Nobody signed anything this time.');return
    }
    if(!f.divisions.some(d=>d.strength&&!enemy(d))){
      // A failed rising scatters the movement. It does not end it.
      o.stage='Organize';w.ai=false;w.battles=[];delete o.launch
      const land=map.provinces.filter(p=>p.terrain!=='sea').map(p=>p.id)
      f.hostile=land
      claim(f,map)
      for(const x of Object.values(o.cells)){x.heat=Math.min(100,x.heat+15);x.ready=0}
      f.divisions=[]
      for(const a of f.armies)a.divisions=[]
      morale(f,-12,'The rising was crushed')
      c.brief='The rising was crushed. Rebuild the networks and try again.'
      story(f,'War','THE RISING IS BROKEN','The survivors went back underground. They took what they learned with them.')
    }
  }else run.study()
  shadowDay(f,map)
  if(o.rising&&o.rising.due<=f.hour)rise(f,map)
  if(f.nation!.assist)assistOccupation(f,map)
  const alive=o.stage==='Rise'||Object.values(o.cells).some(x=>x.free||x.net>=5)
  if(o.anchor>=100)end(f,map,'Silence','The Anchor has closed.','THE SKY CLOSES','The stars are different tonight. Nobody on Earth will see the old ones again.')
  else if(!c.morale)end(f,map,'Silence','Nobody answers any more.','SILENCE','The last radio played music for an hour, and then it did not.')
  else if(!alive)end(f,map,'Silence','Every network is gone.','SILENCE','The last radio played music for an hour, and then it did not.')
}
function towersDown(o:Occupation,now:number){
  const fallen=Math.max(0,o.spires-now)
  o.spires=now
  return fallen
}

/** Staff policy for the shadow war. "hide" and "raid" exist to prove that neither extreme works. */
export function assistOccupation(f:Forces,map:ProvinceMap,style:'mixed'|'hide'|'raid'='mixed'){
  const o=f.occupation!,c=f.campaign!
  const attempt=(k:Kind,s:string)=>{if(orderBlock(f,map,k,s))return false;give(f,map,k,s);return true}
  const mine=()=>Object.entries(o.cells).filter(([,x])=>!x.free&&x.net>0).sort((a,b)=>b[1].net-a[1].net||a[0].localeCompare(b[0]))
  // Landmasses with a Spire and no free ground need a rising of their own.
  const land=map.landmass!,lonely=new Set(o.stage==='Rise'?f.war!.spires.map(id=>land[id]):[])
  if(o.stage==='Rise')for(const p of map.provinces)if(p.terrain!=='sea'&&!held(f).has(p.id))lonely.delete(land[p.id])
  const swept=(s:string)=>o.sweeps.some(q=>q.state===s)
  if(style!=='raid')for(const [s,x] of mine())if((swept(s)||x.heat>=44)&&x.shield<=f.hour)attempt('ground',s)
  if(style==='mixed'&&!o.rising&&o.stage!=='Survive'){
    const strong=mine().filter(([,x])=>x.net>=cfg.rising.net+3).map(([s])=>s)
    if(o.stage==='Rise'){
      const next=strong.find(s=>o.cells[s].ready>=cfg.rising.late&&o.cells[s].ready>=o.cells[s].garrison)
      if(next&&!risingBlock(f,map,[next]))callRising(f,map,[next])
    }else for(const s of strong){
      const group=[s]
      for(const x of group)for(const k of neighbors(map,x))if(strong.includes(k)&&!group.includes(k)&&group.length<7)group.push(k)
      const ready=group.reduce((n,k)=>n+o.cells[k].ready,0)
      if(group.length>=4&&ready>=10&&!risingBlock(f,map,group)){callRising(f,map,group);break}
    }
  }
  for(let i=teams(o)-o.tasks.length;i>0;i--){
    const list=mine().filter(([s])=>!swept(s)),cool=list.filter(([,x])=>x.heat<38)
    const total=(k:Kind)=>o.tasks.filter(t=>t.kind===k).length
    if(style==='raid'){
      if(list.some(([s])=>attempt('raid',s)))continue
      if([...list].reverse().some(([s])=>attempt('network',s)))continue
      break
    }
    if(c.morale<34&&total('aid')<2&&cool.some(([s,x])=>x.fed<=f.hour&&attempt('aid',s)))continue
    if(style==='mixed'){
      if(total('raid')<2&&o.supplies<160&&cool.some(([s,x])=>x.heat<16&&x.net>=48&&chances(o,s,'raid')>=.58&&attempt('raid',s)))continue
      if(!known(o)&&o.stage!=='Survive'&&!total('listen')&&cool.some(([s])=>attempt('listen',s)))continue
      if(cool.some(([s,x])=>x.ready<4&&x.net>=55&&attempt('muster',s)))continue
    }
    if(o.supplies>16&&cool.some(([s,x])=>x.shops<2&&attempt('workshop',s)))continue
    if(list.length<(o.stage==='Rise'?14:8)||!cool.length){
      const next=landStates(map).filter(s=>!o.cells[s].free&&!o.cells[s].net&&!orderBlock(f,map,'network',s))
        .map(s=>({s,v:neighbors(map,s).filter(k=>o.cells[k].free||o.cells[k].net>20).length*3-o.cells[s].garrison*2+(lonely.has(land[map.regions[s].provinces[0]])?8:0)})).sort((a,b)=>b.v-a.v||a.s.localeCompare(b.s))[0]
      if(next&&total('network')<3&&attempt('network',next.s))continue
    }
    if([...cool].filter(([,x])=>x.net<72&&x.heat<30).some(([s])=>attempt('network',s)))continue
    break
  }
}
