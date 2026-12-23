import {equipment,battalions,companies,type Template,type Battalion,type Support} from '../data/ops/formations'
import {controls,stats,type Forces} from '../ops/divisions'
import {terrain,type ProvinceMap} from '../ops/map'
import {genOpen,genProject,capacity,demand,allocate,families,used,line,switchLine,projects,buildCost,queueBuild,recruit,deploy,completion,cancelCourse,saveDesign,editCost,type Family,type Project} from '../ops/industry'
import {ended,fleets,salvage,preparation} from '../ops/campaign'
import {projectById} from '../data/ops/research'
import {hosts,balance} from '../data/ops/combat'
import {engage,fight} from '../ops/battle'
import {adjacent,initWar} from '../ops/warState'
import {land} from '../ops/war'
import {alerts,nationPages,nationTabs} from './nation'
import {preparationText} from './coach'
import {introduction,nextStep,resistancePage} from './resistance'
import {occupy,teams} from '../ops/occupation'
import './economy.css'

const $=(id:string)=>document.getElementById(id)!
const fmt=(n=0)=>Math.round(n).toLocaleString('en-US')
const pct=(n:number)=>Math.round(n*100)+'%'
const keys=<T extends object>(obj:T)=>Object.keys(obj) as (keyof T)[]
const btn=(id:string,label:string)=>`<button data-act="${id}">${label}</button>`
const select=(id:string,items:readonly (string|number)[],value:string|number,labels?:string[])=>`<select aria-label="${id}" data-option="${id}">${items.map((k,i)=>`<option value="${k}" ${k===value?'selected':''}>${labels?.[i]??k}</option>`).join('')}</select>`
const gear=(k:Family,g=0)=>equipment[k].generations[g]
const variants=families.flatMap(k=>equipment[k].generations.slice(0,2).map((_,g)=>k+'/'+g))
const names=variants.map(v=>gear(v.split('/')[0] as Family,+v.slice(-1)))
const meter=(n:number)=>`<progress max="1" value="${n}"></progress> ${pct(n)}`
const table=(heading:string,rows:string[])=>`<table><thead><tr>${heading.split('|').map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
const row=(...cells:(string|number)[])=>`<tr>${cells.map(t=>`<td>${t}</td>`).join('')}</tr>`
const war=['Campaign',...nationTabs.slice(0,4),'Industry','Production','Recruit','Logistics',...nationTabs.slice(4)] as string[]
/** Open war brings every screen back. Underground there is only what a hidden movement can run. */
const screens=(f:Forces)=>!f.occupation?war:f.occupation.stage==='Rise'?['Resistance',...war]:['Resistance','Campaign','Research','Dispatch','Settings']
const actions=(i:number)=>btn('up'+i,'↑')+btn('down'+i,'↓')+btn('remove'+i,'×')
const safe=(s:string)=>s.replace(/[<>&"']/g,'')
function preview(map:ProvinceMap,f:Forces,t:Template,host:number,ground:keyof typeof terrain,river:boolean){
  const g=structuredClone(f),d=g.divisions.find(d=>controls(g,d))!
  const b=map.borders.find(b=>river?b.type==='river_major':b.type==='land')!
  const sim={...map,byId:{...map.byId,[b.b]:{...map.byId[b.b],terrain:ground}}}
  g.hostile=[];g.divisions=[{...d,id:0,fit:{definition:t,sheet:stats(t)},province:b.a,battle:undefined,retreat:undefined,move:undefined,
    strength:100,supply:100,cohesion:100,entrench:0,xp:1,upgrade:0}]
  initWar(g,b.a);land(g,b.b,1)
  Object.assign(g.divisions[1],{host,template:hosts[host].base})
  const battle=engage(g,sim,b.b,[g.divisions[0]])
  if(!battle)return 'Blocked'
  while(!battle.outcome&&battle.hours<72)fight(g,sim,battle)
  return (battle.outcome==='Attack'?'Advance':battle.outcome?'Held off':'Contested')+' · '+battle.hours+' h'
}
export function economy(map:ProvinceMap,get:()=>Forces,selected:Set<number>,pause:()=>void,changed:()=>void,layer:(mode:string)=>void,io:{save:()=>void,load:()=>void}){
  document.querySelector('footer')!.innerHTML=`<b id="level"></b><span id="briefing"></span>`
  document.querySelector('main')!.insertAdjacentHTML('beforeend','<div id="national"></div>')
  document.querySelector('header')!.insertAdjacentHTML('afterend','<div id="meters"></div>')
  document.body.classList.add('campaign')
  const jump=(id:string)=>{const el=$('jumpTo') as HTMLSelectElement;el.value=id;el.dispatchEvent(new Event('change'))}
  const nation=nationPages(map,get,id=>jump(id),layer,io),cells=resistancePage(map,get,id=>jump(id),layer)
  const dlg=document.createElement('dialog')
  dlg.id='economy';document.body.append(dlg)
  let page='Campaign',army=-1,design='infantry',site=get().campaign!.capital,kind:Project='Arsenal',filter='All',
    count=1,draft:Template,ground:keyof typeof terrain='plains',river=false,drag=-1,find='',highlight='',seen=false
  function update(){
    const f=get(),c=f.campaign!,e=f.industry!
    const n=f.nation!,sign=(v:number)=>(v>=0?'+':'−')+fmt(Math.abs(v))
    const o=f.occupation,hidden=!!o&&o.stage!=='Rise'
    if(document.body.classList.contains('underground')!==hidden){document.body.classList.toggle('underground',hidden);window.dispatchEvent(new Event('resize'))}
    $('national').innerHTML=screens(f).map(t=>btn(t,t)).join('')
    const item=(page:string,label:string,value:string,title:string)=>`<button data-act="${page}" title="${title}">${label}<b>${value}</b></button>`
    const shadow=o?item('Resistance','Trust',String(Math.round(c.morale)),'Zero ends the resistance')+item('Resistance','Supplies',fmt(o.supplies),'Spent on hidden orders')+
      item('Resistance','Teams',Math.max(0,teams(o)-o.tasks.length)+'/'+teams(o),'Free to take an order')+item('Resistance','Anchor',Math.floor(o.anchor)+'%','The war is lost when it closes'):''
    $('meters').innerHTML=shadow+(hidden?'<span class="gap"></span>':(o?'':item('Government','Morale',String(Math.round(c.morale)),'Zero ends the war. Open the ledger'))+
      item('Government','Unity',String(Math.round(n.unity)),'Raises income and mandate')+item('Decisions','Mandate',fmt(n.mandate),'Spent on laws, advisers and decisions')+
      item('Decisions','$',fmt(n.dollars)+' '+sign(n.income),'Treasury and daily balance')+item('Recruit','Personnel',fmt(e.men/1000)+'k','Available to recruit')+
      item('Logistics','Fuel',fmt((f.war?.fuel??e.fuel)/1000)+'k','Stock for vehicles, aircraft and ships')+item('Doctrine','Command',String(Math.round(n.command)),'Spent on commander abilities')+'<span class="gap"></span>')+
      alerts(f,map).map(a=>`<button class="alert ${a.urgent?'urgent':''}" data-act="${a.page}" ${a.go?`data-go="${a.go}"`:''}>${a.text}</button>`).join('')
    if(o)$('briefing').textContent=ended(f)?c.brief:nextStep(f,map)
    else $('briefing').textContent=(c.stage==='Preparation'?Math.ceil((preparation-f.hour)/24)+' days to contact':c.stage+' · '+c.wrecks.length+'/3 fleets')+
      '　·　'+e.courses.length+' training　·　'+c.brief
    if(ended(f)&&!seen){seen=true;open('Campaign')}
    if(!ended(f))seen=false
  }
  function open(tab:string){
    pause()
    const f=get()
    if(!dlg.open){
      const id=[...selected][0]
      army=f.divisions[id]&&controls(f,f.divisions[id])?f.divisions[id].army:f.armies.find(a=>controls(f,a))!.id
      const target=f.divisions[id]?.province
      if(target&&f.industry!.sites[map.byId[target].state])site=target
      dlg.showModal()
    }
    page=screens(f).includes(tab)||tab==='Designer'?tab:screens(f)[0];highlight='';if(tab==='Dispatch')nation.latest();render();$('econContent').scrollTop=0
  }
  $('meters').onclick=ev=>{
    const el=(ev.target as HTMLElement).closest<HTMLElement>('[data-act]')
    if(!el)return
    if(el.dataset.go)jump(el.dataset.go)
    else open(el.dataset.act!)
  }
  $('national').onclick=ev=>{
    const k=(ev.target as HTMLElement).dataset.act
    if(k)open(k)
  }
  function chapter(f:Forces){
    const c=f.campaign!,o=f.occupation!,intro=introduction(f),r=o.record
    const over:Record<string,[string,string]>={Liberation:['Earth is free','The last Spire is down and the drive is yours. The next chapter opens with an armed, poor and united Earth.'],
      Escape:['One ship got away','The drive is safe beyond the Moon. Earth is still occupied, and freeing it is the first task of the next chapter.'],
      Silence:['Silence','The resistance has ended. There is no one left to give orders to.']}
    const end=over[c.stage]
    return `<div class="split"><section><h2>${end?end[0]:'Occupied Earth · Day '+(Math.floor((f.hour-o.began)/24)+1)}</h2><p>${end?c.brief+' '+end[1]:intro.text}</p>
      ${end&&r?`<p>${Math.floor((f.hour-o.began)/24)} days under occupation · ${fmt(r.losses)} fighters lost · ${o.raids} raids · ${Object.values(r.cities).filter(Boolean).length} of 6 mega cities free</p><p>Choose New game to begin again.</p>`:`<p>You lead ${intro.leader[0].toLowerCase()+intro.leader.slice(1)}.</p><p><b>${nextStep(f,map)}</b></p>${btn('Resistance','Open Resistance')} ${btn('newGame','New game')}`}
      </section><section><h2>How Earth fell</h2><p>${{Morale:'The will to fight ran out.',Cities:'All six mega cities were lost.',Army:'No field army was left.'}[o.cause]} Day ${c.record?.day??0}.</p><h3>Latest reports</h3>
      ${(f.war?.reports??[]).slice(0,16).map(s=>`<p>${safe(s)}</p>`).join('')}</section></div>`
  }
  function render(){
    const f=get(),e=f.industry!,cap=capacity(f),c=f.campaign!,need=demand(f)
    const armies=f.armies.filter(a=>controls(f,a)),options=armies.map(a=>a.id)
    const destination=(key:string,id:number)=>select(key,[-1,...options],id,['Strategic reserve',...armies.map(a=>a.name+' · '+a.divisions.length)])
    const stock=(k:Family)=>e.stock[k]??0,missing=(k:Family)=>(need.field[k]??0)+(need.train[k]??0)-stock(k)
    let html=(page==='Resistance'?cells.render():nation.render(page))??''
    if(page==='Campaign'&&f.occupation)html=chapter(f)
    else
    if(page==='Campaign'){
      html=`<div class="split"><section><h2>${c.stage} · Day ${Math.floor(f.hour/24)+1}</h2>
      <p>${c.brief}</p>${ended(f)?'<h2>'+(c.stage==='Victory'?'Earth stands':'Earth has fallen')+'</h2><p>Day '+Math.floor(f.hour/24)+' · deepest loss '+(100*(c.low??0)).toFixed(1)+'% of the land · '+fmt(f.war?.losses)+' military losses</p>'+(c.stage==='Defeat'?'<h3>It does not have to end here</h3><p>Lead the resistance on an occupied Earth. Your veterans, research and record carry over, and the map moves forward three months. This replaces the finished campaign in this save slot.</p>'+btn('occupy','Continue under occupation')+' '+btn('export','Export this campaign first'):'')+'<p>Choose New game to begin again.</p>':''}${ended(f)?'':`<p>Train divisions and draw lines before day 121 or choose First contact to start early. Defend the six mega cities and keep morale above zero. Clear all hosts and Spires to bring down the last fleet.</p>`}
      <h3>Orbital defense　${c.wave}/10 assaults</h3>${meter(c.charge/210)}
      <p>Each facility accelerates charging, up to two. Fleet shields open after assaults 3, 7 and 10.</p>
      ${fleets.map((v,i)=>`<p>${v}　·　${c.wrecks[i]?salvage[i]+' recovered near '+map.byId[c.wrecks[i]].name:'In orbit'}</p>`).join('')}
      ${ended(f)?'':'<p>Never Surrender · '+(c.pledge?'Sworn. The government will continue in exile if morale collapses.':'Complete the agenda under Government to continue the war from exile.')+'</p>'}
      ${preparationText(f)}
      </section><section><h2>Earth Dispatch</h2><p>Morale ${Math.round(c.morale)}% · Earth losses ${fmt(f.war?.losses)}</p>
      ${(f.war?.spires??[]).map(id=>btn('locate:'+id,'Spire · '+map.byId[id].name)).join('')}
      ${btn('Dispatch','Open the newspaper')}${[...f.war?.reports.slice(0,10)??[],...e.notes.slice(0,6)].map(s=>`<p>${safe(s)}</p>`).join('')}</section></div>`
    }
    if(page==='Production'){
      html=`<div class="strip">Meet demand ${select('policy',['Off','Balanced','Quantity','Quality'],e.policy)}
      ${btn('newLine','+ Line')} <span>${cap.Arsenal} arsenals · ${cap.Shipyard} shipyards · ${fmt(cap.materials)} materials · ${cap.rare} rare/day</span></div>
      <p>Fixed lines keep their factories first. Drag to set resource priority. New lines start at 20% and gain up to two points daily.</p>`+
      table('Equipment|Control|Factories|Efficiency|Inputs / day|Output|Stock|Shortfall|Priority',e.lines.map((l,i)=>{
        const k=l.item,r=equipment[k],work=l.count*l.eff*120
        return row(select('item'+i,variants,k+'/'+l.gen,names),btn('lock'+i,l.manual?'Fixed':'Staff'),
          btn('less'+i,'−')+' '+l.count+' '+btn('more'+i,'+'),meter(l.eff),
          `${fmt(work*r.materials/r.cost)} M · ${fmt(l.gen||r.cost>=75?work*.08:0)} R <em>${l.short}</em>`,l.out,fmt(stock(k)),fmt(Math.max(0,missing(k))),actions(i))
          .replace('<tr>',`<tr draggable="true" data-index="${i}" class="${highlight===l.item?'highlight':''}">`)
      }))
    }
    if(page==='Industry'){
      const ps=Object.keys(e.sites).filter(id=>{
        const s=e.sites[id],r=map.regions[id]
        return r.name.toLowerCase().includes(find.toLowerCase())&&(filter==='All'||filter==='Slots'&&used(s)<s.slots||
          filter==='Threatened'&&r.provinces.some(i=>f.hostile.includes(i)||adjacent(map,i).some(q=>f.hostile.includes(q.id)))||
          f.groups.some(g=>g.name===filter&&g.armies.some(a=>f.armies[a].divisions.some(i=>map.byId[f.divisions[i].province].state===id))))
      })
      const state=map.byId[site].state,ids=map.regions[state].provinces
      html=`<div class="strip">${cap.Civil} civil available · ${cap.Refinery} refineries · ${cap.energy} energy/day　Trade ${btn('minusTrade','−')} ${e.imports} ${btn('plusTrade','+')} civil for materials</div>
      <div class="split"><section><h3>States</h3>${select('filter',['All','Slots','Threatened',...f.groups.map(g=>g.name)],filter)}
      <input aria-label="Search states" placeholder="Search states" data-option="find" value="${safe(find)}">
      ${table('State|Slots|Civil|Arms|Yards|Fuel|Infra',ps.map(id=>{
        const s=e.sites[id]
        return row(btn('state:'+id,map.regions[id].name)+(f.war?.occupied.includes(id)?' Lost':''),used(s)+'/'+s.slots,s.Civil,s.Arsenal,s.Shipyard,s.Refinery,s.Infrastructure)
      }))}</section><section><h2>${map.regions[state].name}</h2>
      ${select('site',ids,site,ids.map(i=>map.byId[i].name))} ${select('kind',projects,kind)} ${btn('build','Queue')}
      <p>${buildCost(kind)} work · ${Object.entries(e.assets[site]??{}).map(([k,v])=>k+' '+v).join(' · ')}</p>
      ${btn('fix','Fix bottlenecks · '+(f.armies[army]?.name??'Select army'))} ${btn('fort','Auto fortify · '+(e.autoFort?'On':'Off'))}
      ${(f.plans?.lines??[]).map(l=>btn('works'+l.id,'Fortify '+safe(l.name))).join('')}
      <h3>Construction · ${e.build.length}</h3>${e.build.map((b,i)=>`<p draggable="true" data-index="${i}">${actions(i)} ${b.kind} · ${map.byId[b.id].name} ${meter(b.work/buildCost(b.kind))}</p>`).join('')||'Choose a state and queue a project.'}</section></div>`
    }
    if(page==='Recruit'){
      html=`<div class="strip">${fmt(e.men)} personnel · ${fmt(e.xp)} army XP　${destination('army',army)}
        <input type="number" min="1" max="100" data-option="count" aria-label="Quantity" value="${count}"></div>
      <div class="split"><section><h2>Templates</h2>${Object.entries(e.designs).map(([key,{t}])=>{
        const s=stats(t)
        return `<article><b>${safe(t.name)} · ${t.role}</b>
        <p>${fmt(s.men)} personnel · ${fmt(s.cost)} cost · ${s.trainingDays} days · ${f.divisions.filter(d=>controls(f,d)&&d.strength&&(d.design??d.template)===key).length} active · ${e.courses.filter(q=>q.design===key).length} training</p>
        ${btn('raise:'+key,'Raise')} ${btn('maintain:'+key,'Maintain count')} ${btn('edit:'+key,'Edit')} ${btn('duplicate:'+key,'Duplicate')}</article>`
      }).join('')}</section><section><h2>Standing orders</h2><p>Raise into strategic reserve for later assignment. An attacking army can muster fresh recruits at a supplied local depot or port. Existing divisions still need a land route.</p>${e.standing.map((o,i)=>`<p>${f.armies[o.army].name} · ${o.target} × ${safe(e.designs[o.design].t.name)} ${btn('stop'+i,'Stop')}</p>`).join('')||'Maintain a count per template in each army.'}
      <h2>Training · ${e.courses.length}</h2>${e.courses.map((q,i)=>{
        const t=e.designs[q.design].t,s=stats(t)
        const waits=families.filter(k=>(s.gear[k]??0)>(q.gear[k]??0)).join(', ')
        return `<article><b>${safe(t.name)}</b> ${meter(q.days/s.trainingDays)}<p>${q.men<s.men?'Waiting for personnel':waits?'Needs '+waits:q.army<0?'Awaiting army':'Equipped'} · ${pct(completion(e,q))} ready</p>
        ${destination('dest'+i,q.army)} ${btn('deploy'+i,q.days>=s.trainingDays?'Deploy':'Deploy early')} ${btn('cancel'+i,'Cancel')}</article>`
      }).join('')||'Training starts with full manpower and 50% of each equipment type. During an offensive, recruits muster at a supplied port or depot near the objective. Field armies still need a land route.'}</section></div>`
    }

    if(page==='Designer'){
      const old=e.designs[design].t,s=stats(draft),before=stats(old)
      const cells=draft.line.flat()
      html=`<div class="strip"><input aria-label="Template name" data-option="name" value="${safe(draft.name)}">
        ${select('role',['Line','Assault','Mobile','Garrison','Special'],draft.role)} ${select('priority',['Elite','Normal','Reserve'],draft.priority)}
        ${editCost(old,draft)} / ${fmt(e.xp)} XP ${btn('save','Save')} ${btn('copy','Save as new')} ${btn('reset','Reset')}</div>
        <div class="split"><section><h3>Line battalions · ${cells.length}/25</h3><div class="slots">${Array.from({length:25},(_,i)=>select('slot'+i,['',...keys(battalions)],cells[i]??'',['+ Add',...Object.values(battalions).map(b=>b.name)])).join('')}</div>
        <h3>Support companies</h3><div class="slots">${Array.from({length:5},(_,i)=>select('support'+i,['',...keys(companies)],draft.support[i]??'',['+ Add',...Object.values(companies).map(b=>b.name)])).join('')}</div>
        <h3>Equipment authorization</h3>${keys(s.gear).map(k=>`<p>${fmt(s.gear[k])} × ${gear(k)}　${equipment[k].generations.length>1?select('allow:'+k,['Any','Standard','Improved'],draft.allowed[k]?draft.allowed[k]![0]?'Improved':'Standard':'Any'):''}</p>`).join('')}
        </section><section><h3>Division statistics</h3><div class="stats">${keys(s).filter(k=>typeof s[k]==='number').map(k=>{
          const delta=Number(s[k])-Number(before[k]),good=delta*(['supply','fuel','men','cost','trainingDays'].includes(k)?-1:1)>0
          return `<div>${k.replace(/[A-Z]/g,m=>' '+m.toLowerCase()).replace(/^./,m=>m.toUpperCase())} <b>${Number(Number(s[k]).toFixed(1))}</b> ${delta?`<span class="${good?'gain':'loss'}">${delta>0?'+':''}${Number(delta.toFixed(1))}</span>`:''}</div>`
        }).join('')}</div><h3>72-hour trial · trained attacker</h3>
        ${select('ground',keys(terrain).filter(k=>k!=='sea'),ground)} ${btn('river',river?'Major river':'Land border')}
        <p>Defender terrain bonus ${pct(balance.terrain[ground])} · ${terrain[ground][1]} frontage</p>
        ${hosts.map((h,i)=>`<p>${h.name}　${preview(map,f,draft,i,ground,river)}</p>`).join('')}</section></div>`
    }
    if(page==='Logistics'){
      html=`<div class="strip">${fmt(e.fuel)} fuel · ${fmt(f.war?.capacity??balance.capacity)} rail capacity　${btn('supply','Supply map')}
      ${(['reinforcement','upgrades','garrisons'] as const).map(k=>`<label>${k} <input type="range" data-option="${k}" value="${e[k]}"> ${e[k]}%</label>`).join('')}</div>`+
        table('Equipment|Stock|Improved|Field need|Training|Made|Lost|Issued|Net / day|Action',families.map(k=>row(gear(k),fmt(stock(k)),fmt(e.modern[k]),fmt(need.field[k]),fmt(need.train[k]),fmt(e.output[k]),fmt(e.loss[k]),fmt(e.issued[k]),fmt((e.output[k]??0)-(e.issued[k]??0)),btn('show:'+k,missing(k)>0?'Short '+fmt(missing(k)):'Production'))))
    }
    dlg.innerHTML=`<div class="econNav">${screens(f).map(t=>btn(t,t)).join('')}<span>Ⅱ Paused</span>${btn('close','Close · Esc')}</div><div id="econContent">${html}</div><output id="econMessage"></output>`
    dlg.querySelector('[data-act="'+page+'"]')?.setAttribute('aria-pressed','true')
  }
  function run(fn:()=>void){
    const old=page,scroll=$('econContent').scrollTop,prior=structuredClone(draft)
    try{fn();if(!dlg.open)return;changed();render();if(page===old)$('econContent').scrollTop=scroll}
    catch(err){draft=prior;render();$('econMessage').textContent=(err as Error).message}
  }
  dlg.onchange=ev=>{
    const el=ev.target as HTMLInputElement,k=el.dataset.option!,v=el.value,i=Number(k.match(/\d+$/)?.[0])
    if(page==='Resistance'){run(()=>cells.option(k,el));return}
    if((nationTabs as readonly string[]).includes(page)){run(()=>{nation.option(k,el)});return}
    const f=get(),e=f.industry!
    if(ended(get())&&!['filter','find','site'].includes(k)){render();return}
    if(k==='count'){count=Math.max(1,Math.min(100,Math.floor(+v)));el.value=String(count);return}
    if(k==='name'){draft.name=safe(v).trim().slice(0,40);el.value=draft.name;return}
    run(()=>{
      if(k==='army')army=+v
      if(k==='site')site=v
      if(k==='filter')filter=v
      if(k==='find')find=v
      if(k==='kind')kind=v as Project
      if(k==='ground')ground=v as typeof ground
      if(k==='policy'){e.policy=v as typeof e.policy;allocate(f)}
      if(k==='reinforcement'||k==='garrisons'||k==='upgrades')e[k]=+v
      if(k==='role')draft.role=v as Template['role']
      if(k==='priority')draft.priority=v as Template['priority']
      if(k.startsWith('dest'))e.courses[i].army=+v
      if(k.startsWith('item')){
        const l=e.lines[i],copy={...l}
        if(!genOpen(f,v.split('/')[0] as Family,+v.slice(-1)))throw Error('Research '+projectById[genProject[v.split('/')[0] as Family]!].name+' first')
        switchLine(copy,v.split('/')[0] as Family,+v.slice(-1))
        if(confirm('Switch line? Efficiency '+pct(l.eff)+' → '+pct(copy.eff))){Object.assign(l,copy);allocate(f)}
      }
      if(k.startsWith('allow:')){
        const family=k.slice(6) as Family
        if(v==='Any')delete draft.allowed[family]
        else draft.allowed[family]=[v==='Standard'?0:1]
      }
      if(k.startsWith('slot')){
        const cells=draft.line.flat()
        cells[i]=v as Battalion
        const next=cells.filter(Boolean)
        draft.line=[]
        while(next.length)draft.line.push(next.splice(0,5))
      }
      if(k.startsWith('support')){draft.support[i]=v as Support;draft.support=draft.support.filter(Boolean)}
      if(page==='Designer')stats(draft)
    })
  }
  function reorder(i:number,j:number,remove=false){
    const e=get().industry!
    const move=<T>(list:T[])=>{
      if(j<0||j>=list.length)return
      const [item]=list.splice(i,1)
      if(!remove)list.splice(j,0,item)
    }
    if(page==='Industry')move(e.build)
    else {move(e.lines);allocate(get())}
  }
  dlg.ondragstart=ev=>{drag=Number((ev.target as HTMLElement).closest<HTMLElement>('[data-index]')?.dataset.index)}
  dlg.ondragover=ev=>ev.preventDefault()
  dlg.ondrop=ev=>{
    ev.preventDefault()
    const j=Number((ev.target as HTMLElement).closest<HTMLElement>('[data-index]')?.dataset.index)
    if(!ended(get())&&Number.isInteger(j)&&Number.isInteger(drag))run(()=>reorder(drag,j))
  }
  dlg.onclick=ev=>{
    const k=(ev.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act
    if(!k)return
    if(k==='close'){dlg.close();return}
    if(screens(get()).includes(k)){open(k);return}
    if(k==='export'&&page==='Campaign'){io.save();return}
    if(k==='newGame'){dlg.close();$('restart').click();return}
    if(k==='occupy'){
      occupy(get(),map);selected.clear();changed();layer('cells');open('Campaign');return
    }
    if(page==='Resistance'){
      if(ended(get())&&!/^(state|go|cellMap)/.test(k)){$('econMessage').textContent='Campaign ended';return}
      run(()=>{if(cells.act(k)==='close')dlg.close()});return
    }
    if((nationTabs as readonly string[]).includes(page)){
      if(k.startsWith('branch:')||k==='export'||k==='import'){nation.act(k);return}
      const strip=dlg.querySelector('.agendas')?.scrollLeft??0
      run(()=>{if(nation.act(k)==='close')dlg.close()})
      const trees=dlg.querySelector('.agendas')
      if(trees)trees.scrollLeft=strip
      return
    }
    if(ended(get())&&!k.startsWith('locate:')){$('econMessage').textContent='Campaign ended';return}
    const f=get(),e=f.industry!,i=Number(k.match(/\d+$/)?.[0]),[act,id]=k.split(':')
    run(()=>{
      if(act==='locate'){
        dlg.close();jump(id);return
      }
      if(k==='supply'){
        if(!f.war)throw Error('Supply map opens at first contact')
        dlg.close();if($('supplyMode').getAttribute('aria-pressed')!=='true')$('supplyMode').click();return
      }
      if(k==='plusTrade')e.imports+=Number(capacity(f).Civil>0)
      if(k==='minusTrade')e.imports=Math.max(0,e.imports-1)
      if(k==='newLine'){e.lines.unshift(line('rifles'));allocate(f)}
      if(act==='show'){
        page='Production';highlight=id
        if(!e.lines.some(l=>l.item===id)){e.lines.unshift(line(id as Family));allocate(f)}
      }
      if(/^(more|less|lock)/.test(k)){
        const l=e.lines[i]
        if(k.startsWith('lock'))l.manual=!l.manual
        else {l.manual=true;l.count=Math.max(0,l.count+(k.startsWith('more')?1:-1))}
        allocate(f)
      }
      if(/^(up|down|remove)\d/.test(k))reorder(i,k.startsWith('up')?i-1:k.startsWith('down')?i+1:i,k.startsWith('remove'))
      if(act==='state')site=map.regions[id].provinces[0]
      if(k==='build')queueBuild(f,map,site,kind)
      if(k==='fort')e.autoFort=!e.autoFort
      if(k==='fix'||k.startsWith('works')){
        if(k==='fix'&&army<0)throw Error('Select a field army')
        const ids=k==='fix'?new Set((f.armies[army]?.divisions??[]).map(n=>f.divisions[n].province)):new Set(f.plans!.lines.find(l=>l.id===i)!.cells)
        const copy=e.build.slice()
        try{for(const cell of ids)if(k==='fix'){
          queueBuild(f,map,cell,'Rail');queueBuild(f,map,cell,'Depot')
        }else queueBuild(f,map,cell,'Fieldworks')}
        catch(err){e.build=copy;throw err}
      }
      if(act==='raise'||act==='maintain')recruit(f,id,army,count,act==='maintain')
      if(k.startsWith('stop'))e.standing.splice(i,1)
      if(k.startsWith('cancel'))cancelCourse(e,i)
      if(k.startsWith('deploy')&&!deploy(f,map,e.courses[i]))throw Error('Needs an army, a safe supply route, personnel, half the gear and one training day')
      if(act==='duplicate'){const t=structuredClone(e.designs[id].t);t.name+=' II';saveDesign(e,id,t,true)}
      if(act==='edit'||k==='reset'){design=id??design;draft=structuredClone(e.designs[design].t);page='Designer'}
      if(k==='river')river=!river
      if(k==='save'||k==='copy'){saveDesign(e,design,draft,k==='copy');page='Recruit'}
    })
  }
  return {update,open,tabs:()=>screens(get()),resist(id:string){cells.pick(id);open('Resistance')},active:()=>dlg.open,buildAt:(id:string)=>{open('Industry');site=id;render()}}
}
