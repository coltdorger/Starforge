import {balance as cfg,hosts} from '../data/ops/combat'
import {officers} from '../data/ops/formations'
import {controls,profile,pattern,commandFactor,type Forces,type Division} from './divisions'
import {terrain,type ProvinceMap} from './map'
import {held,active,adjacent,enemy,random,report,shortage,type Battle,type Wing} from './warState'
import {loss} from './supply'
import {bonus,mod} from './nationState'
import {coastSeas,regionOf} from './airsea'
import {lordOf} from './elven'
import {levels} from '../data/ops/lords'

const wing=():Wing=>({line:[],reserve:[],posture:'Normal',tactic:'Forming',commit:false})
export const roster=(s:Wing)=>s.line.concat(s.reserve)
export const width=(f:Forces,s:Wing)=>s.line.reduce((n,i)=>n+profile(f.divisions[i]).frontage,0)
export const skill=(f:Forces,d:Division)=>enemy(d)?null:officers[f.armies[d.army]?.commander]
export const commander=(f:Forces,d:Division)=>skill(f,d)?.name??lordOf(f,d).name
function directions(f:Forces,b:Battle){
  return new Set(roster(b.attack).map(i=>f.divisions[i].province)).size
}
function allocate(f:Forces,s:Wing,room:number,initial:boolean){
  let used=width(f,s)
  for(const id of [...s.reserve]){
    const d=f.divisions[id],size=profile(d).frontage
    if(used+size>room*cfg.overload)continue
    const chance=cfg.reserve+(pattern(d).support.includes('signals')?cfg.signals:0)
    if(!initial&&s.line.length&&!s.commit&&random(f.war!)>=chance)continue
    s.line.push(id);used+=size
    s.reserve=s.reserve.filter(i=>i!==id)
  }
  s.commit=false
}
function front(f:Forces,map:ProvinceMap,b:Battle){
  b.room=terrain[map.byId[b.province].terrain][1]*(1+.5*Math.max(0,directions(f,b)-1))
  for(const side of [b.attack,b.defense])allocate(f,side,b.room,b.hours===0)
}
export function detach(d:Division,b:Battle){
  for(const s of [b.attack,b.defense]){
    s.line=s.line.filter(i=>i!==d.id);s.reserve=s.reserve.filter(i=>i!==d.id)
  }
  if(d.battle===b.id)delete d.battle
}
export function engage(f:Forces,map:ProvinceMap,target:string,attackers:Division[]){
  const w=f.war!
  const candidates=attackers.filter(d=>active(d)&&!d.battle&&!d.move?.strategic&&d.cohesion>0&&
    (!!d.move?.landing||adjacent(map,target).some(e=>e.id===d.province&&(d.template!=='armor'||e.b.type!=='river_major'||
      (w.bridges[e.b.id]??e.b.crossing)==='bridge'))))
  if(!candidates.length)return
  const elvenAttack=enemy(candidates[0])
  const defenders=f.divisions.filter(d=>active(d)&&d.province===target&&enemy(d)!==elvenAttack&&!d.move?.strategic)
  if(!defenders.length)return
  let b=w.battles.find(x=>x.province===target)
  if(b&&b.elvenAttack!==elvenAttack)return
  if(!b){
    b={id:w.nextId++,province:target,elvenAttack,attack:wing(),defense:wing(),room:0,hours:0,log:[],disrupted:[]}
    w.battles.push(b)
    report(f,'Battle for '+map.byId[target].name)
  }
  for(const d of defenders){
    if(d.battle===b.id)continue
    const other=w.battles.find(x=>x.id===d.battle)
    if(other){detach(d,other);b.disrupted.push(d.id)}
    if(d.pin)b.defense.posture='Hold'
    delete d.move;d.battle=b.id;b.defense.reserve.push(d.id)
  }
  for(const d of candidates){
    if(enemy(d)!==elvenAttack)continue
    d.landing=d.move?.landing;delete d.move;d.battle=b.id;d.entrench=0;b.attack.reserve.push(d.id)
  }
  front(f,map,b)
  return b
}

