import {templates} from '../data/ops/formations'
import {controls,type Forces} from '../ops/divisions'
import type {ProvinceMap} from '../ops/map'
import {assign,book,chain,command,drawLine,execute,lineBy,measure,note,postures,queueAttack,trace,unique,
  type Trigger,type Posture,type Line} from '../ops/plans'
import {fallBack,readiness,estimate} from '../ops/staff'
import {adjacent} from '../ops/warState'
import {planInk} from '../render/planInk'

const tools:Record<string,string>={f:'Front',l:'Line',w:'Withdrawal',o:'Offensive',m:'Main effort',i:'Phase',g:'Garrison',r:'Reserve',p:'Paint',e:'Edit'}
const hints:Record<string,string>={f:'Click a coast or contact, or drag a stretch',l:'Drag friendly ground · Alt for freehand',
  w:'Pick lines from front to rear, then Link',o:'Click or drag enemy objectives',m:'Drag an axis to an enemy position',i:'Draw an intermediate objective',
  g:'Draw across states to guard',r:'Click a friendly rally point',p:'Drag across the selected line to paint posture',e:'Drag an endpoint or redraw · Alt for freehand'}
const $=(id:string)=>document.getElementById(id)!
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const btn=(k:string,s:string,on=false)=>`<button data-tool="${k}" aria-pressed="${on}">${s}</button>`
const menu=(key:string,choices:readonly string[],selected:string)=>`<select aria-label="${key}" data-field="${key}">${choices.map(s=>`<option ${s===selected?'selected':''}>${s}</option>`).join('')}</select>`
export function planning(map:ProvinceMap,edges:Float32Array,index:Uint16Array,get:()=>Forces,restore:(f:Forces)=>void,
  selected:Set<number>,changed:()=>void,refresh:()=>void,tell:(s:string)=>void,pause:()=>void,paused:()=>boolean){
  document.querySelector('main')!.insertAdjacentHTML('beforeend','<div hidden id="planBar"></div><div hidden id="planPanel"></div><div id="planHint" hidden></div>')
  const bar=$('planBar'),panel=$('planPanel'),hint=$('planHint'),ink=planInk(map,edges,index)
  const armies=()=>unique([...selected].map(i=>get().divisions[i].army))
  let a=-1,open=false,tool='',path:string[]=[],snap:number[]=[],free=false,drawing=false,line=0,links:number[]=[]
  let paint:Posture='Hold',undo:Forces|undefined,preview:Pick<Line,'cells'|'edges'>|undefined,log=false,all=false
  function reset(){
    tool='';links=[];drawing=false;path=[];snap=[];preview=undefined;hint.hidden=true;refresh()
  }
  function change(fn:()=>void){
    const before=structuredClone(get())
    try{fn();undo=paused()?before:undefined;reset();changed()}
    catch(e){restore(before);tell((e as Error).message);reset();update()}
  }
  function update(){
    const f=get(),ids=armies(),id=ids[0]??-1
    bar.hidden=id<0||ids.some(i=>!controls(f,f.armies[i]))
    if(a!==id||bar.hidden){a=id;line=0;open=false;reset()}
    if(undo&&(undo.hour!==f.hour||!paused()))undo=undefined
    panel.hidden=bar.hidden||!open
    document.body.classList.toggle('plan-open',!panel.hidden)
    if(bar.hidden)return
    const c=command(f,a),p=c.plan
    const l=(lineBy(f,line)?.army===a?lineBy(f,line):undefined)||lineBy(f,c.line)||book(f).lines.find(q=>q.army===a)
    line=l?.id??0
    bar.innerHTML=btn('orders',ids.length>1?ids.length+' armies':'Orders',open)+
      Object.entries(tools).map(([k,v])=>btn(k,`<b>${k.toUpperCase()}</b> ${v}`,k===tool)).join('')+
      btn('x','X Delete')+(undo?btn('undo','Undo'):'')+(p?btn('enter',p.state==='Executing'?'Halt':'Execute ↵'):'')
    hint.hidden=!tool
    if(tool)hint.textContent=hints[tool]
    if(panel.hidden)return
    const scroll=panel.scrollTop,r=readiness(f,map,a),lines=book(f).lines.filter(q=>q.army===a)
    const stat=l&&measure(map,l.cells,l.edges)
    const target=p?.objectives.find(i=>f.hostile.includes(i))
    const units=f.armies[a].divisions.map(i=>f.divisions[i]).filter(d=>d.strength&&!d.pin&&!d.battle&&!d.retreat&&!d.move)
    const near=target?units.filter(d=>adjacent(map,target).some(x=>x.id===d.province)):[]
    const pred=target&&near.length?estimate(f,map,target,near):undefined
    panel.innerHTML=`<div class="command-row"><strong>${f.armies[a].name} · ${c.primary}</strong>${btn('log','Log',log)}${btn('orders','×')}</div>`+
      (log?btn('all',all?'All armies':'This army')+book(f).log.filter(q=>all||q.army===a).map(q=>`<p>H${q.hour}　${esc(q.text)}</p>`).join(''):
      `<p>${r.ready}/${r.total} in position · ${Math.round(r.cohesion)}% cohesion<br>Supply ${Math.round(r.supply)}% · Stock ${r.days.toFixed(1)} days · ${r.ratio.toFixed(1)}:1</p>
      ${p?`<strong>${p.state} · ${map.byId[p.objectives[0]].name}</strong>
      <p>Prep +${Math.round(p.prep*100)}% <progress value="${p.prep}" max=".3"></progress>
      <br>Phase ${p.stage+1}/${p.phases.length+1} · ${p.axes.length} axes · Air unavailable
      <br>${p.warning||(pred?`72 h forecast · ${pred.odds===1?'favorable':pred.odds?'contested':'unfavorable'} · ${pred.losses} lost`:'Stage at the objective for a forecast')}
      ${r.days<1?'<br>Low stocks · reinforce depots':''}</p>
      ${menu('tempo',['Cautious','Steady','Relentless'],p.tempo)} Halt below ${menu('halt',['0','20','30','40','50','60'],String(p.halt))}%
      ${btn('cancel','Cancel offensive')}${btn('clearAxis','Reset axes')}`:''}
      <hr>${lines.map(q=>btn('line'+q.id,(links.includes(q.id)?links.indexOf(q.id)+1+'. ':c.line===q.id?'● ':'○ ')+esc(q.name),q.id===line)).join('')}
      ${tool==='w'?btn('link','Link '+links.length):''}
      ${l?`<p>${stat!.km} km · ${stat!.need} divisions needed<br>Weakest · ${stat!.weak??'—'}</p>
      ${menu('posture',postures,l.posture)}${btn('a','Assign')}${btn('name','Rename')}${btn('flip','Flip')}${btn('rank','Build first')}
      <p>Fall back when any trigger fires</p>
      ${l.triggers.map((t,i)=>btn('remove'+i,t.kind+' '+(t.value||'')+' ×')).join('')}
      ${menu('trigger',['Order','Broken','Strength','Cohesion','Odds','Flank','Days','Never'],'Broken')}${btn('add','+ Trigger')}
      ${c.chain.length?btn('back','Fall back')+btn('tie','Linked',c.linked):''}`:''}
      <hr>Paint ${menu('paint',postures,paint)} Local reserve ${menu('share',['0','10','20','30','40','50'],String(c.reserve))}%
      ${c.primary==='Reserve'?menu('response',['Hold back','Plug gaps','Free'],c.response):''}
      ${c.primary==='Garrison'?['Objectives','Ports','Airfields','Coast','Depots','Rail'].map(s=>btn('flag'+s,s,c.flags.includes(s))).join(''):''}
      ${btn('override','Ignore supply',c.override)}${btn('exercise','Exercise')}${btn('idle','Stand down')}
      <p>Orders apply to whole armies. Select divisions for a specific main effort. Right-click cancels drawing.</p>`)
    panel.scrollTop=scroll
  }
  function pickLine(id:number){
    line=id;open=true;log=false
    if(tool==='w')links=links.includes(id)?links.filter(i=>i!==id):[...links,id]
    update()
  }
  function action(k:string){
    const f=get(),c=command(f,a),l=lineBy(f,line)
    if(k.startsWith('line'))return pickLine(+k.slice(4))
    if(k==='undo'&&!paused()){tell('Pause to undo');return}
    if(k==='undo'&&undo&&paused()){restore(undo);undo=undefined;reset();changed();return}
    if(k==='orders'){open=!open;log=false;reset();update();return}
    if(k==='log'||k==='all'){if(k==='log')log=!log;else all=!all;update();return}
    if(k in tools){
      const toggle=k===tool
      reset()
      if(!toggle){tool=k;pause();open=['w','p'].includes(k);log=false}
      update();return
    }
    change(()=>{
      if(k==='link')chain(f,a,links)
      if(k==='back')fallBack(f,map,a)
      if(k==='tie')c.linked=!c.linked
      if(k==='override')c.override=!c.override
      if(k==='enter'||k==='cancel'||k==='clearAxis')for(const id of armies()){
        const p=command(f,id).plan
        if(!p)throw Error('Draw an offensive first')
        if(k==='cancel'||k==='enter'&&p.state==='Executing'){
          for(const i of f.armies[id].divisions)if(f.divisions[i].move?.staff)delete f.divisions[i].move
        }
        if(k==='clearAxis')p.axes=[]
        else if(k==='cancel')p.state='Cancelled'
        else if(p.state==='Executing')p.state='Halted'
        else execute(f,id)
      }
      if(k==='idle'||k==='exercise')for(const id of armies()){
        const cmd=command(f,id)
        cmd.primary=k==='idle'?'Idle':'Exercise';delete cmd.line;delete cmd.plan;cmd.slots={}
        for(const i of f.armies[id].divisions)if(f.divisions[i].move?.staff)delete f.divisions[i].move
      }
      if(k.startsWith('flag')){
        const flag=k.slice(4)
        c.flags=c.flags.includes(flag)?c.flags.filter(x=>x!==flag):[...c.flags,flag];c.slots={}
      }
      if(!l)return
      if(k==='a')assign(f,l)
      if(k==='flip')l.facing*=-1
      if(k==='name')l.name=prompt('Line name',l.name)?.trim().slice(0,32)||l.name
      if(k==='rank')book(f).lines=[l,...book(f).lines.filter(q=>q!==l)]
      if(k==='x'){
        if(c.rear)throw Error('Wait for the rear guard')
        book(f).lines=book(f).lines.filter(q=>q!==l)
        c.chain=c.chain.filter(i=>i!==line)
        if(c.line===line){
          for(const i of f.armies[a].divisions)if(f.divisions[i].move?.staff)delete f.divisions[i].move
          delete c.line;c.primary='Idle';c.slots={}
        }
        line=0
      }
      if(k.startsWith('remove'))l.triggers.splice(+k.slice(6),1)
      if(k==='add'){
        const kind=panel.querySelector<HTMLSelectElement>('[data-field=trigger]')!.value as Trigger['kind']
        const value=['Order','Never','Flank'].includes(kind)?0:Number(prompt(kind+' threshold',kind==='Broken'?'2':kind==='Days'?'7':kind==='Odds'?'1':'40'))
        if(!Number.isFinite(value)||value<0)throw Error('Enter a positive threshold')
        if(kind==='Never'){l.triggers=[];l.posture='Hold'}
        else l.triggers=l.triggers.filter(t=>t.kind!=='Never')
        l.triggers.push({kind,value})
      }
    })
  }
  bar.onclick=panel.onclick=e=>{
    const k=(e.target as HTMLElement).closest('button')?.dataset.tool
    if(k)action(k)
  }
  panel.onchange=e=>{
    const el=e.target as HTMLSelectElement,k=el.dataset.field,v=el.value
    if(k==='trigger')return
    change(()=>{
      const c=command(get(),a),l=lineBy(get(),line)
      if(k==='posture'&&l){l.posture=v as Posture;l.paint={}}
      if(k==='paint')paint=v as Posture
      if(k==='tempo'&&c.plan)c.plan.tempo=v as typeof c.plan.tempo
      if(k==='halt'&&c.plan)c.plan.halt=+v
      if(k==='share'){c.reserve=+v;c.slots={}}
      if(k==='response'){c.response=v as typeof c.response;c.slots={}}
    })
    if(k==='paint')action('p')
  }

  function apply(){
    const f=get(),ids=armies(),l=lineBy(f,line)
    if(!path.length)throw Error('Choose a province')
    if(tool==='e'&&l&&path.length>1){
      const start=l.cells.indexOf(path[0])
      if(start===0||start===l.cells.length-1){
        const base=start===0?[...l.cells].reverse():[...l.cells]
        const end=base.indexOf(path[path.length-1])
        path=end>=0?base.slice(0,end+1):unique([...base,...path])
        if(start===0)path.reverse()
      }
    }
    if(['f','l','e'].includes(tool)){
      if(tool==='e'&&!l)throw Error('Choose a line to redraw')
      const kind=tool==='e'?l!.kind:tool==='f'?'Front':'Line'
      const full=trace(f,map,kind,path,free,snap)
      if(ids.length>1&&full.cells.length<ids.length)throw Error('Draw a longer sector for multiple armies')
      for(const [n,id] of (tool==='e'?[a]:ids).entries()){
        const part=ids.length===1||tool==='e'?path:full.cells.slice(Math.floor(n*full.cells.length/ids.length),Math.floor((n+1)*full.cells.length/ids.length))
        const create=(replace=false)=>drawLine(f,map,id,kind,part,{free,hints:snap,replace,edit:tool==='e'?line:undefined,
          occupy:tool==='e'?false:undefined,stretch:ids.length>1||tool==='e'})
        let result:Line
        try{result=create()}catch(e){
          if(!(e as Error).message.startsWith('Overlap')||!confirm((e as Error).message+'. Transfer this sector?'))throw e
          result=create(true)
        }
        if(!n)line=result.id
      }
    }else if(tool==='p'){
      if(!l)throw Error('Choose a line to paint')
      for(const id of path)if(l.cells.includes(id))l.paint[id]=paint
    }else for(const id of ids){
      const c=command(f,id),p=c.plan
      const goals=path.filter(i=>f.hostile.includes(i))
      if(tool==='o')queueAttack(f,id,goals)
      if(tool==='m'||tool==='i'){
        if(!p||!goals.length)throw Error('Queue an offensive, then draw through enemy territory')
        if(tool==='i')p.phases.push(goals)
        else {
          const all=f.armies[id].divisions,subset=all.filter(i=>selected.has(i))
          let chosen=subset.length<all.length?subset:all.filter(i=>['Assault','Mobile'].includes(templates[f.divisions[i].template].role))
          if(!chosen.length)chosen=all.slice(0,Math.ceil(all.length/3))
          const previous=p.axes.at(-1)
          if(previous&&subset.length===all.length&&previous.ids.length>1)chosen=previous.ids.splice(Math.floor(previous.ids.length/2))
          for(const x of p.axes)x.ids=x.ids.filter(i=>!chosen.includes(i))
          p.axes=p.axes.filter(x=>x.ids.length)
          p.axes.push({path:[...path],ids:chosen})
          note(f,id,'Main effort · '+chosen.length+' divisions')
        }
      }
      if(tool==='r'||tool==='g'){
        if(path.some(i=>f.hostile.includes(i)||map.byId[i].terrain==='sea'))throw Error('Choose friendly land')
        delete c.line;c.slots={};c.since=f.hour
        if(tool==='r'){c.primary='Reserve';c.rally=path.at(-1)}
        else {c.primary='Garrison';c.guards=unique(path.map(i=>map.byId[i].state))}
        note(f,id,c.primary+' · '+map.byId[path[0]].name)
      }
    }
    open=true
  }
  function sample(e:PointerEvent,id:string|undefined,pos:(x:number,y:number)=>number[]){
    if(!drawing||!id)return
    const edge=ink.near(id,e.offsetX,e.offsetY,pos)
    if(path.includes(id)&&(edge<0||snap.includes(edge)))return
    if(edge>=0)snap.push(edge)
    if(!path.includes(id))path.push(id)
    if(['l','f','e'].includes(tool)){
      const kind=tool==='e'?lineBy(get(),line)?.kind:tool==='f'?'Front':'Line'
      preview=trace(get(),map,kind??'Line',path,free,snap)
      const m=measure(map,preview.cells,preview.edges)
      hint.textContent=`${m.km} km · ${m.need} divisions needed · Weakest ${m.weak??'—'} · Green marks rivers`
    }else preview={cells:path,edges:[]}
    refresh()
  }
  function cancel(){
    if(!tool)return false
    reset();update();return true
  }
  return {update,cancel,invalidateUndo:()=>{undo=undefined},sample,drawing:()=>drawing,active:()=>!!tool,
    draw:(g:CanvasRenderingContext2D,pos:(x:number,y:number)=>number[],z:number)=>{
      ink.draw(g,pos,z,get(),preview)
      if(tool==='e'){
        const cells=lineBy(get(),line)?.cells??[]
        g.save()
        for(const id of [cells[0],cells.at(-1)])if(id){
          const [x,y]=pos(...map.byId[id].center)
          g.fillStyle='#ffdb79';g.strokeStyle='#101d28';g.lineWidth=2
          g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.fill();g.stroke()
        }
        g.restore()
      }
    },
    start(e:PointerEvent,id:string|undefined,pos:(x:number,y:number)=>number[]){
      drawing=true;free=e.altKey||e.ctrlKey;sample(e,id,pos)
    },
    end(e:PointerEvent){
      drawing=false
      if(tool==='w'){
        const id=ink.hit(e.offsetX,e.offsetY)??book(get()).lines.find(l=>l.army===a&&l.cells.includes(path[0]))?.id
        if(id&&lineBy(get(),id)?.army===a)pickLine(id)
        else tell('Select a line in Orders')
        path=[];snap=[];preview=undefined;refresh()
      }else change(apply)
    },
    key(e:KeyboardEvent){
      if(bar.hidden||e.repeat)return false
      if(e.key==='Escape')return cancel()
      const k=e.key.toLowerCase()
      if(k in tools||['a','x','enter'].includes(k)){
        e.preventDefault();action(k);return true
      }
      return false
    }}
}
