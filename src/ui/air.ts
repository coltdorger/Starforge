import { civilianEstimate } from '../game/casualties';
import { NODES, NODE_LIST } from '../data/map';
import { UNITS } from '../data/units';
import { launcher,airBlock, base, missile, recall, SERVICE, serviceRate } from '../game/air';
import { elvenStage, orderMove } from '../game/engine';
import { CRUISE_DAMAGE, forecast, canTarget, interception, nuclearCapable, nuclearCost, orderStrike, present, targets } from '../game/strikes';
import type { GameState, Target, Unit } from '../game/types';
import type { UI } from './ui';

export function airRow(s:GameState,u:Unit){
  const d=UNITS[u.type],order=u.mission?.order;
  const button=(mode:string,title:string,disabled=false)=>
    `<button data-a="air" data-v="${mode}/${u.id}" ${disabled?'disabled':''}>${title}</button>`;
  if(launcher(u)){
    const wait=Math.max(0,(u.reloadUntil??0)-s.hour);
    return '<div class="row"><small class="grow">'+(wait?'Reloading · '+wait+'h':'Cruise ready · 4,000 km')+'</small>'+
      button('attack','Launch missile',!!wait||!!u.move)+'</div>';
  }
  if(missile(u))return `<div class="row"><small class="grow">${order?'Striking':'Ready'} · ${missile(u)} km</small>
    ${button(u.type==='nuclear_missile'?'nuclear':'attack',u.type==='nuclear_missile'?'Review strike':'Target',!!order)}</div>`;
  const left=Math.ceil((1-u.fuel!/d.flightRangeKm!)*SERVICE/serviceRate(s,u)-1e-8);
  const status=order==='return'?'Returning':order==='station'?'On station':order==='strike'?'Striking':
    order?'Outbound':left>0?'Refuelling · '+left+'h':'Parked';
  return `<section class="flight-card">
    <div class="row"><b class="grow">${status}</b><small>Home · ${NODES[u.home!].name}</small></div>
    <div class="row"><meter min="0" max="${d.flightRangeKm}" value="${u.fuel}"></meter>
      <small>${Math.floor(u.fuel!)} km · ${Math.floor(u.ordnance!+1e-8)}/${d.sorties} strikes</small></div>
    <div class="row">${button('attack','Attack',!!order||u.ordnance!<.999999)}
    ${button('rebase','Rebase',!!order)}${button('recall','Recall',!order||order==='return')}
    ${nuclearCapable(s,u)?button('nuclear','Nuclear',!!order||u.ordnance!<.999999):''}</div></section>`;
}

export class AirSelection {
  mode='';
  force:Unit[]=[];
  valid=new Set<string>();
  private prompt=document.createElement('div');
  private dest='';
  private target?:Target;
  constructor(private ui:UI,private changed:()=>void,private depart:(units:Unit[])=>void){}
  cancel(){
    if(!this.mode)return;
    this.prompt.remove();
    this.ui.closeModal();
    this.mode='';
    this.force=[];
    this.valid.clear();
    this.ui.chooseIds([]);
    this.changed();
  }
  start(s:GameState,value:string){
    const [mode,key]=value.split('/');
    const id=Number(key),picked=this.ui.selectedIds(s);
    const ids=mode!=='nuclear'&&picked.includes(id)?picked:[id];
    const source=s.units.find(u=>u.id===id);
    if(!source)return;
    const force=missile(source)||launcher(source)?[source]:s.units.filter(u=>ids.includes(u.id)&&UNITS[u.type].domain==='air');
    if(!force.length)return;
    if(mode==='recall'){
      const error=recall(s,force.map(u=>u.id));
      if(!error)this.depart(force);
      this.ui.toast(error??'Returning to base');
      return;
    }
    if(mode==='attack'&&force.some(u=>u.type==='nuclear_missile')){
      this.ui.toast('Select nuclear payloads separately.');
      return;
    }
    this.target=undefined;
    this.mode=mode;
    this.force=force;
    this.ui.chooseIds(force.map(u=>u.id));
    this.valid=new Set(NODE_LIST.filter(n=>mode==='rebase'?
      n.id!==force[0].node&&base(s,n.id,'human')&&force.every(u=>!missile(u)&&!airBlock(s,u,n.id,'rebase')):
      canTarget(s,force,n.id,mode==='nuclear')).map(n=>n.id));
    if(!this.valid.size){
      this.cancel();
      this.ui.toast('No eligible destinations in reach for this selection.');
      return;
    }
    this.prompt.className='air-prompt';
    this.prompt.innerHTML=(mode==='rebase'?'Choose a friendly base':mode==='nuclear'?'Choose a territory for nuclear review':'Choose a red strike target')+
      '　<button data-a="abort">Cancel · Esc</button>';
    document.getElementById('map')!.append(this.prompt);
  }