export function retreat(f:Forces,map:ProvinceMap,d:Division){
  const choices=adjacent(map,d.province).filter(x=>held(f).has(x.id)===enemy(d)&&
    !f.divisions.some(u=>active(u)&&u.province===x.id&&enemy(u)!==enemy(d)))
  const score=(id:string)=>(f.war!.supply[id]??0)+map.byId[id].depot*20-
    adjacent(map,id).filter(e=>held(f).has(e.id)!==enemy(d)).length*40
  choices.sort((a,b)=>score(b.id)-score(a.id))
  delete d.move;d.pin=false;d.entrench=0
  if(!choices.length){loss(f,d,100,'Surrendered');return}
  d.retreat={to:choices[0].id,due:f.hour+cfg.retreatHours,pursued:false}
}
export function pursuit(f:Forces,id:string,elven:boolean){
  for(const d of f.divisions){
    if(!d.retreat||d.province!==id||enemy(d)===elven||d.retreat.pursued)continue
    d.retreat.pursued=true
    loss(f,d,d.strength<cfg.overrunThreshold?100:Math.min(cfg.pursuit,d.strength*.7),'Overrun')
  }
}
// Reinforcements arriving from the rear enter reserve, never a second engagement.
export function reinforce(f:Forces,d:Division){
  const b=f.war?.battles.find(x=>x.province===d.province&&x.elvenAttack!==enemy(d))
  if(!b||d.battle||!active(d))return
  delete d.move
  d.battle=b.id
  b.defense.reserve.push(d.id)
}

function tactic(f:Forces,map:ProvinceMap,b:Battle,s:Wing){
  const attack=s===b.attack
  const lead=f.divisions[s.line[0]]
  const talent=skill(f,lead)?.planning??6
  const recon=s.line.some(i=>pattern(f.divisions[i]).support.includes('recon'))
  const roll=random(f.war!)
  if(!attack){
    if(s.posture==='Delay')return 'Fighting withdrawal'
    return roll<.15+talent*.03+(recon?.1:0)?'Ambush':'Elastic defense'
  }
  if(s.line.some(i=>{
    const d=f.divisions[i]
    return (profile(d).engineers||d.template==='marine')&&
      adjacent(map,b.province).some(x=>x.id===d.province&&x.b.type.startsWith('river'))
  })&&roll<.5)return 'River assault'
  if(s.posture==='Probe')return 'Probing attack'
  return roll<.25+talent*.03?'Prepared assault':'Shock assault'
}

