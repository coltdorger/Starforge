import type {ProvinceMap} from '../ops/map'
import {pattern,controls,type Forces,type Division} from '../ops/divisions'
import {known,sighted} from '../ops/intel'
import {officers} from '../data/ops/formations'

export type Hit={x:number,y:number,w:number,h:number,ids:number[]}
type Locate=(x:number,y:number)=>number[]
export function average(ds:Division[],k:'strength'|'cohesion'|'xp'|'supply'){
  return Math.round(ds.reduce((n,d)=>n+d[k],0)/Math.max(1,ds.length))
}
const symbol={Line:'╳',Mobile:'»',Assault:'⬡',Special:'✦',Garrison:'⬟'}
export const glyph=(d:Division)=>symbol[pattern(d).role]
export function paintForces(ctx:CanvasRenderingContext2D,f:Forces,map:ProvinceMap,locate:Locate,
  zoom:number,selected:Set<number>,faces:Hit[]){
  const {width,height}=ctx.canvas
  const world=zoom<1.65,close=zoom>=(f.plans?.lines.length?26:12)
  const w=world?72:close?60:52,h=world?36:close?42:33
  const place=(id:string)=>locate(...map.byId[id].center)
  const drawn=new Set<string>()
  ctx.save()
  for(const id of selected){
    const d=f.divisions[id],m=d.move
    if(!m||!d.strength)continue
    const key=d.province+m.path.join('/')+m.strategic
    if(drawn.has(key))continue
    drawn.add(key)
    const pts=[d.province,...m.path].map(place)
    const color=m.strategic?'#ffd17e':'#86e4ff'
    ctx.beginPath()
    pts.forEach(([x,y],i)=>{
      if(!i||Math.abs(x-pts[i-1][0])>width*.85)ctx.moveTo(x,y)
      else ctx.lineTo(x,y)
    })
    ctx.strokeStyle='#071622';ctx.lineWidth=6;ctx.stroke()
    ctx.setLineDash(m.strategic?[7,5]:[]);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();ctx.setLineDash([])
    const [x,y]=pts.at(-1)!,[u,v]=pts.at(-2)!
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y-v,x-u))
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-16,-8);ctx.lineTo(-16,8);ctx.fill();ctx.restore()
    const frac=(f.hour-m.started)/(m.due[0]-m.started)
    if(Math.abs(pts[1][0]-pts[0][0])<width*.85){
      ctx.fillStyle='#fff';ctx.beginPath()
      ctx.arc(pts[0][0]+frac*(pts[1][0]-pts[0][0]),pts[0][1]+frac*(pts[1][1]-pts[0][1]),4,0,Math.PI*2);ctx.fill()
    }
  }
  // Unseen hosts stay where they were last reported.
  const spot=(d:Division)=>d.host!=null&&f.intel?f.intel.seen[d.id]?.p??d.province:d.province
  const stacks=new Map<string,Division[]>()
  for(const d of f.divisions){
    if(!d.strength||d.host!=null&&!known(f,d.id))continue
    const key=d.host!=null?'host'+(close?d.id:spot(d)):world?'a'+d.army:close?'d'+d.id:d.province
    if(!stacks.has(key))stacks.set(key,[])
    stacks.get(key)!.push(d)
  }
  faces.length=0
  ctx.textAlign='center';ctx.textBaseline='middle'
  const groups=[...stacks.values()].sort((a,b)=>Number(b.some(d=>selected.has(d.id)))-Number(a.some(d=>selected.has(d.id))))
  for(const ds of groups){
    const lead=ds[0],army=f.armies[lead.army]
    const [px,py]=place(spot(ds[Math.floor(ds.length/2)]))
    if(px<0||py<0||px>width||py>height)continue
    const chosen=ds.some(d=>selected.has(d.id))
    const alien=lead.host!=null,stale=alien&&!ds.some(d=>sighted(f,d.id))
    const color=alien?'#e2acff':chosen?'#ffda80':controls(f,lead)?'#86d5ff':'#b6bfca'
    let x=Math.round(px),y=Math.round(py)-h/2-8
    // Fan congested counters out from their actual province. A leader connects displaced tiles.
    let found=false
    for(let r=0;r<=7&&!found;r++)for(let j=0;j<Math.max(1,r*8);j++){
      const angle=j*Math.PI/Math.max(1,r*4)
      x=Math.round(px+Math.cos(angle)*r*(w+6))
      y=Math.round(py-h/2-8+Math.sin(angle)*r*(h+6))
      if(x<w/2+2||x>width-w/2-2||y<h/2+2||y>height-h/2-2)continue
      if(!faces.some(b=>Math.abs(x-b.x)<w+3&&Math.abs(y-b.y)<h+3)){found=true;break}
    }
    if(!found)continue
    faces.push({x,y,w,h,ids:ds.map(d=>d.id)})
    ctx.lineWidth=1;ctx.strokeStyle=color
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.stroke()
    ctx.fillStyle=color;ctx.fillRect(px-2,py-2,4,4)
    ctx.save();ctx.translate(x,y);if(stale)ctx.globalAlpha=.55
    if(alien){
      ctx.beginPath()
      for(const [u,v] of [[-w/2,0],[-w/2+8,-h/2],[w/2-8,-h/2],[w/2,0],[w/2-8,h/2],[-w/2+8,h/2]])ctx.lineTo(u,v)
      ctx.closePath();ctx.fillStyle='#301d43';ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke()
    }else{
    ctx.fillStyle='#08131e';ctx.fillRect(-w/2-2,-h/2-2,w+4,h+4)
    ctx.fillStyle=chosen?'#493a24':'#172937';ctx.fillRect(-w/2,-h/2,w,h)
    ctx.strokeStyle=color;ctx.lineWidth=chosen?2:1;ctx.strokeRect(-w/2,-h/2,w,h)
    }
    ctx.fillStyle=color
    const counts=new Map<string,number>()
    if(!world)for(const d of ds)counts.set(glyph(d),(counts.get(glyph(d))??0)+1)
    const majority=[...counts].sort((a,b)=>b[1]-a[1])[0]?.[0]
    ctx.font=world?'bold 14px Segoe UI':'bold 19px Segoe UI Symbol'
    ctx.fillText(alien?stale?'?':['W','S','H'][lead.host!]:world?officers[army.commander].name.split(' ').map(n=>n[0]).join(''):majority,-w*.21,-3)
    ctx.font='bold 14px Segoe UI'
    ctx.fillStyle='#fff'
    ctx.fillText(close?String(lead.id+1):String(ds.length),w*.21,-3)
    if(!world){
      ctx.fillStyle=color
      for(let i=0;i<average(ds,'xp');i++){
        const left=i*6-8
        ctx.beginPath();ctx.moveTo(left-2,-h/2+5);ctx.lineTo(left,-h/2+2);ctx.lineTo(left+2,-h/2+5);ctx.stroke()
      }
    }
    for(const [stat,offset,ink] of [['cohesion',9,'#75dec9'],['strength',5,'#ffcf72']] as const){
      ctx.fillStyle='#384d5a';ctx.fillRect(-w/2+4,h/2-offset,w-8,3)
      ctx.fillStyle=ink;ctx.fillRect(-w/2+4,h/2-offset,(w-8)*average(ds,stat)/100,3)
    }
    const moving=ds.find(d=>d.move)
    if(moving||ds.some(d=>d.pin||d.retreat||d.battle||d.supply<50)){
      ctx.fillStyle='#0a1722';ctx.fillRect(w/2-11,-h/2-4,17,15)
      ctx.fillStyle='#ffda80';ctx.fillText(ds.some(d=>d.retreat)?'↩':ds.some(d=>d.battle)?'⚔':ds.some(d=>d.supply<50)?'!':moving?.move?.strategic?'⇉':moving?'➜':'◆',w/2-3,-h/2+3)
    }
    ctx.restore()
  }
  ctx.restore()
}