  pick(s:GameState,id:string){
    if(!this.valid.has(id)){
      const error=this.force.map(u=>airBlock(s,u,id,this.mode==='rebase'?'rebase':'strike')).find(Boolean);
      this.ui.toast(error??'Choose a highlighted territory.');
      return;
    }
    this.prompt.remove();
    this.dest=id;
    if(this.mode==='rebase'){this.confirm(s);return}
    const title=NODES[id].name;
    const probability=interception(s,id,elvenStage(s));
    const chance=Math.round(probability*100);
    const missileDamage=this.force.filter(u=>missile(u)||launcher(u)).length*CRUISE_DAMAGE;
    const expected=(damage:number)=>Math.max(0,damage-probability*missileDamage).toFixed(1);
    const rows=this.mode==='nuclear'?
      '<button data-a="target" data-v="nuclear">Whole territory · Review consequences</button>':
      targets(s,id,this.force).map(r=>`<button data-a="target" data-v="${r.target}" ${r.damage?'':'disabled'}>
      ${r.name} ×${r.count} · ${Math.ceil(r.hp)} HP · ${expected(r.damage)} expected damage</button>`).join('');
    this.ui.showModal(`<h2>Attack · ${title}</h2>
      <p>${this.mode==='nuclear'?'Area effect applies to both sides.':'One target per strike. HP shows the weakest member. Damage includes interception risk. Excess damage is lost.'}</p>
      ${this.force.some(u=>missile(u)||launcher(u))?'<p>Interception chance per missile · '+chance+'% before impact</p>':''}
      <div class="flight-targets">${rows}</div><button data-a="abort">Cancel</button>`);
  }

  review(s:GameState,key:string){
    this.target=key==='nuclear'||key==='fort'?key:Number(key);
    const id=this.dest,n=NODES[id],ns=s.nodes[id],cost=nuclearCost(s,id);
    const victims=present(s,id).filter(u=>!this.force.includes(u));
    const prediction=forecast(s,id,elvenStage(s),victims);
    const nuclear=this.target==='nuclear';
    const row=targets(s,id,this.force).find(r=>r.target===this.target);
    const list=victims.map(u=>
      `<li>${u.faction==='human'?'Earth':'Elven'} · ${UNITS[u.type].name} #${u.id} · ${Math.ceil(u.hp)} HP</li>`).join('');
    this.ui.showModal(`<h2>${nuclear?'Nuclear strike':'Confirm attack'} · ${n.name}</h2>
      ${nuclear?`<p class="bad">${cost.label}${n.kind==='mega'?(ns.owner==='human'?' · Friendly':' · Occupied'):''}</p>
        <p>All units here at impact take 350 damage, structures and Spires 1,000.
        Fort ${ns.fort}, ${ns.queue.length} queued orders, ${ns.facilities?.length??0} facilities and all construction will be lost.</p>
        <ul>${list||'<li>No units currently present</li>'}</ul>
        <p class="bad">Estimated civilian deaths on impact · ${civilianEstimate(id,'nuclear').toLocaleString('en-US')}</p>
        <p>72 hours of fallout · No production or building · −2 HP hourly</p>
        <p class="bad">Expected morale change ${prediction.net.toFixed(1)} · −${cost.unity} unity · ${Math.round(prediction.risk*100)}% retaliation if detonated${s.presidency?' · Nearby partners −'+(cost.support||10)+' support':''} · Elven adaptation +10 days</p>
        <label>Type CONFIRM to authorize <input id="authorize" autocomplete="off"></label>`:
        `<p>${this.force.length} units → ${row?.name} · ${row?.damage.toFixed(1)} potential damage</p>`}
      <div class="actions"><button data-a="abort">Cancel</button>
      <button data-a="launch" ${nuclear?'disabled':''}>Confirm strike</button></div>`);
    const field=document.querySelector<HTMLInputElement>('#authorize');
    if(field)field.oninput=()=>{document.querySelector<HTMLButtonElement>('[data-a=launch]')!.disabled=field.value!=='CONFIRM'};
  }

  confirm(s:GameState){
    if(this.target==='nuclear'&&this.mode==='nuclear'&&document.querySelector<HTMLInputElement>('#authorize')?.value!=='CONFIRM')return;
    const ids=this.force.map(u=>u.id);
    const error=this.mode==='rebase'?orderMove(s,ids,this.dest):orderStrike(s,ids,this.dest,this.target!);
    if(!error)this.depart(this.force);
    this.ui.toast(error??'Dispatched to '+NODES[this.dest].name);
    this.cancel();
  }
}