export function modifiers(f:Forces,map:ProvinceMap,b:Battle,d:Division){
  const w=f.war!,attacking=enemy(d)===b.elvenAttack,s=attacking?b.attack:b.defense
  const offensive:Record<string,number>={},protection:Record<string,number>={}
  const both=(name:string,v:number)=>{offensive[name]=v;protection[name]=v}
  const officer=skill(f,d),supply=shortage(d.supply),p=map.byId[b.province]
  if(d.upgrade)both('Modern equipment',d.upgrade*.12)
  both('Experience',cfg.xp[d.xp]-1)
  both('Overcrowding',-Math.min(.8,2*Math.max(0,width(f,s)/b.room-1)))
  offensive.Supply=supply.attack-1;protection.Supply=supply.defense-1
  if(officer){
    both('Commander',(attacking?officer.attack:officer.defense)*.02*commandFactor(f.armies[d.army]))
    if(officer.trait==='Armor specialist'&&d.template==='armor')both('Armor specialist',.1)
    if(officer.trait==='Urban defense'&&!attacking&&p.terrain==='urban')protection['Urban defense']=.1
    if(!w.fuel&&profile(d).fuel)both('No fuel',-.5)
    if(f.nation&&controls(f,d)){
      const arm=['armor','mobile'].includes(d.template)?'armor':d.template==='fire'?'ranged':'infantry'
      if(mod(f,'attack'))offensive['National attack']=mod(f,'attack')
      if(mod(f,'defense'))protection['National defense']=mod(f,'defense')
      if(mod(f,arm))both('Doctrine',mod(f,arm))
    }
    const spirit=f.campaign?.morale??60
    if(f.nation&&(spirit<30||spirit>75))both('National morale',spirit<30?-.1:.05)
  }else{
    offensive.Host=hosts[d.host??0].power-1
    both('Adaptation',w.adaptation*.05)
    const shock=.25*Math.max(0,Math.min(1,2-(f.hour-(d.landed??w.started))/240))
    offensive.Shock=shock
    if(f.nation)both('Elven strength',levels[f.nation.difficulty].power)
    if(attacking)protection.Shock=shock
  }
  if(f.air){
    const r=regionOf(map,b.province),sup=f.air.sup[r]??0,side=enemy(d)?-sup:sup
    if(side<-.1)both('Enemy air superiority',side*.2)
    if(!enemy(d)&&f.air.support[r])offensive['Ground support']=f.air.support[r]
    if(!enemy(d)&&p.coastal){
      const guns=Math.max(0,...coastSeas(map,p.id).map(s=>f.air!.shore[s]??0))
      if(guns)offensive['Shore support']=guns
    }
    if(f.air.fallout[p.id])both('Fallout',-.15)
  }
  if(attacking){
    const edge=adjacent(map,b.province).find(e=>e.id===d.province)?.b
    if(d.landing||!edge)both(d.landing==='air'?'Airborne drop':'Amphibious landing',Math.min(-.1,(d.template==='marine'||d.template==='airborne'?-.25:-.5)+bonus(f,d,'landing')))
    const crossing=edge&&(w.bridges[edge.id]??edge.crossing)
    const river=!edge?0:edge.type==='river_major'?.5:edge.type==='river_minor'?.25:0
    const aid=crossing==='bridge'||profile(d).engineers
    both('Terrain',-cfg.terrain[p.terrain])
    if(d.template==='armor'&&['urban','forest','mountains'].includes(p.terrain))both('Difficult ground',-.2)
    if(river){
      const label=edge!.rivers.join('/')+(crossing==='bridge'?' · bridge':aid?' · engineers':'')
      both(label||'River',-river*(1-Math.min(.6,bonus(f,d,'river')))*(aid?.5:1)*(s.tactic==='River assault'?.5:1))
      if(officer?.trait==='River specialist')both('River specialist',.08)
    }
    offensive.Fieldworks=-.08*(w.works[p.id]??0)
    if(b.hours<72)protection.Obstacles=-.08*(w.works[p.id]??0)
    offensive.Preparation=d.preparation??0
    offensive.Flank=.1*(directions(f,b)-1)
    if(s.tactic==='Shock assault'){offensive.ShockAssault=.22;protection.Exposure=-.15}
    if(s.tactic==='Prepared assault')protection.Prepared=.12
    if(s.tactic==='Probing attack')offensive.Probe=-.15
  }else{
    if(roster(b.attack).some(i=>adjacent(map,b.province).some(e=>e.id===f.divisions[i].province&&e.b.type.startsWith('river'))))
      offensive['River defense']=.1
    if(b.disrupted.includes(d.id))both('Interrupted attack',-.2)
    protection.Entrenchment=.02*d.entrench
    if(s.posture==='Hold')protection.Hold=.1+bonus(f,d,'hold')
    if(s.tactic==='Ambush')offensive.Ambush=.2
    if(s.tactic==='Elastic defense')protection.Elastic=.08
  }
  if(s.posture==='Delay')offensive.Delay=-.3
  const factor=(mods:Record<string,number>)=>Object.values(mods).reduce((v,n)=>v*(1+n),1)
  return {offensive,protection,power:factor(offensive)*d.strength/100,cover:factor(protection)*d.strength/100}
}

