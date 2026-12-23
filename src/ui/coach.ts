import type {Forces} from '../ops/divisions'
import type {ProvinceMap} from '../ops/map'
import {prefs,savePrefs} from './prefs'

type Step={text:string,page?:string,done:(f:Forces)=>boolean}
const steps:Step[]=[
  {text:'Pick a national agenda',page:'Government',done:f=>!!f.nation!.agenda||!!f.nation!.agendas.length},
  {text:'Fill your research slots',page:'Research',done:f=>f.nation!.slots.every(Boolean)||f.nation!.research.length>2},
  {text:'Raise divisions for an army',page:'Recruit',done:f=>!!f.industry!.courses.length||!!f.industry!.standing.length||f.divisions.some(d=>d.design)},
  {text:'Select an army, press F and click a coast to draw a front',done:f=>!!f.plans?.lines.some(l=>l.kind==='Front'&&!f.plans!.armies[l.army]?.auto)},
  {text:'Press L and drag along a river behind it for a fallback line',done:f=>!!f.plans?.lines.some(l=>l.kind==='Line')},
  {text:'Press W, click both lines front to rear, then Link',done:f=>Object.values(f.plans?.armies??{}).some(c=>c.chain.length>1)},
  {text:'Select a second army, press R and click a rally point',done:f=>Object.values(f.plans?.armies??{}).some(c=>c.primary==='Reserve')},
  {text:'After the line holds, press O on a Spire and execute',done:f=>Object.values(f.plans?.armies??{}).some(c=>!!c.plan&&!c.auto)}
]
/** Opening checklist. It reads the campaign, so doing a step any way at all completes it. */
export function coach(_map:ProvinceMap,get:()=>Forces,open:(page:string)=>void){
  document.querySelector('main')!.insertAdjacentHTML('beforeend','<aside id="coach" hidden></aside>')
  const el=document.getElementById('coach')!
  let last=''
  function update(){
    const f=get(),state=steps.map(s=>s.done(f)),finished=state.every(Boolean)
    el.hidden=!prefs.coach||finished||!!f.occupation||f.campaign?.stage==='Defeat'
    if(el.hidden)return
    const now=state.indexOf(false),key=state.join()
    if(key===last)return
    last=key
    el.innerHTML=`<b>Opening guide　${state.filter(Boolean).length}/${steps.length}</b><ol>${steps.map((s,i)=>i<=now+1||state[i]?`<li class="${state[i]?'ok':''}">${s.text}</li>`:'').join('')}</ol>
      ${steps[now].page?`<button data-open="${steps[now].page}">Open ${steps[now].page}</button>`:''} <button data-open="">Hide guide</button>`
  }
  el.onclick=e=>{
    const k=(e.target as HTMLElement).dataset.open
    if(k===undefined)return
    if(k)open(k)
    else {prefs.coach=false;savePrefs();update()}
  }
  return {update}
}
export function preparationText(f:Forces){
  if(f.war)return ''
  return '<p>Short on time? Settings can hand research, industry and idle armies to your staff.</p>'
}