// Resolve both volleys before applying either. Defense is spent once per target per hour.
function volley(f:Forces,map:ProvinceMap,b:Battle,from:Wing,to:Wing){
  const troops=from.line.map(i=>f.divisions[i]),targets=to.line.map(i=>f.divisions[i])
  const weights=troops.map(d=>{
    const a=profile(d)
    const hit=targets.map(t=>{
      const hard=profile(t).hardness/100
      return a.soft*(1-hard)+a.hard*hard
    })
    const total=hit.reduce((a,v)=>a+v,0)||1
    const power=modifiers(f,map,b,d).power
    return hit.map(v=>power*v*v/total)
  })
  return targets.map((t,j)=>{
    const target=profile(t)
    let cover=(to===b.defense?target.defense:target.breakthrough)*modifiers(f,map,b,t).cover
    let cohesion=0,strength=0
    troops.forEach((d,i)=>{
      const sheet=profile(d),shots=weights[i][j],blunted=Math.min(cover,shots)
      cover-=blunted
      const expected=blunted*cfg.protectedHit+(shots-blunted)*cfg.exposedHit
      const hits=(Math.floor(expected)+(random(f.war!)<expected%1?1:0))*(to.posture==='Delay'?.7:1)*
        (to.tactic==='Fighting withdrawal'?.9:1)
      strength+=hits*cfg.strengthHit*(target.armor>sheet.piercing?cfg.armorDamage:1)
      cohesion+=hits*cfg.cohesionHit*(sheet.armor>target.piercing?cfg.armorShock:1)
    })
    return {t,cohesion,strength}
  })
}

export function finish(f:Forces,map:ProvinceMap,b:Battle,won:boolean){
  const w=f.war!
  b.outcome=won?'Attack':'Defense'
  for(const i of [...roster(b.attack),...roster(b.defense)]){
    const d=f.divisions[i]
    if(d.battle!==b.id)continue
    delete d.battle
    if(won&&enemy(d)===b.elvenAttack&&active(d)){
      d.move={path:[b.province],due:[f.hour+2],started:f.hour,strategic:false}
    }
  }
  w.battles=w.battles.filter(x=>x.id!==b.id)
  w.history.unshift(b);w.history.length=Math.min(12,w.history.length)
  report(f,map.byId[b.province].name+(won?' · defenders displaced':' · attack repelled'))
}
export function fight(f:Forces,map:ProvinceMap,b:Battle){
  for(const s of [b.attack,b.defense])for(const i of roster(s)){
    const d=f.divisions[i]
    if(!active(d))detach(d,b)
  }
  front(f,map,b)
  if(!b.attack.line.length||!b.defense.line.length){finish(f,map,b,!!b.attack.line.length);return}
  if(b.hours%cfg.tacticHours===0)for(const s of [b.attack,b.defense])s.tactic=tactic(f,map,b,s)
  const wounds=[...volley(f,map,b,b.attack,b.defense),...volley(f,map,b,b.defense,b.attack)]
  let attackLoss=0,defenseLoss=0
  for(const {t,strength,cohesion} of wounds){
    if(enemy(t)===b.elvenAttack)attackLoss+=cohesion
    else defenseLoss+=cohesion
    t.cohesion=Math.max(0,t.cohesion-cohesion)
    loss(f,t,strength,'Destroyed')
  }
  b.log.unshift('H'+(++b.hours)+' · cohesion −'+attackLoss.toFixed(1)+' / −'+defenseLoss.toFixed(1))
  for(const s of [b.attack,b.defense])for(const i of roster(s)){
    const d=f.divisions[i]
    if(d.strength&&d.cohesion>(s.posture==='Delay'?50:s.posture==='Probe'?70:0))continue
    detach(d,b)
    if(d.strength&&(!d.cohesion||s===b.defense))retreat(f,map,d)
  }
  if(!roster(b.attack).length||!roster(b.defense).length)finish(f,map,b,!!roster(b.attack).length)
}
